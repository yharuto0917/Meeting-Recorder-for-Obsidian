#!/usr/bin/env python3
"""
OpenAI Whisper Translation Script

Translate non-English audio to English text.
Note: turbo model does not support translation. Use medium or large for translation tasks.
"""

import argparse
import sys
import whisper
from pathlib import Path


def main():
    parser = argparse.ArgumentParser(
        description="Translate non-English audio to English using OpenAI Whisper"
    )
    parser.add_argument(
        "audio",
        type=str,
        help="Path to audio file to translate"
    )
    parser.add_argument(
        "--model",
        type=str,
        default="medium",
        choices=["small", "medium", "large"],
        help="Whisper model to use (default: medium). Note: turbo does not support translation."
    )
    parser.add_argument(
        "--language",
        type=str,
        default=None,
        help="Source language of the audio (e.g., 'ja', 'zh', 'es'). Auto-detect if not specified."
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

    # Translate
    print(f"Translating {args.audio} to English...", file=sys.stderr)
    try:
        result = model.transcribe(
            str(audio_path),
            language=args.language,
            task="translate",  # Force translation task
            verbose=args.verbose
        )
    except Exception as e:
        print(f"Error during translation: {e}", file=sys.stderr)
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

    # Print translation to stdout
    print(result["text"])


if __name__ == "__main__":
    main()
