#!/usr/bin/env python3
"""
AI Meeting Recorder Backend
Main entry point for Python RPC server
"""

import sys
import os
from typing import Dict, Any

# Add parent directory to path
sys.path.insert(0, os.path.dirname(__file__))

from rpc.server import RPCServer, RPCError, RPCErrorCode
from services.whisper_service import WhisperService
from services.gemini_service import GeminiService


class MeetingRecorderBackend:
    def __init__(self):
        self.rpc_server = RPCServer()
        self.whisper_service = WhisperService()
        self.gemini_service = GeminiService()

        # Register RPC methods
        self.rpc_server.register_method("transcribe", self.handle_transcribe)
        self.rpc_server.register_method("summarize", self.handle_summarize)
        self.rpc_server.register_method("initialize", self.handle_initialize)
        self.rpc_server.register_method("health_check", self.handle_health_check)

    def handle_initialize(self, params: Dict[str, Any]) -> Dict[str, str]:
        """Initialize services"""
        whisper_model = params.get("whisperModel", "base")

        try:
            # Load Whisper model
            self.rpc_server.send_progress("loading_model", 50, f"Loading Whisper model: {whisper_model}")
            self.whisper_service.load_model(whisper_model)

            self.rpc_server.send_progress("loading_model", 100, "Initialization complete")

            return {
                "status": "ok",
                "whisperModel": whisper_model
            }

        except Exception as e:
            raise RPCError(
                RPCErrorCode.MODEL_LOAD_ERROR,
                f"Failed to initialize: {str(e)}"
            )

    def handle_transcribe(self, params: Dict[str, Any]) -> Dict[str, Any]:
        """Handle transcription request"""
        audio_path = params.get("audioPath")
        model_size = params.get("modelSize", "base")
        language = params.get("language")
        enable_diarization = params.get("enableDiarization", False)

        if not audio_path:
            raise RPCError(
                RPCErrorCode.INVALID_PARAMS,
                "audioPath is required"
            )

        if not os.path.exists(audio_path):
            raise RPCError(
                RPCErrorCode.FILE_NOT_FOUND,
                f"Audio file not found: {audio_path}"
            )

        try:
            # Load model
            self.rpc_server.send_progress("loading_model", 10, f"Loading model: {model_size}")
            self.whisper_service.load_model(model_size)

            # Transcribe
            self.rpc_server.send_progress("transcribing", 30, "Transcribing audio...")

            if language == "auto":
                language = None

            result = self.whisper_service.transcribe(
                audio_path=audio_path,
                model_size=model_size,
                language=language
            )

            self.rpc_server.send_progress("transcribing", 90, "Transcription complete")

            # Handle diarization (if requested)
            if enable_diarization:
                self.rpc_server.send_progress(
                    "diarizing",
                    50,
                    "Speaker diarization not yet implemented"
                )
                sys.stderr.write("Warning: Speaker diarization not implemented\n")

            return self.whisper_service.to_dict(result)

        except FileNotFoundError as e:
            raise RPCError(
                RPCErrorCode.FILE_NOT_FOUND,
                str(e)
            )
        except Exception as e:
            raise RPCError(
                RPCErrorCode.TRANSCRIPTION_ERROR,
                f"Transcription failed: {str(e)}"
            )

    def handle_summarize(self, params: Dict[str, Any]) -> Dict[str, Any]:
        """Handle summarization request"""
        text = params.get("text")
        system_prompt = params.get("systemPrompt", "")
        temperature = params.get("temperature", 0.7)
        api_key = params.get("apiKey")

        if not text:
            raise RPCError(
                RPCErrorCode.INVALID_PARAMS,
                "text is required"
            )

        if not api_key:
            raise RPCError(
                RPCErrorCode.API_KEY_ERROR,
                "Gemini API key is required"
            )

        try:
            # Configure Gemini
            self.rpc_server.send_progress("summarizing", 10, "Configuring Gemini API...")
            self.gemini_service.configure(api_key)

            # Summarize
            self.rpc_server.send_progress("summarizing", 30, "Generating summary...")

            result = self.gemini_service.summarize(
                text=text,
                system_prompt=system_prompt,
                temperature=temperature
            )

            self.rpc_server.send_progress("summarizing", 100, "Summarization complete")

            return self.gemini_service.to_dict(result)

        except Exception as e:
            raise RPCError(
                RPCErrorCode.SUMMARIZATION_ERROR,
                f"Summarization failed: {str(e)}"
            )

    def handle_health_check(self, params: Dict[str, Any]) -> Dict[str, Any]:
        """Handle health check request"""
        return {
            "status": "ok",
            "whisper": {
                "available": self.whisper_service.is_available(),
                "model": self.whisper_service.current_model_size
            },
            "pyannote": {
                "available": False,
                "authenticated": False
            },
            "gemini": {
                "available": self.gemini_service.is_available(),
                "authenticated": self.gemini_service.is_configured()
            }
        }

    def run(self):
        """Run the RPC server"""
        self.rpc_server.run()


def main():
    """Main entry point"""
    try:
        backend = MeetingRecorderBackend()
        backend.run()
    except KeyboardInterrupt:
        sys.stderr.write("Backend interrupted\n")
        sys.exit(0)
    except Exception as e:
        sys.stderr.write(f"Backend error: {e}\n")
        import traceback
        sys.stderr.write(traceback.format_exc())
        sys.exit(1)


if __name__ == "__main__":
    main()
