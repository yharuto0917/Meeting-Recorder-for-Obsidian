# AI Meeting Recorder for Obsidian

AI-powered meeting transcription and summarization plugin for Obsidian, using OpenAI Whisper and Google Gemini API.

## Features

- 🎤 **Audio Recording**: Record meetings directly from Obsidian with Web Audio API
- 📝 **Automatic Transcription**: High-quality transcription using OpenAI Whisper (local processing)
- 👥 **Speaker Identification**: Optional speaker diarization with Pyannote
- ✨ **AI Summarization**: Intelligent meeting summaries with Google Gemini API
- 🔒 **Privacy First**: Audio processing happens locally, only text sent to cloud
- 📄 **Markdown Output**: Auto-generated meeting notes in customizable templates

## Architecture

This project uses a two-tier architecture:

1. **TypeScript Frontend** (Obsidian Plugin)
   - Audio recording with Web Audio API
   - Communication with Python backend via JSON-RPC
   - Markdown note generation and saving

2. **Python Backend** (Local Processing)
   - Transcription with OpenAI Whisper (offline)
   - Summarization with Gemini API (online)
   - Launched as child process from TypeScript

## Installation

### Prerequisites

- Obsidian 0.15.0 or later
- Python 3.9 or later
- `uv` package manager (recommended) or `pip`

### Setup

1. Clone this repository into your Obsidian plugins folder:
```bash
cd /path/to/vault/.obsidian/plugins
git clone https://github.com/yourusername/Meeting-Recorder-for-Obsidian.git
cd Meeting-Recorder-for-Obsidian
```

2. Install TypeScript dependencies:
```bash
npm install
# or
pnpm install
```

3. Install Python dependencies:
```bash
cd python
uv pip install -e .
# or
pip install -e .
```

4. Build the plugin:
```bash
npm run build
```

5. Enable the plugin in Obsidian settings

## Development

### TypeScript Development

```bash
npm run dev          # Development mode (watch build)
npm run build        # Production build
npm test             # Run Jest tests
npm run lint         # Run ESLint
```

### Python Development

```bash
cd python
uv pip install -e ".[dev]"     # Install with dev dependencies
pytest                          # Run tests
black .                         # Format code
mypy .                          # Type checking
```

## Configuration

After installation, configure the plugin in Obsidian settings:

1. **Gemini API Key**: Required for summarization
2. **Whisper Model**: Choose from tiny, base, small, medium, large
3. **Audio Settings**: Sample rate, bit depth, channels
4. **Save Paths**: Configure where to save recordings and notes
5. **Template**: Customize the output markdown template

## Usage

1. Click the microphone icon in the sidebar
2. Enter meeting name and start recording
3. Click stop when finished
4. Choose processing options:
   - Transcription only
   - Transcription + AI summary
5. Wait for processing to complete
6. View the generated meeting note in your vault

## Privacy & Security

- **Audio Data**: Processed 100% locally with Whisper
- **API Keys**: Encrypted and stored locally
- **Cloud Communication**: Only transcribed text sent to Gemini API
- **Temporary Files**: Automatically deleted after processing

## License

MIT License - See [LICENSE](LICENSE) file for details

## Credits

- [OpenAI Whisper](https://github.com/openai/whisper) - Speech recognition
- [Pyannote Audio](https://github.com/pyannote/pyannote-audio) - Speaker diarization
- [Google Gemini API](https://ai.google.dev/) - AI summarization
- [Obsidian](https://obsidian.md/) - Knowledge base platform

## Contributing

Contributions are welcome! Please read [CONTRIBUTING.md](CONTRIBUTING.md) for details.

## Support

For bug reports and feature requests, please use [GitHub Issues](https://github.com/yourusername/Meeting-Recorder-for-Obsidian/issues).
