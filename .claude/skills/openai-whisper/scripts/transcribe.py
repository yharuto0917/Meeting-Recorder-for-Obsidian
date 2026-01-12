#!/usr/bin/env python3
"""
OpenAI Whisper Transcription Script

Basic transcription with model selection, language specification, and output format options.
"""

import argparse
import sys
import whisper
from pathlib import Path


def main():
    parser = argparse.ArgumentParser(
        description="Transcribe audio files using OpenAI Whisper"
    )
    parser.add_argument(
        "audio",
        type=str,
        help="Path to audio file to transcribe"
    )
    parser.add_argument(
        "--model",
        type=str,
        default="turbo",
        choices=["tiny", "base", "small", "medium", "large", "turbo",
                 "tiny.en", "base.en", "small.en", "medium.en"],
        help="Whisper model to use (default: turbo)"
    )
    parser.add_argument(
        "--language",
        type=str,
        default=None,
        help="Language of the audio (e.g., 'ja' for Japanese, 'en' for English). Auto-detect if not specified."
    )
    parser.add_argument(
        "--task",
        type=str,
        default="transcribe",
        choices=["transcribe", "translate"],
        help="Task to perform: transcribe or translate to English (default: transcribe)"
    )
    parser.add_argument(
        "--output_format",
        type=str,
        default="txt",
        choices=["txt", "vtt", "srt", "tsv", "json", "all"],
        help="Output format (default: txt)"
    )
    parser.add_argument(
        "--output_dir",
        type=str,
        default=".",
        help="Directory to save output files (default: current directory)"
    )
    parser.add_argument(
        "--verbose",
        action="store_true",
        help="Print detailed progress information"
    )
    parser.add_argument(
        "--device",
        type=str,
        default=None,
        help="Device to use for inference (e.g., 'cuda', 'cpu'). Auto-detect if not specified."
    )
    parser.add_argument(
        "--word_timestamps",
        action="store_true",
        help="Extract word-level timestamps"
    )
    parser.add_argument(
        "--initial_prompt",
        type=str,
        default=None,
        help="Optional text to provide as a prompt for the first window"
    )
    parser.add_argument(
        "--temperature",
        type=float,
        default=0.0,
        help="Sampling temperature (default: 0.0)"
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

    # Transcribe
    print(f"Transcribing {args.audio}...", file=sys.stderr)
    try:
        result = model.transcribe(
            str(audio_path),
            language=args.language,
            task=args.task,
            verbose=args.verbose,
            word_timestamps=args.word_timestamps,
            initial_prompt=args.initial_prompt,
            temperature=args.temperature
        )
    except Exception as e:
        print(f"Error during transcription: {e}", file=sys.stderr)
        sys.exit(1)

    # Save output
    output_dir = Path(args.output_dir)
    output_dir.mkdir(parents=True, exist_ok=True)

    base_name = audio_path.stem

    # Write output in requested format(s)
    from whisper.utils import get_writer

    formats = [args.output_format] if args.output_format != "all" else ["txt", "vtt", "srt", "tsv", "json"]

    for fmt in formats:
        writer = get_writer(fmt, str(output_dir))
        writer(result, str(audio_path))
        print(f"Saved {fmt.upper()} output to {output_dir}/{base_name}.{fmt}", file=sys.stderr)

    # Print transcript to stdout
    print(result["text"])


if __name__ == "__main__":
    main()
