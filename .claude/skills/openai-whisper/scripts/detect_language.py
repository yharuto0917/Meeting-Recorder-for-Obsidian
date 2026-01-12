#!/usr/bin/env python3
"""
OpenAI Whisper Language Detection Script

Detect the language of audio files without full transcription.
"""

import argparse
import sys
import whisper
import torch
from pathlib import Path


def main():
    parser = argparse.ArgumentParser(
        description="Detect language of audio files using OpenAI Whisper"
    )
    parser.add_argument(
        "audio",
        type=str,
        help="Path to audio file"
    )
    parser.add_argument(
        "--model",
        type=str,
        default="turbo",
        help="Whisper model to use (default: turbo)"
    )
    parser.add_argument(
        "--device",
        type=str,
        default=None,
        help="Device to use for inference. Auto-detect if not specified."
    )
    parser.add_argument(
        "--top_k",
        type=int,
        default=5,
        help="Show top K language predictions (default: 5)"
    )

    args = parser.parse_args()

    # Validate audio file
    audio_path = Path(args.audio)
    if not audio_path.exists():
        print(f"Error: Audio file not found: {args.audio}", file=sys.stderr)
        sys.exit(1)

    # Load model
    print(f"Loading Whisper model: {args.model}...", file=sys.stderr)
    try:
        model = whisper.load_model(args.model, device=args.device)
    except Exception as e:
        print(f"Error loading model: {e}", file=sys.stderr)
        sys.exit(1)

    # Load audio and detect language
    print(f"Detecting language for {args.audio}...", file=sys.stderr)
    try:
        # Load audio
        audio = whisper.load_audio(str(audio_path))
        audio = whisper.pad_or_trim(audio)

        # Make log-Mel spectrogram
        mel = whisper.log_mel_spectrogram(audio).to(model.device)

        # Detect language
        _, probs = model.detect_language(mel)

        # Sort by probability
        sorted_langs = sorted(probs.items(), key=lambda x: x[1], reverse=True)

        print(f"\nLanguage detection results for {audio_path.name}:", file=sys.stderr)
        print(f"{'='*60}", file=sys.stderr)

        for i, (lang, prob) in enumerate(sorted_langs[:args.top_k], 1):
            print(f"{i}. {lang}: {prob:.2%}")

        # Print top language to stdout for easy parsing
        top_lang = sorted_langs[0][0]
        print(f"\nDetected language: {top_lang}", file=sys.stderr)

    except Exception as e:
        print(f"Error during language detection: {e}", file=sys.stderr)
        sys.exit(1)


if __name__ == "__main__":
    main()
