// Draws a chart as /slides markup: an svg for the marks, labels as <p> pinned over it (no <text> in svg,
// per the Slides format), and the data in data-chart so deckspec's converter can rebuild it as a native PowerPoint chart.
const esc = (s) => String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/"/g, "&quot;");

export function fmtValue(v, spec) {
  const nf = spec.numberFormat || "";
  const d = /0\.(0+)/.exec(nf)?.[1].length ?? (Number.isInteger(v) ? 0 : 1);
  let s = Math.abs(v).toLocaleString("en-US", { minimumFractionDigits: d, maximumFractionDigits: d, useGrouping: nf.includes(",") || Math.abs(v) >= 10000 });
  return (v < 0 ? "−" : "") + (spec.prefix || "") + s + (nf.includes("%") ? "%" : "") + (spec.suffix || "");
}

const niceMax = (m) => { if (m <= 0) return 1; const p = 10 ** Math.floor(Math.log10(m)); return [1, 1.2, 1.5, 2, 2.5, 3, 4, 5, 6, 8, 10].map((k) => k * p).find((x) => x >= m); };

/** { html, spec }: a .chart div of the given size in px. */
export function drawChart(a) {
  const W = a.width || 1100, H = a.height || 560;
  const c = { data: "#A9B1BD", accent: "#0F766E", ink: "#1F2933", muted: "#5B6577", rule: "#D5DAE1", ...(a.colors || {}) };
  const series = a.series.map((s) => ({ ...s, values: s.values.map(Number) }));
  const cats = a.categories;
  const hi = new Set(a.highlight || []);
  const spec = { type: a.type, categories: cats, series: series.map((s, i) => ({ name: s.name, values: s.values, color: s.color || (a.type === "line" ? (i === 0 ? "accent" : "data") : "data") })) };
  for (const k of ["numberFormat", "prefix", "suffix"]) if (a[k]) spec[k] = a[k];
  if (a.highlight?.length && a.type !== "line") spec.highlight = a.highlight;
  const col = (name) => c[name] || name;
  const P = [], S = [];
  const p = (cls, style, txt) => P.push(`<p${cls ? ` class="${cls}"` : ""} style="position:absolute;margin:0;white-space:nowrap;font-size:24px;line-height:32px;${style}">${esc(txt)}</p>`);
  const all = series.flatMap((s) => s.values);

  if (a.type === "bar") { // horizontal bars, one series
    const vals = series[0].values, n = vals.length, labelW = a.labelWidth || Math.min(420, Math.round(W * 0.32));
    const x0 = labelW + 24, valW = 150, maxW = W - x0 - valW, max = Math.max(...vals, 0) || 1;
    const band = H / n, bh = Math.min(96, band * 0.6);
    vals.forEach((v, i) => {
      const y = Math.round(i * band + (band - bh) / 2), w = Math.max(2, Math.round((v / max) * maxW)), on = hi.has(i);
      S.push(`<rect x="${x0}" y="${y}" width="${w}" height="${Math.round(bh)}" fill="${on ? c.accent : c.data}"/>`);
      p("", `left:0;top:${Math.round(y + bh / 2 - 16)}px;width:${labelW}px;text-align:right;color:${c.ink}`, cats[i]);
      p("", `left:${x0 + w + 16}px;top:${Math.round(y + bh / 2 - 16)}px;color:${on ? c.accent : c.ink};font-weight:${on ? 700 : 400}`, fmtValue(v, spec));
    });
    spec.gap = 60;
  } else if (a.type === "column") { // vertical columns, one series, from zero
    const vals = series[0].values, n = vals.length, top = 48, base = H - 56, max = niceMax(Math.max(...vals, 0));
    const band = W / n, bw = Math.min(160, band * 0.6);
    S.push(`<line x1="0" y1="${base}" x2="${W}" y2="${base}" stroke="${c.rule}" stroke-width="2"/>`);
    vals.forEach((v, i) => {
      const h = Math.max(2, Math.round((v / max) * (base - top))), x = Math.round(i * band + (band - bw) / 2), on = hi.has(i);
      S.push(`<rect x="${x}" y="${base - h}" width="${Math.round(bw)}" height="${h}" fill="${on ? c.accent : c.data}"/>`);
      p("", `left:${Math.round(i * band)}px;top:${base - h - 40}px;width:${Math.round(band)}px;text-align:center;color:${on ? c.accent : c.ink};font-weight:${on ? 700 : 400}`, fmtValue(v, spec));
      p("", `left:${Math.round(i * band)}px;top:${base + 12}px;width:${Math.round(band)}px;text-align:center;color:${c.muted}`, cats[i]);
    });
  } else if (a.type === "line") {
    const lo = a.y?.min ?? Math.min(0, ...all), hiV = a.y?.max ?? niceMax(Math.max(...all));
    const left = 90, right = W - (series.length > 1 || a.endLabels !== false ? 170 : 40), top = 24, base = H - 56;
    const X = (i) => Math.round(left + ((right - left) * i) / Math.max(1, cats.length - 1));
    const Y = (v) => Math.round(base - ((v - lo) / (hiV - lo || 1)) * (base - top));
    spec.y = { min: lo, max: hiV, gridlines: [lo < 0 && hiV > 0 ? 0 : lo] };
    const g = spec.y.gridlines[0];
    S.push(`<line x1="${left}" y1="${Y(g)}" x2="${right}" y2="${Y(g)}" stroke="${c.rule}" stroke-width="2"${g === lo ? "" : ' stroke-dasharray="6 8"'}/>`);
    for (const v of [lo, g, hiV].filter((v, i, z) => z.indexOf(v) === i)) p("", `left:0;top:${Y(v) - 16}px;width:${left - 16}px;text-align:right;color:${c.muted}`, fmtValue(v, spec));
    const every = Math.max(1, Math.ceil(cats.length / 7));
    cats.forEach((k, i) => { if (i % every === 0 || i === cats.length - 1) p("", `left:${X(i) - 70}px;top:${base + 12}px;width:140px;text-align:center;color:${c.muted}`, k); });
    series.forEach((s, si) => {
      const stroke = col(spec.series[si].color);
      S.push(`<polyline fill="none" stroke="${stroke}" stroke-width="${si === 0 ? 6 : 5}" stroke-linejoin="round" points="${s.values.map((v, i) => `${X(i)},${Y(v)}`).join(" ")}"/>`);
      const last = s.values.length - 1;
      S.push(`<circle cx="${X(last)}" cy="${Y(s.values[last])}" r="9" fill="${stroke}"/>`);
      p("", `left:${X(last) + 20}px;top:${Y(s.values[last]) - 16}px;color:${stroke};font-weight:700`, series.length > 1 ? `${s.name} ${fmtValue(s.values[last], spec)}` : fmtValue(s.values[last], spec));
    });
    spec.labels = [cats.length - 1];
  } else throw new Error("type must be bar, column or line.");

  const aria = esc(a.description || `${series.map((s) => s.name).join(" and ")} by ${cats.join(", ")}`);
  const html = `<div class="chart" style="position:relative;flex:none;width:${W}px;height:${H}px" data-chart='${JSON.stringify(spec).replace(/'/g, "&#39;")}'>
<svg width="${W}" height="${H}" viewBox="0 0 ${W} ${H}" style="position:absolute;left:0;top:0" aria-label="${aria}">
${S.join("\n")}
</svg>
${P.join("\n")}
</div>`;
  return { html, spec };
}
