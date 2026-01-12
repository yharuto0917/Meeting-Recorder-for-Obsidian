# Output Formats

Whisper supports multiple output formats for different use cases.

## Supported Formats

- **txt**: Plain text transcript
- **vtt**: WebVTT subtitle format
- **srt**: SubRip subtitle format
- **tsv**: Tab-separated values with timestamps
- **json**: Complete JSON output with all metadata

## Using Output Formats

### Command Line

```bash
# Single format
whisper audio.mp3 --output_format txt

# Multiple formats
whisper audio.mp3 --output_format all

# Specify output directory
whisper audio.mp3 --output_format srt --output_dir ./subtitles
```

### Python API

```python
from whisper.utils import get_writer

# Transcribe
model = whisper.load_model("turbo")
result = model.transcribe("audio.mp3")

# Write output
writer = get_writer("srt", "./output")
writer(result, "audio.mp3")
```

## Format Details

### TXT - Plain Text

**Use case:** Simple transcripts, note-taking, text analysis

**Output:**
```
This is the complete transcription of the audio file.
All text is concatenated into a single block.
No timestamps or metadata included.
```

**Pros:**
- Simplest format
- Easy to read and process
- Smallest file size

**Cons:**
- No timing information
- No speaker identification
- No segment boundaries

**Example usage:**
```python
writer = get_writer("txt", "./output")
writer(result, "audio.mp3")
# Creates: audio.txt
```

### VTT - WebVTT

**Use case:** Web video subtitles, HTML5 players

**Output:**
```
WEBVTT

00:00:00.000 --> 00:00:03.520
This is the first subtitle segment.

00:00:03.520 --> 00:00:07.840
This is the second segment with timing information.
```

**Pros:**
- Web standard (HTML5 `<video>` tag)
- Supports styling and positioning
- Human-readable

**Cons:**
- Slightly more complex than SRT
- Not universally supported in older players

**Example usage:**
```python
writer = get_writer("vtt", "./output")
writer(result, "audio.mp3")
# Creates: audio.vtt
```

### SRT - SubRip

**Use case:** Video subtitles, most video players

**Output:**
```
1
00:00:00,000 --> 00:00:03,520
This is the first subtitle segment.

2
00:00:03,520 --> 00:00:07,840
This is the second segment with timing information.
```

**Pros:**
- Most widely supported subtitle format
- Works with nearly all video players
- Simple, human-readable

**Cons:**
- No styling support
- Limited metadata

**Example usage:**
```python
writer = get_writer("srt", "./output")
writer(result, "audio.mp3")
# Creates: audio.srt
```

### TSV - Tab-Separated Values

**Use case:** Data analysis, spreadsheets, database import

**Output:**
```
start	end	text
0.000	3.520	This is the first segment.
3.520	7.840	This is the second segment.
```

**Pros:**
- Easy to import into spreadsheets/databases
- Machine-readable
- Includes precise timestamps

**Cons:**
- Requires parsing
- Not human-friendly

**Example usage:**
```python
writer = get_writer("tsv", "./output")
writer(result, "audio.mp3")
# Creates: audio.tsv
```

**Processing TSV:**
```python
import pandas as pd

df = pd.read_csv("audio.tsv", sep="\t")
print(df.head())
```

### JSON - Full Metadata

**Use case:** APIs, detailed analysis, archival

**Output:**
```json
{
  "text": "Complete transcription text...",
  "segments": [
    {
      "id": 0,
      "seek": 0,
      "start": 0.0,
      "end": 3.52,
      "text": " This is the first segment.",
      "tokens": [50364, 639, 307, 264, 700, 9469, 13, 50540],
      "temperature": 0.0,
      "avg_logprob": -0.28,
      "compression_ratio": 1.42,
      "no_speech_prob": 0.01
    }
  ],
  "language": "en"
}
```

**Pros:**
- Complete information (tokens, probabilities, etc.)
- Structured data
- Easy to parse programmatically

**Cons:**
- Largest file size
- Not human-friendly
- Contains technical details

**Example usage:**
```python
writer = get_writer("json", "./output")
writer(result, "audio.mp3")
# Creates: audio.json
```

**Reading JSON:**
```python
import json

with open("audio.json", "r") as f:
    data = json.load(f)

# Access segments
for segment in data["segments"]:
    print(f"{segment['start']:.2f}s: {segment['text']}")
```

## Format Comparison

| Feature | TXT | VTT | SRT | TSV | JSON |
|---------|-----|-----|-----|-----|------|
| Timestamps | ✗ | ✓ | ✓ | ✓ | ✓ |
| Human-readable | ✓ | ✓ | ✓ | ~ | ✗ |
| Video subtitles | ✗ | ✓ | ✓ | ✗ | ✗ |
| Machine-parsable | ✓ | ~ | ~ | ✓ | ✓ |
| File size | Smallest | Small | Small | Medium | Largest |
| Metadata | ✗ | ✗ | ✗ | ✗ | ✓ |
| Probabilities | ✗ | ✗ | ✗ | ✗ | ✓ |
| Tokens | ✗ | ✗ | ✗ | ✗ | ✓ |

## Word-Level Timestamps

Enable word-level timestamps for precise alignment:

```python
result = model.transcribe("audio.mp3", word_timestamps=True)
```

This adds word-level timing to the JSON output:

```json
{
  "segments": [
    {
      "words": [
        {"word": "Hello", "start": 0.0, "end": 0.5, "probability": 0.95},
        {"word": "world", "start": 0.5, "end": 1.0, "probability": 0.98}
      ]
    }
  ]
}
```

**Note:** Word timestamps are only available in JSON output.

## Custom Output Processing

### Example 1: Custom Subtitle Format

```python
result = model.transcribe("audio.mp3")

with open("custom.txt", "w") as f:
    for segment in result["segments"]:
        timestamp = f"[{segment['start']:.1f}s]"
        text = segment["text"].strip()
        f.write(f"{timestamp} {text}\n")
```

Output:
```
[0.0s] This is the first segment.
[3.5s] This is the second segment.
```

### Example 2: Markdown with Timestamps

```python
result = model.transcribe("audio.mp3")

with open("transcript.md", "w") as f:
    f.write("# Transcript\n\n")
    for i, segment in enumerate(result["segments"], 1):
        start_time = f"{int(segment['start'] // 60):02d}:{int(segment['start'] % 60):02d}"
        f.write(f"**{start_time}** - {segment['text'].strip()}\n\n")
```

Output:
```markdown
# Transcript

**00:00** - This is the first segment.

**00:03** - This is the second segment.
```

### Example 3: Extract High-Confidence Segments

```python
result = model.transcribe("audio.mp3")

high_confidence = [
    segment for segment in result["segments"]
    if segment.get("avg_logprob", -1) > -0.5
]

for segment in high_confidence:
    print(f"{segment['text']} (confidence: {segment['avg_logprob']:.2f})")
```

## Batch Processing with Multiple Formats

```python
import whisper
from whisper.utils import get_writer

model = whisper.load_model("turbo")
result = model.transcribe("audio.mp3")

# Save in all formats
formats = ["txt", "vtt", "srt", "tsv", "json"]
for fmt in formats:
    writer = get_writer(fmt, "./output")
    writer(result, "audio.mp3")

print("Saved in all formats")
```

## Best Practices

### For Video Subtitles
Use **SRT** or **VTT**:
- SRT for maximum compatibility
- VTT for web-based players

### For Analysis
Use **JSON** or **TSV**:
- JSON for complete metadata
- TSV for simple spreadsheet analysis

### For Documentation
Use **TXT** or custom Markdown:
- TXT for simple transcripts
- Custom format for styled output

### For Archival
Save **JSON**:
- Contains complete information
- Can regenerate other formats later
- Preserves confidence scores
