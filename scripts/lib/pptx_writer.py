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
from collections import Counter
from copy import deepcopy
from pptx.enum.shapes import PP_PLACEHOLDER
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
    sh.name = "Background" if it.get("background") else "Dot" if kind == MSO_SHAPE.OVAL else "Panel"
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


def text_column(it, tight):
    """The room a one-line text has in its own element, from where the words start (a number may sit before them)."""
    left, right = it["x"], it["x"] + it["w"]
    if it["align"] == "center":
        mid = (tight["x"] + tight["r"]) / 2
        half = min(mid - left, right - mid)
        x, w = mid - half, half * 2
    elif it["align"] == "right":
        x, w = left, tight["r"] - left
    else:
        x, w = tight["x"], right - tight["x"]
    return (x, w) if w >= (tight["r"] - tight["x"]) * 1.12 else None  # a substitute font may run wider


def text_box_geometry(it):
    lh = it["lineHeight"]
    while it.get("text") and len(it["runs"]) > 1 and it["runs"][0]["text"] == "\n":  # a line break before the words: start at the words
        it["runs"].pop(0)
        it.update(valign="top", y=it["text"]["y"] - max(0, lh - it["runs"][0].get("size", lh) * 1.17) / 2, h=it["text"]["b"] - it["text"]["y"])
    x, y, w, h = it["x"], it["y"], it["w"], it["h"]
    tight = it.get("text")
    single = it.get("lines", 1) <= 1 and not it.get("rot")
    # A little slack so PowerPoint's text measure doesn't wrap a line the browser kept whole.
    slack = max(8, w * 0.3) if single else max(4, w * 0.012)
    column = text_column(it, tight) if single and tight and not it.get("nowrap") else None
    if column:
        single = False  # one line in a wider column: take the column, so longer words wrap there and not over the neighbour
        x, w = column
    elif single and tight:  # one line with no spare room: size the box to the text, no wrapping
        w = tight["r"] - tight["x"] + slack
        x = tight["x"] - slack / 2 if it["align"] == "center" else tight["r"] - w if it["align"] == "right" else tight["x"]
    elif not it.get("rot"):
        if tight and it["align"] not in ("center", "right") and tight["x"] - x > 8:  # its words start further in: a number sits before them
            x, w = tight["x"], x + w - tight["x"]
        x -= slack / 2 if it["align"] == "center" else slack if it["align"] == "right" else 0
        w += slack
    first = next((r for r in it["runs"] if r["text"] != "\n" and r["text"].strip()), None)
    if first and it.get("valign", "top") == "top":
        if tight and not it.get("rot"):
            top = tight["y"] - max(0, lh - first["size"] * 1.17) / 2
            if top - y > lh * 0.8:  # its words start lower down: a letter or an icon sits above them in the same box
                y, h = top, y + h - top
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


def live_page_number(slide, n):
    """Turns the slide's own number in its footer into PowerPoint's slide-number field, so it stays right when slides move."""
    for sh in slide.shapes:
        if sh.has_text_frame and not sh.is_placeholder and sh.top > 6858000 * 0.85 and sh.text_frame.text.strip() == str(n):
            run = sh._element.find(f".//{qn('a:r')}")
            run.tag = qn("a:fld")
            run.set("id", "{B6F15528-21DE-4FAA-801E-634DDDAF4B2B}")
            run.set("type", "slidenum")
            # an agent that types a number over the field drops its formatting: the box itself keeps the size and colour
            style = sh._element.txBody.find(qn("a:lstStyle"))
            if style is None:
                style = etree.Element(qn("a:lstStyle"))
                sh._element.txBody.find(qn("a:bodyPr")).addnext(style)
            own = run.find(qn("a:rPr"))
            default = etree.SubElement(etree.SubElement(style, qn("a:lvl1pPr")), qn("a:defRPr"))
            default.set("sz", own.get("sz"))
            for tag in ("a:solidFill", "a:latin"):
                if own.find(qn(tag)) is not None:
                    default.append(deepcopy(own.find(qn(tag))))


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


def value_label(point, spec, size, color, bold, position):
    """A label that shows the bar's own value, so it follows when someone changes the chart's data."""
    nf = spec.get("numberFormat", "")
    quote = lambda t: f'"{t}"' if t else ""
    before, after = quote(spec.get("prefix", "")), quote(("%" if "%" in nf else "") + spec.get("suffix", ""))
    if "," in nf and "0.0" not in nf:  # the comma is written out: #,##0 turns into 41.280 on a PC set to another region, beside text that says 41,280
        code = f'[>=1000000]{before}0","000","000{after};[>=1000]{before}0","000{after};{before}0{after}'
    else:
        code = before + ("#,##0.0" if "," in nf else "0.0" if "0.0" in nf else "General") + after
    dl = point.data_label
    dl.font.size, dl.font.bold = Pt(size), bold
    dl.font.color.rgb = rgb(color)
    dl.position = position
    el = dl._dLbl
    num = etree.Element(qn("c:numFmt"))
    num.set("formatCode", code)
    num.set("sourceLinked", "0")
    el.find(qn("c:idx")).addnext(num)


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
                    value_label(pt, spec, spec.get("labelSize", 28) / 2, accent if i in hi else ink, i in hi, XL_LABEL_POSITION.OUTSIDE_END)
    gf.name = "Chart: " + (it.get("alt", "")[:60] or kind)
    if it.get("alt"):
        gf._element.nvGraphicFramePr.cNvPr.set("descr", it["alt"])
    return gf


# ---------- theme ----------

PML = "http://schemas.openxmlformats.org/presentationml/2006/main"
W, H = 1920, 1080


def add_motion(slide, moves, text_ids=()):
    """Writes the slide's motion as native PowerPoint animation.

    moves: (shape id, kind, spec) with kind "in", "out", "move" or "loop", as extract.js sampled them from the CSS.
    Click n plays every effect of step n; step 0 plays by itself when the slide opens. Effects of a step keep the
    stagger the CSS gives them. Loops repeat until the slide ends.
    """
    if not moves:
        return
    ids = iter(range(3, 1000000))
    GROUP = {"in": 0, "out": 1, "move": 2, "loop": 3}
    ms = lambda v: str(max(1, int(round(v))))

    def eased(spec):
        ease = spec.get("ease", "linear")
        if ease == "linear":
            return ""
        return ' accel="50000" decel="50000"' if ease == "ease-in-out" else ' accel="100000"' if ease == "ease-in" else ' decel="100000"'

    def behave(spid, dur, attrs=(), extra="", hold=True, start=0):
        names = "".join(f"<p:attrName>{a}</p:attrName>" for a in attrs)
        return (f'<p:cBhvr{" additive=" + chr(34) + "base" + chr(34) if attrs and attrs[0] in ("ppt_x", "ppt_y") and len(attrs) == 1 else ""}><p:cTn id="{next(ids)}" dur="{ms(dur)}"{" fill=" + chr(34) + "hold" + chr(34) if hold else ""}{extra}{f'><p:stCondLst><p:cond delay="{int(round(start))}"/></p:stCondLst></p:cTn>' if start else "/>"}'
                f'<p:tgtEl><p:spTgt spid="{spid}"/></p:tgtEl>{f"<p:attrNameLst>{names}</p:attrNameLst>" if names else ""}</p:cBhvr>')

    def visible(spid, value, delay=0):
        return (f'<p:set><p:cBhvr><p:cTn id="{next(ids)}" dur="1" fill="hold"><p:stCondLst><p:cond delay="{delay}"/></p:stCondLst></p:cTn>'
                f'<p:tgtEl><p:spTgt spid="{spid}"/></p:tgtEl><p:attrNameLst><p:attrName>style.visibility</p:attrName></p:attrNameLst></p:cBhvr>'
                f'<p:to><p:strVal val="{value}"/></p:to></p:set>')

    def slide_prop(spid, spec, attr, away, leaving):
        a, b = (f"#{attr}", away) if leaving else (away, f"#{attr}")
        return (f'<p:anim calcmode="lin" valueType="num">{behave(spid, spec["dur"], [attr], eased(spec))}<p:tavLst>'
                f'<p:tav tm="0"><p:val><p:strVal val="{a}"/></p:val></p:tav><p:tav tm="100000"><p:val><p:strVal val="{b}"/></p:val></p:tav></p:tavLst></p:anim>')

    def enter_or_leave(spid, spec, leaving):
        """(preset id, preset subtype, behaviours) for an entrance or an exit."""
        st, way, dur = spec["state"], "out" if leaving else "in", spec["dur"]
        fx, preset, sub = [], 10, 0
        clip = st.get("clip")
        if clip and max(clip) >= 99:
            side = clip.index(max(clip))  # the side the clip closes from: top, right, bottom, left
            # an entrance clipped from the right opens from the left; an exit clipped from the right starts to go at the right
            name, sub = {0: ("down", 4), 1: ("left", 8), 2: ("up", 1), 3: ("right", 2)}[(side + 2) % 4 if leaving else side]
            fx.append(f'<p:animEffect transition="{way}" filter="wipe({name})">{behave(spid, dur, hold=False)}</p:animEffect>')
            preset = 22
        elif st.get("o", 1) < 0.99 or (abs(st["dx"]) < 24 and abs(st["dy"]) < 24 and st["s"] > 0.98):
            fx.append(f'<p:animEffect transition="{way}" filter="fade">{behave(spid, dur, hold=False)}</p:animEffect>')
        for key, attr, size in (("dx", "ppt_x", W), ("dy", "ppt_y", H)):
            if abs(st[key]) >= 24:  # a nudge of a few pixels reads as a fade
                fx.append(slide_prop(spid, spec, attr, f"#{attr}{st[key] / size:+.4f}", leaving))
                preset, sub = 42 if key == "dy" else 2, 0 if key == "dy" else 8 if st["dx"] < 0 else 2
        if abs(st["s"] - 1) > 0.02:
            for attr in ("ppt_w", "ppt_h"):
                fx.append(slide_prop(spid, spec, attr, f"#{attr}*{max(0, st['s']):.3f}", leaving))
            preset, sub = 23, 16 if not leaving else 32
        body = "".join(fx)
        return preset, sub, (body + visible(spid, "hidden", max(0, int(dur) - 1))) if leaving else (visible(spid, "visible") + body)

    def path_of(points):
        pts = [(x / W, y / H) for x, y in points]
        kept = [pts[0]]
        for i in range(1, len(pts) - 1):  # drop points on a straight run
            (ax, ay), (bx, by), (cx, cy) = kept[-1], pts[i], pts[i + 1]
            if abs((bx - ax) * (cy - ay) - (by - ay) * (cx - ax)) > 1e-7 or (bx - ax) * (cx - bx) + (by - ay) * (cy - by) < 0:
                kept.append(pts[i])
        kept.append(pts[-1])
        return "M " + " L ".join(f"{x:.5f} {y:.5f}" for x, y in kept) + " E", "A" * len(kept)

    def runs(points):
        """A flow that restarts out of sight jumps back once a period: (start, share of the period, points) per unbroken run."""
        n = len(points) - 1
        gap = [max(abs(b[0] - a[0]), abs(b[1] - a[1])) for a, b in zip(points, points[1:])]
        usual = sorted(gap)[n // 2]
        cuts = [k for k in range(n) if gap[k] > 4 * usual + 1]
        if not cuts:
            return [(0, 1, points)]
        k, lerp = cuts[0], lambda p, q, f: [p[0] + (p[0] - q[0]) * f, p[1] + (p[1] - q[1]) * f]
        # the jump falls between two samples: carry both runs to its middle so together they fill the period
        first = points[: k + 1] + ([lerp(points[k], points[k - 1], 0.5)] if k else [])
        rest = ([lerp(points[k + 1], points[k + 2], 0.5)] if k + 2 <= n else []) + points[k + 1:]
        cut = (k + 0.5) / n
        out = [(0, cut, first)] if len(first) > 1 else []
        if len(rest) > 1:
            out.append((cut if out else 0, 1 - cut if out else 1, rest))
        return out

    def travel(spid, dur, points, extra="", start=0, hold=True):
        path, types = path_of(points)
        return (f'<p:animMotion origin="layout" path="{path}" pathEditMode="relative" rAng="0" ptsTypes="{types}">'
                f'{behave(spid, dur, ["ppt_x", "ppt_y"], extra, hold, start)}</p:animMotion>')

    def effect(spid, kind, spec, delay, first):
        outer = next(ids)
        node, repeat = "clickEffect" if first else "withEffect", ""
        if kind in ("in", "out"):
            preset, sub, body = enter_or_leave(spid, spec, kind == "out")
            cls = "entr" if kind == "in" else "exit"
        elif kind == "move":  # the shape sits where the journey starts and travels to where it ends
            preset, sub, cls = 0, 0, "path"
            body = travel(spid, spec["dur"], [(0, 0), (-spec["state"]["dx"], -spec["state"]["dy"])], eased(spec))
        else:
            repeat, dur, sub, half = ' repeatCount="indefinite"', spec["dur"], 0, spec["dur"] / 2
            far = max(max(abs(x), abs(y)) for x, y in spec["path"])
            big = max(spec["scale"], key=lambda v: abs(v - 1))
            swing = eased(spec) + ' autoRev="1"' if spec.get("swing") else ""
            if abs(spec["turn"]) >= 5:
                preset, cls = 8, "emph"
                body = f'<p:animRot by="{int(spec["turn"] * 60000)}">{behave(spid, dur, ["r"])}</p:animRot>'
            elif far > 1:
                preset, cls = 0, "path"
                if swing:
                    body = travel(spid, half, spec["path"][: len(spec["path"]) // 2 + 1], swing)
                else:
                    body = "".join(travel(spid, dur * share, pts, start=dur * at, hold=False) for at, share, pts in runs(spec["path"]))
            else:  # a beat: out to its largest (or smallest) and back, then rest until the period is over
                preset, cls = 6, "emph"
                off = [k for k, v in enumerate(spec["scale"]) if abs(v - 1) > 0.004]
                beat = dur * (min(len(spec["scale"]) - 1, off[-1] + 1) - max(0, off[0] - 1)) / (len(spec["scale"]) - 1) if off else dur
                n = int(round(big * 100000))
                body = (f'<p:animScale>{behave(spid, beat / 2, ["ppt_w", "ppt_h"], chr(32) + "autoRev=" + chr(34) + "1" + chr(34))}<p:by x="{n}" y="{n}"/></p:animScale>')
                if beat < dur - 1:  # an empty step that holds the rest of the period
                    body += visible(spid, "visible", int(round(dur)) - 1)
        return (f'<p:par><p:cTn id="{outer}" presetID="{preset}" presetClass="{cls}" presetSubtype="{sub}"{repeat} fill="hold" grpId="{GROUP[kind]}" nodeType="{node}">'
                f'<p:stCondLst><p:cond delay="{int(round(delay))}"/></p:stCondLst><p:childTnLst>{body}</p:childTnLst></p:cTn></p:par>')

    steps = {}
    for spid, kind, spec in moves:
        steps.setdefault(int(spec["step"]), []).append((spid, kind, spec))
    blocks = []
    for n in sorted(steps):
        outer, inner = next(ids), next(ids)
        start = min(m[2]["at"] for m in steps[n]) if n else 0
        fx = "".join(effect(spid, kind, spec, spec["at"] - start, n > 0 and k == 0)
                     for k, (spid, kind, spec) in enumerate(sorted(steps[n], key=lambda m: m[2]["at"])))
        auto = '' if n else '<p:cond evt="onBegin" delay="0"><p:tn val="2"/></p:cond>'
        blocks.append(f'<p:par><p:cTn id="{outer}" fill="hold"><p:stCondLst><p:cond delay="indefinite"/>{auto}</p:stCondLst><p:childTnLst>'
                      f'<p:par><p:cTn id="{inner}" fill="hold"><p:stCondLst><p:cond delay="0"/></p:stCondLst><p:childTnLst>{fx}'
                      f'</p:childTnLst></p:cTn></p:par></p:childTnLst></p:cTn></p:par>')
    bld = "".join(f'<p:bldP spid="{sp}" grpId="{g}"/>' for sp, g in dict.fromkeys((spid, GROUP[kind]) for n in sorted(steps) for spid, kind, _ in steps[n]) if sp in text_ids)
    xml = (f'<p:timing xmlns:p="{PML}"><p:tnLst><p:par><p:cTn id="1" dur="indefinite" restart="never" nodeType="tmRoot"><p:childTnLst>'
           f'<p:seq concurrent="1" nextAc="seek"><p:cTn id="2" dur="indefinite" nodeType="mainSeq"><p:childTnLst>{"".join(blocks)}</p:childTnLst></p:cTn>'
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


def title_layout(prs, layout):
    """Gives the master and the Title Only layout the place and type of the deck's own usual title, so a slide added
    to the copy starts with a title like its neighbours (the stock master centres it at 44 pt)."""
    titles = []
    for slide in prs.slides:
        ph = slide.shapes.title
        run = ph._element.find(f".//{qn('a:r')}") if ph is not None else None
        rpr = run.find(qn("a:rPr")) if run is not None else None
        if rpr is not None and rpr.get("sz"):
            ppr = ph._element.find(f".//{qn('a:pPr')}")
            titles.append((ph, rpr, (ppr.get("algn") if ppr is not None else None) or "l"))
    if not titles:
        return
    key = lambda t: (t[1].get("sz"), t[2], round(t[0].left / 127000))
    common = Counter(map(key, titles)).most_common(1)[0][0]
    same = [t for t in titles if key(t) == common]
    ph, rpr, algn = same[0]
    lvl = prs.slide_master._element.find(f".//{qn('p:titleStyle')}/{qn('a:lvl1pPr')}")
    lvl.set("algn", algn)
    d = lvl.find(qn("a:defRPr"))
    d.set("sz", rpr.get("sz"))
    d.set("b", rpr.get("b") or "0")
    for tag in ("a:solidFill", "a:latin"):
        new, old = rpr.find(qn(tag)), d.find(qn(tag))
        if new is not None and old is not None:
            d.replace(old, deepcopy(new))
    mine = ph._element.find(f".//{qn('a:bodyPr')}")
    for holder in (prs.slide_master, layout):
        t = next(p for p in holder.placeholders if p.placeholder_format.type == PP_PLACEHOLDER.TITLE)
        t.left, t.top = ph.left, min(x[0].top for x in same)
        t.width, t.height = max(x[0].width for x in same), max(x[0].height for x in same)
        body = t._element.find(f".//{qn('a:bodyPr')}")
        for k in ("lIns", "tIns", "rIns", "bIns", "anchor"):
            if mine.get(k) is not None:
                body.set(k, mine.get(k))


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
        moves, text_ids = [], set()
        for it in s["items"]:
            before = {sh.shape_id for sh in slide.shapes}
            motion = it.get("motion") if it.get("role") != "title" else None
            if motion and motion.get("move"):  # drawn where its journey starts
                it["x"], it["y"] = it["x"] + motion["move"]["state"]["dx"], it["y"] + motion["move"]["state"]["dy"]
                if it.get("text"):
                    it["text"] = {**it["text"], "x": it["text"]["x"] + motion["move"]["state"]["dx"], "r": it["text"]["r"] + motion["move"]["state"]["dx"],
                                  "y": it["text"]["y"] + motion["move"]["state"]["dy"], "b": it["text"]["b"] + motion["move"]["state"]["dy"]}
            add_item(slide, it, pal, body_font)
            if motion:
                new = [sh for sh in slide.shapes if sh.shape_id not in before]
                moves += [(sh.shape_id, kind, spec) for sh in new for kind, spec in motion.items()]
                text_ids.update(sh.shape_id for sh in new if sh.has_text_frame and sh.text_frame.text.strip())
        add_motion(slide, moves, text_ids)
        live_page_number(slide, len(prs.slides))
        if s.get("notes"):
            slide.notes_slide.notes_text_frame.text = s["notes"]
    title_layout(prs, title_only)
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
        pic.name = "Background" if it.get("background") else "Picture: " + (it.get("alt", "")[:60] or "drawing")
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
