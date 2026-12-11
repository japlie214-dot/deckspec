// Runs inside the browser on a single-file HTML deck (<section class="slide" id="…"> slides and one <style>).
// Rewrites it the way the /slides format wants, without changing how it looks:
// - text inside an <svg> becomes <p> elements pinned over the drawing, in a sized position:relative wrapper
//   (Slides loads no fonts inside an svg, and people cannot edit svg text);
// - the slide class is dropped (a Slides deck styles <section> itself).
// Returns { css, slides: [{ id, html }] } for the caller to write as a /slides project.
(() => {
  const r1 = (n) => Math.round(n);
  const hex = (c) => {
    const m = /rgba?\(([^)]+)\)/.exec(c);
    if (!m) return c;
    return "#" + m[1].split(",").slice(0, 3).map((x) => parseInt(x).toString(16).padStart(2, "0")).join("").toUpperCase();
  };
  for (const svg of [...document.querySelectorAll("section svg")]) {
    const texts = [...svg.querySelectorAll("text")];
    if (!texts.length) continue;
    const box = svg.getBoundingClientRect();
    const sectionFont = getComputedStyle(svg.closest("section")).fontFamily;
    const host = document.createElement("div");
    host.className = "chart";
    const cs = getComputedStyle(svg);
    host.setAttribute("style", `position:relative;flex:none;width:${r1(box.width)}px;height:${r1(box.height)}px` +
      (cs.alignSelf !== "auto" ? `;align-self:${cs.alignSelf}` : "") + (cs.marginTop !== "0px" ? `;margin-top:${cs.marginTop}` : "") +
      (cs.marginLeft !== "0px" ? `;margin-left:${cs.marginLeft}` : "") + (cs.marginBottom !== "0px" ? `;margin-bottom:${cs.marginBottom}` : ""));
    const labels = [];
    for (const t of texts) {
      const str = t.textContent.replace(/\s+/g, " ").trim();
      if (!str) continue;
      const tcs = getComputedStyle(t);
      const size = parseFloat(tcs.fontSize);
      const anchor = tcs.textAnchor;
      const rot = /rotate\(\s*(-?[\d.]+)/.exec(t.getAttribute("transform") || "");
      const rect = t.getBoundingClientRect();
      const lh = Math.round(size * 1.25);
      const p = document.createElement("p");
      let style;
      if (rot) {
        const w = t.getComputedTextLength() + 8;
        const cx = rect.left + rect.width / 2 - box.left, cy = rect.top + rect.height / 2 - box.top;
        style = `left:${r1(cx - w / 2)}px;top:${r1(cy - lh / 2)}px;width:${r1(w)}px;text-align:center;transform:rotate(${rot[1]}deg)`;
      } else {
        const w = Math.max(rect.width + 24, 60);
        const left = anchor === "middle" ? rect.left + rect.width / 2 - w / 2 : anchor === "end" ? rect.right - w : rect.left;
        const top = rect.top + rect.height / 2 - lh / 2;
        style = `left:${r1(left - box.left)}px;top:${r1(top - box.top)}px;width:${r1(w)}px` + (anchor === "middle" ? ";text-align:center" : anchor === "end" ? ";text-align:right" : "");
      }
      const fill = tcs.fill.startsWith("rgb") ? tcs.fill : tcs.color;
      style += `;font-size:${size}px;line-height:${lh}px;color:${hex(fill)}` +
        (parseInt(tcs.fontWeight) >= 600 ? ";font-weight:700" : "") + (tcs.fontStyle === "italic" ? ";font-style:italic" : "") +
        (tcs.fontFamily !== sectionFont ? `;font-family:${tcs.fontFamily.replace(/"/g, "'")}` : "") +
        (tcs.letterSpacing !== "normal" && tcs.letterSpacing !== "0px" ? `;letter-spacing:${tcs.letterSpacing}` : "");
      p.setAttribute("style", style);
      p.textContent = str;
      labels.push(p);
      t.remove();
    }
    svg.parentNode.insertBefore(host, svg);
    host.appendChild(svg);
    svg.setAttribute("style", `position:absolute;left:0;top:0${svg.getAttribute("style") ? ";" + svg.getAttribute("style") : ""}`);
    for (const p of labels) host.appendChild(p);
    for (const g of [...svg.querySelectorAll("g")]) if (!g.children.length) g.remove();
  }
  const css = [...document.querySelectorAll("style")].map((s) => s.textContent).join("\n") +
    (document.querySelector(".chart") ? "\n/* charts: the drawing is an svg; its labels are text pinned over it */\n.chart p{position:absolute;margin:0;white-space:nowrap}\n" : "");
  const slides = [...document.querySelectorAll("section.slide")].map((s) => {
    const c = s.cloneNode(true);
    c.classList.remove("slide");
    if (!c.classList.length) c.removeAttribute("class");
    return { id: s.id, html: c.outerHTML };
  });
  return { css, slides };
})()
