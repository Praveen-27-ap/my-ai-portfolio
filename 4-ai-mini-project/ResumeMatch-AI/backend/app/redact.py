import re

EMAIL = re.compile(r"[A-Za-z0-9._%+\-]+\s?@\s?[A-Za-z0-9.\-]+\.[A-Za-z]{2,}")
_PHONE = re.compile(r"(?<![\w])(?:\+?\(?\d[\d\s().\-‐-―]{7,}\d)(?![\w])")
_YEARS = re.compile(r"^(?:(?:19|20)\d{2}[\s().\-‐-―]*)+$")


def _phone(m: re.Match) -> str:
    s = m.group(0)
    digits = sum(c.isdigit() for c in s)
    if digits < 10 or digits > 15 or _YEARS.match(s):
        return s
    return "[PHONE]"


def redact(text: str) -> str:
    return _PHONE.sub(_phone, EMAIL.sub("[EMAIL]", text or ""))
