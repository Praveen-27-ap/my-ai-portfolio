import io
import pytest
from docx import Document
from reportlab.pdfgen import canvas
from app.parsing import ParseError, parse_resume
from app.redact import redact

TEXT = "Experienced Python developer with FastAPI, SQL and Docker skills building reliable services"


def make_pdf(text=None):
    b = io.BytesIO()
    c = canvas.Canvas(b)
    if text:
        c.drawString(50, 700, text)
    else:
        c.rect(50, 50, 200, 200, fill=1)
    c.save()
    return b.getvalue()


def test_pdf():
    assert "FastAPI" in parse_resume("cv.pdf", make_pdf(TEXT))["text"]


def test_docx_with_table():
    d = Document()
    d.add_paragraph(TEXT)
    d.add_table(rows=1, cols=1).cell(0, 0).text = "Kubernetes"
    b = io.BytesIO()
    d.save(b)
    assert "Kubernetes" in parse_resume("cv.docx", b.getvalue())["text"]


@pytest.mark.parametrize("name,data,msg", [
    ("a.pdf", make_pdf(), "image-only"),
    ("a.pdf", b"garbage", "not a valid PDF"),
    ("a.pdf", b"%PDF-1.4 broken", "corrupt"),
    ("a.docx", b"garbage", "corrupt"),
    ("a.txt", b"hello", "Only PDF and DOCX"),
    ("a.pdf", b"", "empty"),
    ("a.pdf", b"%PDF" + b"0" * (5 * 1024 * 1024), "5 MB"),
])
def test_rejections(name, data, msg):
    with pytest.raises(ParseError, match=msg):
        parse_resume(name, data)


@pytest.mark.parametrize("raw", ["a.b@site.co.in", "+91 98765 43210", "(415) 555-2671", "9876543210", "+1-415-555-2671"])
def test_redacts(raw):
    assert raw not in redact(f"contact {raw} now")


@pytest.mark.parametrize("raw", ["2019 - 2023", "served 12000 users", "CGPA 8.75", "2021-2025"])
def test_keeps(raw):
    assert redact(raw) == raw
