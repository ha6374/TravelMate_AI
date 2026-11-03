import os
import json
import logging
import time
from typing import Optional, Dict, Any, List
from app.core.config import settings

logger = logging.getLogger("travelmate.ai")

class GeminiClient:
    """
    Resilient Google Gemini client with structured JSON output,
    free-tier rate limiting/caching, and intelligent fallback handling.
    """
    def __init__(self):
        self.api_key = settings.GEMINI_API_KEY or os.getenv("GEMINI_API_KEY", "")
        self.client = None
        self.model_name = "gemini-1.5-flash"
        self._cache: Dict[str, Dict[str, Any]] = {}
        self._cache_ttl = 3600  # 1 hour cache to preserve free quota
        
        if self.api_key:
            try:
                import google.generativeai as genai
                genai.configure(api_key=self.api_key)
                self.client = genai.GenerativeModel(self.model_name)
                logger.info(f"Initialized Google Gemini API with model: {self.model_name}")
            except Exception as e:
                logger.warning(f"Could not initialize Google Gemini API: {e}. Fallback enabled.")
                self.client = None
        else:
            logger.info("No GEMINI_API_KEY detected in environment. Operating in intelligent local heuristic mode.")

    def update_api_key(self, key: str):
        self.api_key = key
        if key:
            try:
                import google.generativeai as genai
                genai.configure(api_key=key)
                self.client = genai.GenerativeModel(self.model_name)
                logger.info("Updated Google Gemini API Key successfully.")
            except Exception as e:
                logger.error(f"Failed to configure Gemini with new key: {e}")

    def generate_json(self, prompt: str, system_instruction: Optional[str] = None) -> Optional[Dict[str, Any]]:
        # Check cache
        cache_key = f"json:{hash(prompt)}"
        now = time.time()
        if cache_key in self._cache:
            entry = self._cache[cache_key]
            if now - entry["timestamp"] < self._cache_ttl:
                return entry["data"]

        if not self.client:
            return None

        full_prompt = f"{system_instruction}\n\nRespond ONLY in valid RFC-8259 JSON format without backticks or markdown fences.\n\nUser Prompt:\n{prompt}" if system_instruction else f"Respond ONLY in valid RFC-8259 JSON format without backticks or markdown fences.\n\nPrompt:\n{prompt}"

        try:
            response = self.client.generate_content(full_prompt)
            text = response.text.strip()
            # Clean markdown codeblocks if model wrapped in ```json ... ```
            if text.startswith("```json"):
                text = text[7:]
            if text.startswith("```"):
                text = text[3:]
            if text.endswith("```"):
                text = text[:-3]
            text = text.strip()
            
            data = json.loads(text)
            self._cache[cache_key] = {"timestamp": now, "data": data}
            return data
        except Exception as e:
            logger.warning(f"Gemini API call failed: {e}. Falling back to structured heuristic.")
            return None

    def generate_text(self, prompt: str, context: Optional[str] = None) -> Optional[str]:
        cache_key = f"text:{hash(prompt + str(context))}"
        now = time.time()
        if cache_key in self._cache:
            entry = self._cache[cache_key]
            if now - entry["timestamp"] < self._cache_ttl:
                return entry["data"]

        if not self.client:
            return None

        try:
            full_prompt = f"{context}\n\n{prompt}" if context else prompt
            response = self.client.generate_content(full_prompt)
            data = response.text.strip()
            self._cache[cache_key] = {"timestamp": now, "data": data}
            return data
        except Exception as e:
            logger.warning(f"Gemini text generation failed: {e}. Using intelligent fallback.")
            return None

gemini_client = GeminiClient()
