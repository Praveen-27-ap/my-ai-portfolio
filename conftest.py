import sys
from pathlib import Path

import pytest

ROOT = Path(__file__).resolve().parent.parent
sys.path.insert(0, str(ROOT))

from src.data import load_data  # noqa: E402
from src.model import train  # noqa: E402

AI_VARS = ["AI_PROVIDER", "AI_BASE_URL", "AI_MODEL", "AI_API_KEY", "GEMINI_API_KEY",
           "GEMINI_MODEL", "GEMINI_BASE_URL", "OPENAI_BASE_URL", "OPENAI_API_KEY", "OPENAI_MODEL"]


@pytest.fixture(autouse=True)
def no_ai_settings(monkeypatch):
    """Keep the developer's real keys and .env out of every test."""
    for name in AI_VARS:
        monkeypatch.delenv(name, raising=False)
    monkeypatch.setattr("dotenv.load_dotenv", lambda *a, **k: False)


@pytest.fixture(scope="session")
def df():
    return load_data()


@pytest.fixture(scope="session")
def model(df):
    return train(df)


@pytest.fixture
def car():
    return {"brand": "Maruti", "model": "Swift", "year": 2015, "km": 50_000, "fuel": "Petrol",
            "transmission": "Manual", "owner": "First", "location": "Chennai"}
