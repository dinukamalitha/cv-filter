"""Shared LLM client, configured for Groq's OpenAI-compatible API.

Groq exposes an OpenAI-compatible endpoint, so this uses the `openai` SDK
pointed at Groq's base URL rather than a Groq-specific client. Centralizing
this here means extractor.py and evaluator.py don't know or care which
provider is behind the calls -- swapping to a different OpenAI-compatible
host (OpenRouter, NVIDIA NIM, etc.) later only means changing this file.
"""
from __future__ import annotations

import os

from openai import OpenAI

GROQ_BASE_URL = "https://api.groq.com/openai/v1"

# llama-3.3-70b-versatile is a solid general-purpose default on Groq's free
# tier. Override with GROQ_MODEL if you want to try e.g. a larger model for
# evaluation accuracy vs. a faster/smaller one for extraction.
DEFAULT_MODEL = os.environ.get("GROQ_MODEL", "llama-3.3-70b-versatile")

_client: OpenAI | None = None


def get_client() -> OpenAI:
    global _client
    if _client is None:
        _client = OpenAI(api_key=os.environ["GROQ_API_KEY"], base_url=GROQ_BASE_URL)
    return _client


def chat_json(
    system_prompt: str,
    user_message: str,
    *,
    model: str = DEFAULT_MODEL,
    max_tokens: int = 2000,
) -> str:
    """Call the model with JSON mode enabled; return the raw JSON text.

    Groq's JSON mode (like OpenAI's) guarantees syntactically valid JSON
    output, which removes a whole class of parsing failures compared to
    asking the model to "return only JSON" in plain text mode. It requires
    the word "json" to appear somewhere in the prompt -- both prompts in
    this package already satisfy that.
    """
    client = get_client()
    response = client.chat.completions.create(
        model=model,
        max_tokens=max_tokens,
        response_format={"type": "json_object"},
        messages=[
            {"role": "system", "content": system_prompt},
            {"role": "user", "content": user_message},
        ],
    )
    return response.choices[0].message.content or ""
