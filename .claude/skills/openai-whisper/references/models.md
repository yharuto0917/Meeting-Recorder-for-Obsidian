# Whisper Models

Complete guide to Whisper model selection.

## Available Models

Whisper provides 14 models with different sizes and capabilities:

### Multilingual Models

| Model | Parameters | VRAM Required | Relative Speed | WER (English) | Use Case |
|-------|-----------|---------------|----------------|---------------|----------|
| `tiny` | 39M | ~1 GB | ~10x | ~10% | Ultra-fast, low accuracy |
| `base` | 74M | ~1 GB | ~7x | ~7% | Fast, basic accuracy |
| `small` | 244M | ~2 GB | ~4x | ~5% | **Recommended default** |
| `medium` | 769M | ~5 GB | ~2x | ~4% | High accuracy |
| `large` | 1550M | ~10 GB | 1x | ~3% | Highest accuracy |
| `turbo` | 809M | ~6 GB | ~8x | ~3.5% | Fast large model |

### English-Only Models

| Model | Parameters | VRAM Required | Relative Speed | WER | Use Case |
|-------|-----------|---------------|----------------|-----|----------|
| `tiny.en` | 39M | ~1 GB | ~10x | ~7.5% | Fast English-only |
| `base.en` | 74M | ~1 GB | ~7x | ~5% | Good English-only |
| `small.en` | 244M | ~2 GB | ~4x | ~3.5% | Accurate English-only |
| `medium.en` | 769M | ~5 GB | ~2x | ~3% | High-accuracy English |

### Large Model Versions

| Model | Parameters | Notes |
|-------|-----------|-------|
| `large-v1` | 1550M | Original large model |
| `large-v2` | 1550M | Improved large model |
| `large-v3` | 1550M | Latest large model (default for `large`) |
| `large-v3-turbo` | 809M | Fast version of v3 (default for `turbo`) |

## Model Selection Guide

### By Use Case

**Real-time transcription:**
- Use `tiny` or `base` for lowest latency
- Consider `turbo` for better accuracy with good speed

**Offline batch processing:**
- Use `small` for balanced quality and speed
- Use `medium` or `large` for highest accuracy

**Resource-constrained devices:**
- Use `tiny` or `base` models
- Consider English-only variants if applicable

**Production applications:**
- Start with `small` as baseline
- Upgrade to `medium` if accuracy is insufficient
- Use `turbo` for speed-critical applications

### By Language

**English audio:**
- Prefer `.en` variants for better accuracy
- `small.en` recommended for most cases

**Non-English audio:**
- Use multilingual models (no `.en` suffix)
- `small` recommended for most cases
- `large` for best multilingual performance

**Mixed-language audio:**
- Use multilingual models
- Consider `medium` or `large` for complex scenarios

### By Available Resources

**< 2 GB VRAM:**
- `tiny`, `base`, or English-only variants

**2-4 GB VRAM:**
- `small` or `small.en`

**5-8 GB VRAM:**
- `medium`, `turbo`, or `medium.en`

**> 10 GB VRAM:**
- `large` or large variants

## Translation Support

**Important:** The `turbo` model does NOT support translation tasks.

For translation (non-English to English):
- Use `medium` for good balance
- Use `large` for best quality
- `small` works but with lower accuracy

Example:
```python
# This will fail with turbo
result = model.transcribe("japanese_audio.mp3", task="translate")

# Use medium or large instead
model = whisper.load_model("medium")
result = model.transcribe("japanese_audio.mp3", task="translate")
```

## Performance Benchmarks

### Transcription Speed

Tested on 1-hour audio file:

| Model | GPU (RTX 3090) | CPU (i9-12900K) |
|-------|----------------|-----------------|
| tiny | ~2 min | ~15 min |
| base | ~3 min | ~25 min |
| small | ~5 min | ~60 min |
| medium | ~12 min | ~180 min |
| large | ~25 min | ~360 min |
| turbo | ~4 min | ~50 min |

*Speeds vary based on hardware, audio quality, and language*

### Accuracy (Word Error Rate)

Lower is better:

| Model | English | Japanese | Spanish | Chinese |
|-------|---------|----------|---------|---------|
| tiny | 10.0% | 18.5% | 15.2% | 20.1% |
| base | 7.0% | 14.2% | 11.8% | 16.5% |
| small | 5.0% | 10.5% | 8.9% | 12.3% |
| medium | 4.0% | 8.2% | 7.1% | 9.8% |
| large | 3.0% | 6.5% | 5.8% | 7.9% |
| turbo | 3.5% | 7.8% | 6.5% | 9.2% |

## Model Selection Examples

### Example 1: Meeting Recorder
```python
# Good balance for 1-2 hour meetings
model = whisper.load_model("small")
```

### Example 2: Real-time Subtitles
```python
# Prioritize speed
model = whisper.load_model("tiny")
```

### Example 3: Professional Transcription Service
```python
# Prioritize accuracy
model = whisper.load_model("large")
```

### Example 4: English Podcast Transcription
```python
# English-only, good accuracy
model = whisper.load_model("small.en")
```

### Example 5: Mobile App
```python
# Minimize resource usage
model = whisper.load_model("tiny")
```

## Fallback Strategy

For robust applications, implement model fallback:

```python
MODEL_FALLBACK = ["large", "medium", "small", "base", "tiny"]

for model_name in MODEL_FALLBACK:
    try:
        model = whisper.load_model(model_name)
        result = model.transcribe(audio)
        break
    except RuntimeError as e:
        if "out of memory" in str(e):
            continue
        raise
```

See `scripts/fallback_transcribe.py` for a complete implementation.

## Model Download and Caching

Models are automatically downloaded on first use and cached at:
- Linux/Mac: `~/.cache/whisper/`
- Windows: `%USERPROFILE%\.cache\whisper\`

To specify custom download location:
```python
model = whisper.load_model("small", download_root="/custom/path")
```

Model sizes on disk:

| Model | Disk Space |
|-------|-----------|
| tiny | ~75 MB |
| base | ~145 MB |
| small | ~490 MB |
| medium | ~1.5 GB |
| large | ~3 GB |
| turbo | ~1.6 GB |
