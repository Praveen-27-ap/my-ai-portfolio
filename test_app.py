"""Application start-up and UI behaviour."""
import socket
import subprocess
import sys
import time
import urllib.request

from streamlit.testing.v1 import AppTest

from conftest import ROOT


def run_app() -> AppTest:
    return AppTest.from_file(str(ROOT / "app.py"), default_timeout=180).run()


def test_app_loads_and_predicts_without_ai():
    at = run_app()
    assert not at.exception
    at.button[0].click().run()
    assert not at.exception
    assert at.metric[0].label == "Estimated price"
    assert any("not configured" in i.value for i in at.info)
    assert at.chat_input[0].disabled
    assert len(at.chat_message) == 0  # no invented AI reply


def test_app_reports_incomplete_ai_settings(monkeypatch):
    monkeypatch.setenv("AI_PROVIDER", "openai_compatible")
    at = run_app()
    assert not at.exception
    assert any("AI_BASE_URL" in e.value for e in at.error)


def test_app_shows_ai_failure_and_keeps_estimate(monkeypatch):
    monkeypatch.setenv("AI_BASE_URL", "http://127.0.0.1:9/v1")
    monkeypatch.setenv("AI_MODEL", "m")
    monkeypatch.setenv("no_proxy", "127.0.0.1")
    at = run_app()
    at.button[0].click().run()
    at.chat_input[0].set_value("Should I buy it?").run()
    assert not at.exception
    assert any(e.value.startswith("No AI answer") for e in at.error)
    assert at.metric[0].label == "Estimated price"


def test_server_starts():
    with socket.socket() as s:
        s.bind(("127.0.0.1", 0))
        port = s.getsockname()[1]
    proc = subprocess.Popen(
        [sys.executable, "-m", "streamlit", "run", "app.py", "--server.headless", "true",
         "--server.address", "127.0.0.1", "--server.port", str(port), "--browser.gatherUsageStats", "false"],
        cwd=ROOT, stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
    opener = urllib.request.build_opener(urllib.request.ProxyHandler({}))
    try:
        for _ in range(60):
            try:
                assert opener.open(f"http://127.0.0.1:{port}/_stcore/health", timeout=2).read() == b"ok"
                return
            except OSError:
                time.sleep(1)
        raise AssertionError("server did not start")
    finally:
        proc.terminate()
        proc.wait(timeout=20)
