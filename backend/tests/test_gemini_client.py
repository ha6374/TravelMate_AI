from types import SimpleNamespace

import pytest

import importlib

gemini_module = importlib.import_module('app.ai.gemini_client')


def create_client(monkeypatch, response=None, api_key="test-key", error=None):
    calls = []

    def generate_content(**kwargs):
        calls.append(kwargs)
        if error:
            raise error
        return response

    fake_client = SimpleNamespace(
        models=SimpleNamespace(generate_content=generate_content)
    )

    monkeypatch.setattr(
        gemini_module,
        "settings",
        SimpleNamespace(GEMINI_API_KEY=api_key),
    )
    monkeypatch.setenv("GEMINI_API_KEY", api_key)

    monkeypatch.setattr(
        gemini_module.genai,
        "Client",
        lambda api_key: fake_client,
    )

    client = gemini_module.GeminiClient()
    return client, calls


def test_gemini_client_initializes_with_api_key(monkeypatch):
    client, _ = create_client(
        monkeypatch,
        response=SimpleNamespace(text="Hello"),
    )

    assert client.client is not None
    assert client.api_key == "test-key"


def test_gemini_client_handles_missing_api_key(monkeypatch):
    client, _ = create_client(
        monkeypatch,
        api_key="",
    )

    assert client.client is None
    assert client.generate_text("Hello") is None


def test_generate_json_returns_parsed_response(monkeypatch):
    client, calls = create_client(
        monkeypatch,
        response=SimpleNamespace(text='{"city": "Jaipur"}'),
    )

    result = client.generate_json("Suggest a city")

    assert result == {"city": "Jaipur"}
    assert len(calls) == 1


def test_generate_json_handles_markdown_fences(monkeypatch):
    client, _ = create_client(
        monkeypatch,
        response=SimpleNamespace(
            text='```json\n{"city": "Indore"}\n```'
        ),
    )

    result = client.generate_json("Suggest a city")

    assert result == {"city": "Indore"}


def test_generate_json_handles_invalid_json(monkeypatch):
    client, _ = create_client(
        monkeypatch,
        response=SimpleNamespace(text="not valid json"),
    )

    assert client.generate_json("Suggest a city") is None


def test_generate_text_returns_response(monkeypatch):
    client, calls = create_client(
        monkeypatch,
        response=SimpleNamespace(text="Welcome to Jaipur"),
    )

    result = client.generate_text("Describe Jaipur", context="Travel")

    assert result == "Welcome to Jaipur"
    assert "Travel" in calls[0]["contents"]


def test_generate_text_handles_empty_response(monkeypatch):
    client, _ = create_client(
        monkeypatch,
        response=SimpleNamespace(text=""),
    )

    assert client.generate_text("Describe Jaipur") is None


def test_gemini_api_failure_returns_none(monkeypatch):
    client, _ = create_client(
        monkeypatch,
        error=RuntimeError("Simulated API failure"),
    )

    assert client.generate_json("Test prompt") is None
    assert client.generate_text("Test prompt") is None


def test_generate_json_uses_cache(monkeypatch):
    client, calls = create_client(
        monkeypatch,
        response=SimpleNamespace(text='{"status": "ok"}'),
    )

    first = client.generate_json("Test prompt")
    second = client.generate_json("Test prompt")

    assert first == second == {"status": "ok"}
    assert len(calls) == 1
