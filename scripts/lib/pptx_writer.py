"""Maintainer tooling: writes an editable .pptx from the layout that extract.js measured in the browser.

usage: python pptx_writer.py layout.json out.pptx [--renders DIR --slides-out DIR]

Built the way the /pptx skill asks for a structured deck, so an agent can adapt it with that skill:
- the Inspiration's colors and fonts are the deck theme (dk1, lt1, accent1 ... and heading/body fonts),
  and shapes and text that use them point at the theme, so a restyle is one change;
- every content slide's title is the title placeholder of a Title Only layout (outline, accessibility);
- charts are native PowerPoint charts with their data, styled like the HTML; drawings are pictures;
- text, boxes and rules are native shapes with readable names; speaker notes carry the talk track.

Slides are 13.333 x 7.5 in (16:9). A 1920 px HTML slide maps 1 px to 6350 EMU and 1 px of type to 0.5 pt.
"""
import json
import sys
from pathlib import Path

from lxml import etree
from pptx import Presentation
from pptx.chart.data import CategoryChartData
from pptx.dml.color import RGBColor
from pptx.enum.chart import XL_CHART_TYPE, XL_LABEL_POSITION, XL_MARKER_STYLE, XL_TICK_LABEL_POSITION
from pptx.enum.dml import MSO_LINE_DASH_STYLE, MSO_THEME_COLOR
from pptx.enum.shapes import MSO_SHAPE
from pptx.enum.text import MSO_ANCHOR, MSO_AUTO_SIZE, PP_ALIGN
from pptx.opc.constants import RELATIONSHIP_TYPE as RT
from pptx.oxml.ns import qn
from pptx.util import Emu, Pt

EMU = 6350  # per CSS px
ALIGN = {"left": PP_ALIGN.LEFT, "center": PP_ALIGN.CENTER, "right": PP_ALIGN.RIGHT, "justify": PP_ALIGN.JUSTIFY}
ANCHOR = {"top": MSO_ANCHOR.TOP, "middle": MSO_ANCHOR.MIDDLE, "bottom": MSO_ANCHOR.BOTTOM}
# Google Fonts the HTML templates use -> the Office font with the same metrics, so line breaks match.
FONT_MAP = {"Caladea": "Cambria", "Carlito": "Calibri", "Arimo": "Arial", "Tinos": "Times New Roman", "Cousine": "Courier New",
            "Archivo Black": "Arial Black", "Barlow Semi Condensed": "Bahnschrift", "Open Sans": "Segoe UI"}
# Faces whose lighter or heavier weights are separate font families on Windows and in Office.
WEIGHTED = {
    "Bahnschrift": {300: "Bahnschrift Light", 350: "Bahnschrift SemiLight", 600: "Bahnschrift SemiBold"},
    "Segoe UI": {300: "Segoe UI Light", 350: "Segoe UI Semilight", 600: "Segoe UI Semibold"},
    "Arial": {900: "Arial Black"},
}
THEME_SLOTS = ["dk1", "lt1", "dk2", "lt2", "accent1", "accent2", "accent3", "accent4", "accent5", "accent6"]
THEME_ENUM = {"dk1": MSO_THEME_COLOR.TEXT_1, "lt1": MSO_THEME_COLOR.BACKGROUND_1, "dk2": MSO_THEME_COLOR.TEXT_2, "lt2": MSO_THEME_COLOR.BACKGROUND_2,
              "accent1": MSO_THEME_COLOR.ACCENT_1, "accent2": MSO_THEME_COLOR.ACCENT_2, "accent3": MSO_THEME_COLOR.ACCENT_3,
              "accent4": MSO_THEME_COLOR.ACCENT_4, "accent5": MSO_THEME_COLOR.ACCENT_5, "accent6": MSO_THEME_COLOR.ACCENT_6}

# How far PowerPoint draws the first line below (+) or above (-) where the browser draws it, in font sizes,
# at line heights of 0.86, 1.0, 1.2 and 1.45 font sizes (exact spacing). Measured with PowerPoint 365 on Windows
# by rendering the same text both ways; the writer moves each text box by the opposite amount.
BASELINE_LH = (0.86, 1.0, 1.2, 1.45)
BASELINE = {
    "Cambria": (-0.14, -0.09, 0.01, 0.01), "Calibri": (-0.12, -0.09, 0.0, 0.04), "Arial": (-0.13, -0.08, 0.02, 0.03),
    "Arial Black": (-0.17, -0.14, -0.05, -0.02), "Georgia": (-0.13, -0.08, 0.02, 0.03), "Verdana": (-0.18, -0.11, -0.01, -0.02),
    "Bahnschrift": (-0.07, -0.04, 0.06, 0.09), "Segoe UI": (-0.19, -0.14, -0.04, -0.04), "Consolas": (-0.11, -0.08, 0.01, 0.04),
    "Courier New": (-0.05, -0.02, 0.03, 0.10),
}

STATE = {"theme": {}, "fonts": {}}  # theme hex -> slot; office font name -> "+mj-lt" / "+mn-lt"


def baseline_shift(font, size, lh):
    """PowerPoint's offset for this face, interpolated over line height, in px."""
    row = BASELINE.get(font) or BASELINE.get(font.split(" ")[0]) or BASELINE["Arial"]
    r = lh / size
    if r <= BASELINE_LH[0]:
        return row[0] * size
    for i in range(len(BASELINE_LH) - 1):
        a, b = BASELINE_LH[i], BASELINE_LH[i + 1]
        if a <= r <= b:
            return (row[i] + (row[i + 1] - row[i]) * (r - a) / (b - a)) * size
    return row[-1] * size


def e(v):
    return Emu(int(round(v * EMU)))


def office(font):
    return FONT_MAP.get(font, font)


def face(font, weight):
    font = office(font)
    table = WEIGHTED.get(font, {})
    for w in sorted(table):
        if weight == w or (w == 900 and weight >= 800) or (w == 300 and weight <= 300) or (w == 600 and weight in (500, 600)):
            return table[w], False
    return font, weight >= 600


def paint(color_format, c):
    """Sets a fill, line or font color to its theme slot when the hex is a theme color, else to the hex. Keeps alpha."""
    slot = STATE["theme"].get(c["hex"].upper())
    if slot:
        color_format.theme_color = THEME_ENUM[slot]
    else:
        color_format.rgb = RGBColor.from_string(c["hex"])
    if c.get("a", 1) < 0.999:
        etree.SubElement(color_format._color._xClr, qn("a:alpha")).set("val", str(int(c["a"] * 100000)))


def solid(fill, c):
    fill.solid()
    paint(fill.fore_color, c)


def gradient_fill(sh, g):
    """A CSS linear-gradient as a DrawingML gradFill. CSS 90deg runs left to right; DrawingML 0 does."""
    sh.fill.solid()  # creates the fill element we replace
    spPr = sh._element.spPr
    for old in spPr.findall(qn("a:solidFill")):
        spPr.remove(old)
    grad = etree.Element(qn("a:gradFill"))
    grad.set("rotWithShape", "1")
    lst = etree.SubElement(grad, qn("a:gsLst"))
    for st in g["stops"]:
        gs = etree.SubElement(lst, qn("a:gs"))
        gs.set("pos", str(int(max(0, min(100, st["pos"])) * 1000)))
        clr = etree.SubElement(gs, qn("a:srgbClr"))
        clr.set("val", st["hex"])
        if st.get("a", 1) < 1:
            etree.SubElement(clr, qn("a:alpha")).set("val", str(int(st["a"] * 100000)))
    lin = etree.SubElement(grad, qn("a:lin"))
    lin.set("ang", str(int(((g["angle"] - 90) % 360) * 60000)))
    lin.set("scaled", "0")
    geom = spPr.find(qn("a:prstGeom"))
    geom.addnext(grad)  # the fill goes right after the geometry, before the outline


def add_photo(slide, it):
    """A photo as its own file, cropped the way CSS object-fit: cover crops it."""
    pic = slide.shapes.add_picture(it["file"], e(it["x"]), e(it["y"]), e(it["w"]), e(it["h"]))
    nat = it.get("nat")
    if nat and it.get("fit") == "cover":
        scale = max(it["w"] / nat["w"], it["h"] / nat["h"])
        vw, vh = it["w"] / scale, it["h"] / scale
        pic.crop_left = pic.crop_right = max(0.0, (nat["w"] - vw) / 2 / nat["w"])
        pic.crop_top = pic.crop_bottom = max(0.0, (nat["h"] - vh) / 2 / nat["h"])
    return pic


def add_rect(slide, it):
    radius = it.get("radius") or 0
    kind = MSO_SHAPE.OVAL if radius == "50%" else MSO_SHAPE.ROUNDED_RECTANGLE if radius else MSO_SHAPE.RECTANGLE
    sh = slide.shapes.add_shape(kind, e(it["x"]), e(it["y"]), e(it["w"]), e(it["h"]))
    if kind == MSO_SHAPE.ROUNDED_RECTANGLE:
        sh.adjustments[0] = min(0.5, float(radius) / max(1.0, min(it["w"], it["h"])))
    if it.get("gradient"):
        gradient_fill(sh, it["gradient"])
    elif it.get("fill"):
        solid(sh.fill, it["fill"])
    else:
        sh.fill.background()
    if it.get("outline"):
        sh.line.width = Pt(it["outline"]["w"] * 0.75)
        paint(sh.line.color, it["outline"]["c"])
    else:
        sh.line.fill.background()
    sh.shadow.inherit = False
    sh.name = "Dot" if kind == MSO_SHAPE.OVAL else "Panel"
    return sh


def add_line(slide, it):
    sh = slide.shapes.add_shape(MSO_SHAPE.RECTANGLE, e(it["x"]), e(it["y"]), e(max(it["w"], 0.5)), e(max(it["h"], 0.5)))
    solid(sh.fill, it["c"])
    sh.line.fill.background()
    sh.shadow.inherit = False
    sh.name = "Rule"


def style_run(run, r):
    f = run.font
    name, bold = face(r["font"], r["weight"])
    f.name = STATE["fonts"].get(name, name)
    f.size = Pt(round(r["size"] * 0.5 * 2) / 2)
    f.bold = bold
    f.italic = r["italic"]
    f.underline = r["underline"]
    paint(f.color, r["color"])
    rpr = run._r.get_or_add_rPr()
    if r.get("spacing"):
        rpr.set("spc", str(int(round(r["spacing"] * 0.5 * 100))))
    if r.get("caps"):
        rpr.set("cap", "small")
    if not f.name.startswith("+"):
        for tag in ("a:ea", "a:cs"):  # same face for every script
            el = rpr.find(qn(tag))
            if el is None:
                el = etree.SubElement(rpr, qn(tag))
            el.set("typeface", f.name)


def fill_text(tf, it):
    lh = it["lineHeight"]
    tf.margin_left = tf.margin_right = tf.margin_top = tf.margin_bottom = 0
    tf.vertical_anchor = ANCHOR.get(it.get("valign"), MSO_ANCHOR.TOP)
    paragraphs = [[]]
    for r in it["runs"]:
        if r["text"] == "\n":
            paragraphs.append([])
        else:
            paragraphs[-1].append(r)
    for i, prun in enumerate(paragraphs):
        p = tf.paragraphs[0] if i == 0 else tf.add_paragraph()
        p.alignment = ALIGN.get(it["align"], PP_ALIGN.LEFT)
        p.line_spacing = Pt(lh * 0.5)
        p.space_before = p.space_after = Pt(0)
        for r in prun:
            if r["text"]:
                run = p.add_run()
                run.text = r["text"]
                style_run(run, r)


def text_box_geometry(it):
    lh = it["lineHeight"]
    x, y, w, h = it["x"], it["y"], it["w"], it["h"]
    tight = it.get("text")
    single = it.get("lines", 1) <= 1 and not it.get("rot")
    # A little slack so PowerPoint's text measure doesn't wrap a line the browser kept whole.
    slack = max(8, w * 0.04) if single else max(4, w * 0.012)
    if single and tight:  # one line: size the box to the text, no wrapping
        w = tight["r"] - tight["x"] + slack
        x = tight["x"] - slack / 2 if it["align"] == "center" else tight["r"] - w if it["align"] == "right" else tight["x"]
    elif not it.get("rot"):
        x -= slack / 2 if it["align"] == "center" else slack if it["align"] == "right" else 0
        w += slack
    first = next((r for r in it["runs"] if r["text"] != "\n" and r["text"].strip()), None)
    if first and it.get("valign", "top") == "top":
        y -= baseline_shift(face(first["font"], first["weight"])[0], first["size"], lh)
    return x, y, w, max(h, lh), single


def add_text(slide, it):
    x, y, w, h, single = text_box_geometry(it)
    tb = slide.shapes.add_textbox(e(x), e(y), e(w), e(h))
    tf = tb.text_frame
    tf.word_wrap = not single
    tf.auto_size = MSO_AUTO_SIZE.NONE
    fill_text(tf, it)
    if it.get("rot"):
        tb.rotation = it["rot"]
    tb.name = "Text: " + "".join(r["text"] for r in it["runs"] if r["text"] != "\n")[:40]
    return tb


def set_title(slide, it):
    x, y, w, h, single = text_box_geometry(it)
    if single and it["align"] not in ("center", "right"):
        w = max(w, it["w"])  # the title's whole column, so a wider substitute font or a longer title still fits one line
    ph = slide.shapes.title
    ph.left, ph.top, ph.width, ph.height = e(x), e(y), e(w), e(h)
    tf = ph.text_frame
    tf.word_wrap = True
    tf.auto_size = MSO_AUTO_SIZE.NONE
    fill_text(tf, it)
    ph.name = "Title"
    # keep the title where it sits in the page's stacking order: above what came before it, below what comes after
    tree = ph._element.getparent()
    tree.remove(ph._element)
    tree.append(ph._element)


# ---------- native charts ----------

def rgb(hexv):
    return RGBColor.from_string(hexv.lstrip("#").upper())


def label(point, text, size, color, bold=False, position=None):
    dl = point.data_label
    tf = dl.text_frame
    tf.text = text
    f = tf.paragraphs[0].runs[0].font
    f.size, f.bold = Pt(size), bold
    f.color.rgb = rgb(color)
    if position is not None:
        dl.position = position


def fmt(v, spec):
    nf = spec.get("numberFormat", "")
    s = f"{v:,.1f}" if ("0.0" in nf and "," in nf) else f"{v:.1f}" if "0.0" in nf else f"{v:,.0f}" if "," in nf else f"{v:g}"
    return spec.get("prefix", "") + s.replace("-", "−") + ("%" if "%" in nf else "") + spec.get("suffix", "")


def quiet_axes(chart, pal, spec, show_values=True):
    cat, val = chart.category_axis, chart.value_axis
    cat.has_major_gridlines = False
    cat.format.line.color.rgb = rgb(pal["rule"])
    cat.tick_labels.font.size = Pt(12)
    cat.tick_label_position = XL_TICK_LABEL_POSITION.LOW  # at the bottom even when values go below zero
    y = spec.get("y", {})
    val.has_major_gridlines = bool(y.get("gridlines"))
    if val.has_major_gridlines:
        val.major_gridlines.format.line.color.rgb = rgb(pal["rule"])
        val.major_gridlines.format.line.dash_style = MSO_LINE_DASH_STYLE.DASH
    val.format.line.fill.background()
    val.visible = show_values
    if "min" in y:
        val.minimum_scale = y["min"]
    if "max" in y:
        val.maximum_scale = y["max"]
    if y.get("gridlines"):
        g = y["gridlines"]
        val.major_unit = (g[0] - y.get("min", 0)) if len(g) == 1 else g[1] - g[0]
    if spec.get("numberFormat") or spec.get("suffix") or spec.get("prefix"):
        nf = (spec.get("numberFormat") or "0").replace("0.0", "0")
        if spec.get("suffix") and "%" not in nf:
            nf = nf + '"' + spec["suffix"] + '"'
        if spec.get("prefix"):
            nf = '"' + spec["prefix"] + '"' + nf
        val.tick_labels.number_format = nf
        val.tick_labels.number_format_is_linked = False


def add_chart(slide, it, pal, body_font):
    spec = it["spec"]
    kind = spec.get("type")
    x, y, w, h = e(it["x"]), e(it["y"]), e(it["w"]), e(it["h"])
    accent, ink, data, muted = pal["accent"], pal["ink"], pal["data"], pal["muted"]
    color_of = lambda name: pal.get(name, name or data)
    cd = CategoryChartData()
    cd.categories = spec["categories"]
    if kind == "line":
        for s in spec["series"]:
            cd.add_series(s["name"], s["values"])
        gf = slide.shapes.add_chart(XL_CHART_TYPE.LINE_MARKERS, x, y, w, h, cd)
    elif kind == "waterfall":
        vals, totals = spec["values"], set(spec.get("totals", []))
        base, shown, run = [], [], 0.0
        for i, v in enumerate(vals):
            if i in totals:
                base.append(0); shown.append(v); run = v
            elif v < 0:
                base.append(run + v); shown.append(-v); run += v
            else:
                base.append(run); shown.append(v); run += v
        cd.add_series("Base", base)
        cd.add_series(spec.get("name", "Change"), shown)
        cd.add_series("Labels", [0] * len(vals))  # zero-height carrier: its labels sit just above each bar
        gf = slide.shapes.add_chart(XL_CHART_TYPE.COLUMN_STACKED, x, y, w, h, cd)
    elif kind in ("bar", "column"):
        for s in spec["series"]:
            cd.add_series(s["name"], s["values"])
        gf = slide.shapes.add_chart(XL_CHART_TYPE.BAR_CLUSTERED if kind == "bar" else XL_CHART_TYPE.COLUMN_CLUSTERED, x, y, w, h, cd)
    else:
        return None
    chart = gf.chart
    chart.font.name = body_font
    chart.font.size = Pt(12)
    chart.font.color.rgb = rgb(muted)
    chart.has_title = False
    # lines are named at their ends instead of in a legend
    chart.has_legend = kind not in ("waterfall", "line") and len(spec.get("series", [])) > 1
    if chart.has_legend:
        chart.legend.include_in_layout = False

    if kind == "line":
        quiet_axes(chart, pal, spec)
        hl = spec.get("highlight", {})
        n = len(spec["categories"])
        for si, s in enumerate(chart.series):
            col = color_of(spec["series"][si].get("color", "data"))
            s.smooth = False
            s.format.line.color.rgb = rgb(col)
            s.format.line.width = Pt(2.5)
            s.marker.style = XL_MARKER_STYLE.NONE
            for i in range(n):
                pt = s.points[i]
                hot = "from" in hl and i > hl["from"]
                if hot:
                    pt.format.line.color.rgb = rgb(color_of(hl.get("color", "accent")))
                    pt.format.line.width = Pt(3)
                if i in spec.get("labels", []):
                    mc = color_of(hl.get("color", "accent")) if hot else col
                    pt.marker.style = XL_MARKER_STYLE.CIRCLE
                    pt.marker.size = 9
                    pt.marker.format.fill.solid()
                    pt.marker.format.fill.fore_color.rgb = rgb(mc)
                    pt.marker.format.line.fill.background()
                    last = i == n - 1
                    label(pt, fmt(spec["series"][si]["values"][i], spec), 16 if last else 14, mc if last else ink, last,
                          XL_LABEL_POSITION.BELOW if hot else XL_LABEL_POSITION.ABOVE)
            if len(spec["series"]) > 1 and (n - 1) not in spec.get("labels", []):
                label(s.points[n - 1], spec["series"][si]["name"], 14, col, True, XL_LABEL_POSITION.RIGHT)
    elif kind == "waterfall":
        quiet_axes(chart, pal, spec, show_values=False)
        chart.plots[0].gap_width = 50
        chart.plots[0].overlap = 100
        hi = set(spec.get("highlight", []))
        base, bars, carrier = chart.series
        base.format.fill.background()
        base.format.line.fill.background()
        carrier.format.fill.background()
        carrier.format.line.fill.background()
        for i, v in enumerate(vals):
            pt = bars.points[i]
            col = accent if i in hi else ink if i in totals else data
            pt.format.fill.solid()
            pt.format.fill.fore_color.rgb = rgb(col)
            pt.format.line.fill.background()
            t = fmt(v, spec)
            if i in totals and "%" not in t and spec.get("totalSuffix"):
                t += spec["totalSuffix"]
            if i not in totals and v > 0:
                t = "+" + t
            label(carrier.points[i], t, 16 if i in hi else 14, accent if i in hi else ink, i in hi or i == len(vals) - 1,
                  XL_LABEL_POSITION.INSIDE_BASE)
    else:
        quiet_axes(chart, pal, spec, show_values=False)
        chart.value_axis.minimum_scale = spec.get("y", {}).get("min", 0)  # bars start at zero, or they lie about size
        # room past the longest bar for its value: PowerPoint pulls a label back over the bar when the axis ends there
        top = max((v for s in spec["series"] for v in s["values"]), default=0)
        if top > 0 and spec.get("valueLabels", True):
            size = spec.get("labelSize", 28)
            need = max(len(fmt(v, spec)) for s in spec["series"] for v in s["values"] if v > top * 0.8) * size * 0.65 + size * 0.5 if kind == "bar" else size * 1.6
            room = need / (it["w"] * 0.75 if kind == "bar" else it["h"] * 0.85)
            chart.value_axis.maximum_scale = max(spec.get("y", {}).get("max", 0), top / max(0.4, 1 - room))
        chart.category_axis.tick_labels.font.size = Pt(spec.get("axisSize", 28) / 2)
        chart.category_axis.tick_labels.font.color.rgb = rgb(ink)
        chart.plots[0].gap_width = spec.get("gap", 60)
        if kind == "bar":
            chart.category_axis.reverse_order = True
        hi = set(spec.get("highlight", []))
        for si, s in enumerate(chart.series):
            col = color_of(spec["series"][si].get("color", "data"))
            for i, v in enumerate(spec["series"][si]["values"]):
                pt = s.points[i]
                pt.format.fill.solid()
                pt.format.fill.fore_color.rgb = rgb(accent if i in hi else col)
                pt.format.line.fill.background()
                if spec.get("valueLabels", True):
                    label(pt, fmt(v, spec), spec.get("labelSize", 28) / 2, accent if i in hi else ink, i in hi, XL_LABEL_POSITION.OUTSIDE_END)
    gf.name = "Chart: " + (it.get("alt", "")[:60] or kind)
    if it.get("alt"):
        gf._element.nvGraphicFramePr.cNvPr.set("descr", it["alt"])
    return gf


# ---------- theme ----------

def add_builds(slide, steps, text_ids=()):
    """Click n reveals every shape of build step n with a fade (PowerPoint entrance effect 'Fade')."""
    if not steps:
        return
    ids = iter(range(3, 100000))
    P = "http://schemas.openxmlformats.org/presentationml/2006/main"

    def effect(spid, first):
        a, b, c = next(ids), next(ids), next(ids)
        kind = "clickEffect" if first else "withEffect"
        return (f'<p:par><p:cTn id="{a}" presetID="10" presetClass="entr" presetSubtype="0" fill="hold" grpId="0" nodeType="{kind}">'
                f'<p:stCondLst><p:cond delay="0"/></p:stCondLst><p:childTnLst>'
                f'<p:set><p:cBhvr><p:cTn id="{b}" dur="1" fill="hold"><p:stCondLst><p:cond delay="0"/></p:stCondLst></p:cTn>'
                f'<p:tgtEl><p:spTgt spid="{spid}"/></p:tgtEl><p:attrNameLst><p:attrName>style.visibility</p:attrName></p:attrNameLst></p:cBhvr>'
                f'<p:to><p:strVal val="visible"/></p:to></p:set>'
                f'<p:animEffect transition="in" filter="fade"><p:cBhvr><p:cTn id="{c}" dur="500"/>'
                f'<p:tgtEl><p:spTgt spid="{spid}"/></p:tgtEl></p:cBhvr></p:animEffect>'
                f'</p:childTnLst></p:cTn></p:par>')

    clicks = []
    for n in sorted(steps):
        outer, inner = next(ids), next(ids)
        fx = "".join(effect(sp, k == 0) for k, sp in enumerate(steps[n]))
        clicks.append(f'<p:par><p:cTn id="{outer}" fill="hold"><p:stCondLst><p:cond delay="indefinite"/></p:stCondLst><p:childTnLst>'
                      f'<p:par><p:cTn id="{inner}" fill="hold"><p:stCondLst><p:cond delay="0"/></p:stCondLst><p:childTnLst>{fx}'
                      f'</p:childTnLst></p:cTn></p:par></p:childTnLst></p:cTn></p:par>')
    bld = "".join(f'<p:bldP spid="{sp}" grpId="0"/>' for n in sorted(steps) for sp in steps[n] if sp in text_ids)
    xml = (f'<p:timing xmlns:p="{P}"><p:tnLst><p:par><p:cTn id="1" dur="indefinite" restart="never" nodeType="tmRoot"><p:childTnLst>'
           f'<p:seq concurrent="1" nextAc="seek"><p:cTn id="2" dur="indefinite" nodeType="mainSeq"><p:childTnLst>{"".join(clicks)}</p:childTnLst></p:cTn>'
           f'<p:prevCondLst><p:cond evt="onPrev" delay="0"><p:tgtEl><p:sldTgt/></p:tgtEl></p:cond></p:prevCondLst>'
           f'<p:nextCondLst><p:cond evt="onNext" delay="0"><p:tgtEl><p:sldTgt/></p:tgtEl></p:cond></p:nextCondLst></p:seq>'
           f'</p:childTnLst></p:cTn></p:par></p:tnLst>{f"<p:bldLst>{bld}</p:bldLst>" if bld else ""}</p:timing>')
    sld = slide._element
    ext = sld.find(qn("p:extLst"))
    node = etree.fromstring(xml)
    if ext is not None:
        ext.addprevious(node)
    else:
        sld.append(node)


def apply_theme(prs, theme):
    """Writes the Inspiration's colors and heading/body fonts into the deck theme."""
    if not theme:
        return
    part = prs.slide_master.part.part_related_by(RT.THEME)
    root = etree.fromstring(part.blob)
    ns = {"a": "http://schemas.openxmlformats.org/drawingml/2006/main"}
    scheme = root.find(".//a:clrScheme", ns)
    scheme.set("name", theme.get("name", "deckspec"))
    for slot in THEME_SLOTS:
        hexv = theme.get("colors", {}).get(slot)
        if not hexv:
            continue
        el = scheme.find(f"a:{slot}", ns)
        for c in list(el):
            el.remove(c)
        etree.SubElement(el, qn("a:srgbClr")).set("val", hexv.upper())
        STATE["theme"].setdefault(hexv.upper(), slot)
    fonts = root.find(".//a:fontScheme", ns)
    fonts.set("name", theme.get("name", "deckspec"))
    for which, key in (("a:majorFont", "heading"), ("a:minorFont", "body")):
        if theme.get(key):
            name = office(theme[key])
            fonts.find(f"{which}/a:latin", ns).set("typeface", name)
            STATE["fonts"].setdefault(name, "+mj-lt" if key == "heading" else "+mn-lt")
    part._blob = etree.tostring(root, xml_declaration=True, encoding="UTF-8", standalone=True)


def write(layout_path, out, renders=None, slides_out=None):
    data = json.loads(Path(layout_path).read_text(encoding="utf-8"))
    prs = Presentation()
    prs.slide_width, prs.slide_height = Emu(12192000), Emu(6858000)
    theme = data.get("theme") or {}
    apply_theme(prs, theme)
    c = theme.get("colors", {})
    pal = {"accent": c.get("accent1", "0F766E"), "ink": c.get("dk1", "222222"), "muted": c.get("dk2", "666666"),
           "data": c.get("accent2", "AAAAAA"), "rule": c.get("accent3", "DDDDDD")}
    # a dark-ground theme keeps its ground in dk1 and its text in lt1: chart labels take the text colours
    if (theme.get("ground") or "").upper() == c.get("dk1", "").upper() and c.get("lt1"):
        pal.update(ink=c["lt1"], muted=c.get("lt2", c["lt1"]), rule=c.get("dk2", pal["rule"]))
    body_font = office(theme.get("body", "Calibri"))
    title_only, blank = prs.slide_layouts[5], prs.slide_layouts[6]
    for s in data["slides"]:
        has_title = any(it.get("role") == "title" for it in s["items"])
        slide = prs.slides.add_slide(title_only if has_title else blank)
        slide.background.fill.solid()
        paint(slide.background.fill.fore_color, s["bg"])
        steps, text_ids = {}, set()
        for it in s["items"]:
            before = {sh.shape_id for sh in slide.shapes}
            add_item(slide, it, pal, body_font)
            b = it.get("build")
            if b and it.get("role") != "title":
                new = [sh for sh in slide.shapes if sh.shape_id not in before]
                steps.setdefault(int(b), []).extend(sh.shape_id for sh in new)
                text_ids.update(sh.shape_id for sh in new if sh.has_text_frame and sh.text_frame.text.strip())
        add_builds(slide, steps, text_ids)
        if s.get("notes"):
            slide.notes_slide.notes_text_frame.text = s["notes"]
    if data.get("title"):
        prs.core_properties.title = data["title"]
    prs.core_properties.author = "deckspec"
    prs.save(out)
    _renders(data, renders, slides_out)


def add_item(slide, it, pal, body_font):
    t = it["type"]
    if t == "rect":
        add_rect(slide, it)
    elif t == "line":
        add_line(slide, it)
    elif t == "text":
        set_title(slide, it) if it.get("role") == "title" else add_text(slide, it)
    elif t == "chart":
        if add_chart(slide, it, pal, body_font) is None and it.get("file"):
            slide.shapes.add_picture(it["file"], e(it["x"]), e(it["y"]), e(it["w"]), e(it["h"]))
    elif t == "picture" and it.get("file"):
        pic = add_photo(slide, it) if it.get("src") else slide.shapes.add_picture(it["file"], e(it["x"]), e(it["y"]), e(it["w"]), e(it["h"]))
        pic.name = "Picture: " + (it.get("alt", "")[:60] or "drawing")
        if it.get("alt"):
            pic._element.nvPicPr.cNvPr.set("descr", it["alt"])


def _renders(data, renders, slides_out):
    if renders and slides_out:
        from PIL import Image
        ids = [s["id"] for s in data["slides"]]
        for sid in ids:
            Image.open(Path(renders) / f"{sid}-full.png").convert("RGB").resize((960, 540), Image.LANCZOS).save(Path(slides_out) / f"{sid}.png", optimize=True)
        # thumb.png: the four featured slides as a 2x2 contact sheet.
        featured = [f for f in (data.get("featured") or []) if f in ids] or ids[:4]
        sheet = Image.new("RGB", (1280, 720), "black")
        for k, sid in enumerate(featured[:4]):
            cell = Image.open(Path(renders) / f"{sid}-full.png").convert("RGB").resize((640, 360), Image.LANCZOS)
            sheet.paste(cell, ((k % 2) * 640, (k // 2) * 360))
        sheet.save(Path(slides_out).parent / "thumb.png", optimize=True)


if __name__ == "__main__":
    a = sys.argv[1:]
    opt = lambda k: a[a.index(k) + 1] if k in a else None
    write(a[0], a[1], opt("--renders"), opt("--slides-out"))
