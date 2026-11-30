import os
import json
import logging
import time
from typing import Optional, Dict, Any

from google import genai
from google.genai import types
from app.core.config import settings

logger = logging.getLogger("travelmate.ai")


class GeminiClient:
    """
    Gemini client using the official google-genai SDK.
    Supports JSON generation, text generation and caching.
    """

    def __init__(self):
        self.api_key = settings.GEMINI_API_KEY or os.getenv("GEMINI_API_KEY", "")
        self.client = None
        self.model_name = "gemini-3.5-flash-lite"
        self._cache: Dict[str, Dict[str, Any]] = {}
        self._cache_ttl = 3600

        if self.api_key:
            self._initialize_client()
        else:
            logger.warning("Gemini API key missing. AI generation is unavailable.")

    def _initialize_client(self):
        try:
            self.client = genai.Client(api_key=self.api_key)
            logger.info(
                "Initialized Gemini using google-genai SDK with model %s",
                self.model_name
            )
        except Exception as e:
            logger.error("Gemini initialization failed: %s", e)
            self.client = None

    def update_api_key(self, key: str):
        self.api_key = key.strip() if key else ""
        self.client = None

        if self.api_key:
            self._initialize_client()

    def _generate_content(self, prompt: str, json_mode: bool = False):
        if not self.client:
            return None

        try:
            config = None
            if json_mode:
                config = types.GenerateContentConfig(
                    response_mime_type="application/json",
                    temperature=0.2,
                    max_output_tokens=8192,
                )

            return self.client.models.generate_content(
                model=self.model_name,
                contents=prompt,
                config=config,
            )
        except Exception as e:
            logger.warning("Gemini API request failed: %s", e)
            return None

    def generate_json(
        self,
        prompt: str,
        system_instruction: Optional[str] = None
    ) -> Optional[Dict[str, Any]]:

        cache_key = f"json:{hash(prompt)}"
        now = time.time()

        if cache_key in self._cache:
            entry = self._cache[cache_key]
            if now - entry["timestamp"] < self._cache_ttl:
                return entry["data"]

        full_prompt = (
            f"{system_instruction}\n\n"
            if system_instruction else ""
        )

        full_prompt += (
            "Respond ONLY in valid RFC-8259 JSON format. "
            "Do not use markdown fences.\n\n"
            f"Prompt:\n{prompt}"
        )

        response = self._generate_content(full_prompt, json_mode=True)

        if not response or not response.text:
            return None

        try:
            text = response.text.strip()
            if text.startswith("```"):
                text = text.split("\n", 1)[-1]
            if text.endswith("```"):
                text = text[:-3].strip()

            # Safely extract the first complete JSON object.
            decoder = json.JSONDecoder()
            start = text.find("{")
            if start < 0:
                raise ValueError("Gemini response contains no JSON object")
            data, _ = decoder.raw_decode(text[start:])
            if not isinstance(data, dict):
                raise ValueError("Gemini JSON response is not an object")

            self._cache[cache_key] = {
                "timestamp": now,
                "data": data
            }

            return data

        except Exception as e:
            logger.warning("Gemini JSON parsing failed: %s", e)
            return None

    def generate_text(
        self,
        prompt: str,
        context: Optional[str] = None
    ) -> Optional[str]:

        cache_key = f"text:{hash(prompt + str(context))}"
        now = time.time()

        if cache_key in self._cache:
            entry = self._cache[cache_key]
            if now - entry["timestamp"] < self._cache_ttl:
                return entry["data"]

        full_prompt = f"{context}\n\n{prompt}" if context else prompt

        response = self._generate_content(full_prompt)

        if not response or not response.text:
            return None

        result = response.text.strip()

        self._cache[cache_key] = {
            "timestamp": now,
            "data": result
        }

        return result


gemini_client = GeminiClient()
