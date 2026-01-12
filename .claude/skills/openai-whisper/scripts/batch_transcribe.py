#!/usr/bin/env python3
"""
OpenAI Whisper Batch Transcription Script

Process multiple audio files in a single run.
"""

import argparse
import sys
import whisper
from pathlib import Path
from typing import List


def main():
    parser = argparse.ArgumentParser(
        description="Batch transcribe multiple audio files using OpenAI Whisper"
    )
    parser.add_argument(
        "audio_files",
        type=str,
        nargs="+",
        help="Paths to audio files to transcribe"
    )
    parser.add_argument(
        "--model",
        type=str,
        default="turbo",
        choices=["tiny", "base", "small", "medium", "large", "turbo"],
        help="Whisper model to use (default: turbo)"
    )
    parser.add_argument(
        "--language",
        type=str,
        default=None,
        help="Language of the audio. Auto-detect if not specified."
    )
    parser.add_argument(
        "--task",
        type=str,
        default="transcribe",
        choices=["transcribe", "translate"],
        help="Task to perform (default: transcribe)"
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
        help="Device to use for inference. Auto-detect if not specified."
    )
    parser.add_argument(
        "--continue_on_error",
        action="store_true",
        help="Continue processing remaining files if an error occurs"
    )

    args = parser.parse_args()

    # Validate audio files
    audio_paths: List[Path] = []
    for audio_file in args.audio_files:
        path = Path(audio_file)
        if not path.exists():
            print(f"Warning: Audio file not found: {audio_file}", file=sys.stderr)
            if not args.continue_on_error:
                sys.exit(1)
        else:
            audio_paths.append(path)

    if not audio_paths:
        print("Error: No valid audio files found", file=sys.stderr)
        sys.exit(1)

    # Load model once for all files
    print(f"Loading Whisper model: {args.model}...", file=sys.stderr)
    try:
        model = whisper.load_model(args.model, device=args.device)
    except Exception as e:
        print(f"Error loading model: {e}", file=sys.stderr)
        sys.exit(1)

    # Process each file
    output_dir = Path(args.output_dir)
    output_dir.mkdir(parents=True, exist_ok=True)

    from whisper.utils import get_writer

    total = len(audio_paths)
    failed = []

    for idx, audio_path in enumerate(audio_paths, 1):
        print(f"\n[{idx}/{total}] Processing {audio_path}...", file=sys.stderr)

        try:
            result = model.transcribe(
                str(audio_path),
                language=args.language,
                task=args.task,
                verbose=args.verbose
            )

            # Save output
            formats = [args.output_format] if args.output_format != "all" else ["txt", "vtt", "srt", "tsv", "json"]

            for fmt in formats:
                writer = get_writer(fmt, str(output_dir))
                writer(result, str(audio_path))

            print(f"✓ Completed: {audio_path.name}", file=sys.stderr)

        except Exception as e:
            print(f"✗ Failed: {audio_path.name} - {e}", file=sys.stderr)
            failed.append(str(audio_path))
            if not args.continue_on_error:
                sys.exit(1)

    # Summary
    print(f"\n{'='*60}", file=sys.stderr)
    print(f"Batch processing complete:", file=sys.stderr)
    print(f"  Total files: {total}", file=sys.stderr)
    print(f"  Successful: {total - len(failed)}", file=sys.stderr)
    print(f"  Failed: {len(failed)}", file=sys.stderr)

    if failed:
        print(f"\nFailed files:", file=sys.stderr)
        for f in failed:
            print(f"  - {f}", file=sys.stderr)
        sys.exit(1)


if __name__ == "__main__":
    main()
