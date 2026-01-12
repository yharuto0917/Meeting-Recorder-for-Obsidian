#!/usr/bin/env python3
"""
OpenAI Whisper Fallback Transcription Script

Automatically fallback to lighter models if transcription fails (e.g., due to memory errors).
Model fallback order: large -> medium -> small -> base -> tiny
"""

import argparse
import sys
import whisper
from pathlib import Path


# Model fallback hierarchy (ordered from largest to smallest)
MODEL_HIERARCHY = ["large", "turbo", "medium", "small", "base", "tiny"]


def main():
    parser = argparse.ArgumentParser(
        description="Transcribe with automatic fallback to lighter models on failure"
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
        choices=MODEL_HIERARCHY,
        help="Initial Whisper model to try (default: turbo)"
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

    args = parser.parse_args()

    # Validate audio file
    audio_path = Path(args.audio)
    if not audio_path.exists():
        print(f"Error: Audio file not found: {args.audio}", file=sys.stderr)
        sys.exit(1)

    # Get fallback sequence starting from requested model
    try:
        start_idx = MODEL_HIERARCHY.index(args.model)
    except ValueError:
        print(f"Error: Invalid model '{args.model}'", file=sys.stderr)
        sys.exit(1)

    models_to_try = MODEL_HIERARCHY[start_idx:]

    # Try each model in sequence
    for model_name in models_to_try:
        print(f"\nAttempting transcription with model: {model_name}...", file=sys.stderr)

        try:
            # Load model
            print(f"Loading model {model_name}...", file=sys.stderr)
            model = whisper.load_model(model_name, device=args.device)

            # Transcribe
            print(f"Transcribing {args.audio}...", file=sys.stderr)
            result = model.transcribe(
                str(audio_path),
                language=args.language,
                task=args.task,
                verbose=args.verbose
            )

            # Success! Save output
            output_dir = Path(args.output_dir)
            output_dir.mkdir(parents=True, exist_ok=True)

            from whisper.utils import get_writer

            formats = [args.output_format] if args.output_format != "all" else ["txt", "vtt", "srt", "tsv", "json"]

            for fmt in formats:
                writer = get_writer(fmt, str(output_dir))
                writer(result, str(audio_path))

            print(f"\n✓ Transcription successful with model: {model_name}", file=sys.stderr)
            print(f"Output saved to: {output_dir}", file=sys.stderr)

            # Print transcript to stdout
            print(result["text"])
            sys.exit(0)

        except RuntimeError as e:
            if "out of memory" in str(e).lower() or "cuda" in str(e).lower():
                print(f"✗ Model {model_name} failed (likely memory issue): {e}", file=sys.stderr)

                # Try next lighter model
                next_idx = MODEL_HIERARCHY.index(model_name) + 1
                if next_idx < len(MODEL_HIERARCHY):
                    print(f"→ Falling back to lighter model: {MODEL_HIERARCHY[next_idx]}...", file=sys.stderr)
                    continue
                else:
                    print(f"✗ All models failed. No lighter model available.", file=sys.stderr)
                    sys.exit(1)
            else:
                # Non-memory error, don't fallback
                print(f"✗ Error during transcription: {e}", file=sys.stderr)
                sys.exit(1)

        except Exception as e:
            print(f"✗ Unexpected error with model {model_name}: {e}", file=sys.stderr)
            sys.exit(1)

    print(f"✗ All fallback attempts failed", file=sys.stderr)
    sys.exit(1)


if __name__ == "__main__":
    main()
