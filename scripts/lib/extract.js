// Runs inside the browser on an HTML deck (<section class="slide" id="sN"> at 1920x1080).
// Returns, per slide, the primitives an editable PPTX needs: background, filled boxes, border lines,
// text blocks with styled runs, and pictures (SVG/IMG) to rasterize. Coordinates are CSS px from the slide's top-left.
(() => {
  const px = (v) => parseFloat(v) || 0;
  const color = (s, op = 1) => {
    const m = /rgba?\(([^)]+)\)/.exec(s || "");
    if (!m) return null;
    const p = m[1].split(/[ ,/]+/).filter(Boolean).map(Number);
    const a = (p.length > 3 ? p[3] : 1) * op;
    if (a <= 0.01) return null;
    const hex = p.slice(0, 3).map((n) => Math.round(n).toString(16).padStart(2, "0")).join("").toUpperCase();
    return { hex, a: Math.round(a * 1000) / 1000 };
  };
  const family = (f) => f.split(",")[0].trim().replace(/^["']|["']$/g, "");
  const INLINE = new Set(["inline", "inline-block", "inline-flex"]);

  // 1. Turn ::before / ::after into real spans so they can be measured and exported.
  let n = 0;
  const style = document.createElement("style");
  style.textContent = ".ds-nopseudo::before,.ds-nopseudo::after{content:none!important}";
  document.head.appendChild(style);
  const pseudoTargets = [];
  for (const el of document.querySelectorAll("body > section, body > section *")) {
    if (el.closest("svg") || el.closest("aside")) continue;
    for (const which of ["::before", "::after"]) {
      const cs = getComputedStyle(el, which);
      if (!cs.content || cs.content === "none" || cs.content === "normal") continue;
      pseudoTargets.push([el, which, cs]);
    }
  }
  for (const [el, which, cs] of pseudoTargets) {
    let content = cs.content;
    const counter = /counter\((\w+)(?:,\s*([\w-]+))?\)/.exec(content);
    if (counter) {
      const sibs = [...el.parentElement.children].filter((c) => c.tagName === el.tagName);
      const i = sibs.indexOf(el) + 1;
      content = counter[2] === "decimal-leading-zero" ? String(i).padStart(2, "0") : String(i);
    } else content = content.replace(/^["']|["']$/g, "");
    const span = document.createElement("span");
    for (const prop of cs) span.style.setProperty(prop, cs.getPropertyValue(prop));
    span.style.setProperty("content", "normal");
    span.textContent = content;
    span.dataset.dsPseudo = String(++n);
    if (which === "::before") el.insertBefore(span, el.firstChild); else el.appendChild(span);
    el.classList.add("ds-nopseudo");
  }

  const slides = [...document.querySelectorAll("body > section")];
  let pic = 0;
  return slides.map((slide) => {
    const S = slide.getBoundingClientRect();
    const aside = slide.querySelector(':scope > aside');
    const titleEl = slide.querySelector('h1, h2');
    const out = { id: slide.id, notes: aside ? aside.textContent.trim().replace(/\n[ \t]+/g, '\n') : '', top: S.top + window.scrollY, left: S.left + window.scrollX, bg: color(getComputedStyle(slide).backgroundColor) || { hex: "FFFFFF", a: 1 }, items: [] };
    const rel = (r) => ({ x: r.left - S.left, y: r.top - S.top, w: r.width, h: r.height });

    const runStyle = (el, op) => {
      const cs = getComputedStyle(el);
      return {
        font: family(cs.fontFamily), size: px(cs.fontSize), weight: parseInt(cs.fontWeight) || 400,
        italic: cs.fontStyle === "italic", color: color(cs.color, op) || { hex: "000000", a: 1 },
        underline: cs.textDecorationLine.includes("underline"), spacing: cs.letterSpacing === "normal" ? 0 : px(cs.letterSpacing),
        transform: cs.textTransform, caps: cs.fontVariantCaps === "small-caps",
      };
    };
    const outOfFlow = (el) => {
      const cs = getComputedStyle(el);
      return !INLINE.has(cs.display) || cs.position === "absolute" || cs.position === "fixed" || el.tagName.toLowerCase() === "svg";
    };

    function collectRuns(el, op, runs, deferred, textNodes) {
      for (const c of el.childNodes) {
        if (c.nodeType === 3) {
          const ws = getComputedStyle(el).whiteSpace;
          let t = ws.startsWith("pre") ? c.textContent : c.textContent.replace(/\s+/g, " ");
          if (!t) continue;
          const st = runStyle(el, op);
          if (st.transform === "uppercase") t = t.toUpperCase();
          if (st.transform === "lowercase") t = t.toLowerCase();
          runs.push({ text: t, ...st });
          if (c.textContent.trim()) textNodes.push(c);
        } else if (c.nodeType === 1) {
          const tag = c.tagName.toLowerCase();
          if (tag === "br") { runs.push({ text: "\n" }); continue; }
          const cs = getComputedStyle(c);
          if (cs.display === "none") continue;
          if (outOfFlow(c)) { deferred.push(c); continue; }
          const bg = color(cs.backgroundColor, op * px(cs.opacity || 1));
          if (bg) out.items.push({ type: "rect", ...rel(c.getBoundingClientRect()), fill: bg, radius: px(cs.borderTopLeftRadius) });
          collectRuns(c, op * (parseFloat(cs.opacity) || 1), runs, deferred, textNodes);
        }
      }
    }

    // data-build="n": everything drawn from this element appears on click n (an inner data-build wins)
    function walk(el, op) {
      const start = out.items.length;
      try { walkEl(el, op); } finally {
        const b = parseInt(el.dataset?.build);
        if (b > 0) for (let i = start; i < out.items.length; i++) if (out.items[i].build == null) out.items[i].build = b;
      }
    }
    function walkEl(el, op) {
      const cs = getComputedStyle(el);
      if (cs.display === "none" || cs.visibility === "hidden") return;
      op *= parseFloat(cs.opacity) || 1;
      const tag = el.tagName.toLowerCase();
      if (tag === "aside") return;
      if (el.dataset.chart) {
        let spec = null;
        try { spec = JSON.parse(el.dataset.chart); } catch (e) { spec = { error: String(e) }; }
        const id = `p${++pic}`;
        el.dataset.dsPic = id; // rendered too, as the fallback picture
        out.items.push({ type: "chart", id, ...rel(el.getBoundingClientRect()), spec, alt: el.querySelector("svg")?.getAttribute("aria-label") || "" });
        return;
      }
      const r = el.getBoundingClientRect();
      if (r.width < 0.5 || r.height < 0.5) { if (!el.children.length) return; }
      if (tag === "svg" || tag === "img" || tag === "canvas") {
        const id = `p${++pic}`;
        el.dataset.dsPic = id;
        const item = { type: "picture", id, ...rel(r), alt: el.getAttribute("aria-label") || el.getAttribute("alt") || "" };
        // a photo from a local file goes into the PPTX as itself (cropped like object-fit), not as a screenshot
        if (tag === "img" && /^file:/.test(el.currentSrc) && el.naturalWidth && /\.(jpe?g|png)$/i.test(el.currentSrc)) {
          item.src = decodeURIComponent(new URL(el.currentSrc).pathname).replace(/^\/([A-Za-z]:)/, "$1");
          item.fit = cs.objectFit; item.nat = { w: el.naturalWidth, h: el.naturalHeight };
        }
        out.items.push(item);
        return;
      }
      if (el !== slide) {
        const bg = color(cs.backgroundColor, op);
        const radius = cs.borderTopLeftRadius.includes("%") ? (parseFloat(cs.borderTopLeftRadius) >= 50 ? "50%" : 0) : px(cs.borderTopLeftRadius);
        const sides = ["Top", "Right", "Bottom", "Left"].map((s) => ({
          w: cs[`border${s}Style`] === "none" ? 0 : px(cs[`border${s}Width`]), c: color(cs[`border${s}Color`], op), dashed: cs[`border${s}Style`] === "dashed" || cs[`border${s}Style`] === "dotted",
        }));
        const box = rel(r);
        const all = sides.every((s) => s.w && s.c && s.w === sides[0].w && s.c.hex === sides[0].c.hex);
        if (bg || (all && radius)) out.items.push({ type: "rect", ...box, fill: bg, radius, outline: all && radius ? { w: sides[0].w, c: sides[0].c } : null });
        // a linear-gradient background (a scrim under text on a photo) becomes a gradient-filled rectangle
        const gm = /linear-gradient\((.*)\)\s*$/.exec(cs.backgroundImage || "");
        if (gm) {
          const dirs = { "to right": 90, "to left": 270, "to top": 0, "to bottom": 180 };
          const first = gm[1].split(/,(?![^(]*\))/)[0].trim();
          const angle = /deg$/.test(first) ? parseFloat(first) : dirs[first] ?? 180;
          const stops = [...gm[1].matchAll(/(rgba?\([^)]*\))\s*([\d.]+)?%?/g)].map((m, i, all) => {
            const parts = m[1].match(/[\d.]+/g).map(Number);
            const hex = parts.slice(0, 3).map((v) => Math.round(v).toString(16).padStart(2, "0")).join("").toUpperCase();
            return { hex, a: Math.round((parts.length > 3 ? parts[3] : 1) * op * 1000) / 1000, pos: m[2] !== undefined ? parseFloat(m[2]) : (i / Math.max(1, all.length - 1)) * 100 };
          });
          if (stops.length >= 2) out.items.push({ type: "rect", ...box, gradient: { angle, stops }, radius: 0 });
        }
        if (!(all && radius)) {
          const [t, rt, b, l] = sides;
          if (t.w && t.c) out.items.push({ type: "line", x: box.x, y: box.y, w: box.w, h: t.w, c: t.c, dashed: t.dashed });
          if (b.w && b.c) out.items.push({ type: "line", x: box.x, y: box.y + box.h - b.w, w: box.w, h: b.w, c: b.c, dashed: b.dashed });
          if (l.w && l.c) out.items.push({ type: "line", x: box.x, y: box.y, w: l.w, h: box.h, c: l.c, dashed: l.dashed });
          if (rt.w && rt.c) out.items.push({ type: "line", x: box.x + box.w - rt.w, y: box.y, w: rt.w, h: box.h, c: rt.c, dashed: rt.dashed });
        }
      }
      const hasText = [...el.childNodes].some((c) => c.nodeType === 3 && c.textContent.trim());
      const inlineOnly = [...el.children].every((c) => !outOfFlow(c)) && el.textContent.trim();
      if (hasText || (inlineOnly && el.children.length)) {
        const runs = [], deferred = [], textNodes = [];
        collectRuns(el, op, runs, deferred, textNodes);
        // trim outer whitespace
        while (runs.length && runs[0].text !== "\n" && !runs[0].text.trim()) runs.shift();
        while (runs.length && runs.at(-1).text !== "\n" && !runs.at(-1).text.trim()) runs.pop();
        if (runs.length) { runs[0].text = runs[0].text.replace(/^ +/, ""); runs.at(-1).text = runs.at(-1).text.replace(/ +$/, ""); }
        if (runs.some((x) => x.text.trim())) {
          // Measure the text itself: union of line rects, and count lines.
          const rects = [];
          for (const t of textNodes) { const rg = document.createRange(); rg.selectNodeContents(t); rects.push(...rg.getClientRects()); }
          const tops = [...new Set(rects.map((q) => Math.round(q.top / 4)))];
          const pad = (s) => px(cs[`padding${s}`]) + px(cs[`border${s}Width`]);
          const block = !INLINE.has(cs.display);
          let x, y, w, h;
          if (block) { x = r.left + pad("Left"); y = r.top + pad("Top"); w = r.width - pad("Left") - pad("Right"); h = r.height - pad("Top") - pad("Bottom"); }
          else { x = Math.min(...rects.map((q) => q.left)); w = Math.max(...rects.map((q) => q.right)) - x; const t0 = Math.min(...rects.map((q) => q.top)); const lh = px(cs.lineHeight) || px(cs.fontSize) * 1.2; const ch = rects[0]?.height || lh; y = t0 - (lh - ch) / 2; h = Math.max(...rects.map((q) => q.bottom)) - t0 + (lh - ch); }
          const tl = rects.length ? { x: Math.min(...rects.map((q) => q.left)) - S.left, r: Math.max(...rects.map((q) => q.right)) - S.left, y: Math.min(...rects.map((q) => q.top)) - S.top, b: Math.max(...rects.map((q) => q.bottom)) - S.top } : null;
          const display = cs.display;
          const valign = (display.includes("flex") && cs.flexDirection.startsWith("column") && cs.justifyContent === "center") || (display.includes("flex") && !cs.flexDirection.startsWith("column") && cs.alignItems === "center") || cs.verticalAlign === "middle" ? "middle"
            : (display.includes("flex") && cs.flexDirection.startsWith("column") && cs.justifyContent === "flex-end") ? "bottom" : "top";
          const m = /matrix\(([^)]+)\)/.exec(cs.transform);
          let rot = 0;
          if (m) { const [a, b] = m[1].split(",").map(Number); rot = Math.round(Math.atan2(b, a) * 180 / Math.PI); }
          if (rot) { const cx = r.left + r.width / 2, cy = r.top + r.height / 2; w = el.offsetWidth; h = el.offsetHeight; x = cx - w / 2; y = cy - h / 2; }
          out.items.push({
            type: "text", rot, role: el === titleEl ? "title" : undefined, x: x - S.left, y: y - S.top, w, h, text: rot ? null : tl, lines: tops.length,
            align: cs.textAlign === "start" ? "left" : cs.textAlign === "end" ? "right" : cs.textAlign, valign,
            lineHeight: cs.lineHeight === "normal" ? px(cs.fontSize) * 1.2 : px(cs.lineHeight), nowrap: cs.whiteSpace === "nowrap",
            runs: runs.map((q) => q.text === "\n" ? { text: "\n" } : q),
          });
        }
        for (const d of deferred) walk(d, op);
        return;
      }
      for (const c of el.children) walk(c, op);
    }
    walk(slide, 1);
    return out;
  });
})()
