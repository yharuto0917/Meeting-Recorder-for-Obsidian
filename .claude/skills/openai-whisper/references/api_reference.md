# OpenAI Whisper API Reference

Complete reference for the OpenAI Whisper Python API.

## Core Functions

### `whisper.load_model(name, device=None, download_root=None, in_memory=False)`

Load a Whisper model.

**Parameters:**
- `name` (str): Model name. Options: `"tiny"`, `"base"`, `"small"`, `"medium"`, `"large"`, `"turbo"`, `"tiny.en"`, `"base.en"`, `"small.en"`, `"medium.en"`
- `device` (str, optional): Device to use (`"cuda"`, `"cpu"`). Auto-detect if None.
- `download_root` (str, optional): Directory to download models to. Defaults to `~/.cache/whisper`
- `in_memory` (bool): Keep model in memory. Default: False

**Returns:** Whisper model instance

**Example:**
```python
import whisper
model = whisper.load_model("turbo")
```

### `model.transcribe(audio, **kwargs)`

Transcribe or translate audio to text.

**Parameters:**

| Parameter | Type | Default | Description |
|-----------|------|---------|-------------|
| `audio` | str or ndarray | required | Path to audio file or audio waveform |
| `verbose` | bool or None | None | Print progress to console |
| `temperature` | float or tuple | (0.0, 0.2, 0.4, 0.6, 0.8, 1.0) | Sampling temperature(s) to try |
| `compression_ratio_threshold` | float | 2.4 | Treat as failed if compression ratio exceeds this |
| `logprob_threshold` | float | -1.0 | Treat as failed if avg logprob is below this |
| `no_speech_threshold` | float | 0.6 | Probability threshold for "no speech" detection |
| `condition_on_previous_text` | bool | True | Use previous output as prompt for next window |
| `initial_prompt` | str or None | None | Optional text for initial prompt |
| `carry_initial_prompt` | bool | False | Carry initial_prompt to all decode calls |
| `word_timestamps` | bool | False | Extract word-level timestamps |
| `prepend_punctuations` | str | "\"'"¿([{-" | Punctuation to merge with next word |
| `append_punctuations` | str | "\"'.。,，!！?？:：")]}、" | Punctuation to merge with previous word |
| `clip_timestamps` | str or list | "0" | Timestamp(s) of clips to process |
| `hallucination_silence_threshold` | float or None | None | Skip silent sections to reduce hallucination |
| `language` | str or None | None | Language code (e.g., "en", "ja", "zh") |
| `task` | str | "transcribe" | "transcribe" or "translate" |

**Returns:** Dictionary with keys:
- `"text"`: Full transcription
- `"segments"`: List of segment dictionaries
- `"language"`: Detected or specified language

**Example:**
```python
result = model.transcribe("audio.mp3", language="ja", task="transcribe")
print(result["text"])
```

### `model.detect_language(mel)`

Detect language from audio.

**Parameters:**
- `mel` (Tensor): Log-Mel spectrogram

**Returns:** Tuple of (language_token, language_probabilities)

**Example:**
```python
import whisper

model = whisper.load_model("turbo")
audio = whisper.load_audio("audio.mp3")
audio = whisper.pad_or_trim(audio)
mel = whisper.log_mel_spectrogram(audio).to(model.device)

_, probs = model.detect_language(mel)
print(f"Detected language: {max(probs, key=probs.get)}")
```

## Audio Utilities

### `whisper.load_audio(file, sr=16000)`

Load audio file and resample to 16kHz mono.

**Parameters:**
- `file` (str): Path to audio file
- `sr` (int): Sample rate (default: 16000)

**Returns:** NumPy array of audio samples

### `whisper.pad_or_trim(array, length=480000)`

Pad or trim audio to fixed length (default 30 seconds at 16kHz).

**Parameters:**
- `array` (ndarray): Audio samples
- `length` (int): Target length in samples (default: 480000 = 30 seconds)

**Returns:** Padded or trimmed array

### `whisper.log_mel_spectrogram(audio, n_mels=80)`

Compute log-Mel spectrogram.

**Parameters:**
- `audio` (ndarray): Audio samples
- `n_mels` (int): Number of Mel bins (default: 80)

**Returns:** Tensor of shape (n_mels, n_frames)

## Output Writers

### `whisper.utils.get_writer(output_format, output_dir)`

Get writer for specific output format.

**Parameters:**
- `output_format` (str): Format ("txt", "vtt", "srt", "tsv", "json")
- `output_dir` (str): Directory to write to

**Returns:** Writer instance

**Example:**
```python
from whisper.utils import get_writer

writer = get_writer("srt", "./output")
writer(result, "audio.mp3")
```

### Available Output Formats

- **txt**: Plain text transcript
- **vtt**: WebVTT subtitle format
- **srt**: SubRip subtitle format
- **tsv**: Tab-separated values with timestamps
- **json**: Full JSON output with all metadata

## Model Information

### `whisper.available_models()`

Get list of available model names.

**Returns:** List of model names

**Example:**
```python
models = whisper.available_models()
print(models)  # ['tiny', 'base', 'small', 'medium', 'large', 'turbo', ...]
```

## Advanced Decoding

### `whisper.decode(model, mel, options)`

Low-level decoding function.

**Parameters:**
- `model`: Whisper model instance
- `mel` (Tensor): Log-Mel spectrogram
- `options` (DecodingOptions): Decoding configuration

**Returns:** DecodingResult

**Example:**
```python
from whisper import DecodingOptions

options = DecodingOptions(language="ja", task="transcribe")
result = whisper.decode(model, mel, options)
```

## Best Practices

### Temperature Fallback

Whisper tries multiple temperatures by default. If decoding fails at one temperature, it automatically tries the next:

```python
result = model.transcribe(
    "audio.mp3",
    temperature=(0.0, 0.2, 0.4, 0.6, 0.8, 1.0)
)
```

### Initial Prompt for Context

Provide context to improve accuracy:

```python
result = model.transcribe(
    "audio.mp3",
    initial_prompt="This is a meeting about AI and machine learning."
)
```

### Word-Level Timestamps

Enable for precise alignment:

```python
result = model.transcribe("audio.mp3", word_timestamps=True)
for segment in result["segments"]:
    for word in segment.get("words", []):
        print(f"{word['word']}: {word['start']:.2f}s - {word['end']:.2f}s")
```

### Reducing Hallucinations

Use hallucination detection:

```python
result = model.transcribe(
    "audio.mp3",
    hallucination_silence_threshold=0.5  # Skip silent sections
)
```
