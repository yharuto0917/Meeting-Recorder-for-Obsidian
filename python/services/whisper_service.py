"""
Whisper Service
Handles audio transcription using OpenAI Whisper
"""

import os
import sys
from typing import Optional, List, Dict, Any
from dataclasses import dataclass, asdict

try:
    import whisper
    WHISPER_AVAILABLE = True
except ImportError:
    WHISPER_AVAILABLE = False
    sys.stderr.write("Warning: whisper not installed\n")


@dataclass
class TranscriptionSegment:
    start: float
    end: float
    text: str
    speaker: Optional[str] = None


@dataclass
class TranscriptionResult:
    text: str
    segments: List[Dict[str, Any]]
    language: str
    duration: float


class WhisperService:
    def __init__(self):
        self.model = None
        self.current_model_size = None
        self.device = self._get_device()

    def _get_device(self) -> str:
        """Get available device (CUDA/CPU)"""
        try:
            import torch
            if torch.cuda.is_available():
                return "cuda"
        except ImportError:
            pass
        return "cpu"

    def load_model(self, model_size: str = "base") -> None:
        """Load Whisper model"""
        if not WHISPER_AVAILABLE:
            raise RuntimeError("Whisper is not installed. Please install openai-whisper.")

        if self.model is not None and self.current_model_size == model_size:
            return  # Model already loaded

        sys.stderr.write(f"Loading Whisper model: {model_size} on {self.device}\n")
        sys.stderr.flush()

        try:
            self.model = whisper.load_model(model_size, device=self.device)
            self.current_model_size = model_size
            sys.stderr.write(f"Whisper model loaded: {model_size}\n")
            sys.stderr.flush()
        except Exception as e:
            sys.stderr.write(f"Failed to load Whisper model: {e}\n")
            raise

    def transcribe(
        self,
        audio_path: str,
        model_size: str = "base",
        language: Optional[str] = None
    ) -> TranscriptionResult:
        """Transcribe audio file"""
        if not WHISPER_AVAILABLE:
            raise RuntimeError("Whisper is not installed")

        if not os.path.exists(audio_path):
            raise FileNotFoundError(f"Audio file not found: {audio_path}")

        # Load model if needed
        self.load_model(model_size)

        sys.stderr.write(f"Transcribing audio: {audio_path}\n")
        sys.stderr.flush()

        try:
            # Transcribe with Whisper
            options = {
                "task": "transcribe",
                "fp16": self.device == "cuda"
            }

            if language and language != "auto":
                options["language"] = language

            result = self.model.transcribe(audio_path, **options)

            # Extract segments
            segments = []
            for segment in result.get("segments", []):
                segments.append({
                    "start": segment["start"],
                    "end": segment["end"],
                    "text": segment["text"].strip()
                })

            # Get duration from last segment
            duration = segments[-1]["end"] if segments else 0.0

            transcription_result = TranscriptionResult(
                text=result["text"].strip(),
                segments=segments,
                language=result.get("language", "unknown"),
                duration=duration
            )

            sys.stderr.write(f"Transcription completed: {len(segments)} segments\n")
            sys.stderr.flush()

            return transcription_result

        except Exception as e:
            sys.stderr.write(f"Transcription failed: {e}\n")
            raise

    def get_available_models(self) -> List[str]:
        """Get list of available Whisper models"""
        return ["tiny", "base", "small", "medium", "large"]

    def is_available(self) -> bool:
        """Check if Whisper is available"""
        return WHISPER_AVAILABLE

    def to_dict(self, result: TranscriptionResult) -> Dict[str, Any]:
        """Convert result to dictionary"""
        return asdict(result)
