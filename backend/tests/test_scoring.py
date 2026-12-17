import pytest
from app.scoring import compute, contains


@pytest.mark.parametrize("text,term,expected", [
    ("I know Java well", "Java", True), ("I know JavaScript", "Java", False),
    ("C++ and C#", "C++", True), ("C++ only", "C", False), ("Postgres admin", "PostgreSQL", True),
    ("Google products", "Go", False), ("machine\nlearning", "Machine Learning", True),
])
def test_contains(text, term, expected):
    assert contains(text, term) is expected


def test_deterministic_and_adds_up():
    args = ("Skills: Python, SQL\nEducation\nExperience 2024", ["Python", "Docker"], ["AWS"], ["SQL"], ["Python", "SQL"])
    a, b = compute(*args), compute(*args)
    assert a == b
    assert abs(sum(c["points"] for c in a["categories"]) - a["score"]) <= 1
    assert a["matching_skills"] == ["Python"]
    assert a["missing_skills"] == ["Docker", "AWS"]
    assert a["additional_skills"] == ["SQL"]


def test_weights_redistribute():
    r = compute("Python", ["Python"], [], [], [])
    assert round(sum(c["weight"] for c in r["categories"])) == 100
    assert not next(c for c in r["categories"] if c["key"] == "keywords")["applicable"]


def test_hallucinated_skill_not_additional():
    assert compute("Python", ["SQL"], [], [], ["Rust"])["additional_skills"] == []
