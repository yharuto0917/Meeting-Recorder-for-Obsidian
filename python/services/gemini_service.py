"""
Gemini Service
Handles text summarization using Google Gemini API
"""

import sys
import re
from typing import Optional, List, Dict, Any
from dataclasses import dataclass, asdict

try:
    import google.generativeai as genai
    GEMINI_AVAILABLE = True
except ImportError:
    GEMINI_AVAILABLE = False
    sys.stderr.write("Warning: google-generativeai not installed\n")


@dataclass
class ActionItem:
    description: str
    assignee: Optional[str] = None
    deadline: Optional[str] = None
    priority: Optional[str] = None


@dataclass
class SummaryResult:
    summary: str
    key_points: List[str]
    action_items: List[Dict[str, Any]]
    participants: List[str]
    topics: List[str]


class GeminiService:
    def __init__(self):
        self.api_key: Optional[str] = None
        self.model = None

    def configure(self, api_key: str):
        """Configure Gemini API"""
        if not GEMINI_AVAILABLE:
            raise RuntimeError("google-generativeai is not installed")

        self.api_key = api_key
        genai.configure(api_key=api_key)

        # Initialize model
        self.model = genai.GenerativeModel('gemini-pro')

        sys.stderr.write("Gemini API configured\n")
        sys.stderr.flush()

    def summarize(
        self,
        text: str,
        system_prompt: str,
        temperature: float = 0.7
    ) -> SummaryResult:
        """Summarize text using Gemini"""
        if not GEMINI_AVAILABLE:
            raise RuntimeError("google-generativeai is not installed")

        if not self.model:
            raise RuntimeError("Gemini API not configured. Call configure() first.")

        if not text.strip():
            raise ValueError("Text cannot be empty")

        sys.stderr.write(f"Summarizing text ({len(text)} chars)\n")
        sys.stderr.flush()

        try:
            # Build prompt
            full_prompt = f"""{system_prompt}

以下は会議の文字起こしテキストです：

{text}

上記の内容に基づいて、以下の形式で要約を提供してください：

## サマリー
[2-3段落で会議の概要]

## 重要ポイント
- [ポイント1]
- [ポイント2]
- [ポイント3]

## アクションアイテム
- [ ] [タスク1]
- [ ] [タスク2]

## 参加者
- [参加者1]
- [参加者2]

## トピック
- [トピック1]
- [トピック2]
"""

            # Generate content
            response = self.model.generate_content(
                full_prompt,
                generation_config={
                    "temperature": temperature,
                    "top_p": 0.95,
                    "top_k": 40,
                    "max_output_tokens": 8192,
                }
            )

            result_text = response.text

            # Parse result
            summary = self._extract_section(result_text, "サマリー")
            key_points = self._extract_list(result_text, "重要ポイント")
            action_items = self._extract_action_items(result_text)
            participants = self._extract_list(result_text, "参加者")
            topics = self._extract_list(result_text, "トピック")

            summary_result = SummaryResult(
                summary=summary if summary else result_text,
                key_points=key_points,
                action_items=action_items,
                participants=participants,
                topics=topics
            )

            sys.stderr.write(f"Summarization completed\n")
            sys.stderr.flush()

            return summary_result

        except Exception as e:
            sys.stderr.write(f"Summarization failed: {e}\n")
            raise

    def _extract_section(self, text: str, section_name: str) -> str:
        """Extract section content"""
        pattern = rf"##\s*{section_name}\s*\n(.*?)(?=\n##|\Z)"
        match = re.search(pattern, text, re.DOTALL | re.IGNORECASE)
        if match:
            return match.group(1).strip()
        return ""

    def _extract_list(self, text: str, section_name: str) -> List[str]:
        """Extract bulleted list from section"""
        section = self._extract_section(text, section_name)
        if not section:
            return []

        items = []
        for line in section.split('\n'):
            line = line.strip()
            if line.startswith('-') or line.startswith('*'):
                item = line.lstrip('-*').strip()
                if item:
                    items.append(item)
        return items

    def _extract_action_items(self, text: str) -> List[Dict[str, Any]]:
        """Extract action items from text"""
        section = self._extract_section(text, "アクションアイテム")
        if not section:
            return []

        action_items = []
        for line in section.split('\n'):
            line = line.strip()
            if line.startswith('- [ ]') or line.startswith('-'):
                description = line.lstrip('- [ ]').strip()

                # Extract assignee (e.g., @person)
                assignee = None
                assignee_match = re.search(r'@(\w+)', description)
                if assignee_match:
                    assignee = assignee_match.group(1)
                    description = description.replace(f'@{assignee}', '').strip()

                # Extract deadline (e.g., [期限: 2025-01-15])
                deadline = None
                deadline_match = re.search(r'\[期限[：:]\s*([^\]]+)\]', description)
                if deadline_match:
                    deadline = deadline_match.group(1).strip()
                    description = description.replace(deadline_match.group(0), '').strip()

                # Extract priority (e.g., [優先度: high])
                priority = None
                priority_match = re.search(r'\[優先度[：:]\s*([^\]]+)\]', description)
                if priority_match:
                    priority = priority_match.group(1).strip()
                    description = description.replace(priority_match.group(0), '').strip()

                if description:
                    action_items.append({
                        "description": description,
                        "assignee": assignee,
                        "deadline": deadline,
                        "priority": priority
                    })

        return action_items

    def is_available(self) -> bool:
        """Check if Gemini is available"""
        return GEMINI_AVAILABLE

    def is_configured(self) -> bool:
        """Check if API key is configured"""
        return self.api_key is not None

    def to_dict(self, result: SummaryResult) -> Dict[str, Any]:
        """Convert result to dictionary"""
        return asdict(result)
