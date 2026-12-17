"""Single-column resume PDF rendering with selectable text."""
import io
from pathlib import Path
from xml.sax.saxutils import escape
from reportlab.lib.colors import HexColor
from reportlab.lib.enums import TA_CENTER, TA_LEFT
from reportlab.lib.pagesizes import A4
from reportlab.lib.styles import ParagraphStyle
from reportlab.pdfbase import pdfmetrics
from reportlab.pdfbase.ttfonts import TTFont
from reportlab.platypus import HRFlowable, Paragraph, SimpleDocTemplate

F = Path(__file__).parent / "fonts"
for fam in ("DejaVuSans", "DejaVuSerif"):
    pdfmetrics.registerFont(TTFont(fam, str(F / f"{fam}.ttf")))
    pdfmetrics.registerFont(TTFont(f"{fam}-Bold", str(F / f"{fam}-Bold.ttf")))
    pdfmetrics.registerFontFamily(fam, normal=fam, bold=f"{fam}-Bold", italic=fam, boldItalic=f"{fam}-Bold")

T = {
    "modern": dict(font="DejaVuSans", accent="#5b3fd6", size=9.5, align=TA_LEFT, margin=48),
    "classic": dict(font="DejaVuSerif", accent="#111827", size=9.5, align=TA_CENTER, margin=52),
    "compact": dict(font="DejaVuSans", accent="#1e3a8a", size=8.5, align=TA_LEFT, margin=36),
}


def render(d, template: str) -> bytes:
    t = T[template]
    f, sz = t["font"], t["size"]
    body = ParagraphStyle("b", fontName=f, fontSize=sz, leading=sz * 1.4)
    bold = ParagraphStyle("bb", parent=body, fontName=f + "-Bold", spaceBefore=4)
    bullet = ParagraphStyle("bl", parent=body, leftIndent=12, bulletIndent=2)
    head = ParagraphStyle("h", fontName=f + "-Bold", fontSize=sz + 1.5, leading=sz + 5, spaceBefore=9, textColor=HexColor(t["accent"]))
    name = ParagraphStyle("n", fontName=f + "-Bold", fontSize=sz + 11, leading=sz + 16, alignment=t["align"], textColor=HexColor(t["accent"]))
    meta = ParagraphStyle("m", parent=body, alignment=t["align"])
    story = []

    def p(text, style=body, **kw):
        if text.strip():
            story.append(Paragraph(escape(text).replace("\n", "<br/>"), style, **kw))

    def section(title):
        story.append(Paragraph(title.upper(), head))
        story.append(HRFlowable(width="100%", thickness=0.6, color=HexColor(t["accent"]), spaceBefore=1, spaceAfter=3))

    def bullets(text):
        for line in text.splitlines():
            line = line.strip().lstrip("•-* ").strip()
            if line:
                p(line, bullet, bulletText="•")

    def join(*xs, sep=" | "):
        return sep.join(x for x in xs if x.strip())

    p(d.name or "Your Name", name)
    p(d.headline, meta)
    p(join(d.email, d.phone, d.location), meta)
    p(d.links, meta)
    if d.summary.strip():
        section("Summary"); p(d.summary)
    if d.skills.strip():
        section("Skills"); p(d.skills)
    if d.experience:
        section("Experience")
        for e in d.experience:
            p(join(e.title, e.company, e.dates), bold); bullets(e.bullets)
    if d.projects:
        section("Projects")
        for x in d.projects:
            p(join(x.name, x.tech), bold); bullets(x.bullets)
    if d.education:
        section("Education")
        for e in d.education:
            p(join(e.degree, e.institution, e.dates), bold); p(e.details)
    for title, val in (("Certifications", d.certifications), ("Achievements", d.achievements)):
        if val.strip():
            section(title); bullets(val)
    if d.languages.strip():
        section("Languages"); p(d.languages)

    buf = io.BytesIO()
    m = t["margin"]
    SimpleDocTemplate(buf, pagesize=A4, leftMargin=m, rightMargin=m, topMargin=m, bottomMargin=m,
                      title=f"{d.name or 'Resume'}", author=d.name).build(story)
    return buf.getvalue()
