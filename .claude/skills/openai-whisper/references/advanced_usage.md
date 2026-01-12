# Advanced Usage

Advanced features and techniques for OpenAI Whisper.

## Table of Contents

- [Temperature Fallback](#temperature-fallback)
- [Initial Prompt and Context](#initial-prompt-and-context)
- [Word-Level Timestamps](#word-level-timestamps)
- [Hallucination Detection](#hallucination-detection)
- [Compression and Quality Metrics](#compression-and-quality-metrics)
- [Chunk Processing for Long Audio](#chunk-processing-for-long-audio)
- [Device Management](#device-management)
- [Beam Search and Sampling](#beam-search-and-sampling)
- [VAD (Voice Activity Detection)](#vad-voice-activity-detection)

## Temperature Fallback

Whisper automatically tries multiple temperatures when transcription quality is poor.

### How It Works

```python
result = model.transcribe(
    "audio.mp3",
    temperature=(0.0, 0.2, 0.4, 0.6, 0.8, 1.0)
)
```

- Starts with temperature 0.0 (most deterministic)
- If quality metrics fail, tries 0.2
- Continues through the sequence until success

### Quality Metrics

Transcription fails and triggers fallback when:
- `compression_ratio_threshold` exceeded (default: 2.4)
- `logprob_threshold` not met (default: -1.0)
- `no_speech_threshold` exceeded (default: 0.6)

### Custom Temperature Strategy

```python
# Conservative approach (low temperatures only)
result = model.transcribe("audio.mp3", temperature=(0.0, 0.2))

# Aggressive approach (try higher temperatures)
result = model.transcribe("audio.mp3", temperature=(0.0, 0.5, 1.0))

# Fixed temperature (no fallback)
result = model.transcribe("audio.mp3", temperature=0.0)
```

## Initial Prompt and Context

Provide context to improve accuracy and guide style.

### Basic Usage

```python
result = model.transcribe(
    "audio.mp3",
    initial_prompt="This is a meeting about machine learning and AI."
)
```

### Use Cases

**1. Domain-Specific Terminology**
```python
prompt = "Medical consultation discussing symptoms, diagnosis, and treatment."
result = model.transcribe("consultation.mp3", initial_prompt=prompt)
```

**2. Speaker Names**
```python
prompt = "Speakers: Alice, Bob, and Charlie discussing the project."
result = model.transcribe("meeting.mp3", initial_prompt=prompt)
```

**3. Formatting Style**
```python
prompt = "Transcript with proper punctuation, capitalization, and paragraph breaks."
result = model.transcribe("interview.mp3", initial_prompt=prompt)
```

**4. Language-Specific Context**
```python
# Japanese
prompt = "これは会議の録音です。参加者は田中さんと佐藤さんです。"
result = model.transcribe("meeting.mp3", language="ja", initial_prompt=prompt)
```

### Carry Initial Prompt

Apply the prompt to all segments, not just the first:

```python
result = model.transcribe(
    "audio.mp3",
    initial_prompt="Technical discussion about APIs and databases.",
    carry_initial_prompt=True
)
```

## Word-Level Timestamps

Extract precise timing for each word.

### Enable Word Timestamps

```python
result = model.transcribe("audio.mp3", word_timestamps=True)

for segment in result["segments"]:
    for word in segment.get("words", []):
        print(f"{word['word']}: {word['start']:.2f}s - {word['end']:.2f}s")
```

### Use Cases

**1. Karaoke-Style Subtitles**
```python
result = model.transcribe("song.mp3", word_timestamps=True)

# Generate karaoke subtitles
for segment in result["segments"]:
    for word in segment.get("words", []):
        print(f"<{word['start']:.2f},{word['end']:.2f}>{word['word']}")
```

**2. Speech Rate Analysis**
```python
for segment in result["segments"]:
    duration = segment["end"] - segment["start"]
    word_count = len(segment.get("words", []))
    wpm = (word_count / duration) * 60
    print(f"Segment WPM: {wpm:.0f}")
```

**3. Precise Search**
```python
def find_word_timestamp(result, target_word):
    for segment in result["segments"]:
        for word in segment.get("words", []):
            if target_word.lower() in word["word"].lower():
                return word["start"]
    return None

timestamp = find_word_timestamp(result, "important")
print(f"'important' appears at {timestamp:.2f}s")
```

### Punctuation Handling

Control how punctuation is attached to words:

```python
result = model.transcribe(
    "audio.mp3",
    word_timestamps=True,
    prepend_punctuations="\"'"¿([{-",      # Merge with next word
    append_punctuations="\"'.。,，!！?？:：")]}、"  # Merge with previous word
)
```

## Hallucination Detection

Reduce false transcriptions in silent sections.

### Enable Hallucination Detection

```python
result = model.transcribe(
    "audio.mp3",
    hallucination_silence_threshold=0.5  # seconds
)
```

**How it works:**
- Detects segments where model predicts speech but audio is silent
- Skips these segments to prevent hallucinated text

### Adjusting Sensitivity

```python
# More aggressive (skip more potential hallucinations)
result = model.transcribe("audio.mp3", hallucination_silence_threshold=0.3)

# Less aggressive (keep more segments)
result = model.transcribe("audio.mp3", hallucination_silence_threshold=1.0)
```

### Use Cases

- Interviews with long pauses
- Recordings with music breaks
- Multi-speaker conversations with gaps

## Compression and Quality Metrics

Understand and use quality metrics for filtering.

### Available Metrics

Each segment includes:
- `avg_logprob`: Average log probability (higher = more confident)
- `compression_ratio`: Text compression ratio (lower = better)
- `no_speech_prob`: Probability of no speech (lower = better)

### Filtering Low-Quality Segments

```python
result = model.transcribe("audio.mp3")

high_quality = [
    segment for segment in result["segments"]
    if segment["avg_logprob"] > -0.5
    and segment["compression_ratio"] < 2.4
    and segment["no_speech_prob"] < 0.6
]

for segment in high_quality:
    print(segment["text"])
```

### Custom Thresholds

```python
result = model.transcribe(
    "audio.mp3",
    compression_ratio_threshold=3.0,  # More lenient
    logprob_threshold=-0.8,           # More strict
    no_speech_threshold=0.5           # More strict
)
```

## Chunk Processing for Long Audio

Process extremely long audio files in chunks.

### Basic Chunking

```python
import whisper
import numpy as np

model = whisper.load_model("turbo")

# Load full audio
audio = whisper.load_audio("long_audio.mp3")

# Process in 30-minute chunks
chunk_length = 30 * 60 * 16000  # 30 min at 16kHz
chunks = [audio[i:i+chunk_length] for i in range(0, len(audio), chunk_length)]

results = []
for i, chunk in enumerate(chunks):
    print(f"Processing chunk {i+1}/{len(chunks)}...")
    result = model.transcribe(chunk)
    results.append(result["text"])

full_transcript = "\n\n".join(results)
```

### Overlapping Chunks

Prevent word cutoffs at chunk boundaries:

```python
chunk_length = 30 * 60 * 16000
overlap = 5 * 16000  # 5-second overlap

chunks = []
for i in range(0, len(audio), chunk_length - overlap):
    chunk = audio[i:i+chunk_length]
    chunks.append((i / 16000, chunk))  # Store start time

results = []
for start_time, chunk in chunks:
    result = model.transcribe(chunk)

    # Adjust timestamps
    for segment in result["segments"]:
        segment["start"] += start_time
        segment["end"] += start_time

    results.append(result)
```

## Device Management

Control GPU/CPU usage for optimal performance.

### Automatic Device Selection

```python
model = whisper.load_model("turbo")  # Auto-selects CUDA if available
```

### Explicit Device

```python
# Force CPU
model = whisper.load_model("turbo", device="cpu")

# Force GPU
model = whisper.load_model("turbo", device="cuda")

# Specific GPU
model = whisper.load_model("turbo", device="cuda:0")
```

### Memory Management

```python
import torch

# Clear GPU cache between transcriptions
result1 = model.transcribe("audio1.mp3")
torch.cuda.empty_cache()

result2 = model.transcribe("audio2.mp3")
torch.cuda.empty_cache()
```

### Half Precision (FP16)

Reduce memory usage with FP16:

```python
import torch

# Load in FP16
model = whisper.load_model("turbo", device="cuda")
model = model.half()

result = model.transcribe("audio.mp3")
```

## Beam Search and Sampling

Control decoding strategy for quality/speed tradeoff.

### CLI Options

```bash
# Beam search (more accurate, slower)
whisper audio.mp3 --beam_size 5

# Sampling (faster, less deterministic)
whisper audio.mp3 --best_of 5
```

### Python API

Beam search parameters are not directly exposed in `transcribe()`. Use low-level `decode()` for full control:

```python
from whisper import DecodingOptions, decode

options = DecodingOptions(
    language="en",
    beam_size=5,
    best_of=5,
    temperature=0.0
)

result = decode(model, mel, options)
```

## VAD (Voice Activity Detection)

Use the `no_speech_threshold` for basic VAD:

```python
result = model.transcribe("audio.mp3", no_speech_threshold=0.5)

# Filter out non-speech segments
speech_segments = [
    segment for segment in result["segments"]
    if segment["no_speech_prob"] < 0.5
]
```

### External VAD Integration

For better VAD, use specialized tools like `webrtcvad` or `silero-vad`:

```python
# Example with silero-vad (conceptual)
import torch

vad_model, utils = torch.hub.load(repo_or_dir='snakers4/silero-vad', model='silero_vad')
(get_speech_timestamps, _, _, _, _) = utils

# Detect speech segments
speech_timestamps = get_speech_timestamps(audio, vad_model, sampling_rate=16000)

# Transcribe only speech segments
for ts in speech_timestamps:
    chunk = audio[ts['start']:ts['end']]
    result = model.transcribe(chunk)
    print(result["text"])
```

## Performance Optimization Tips

1. **Use appropriate model size** - Don't use `large` when `small` suffices
2. **Enable FP16** - Reduces memory usage on GPU
3. **Batch processing** - Reuse loaded model for multiple files
4. **Chunk long audio** - Process in manageable pieces
5. **Disable unnecessary features** - Skip word timestamps if not needed
6. **Use fast models** - `turbo` for speed-critical applications
7. **Clear GPU cache** - Between large transcriptions
