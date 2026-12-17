import io
import zipfile
import pdfplumber
from docx import Document
from docx.table import Table
from .config import MAX_FILE_BYTES


class ParseError(ValueError):
    pass


def _pdf(data: bytes) -> tuple[str, int]:
    if not data[:1024].lstrip().startswith(b"%PDF"):
        raise ParseError("This file is not a valid PDF (it may be corrupt or renamed).")
    try:
        with pdfplumber.open(io.BytesIO(data)) as pdf:
            if len(pdf.pages) > 15:
                raise ParseError("This PDF has more than 15 pages. Please upload a resume-length document.")
            text = "\n".join((p.extract_text() or "") for p in pdf.pages)
            pages = len(pdf.pages)
    except ParseError:
        raise
    except Exception as e:
        if "Password" in type(e).__name__ or "Password" in repr(e):
            raise ParseError("This PDF is password-protected. Remove the password and try again.")
        raise ParseError("This PDF could not be read. It appears to be corrupt.")
    if pages == 0:
        raise ParseError("This PDF has no pages.")
    if len("".join(text.split())) < 50:
        raise ParseError("No selectable text found. This looks like a scanned or image-only PDF; export a text-based PDF or DOCX.")
    return text, pages


def _docx(data: bytes) -> tuple[str, int]:
    try:
        with zipfile.ZipFile(io.BytesIO(data)) as z:
            if sum(i.file_size for i in z.infolist()) > 50 * 1024 * 1024:
                raise ParseError("This DOCX expands to an unreasonable size and was rejected.")
        doc = Document(io.BytesIO(data))
        lines: list[str] = []
        for s in doc.sections:
            lines += [p.text for p in s.header.paragraphs]
        for block in doc.iter_inner_content():
            if isinstance(block, Table):
                for row in block.rows:
                    lines.append(" | ".join(c.text for c in row.cells))
            else:
                lines.append(block.text)
        text = "\n".join(l for l in lines if l.strip())
    except ParseError:
        raise
    except Exception:
        raise ParseError("This DOCX could not be read. It appears to be corrupt.")
    if len("".join(text.split())) < 50:
        raise ParseError("Almost no text was found in this DOCX. It may be empty or contain only images.")
    return text, 1


def parse_resume(filename: str, data: bytes) -> dict:
    if not data:
        raise ParseError("The file is empty.")
    if len(data) > MAX_FILE_BYTES:
        raise ParseError("File is larger than the 5 MB limit.")
    ext = filename.lower().rsplit(".", 1)[-1]
    if ext == "pdf":
        text, pages = _pdf(data)
    elif ext == "docx":
        text, pages = _docx(data)
    else:
        raise ParseError("Only PDF and DOCX files are supported.")
    return {"filename": filename, "text": text[:60000], "pages": pages, "words": len(text.split())}
