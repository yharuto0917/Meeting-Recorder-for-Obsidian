# Supported Languages

Whisper supports 99 languages for transcription. This document lists all supported languages and their language codes.

## Using Language Codes

Specify language in transcription:
```python
result = model.transcribe("audio.mp3", language="ja")  # Japanese
```

Auto-detect if not specified:
```python
result = model.transcribe("audio.mp3")  # Auto-detect
```

## Complete Language List

| Language | Code | Alternative Names |
|----------|------|-------------------|
| English | `en` | |
| Chinese | `zh` | Mandarin |
| German | `de` | |
| Spanish | `es` | Castilian |
| Russian | `ru` | |
| Korean | `ko` | |
| French | `fr` | |
| Japanese | `ja` | |
| Portuguese | `pt` | |
| Turkish | `tr` | |
| Polish | `pl` | |
| Catalan | `ca` | |
| Dutch | `nl` | |
| Arabic | `ar` | |
| Swedish | `sv` | |
| Italian | `it` | |
| Indonesian | `id` | |
| Hindi | `hi` | |
| Finnish | `fi` | |
| Vietnamese | `vi` | |
| Hebrew | `he` | |
| Ukrainian | `uk` | |
| Greek | `el` | |
| Malay | `ms` | |
| Czech | `cs` | |
| Romanian | `ro` | |
| Danish | `da` | |
| Hungarian | `hu` | |
| Tamil | `ta` | |
| Norwegian | `no` | |
| Thai | `th` | |
| Urdu | `ur` | |
| Croatian | `hr` | |
| Bulgarian | `bg` | |
| Lithuanian | `lt` | |
| Latin | `la` | |
| Maori | `mi` | |
| Malayalam | `ml` | |
| Welsh | `cy` | |
| Slovak | `sk` | |
| Telugu | `te` | |
| Persian | `fa` | |
| Latvian | `lv` | |
| Bengali | `bn` | |
| Serbian | `sr` | |
| Azerbaijani | `az` | |
| Slovenian | `sl` | |
| Kannada | `kn` | |
| Estonian | `et` | |
| Macedonian | `mk` | |
| Breton | `br` | |
| Basque | `eu` | |
| Icelandic | `is` | |
| Armenian | `hy` | |
| Nepali | `ne` | |
| Mongolian | `mn` | |
| Bosnian | `bs` | |
| Kazakh | `kk` | |
| Albanian | `sq` | |
| Swahili | `sw` | |
| Galician | `gl` | |
| Marathi | `mr` | |
| Punjabi | `pa` | |
| Sinhala | `si` | |
| Khmer | `km` | |
| Shona | `sn` | |
| Yoruba | `yo` | |
| Somali | `so` | |
| Afrikaans | `af` | |
| Occitan | `oc` | |
| Georgian | `ka` | |
| Belarusian | `be` | |
| Tajik | `tg` | |
| Sindhi | `sd` | |
| Gujarati | `gu` | |
| Amharic | `am` | |
| Yiddish | `yi` | |
| Lao | `lo` | |
| Uzbek | `uz` | |
| Faroese | `fo` | |
| Haitian Creole | `ht` | Haitian |
| Pashto | `ps` | |
| Turkmen | `tk` | |
| Norwegian Nynorsk | `nn` | |
| Maltese | `mt` | |
| Sanskrit | `sa` | |
| Luxembourgish | `lb` | |
| Myanmar | `my` | Burmese |
| Tibetan | `bo` | |
| Tagalog | `tl` | |
| Malagasy | `mg` | |
| Assamese | `as` | |
| Tatar | `tt` | |
| Hawaiian | `haw` | |
| Lingala | `ln` | |
| Hausa | `ha` | |
| Bashkir | `ba` | |
| Javanese | `jw` | |
| Sundanese | `su` | |

## Language Detection

Detect language automatically:

```python
import whisper

model = whisper.load_model("turbo")
audio = whisper.load_audio("audio.mp3")
audio = whisper.pad_or_trim(audio)
mel = whisper.log_mel_spectrogram(audio).to(model.device)

_, probs = model.detect_language(mel)
detected_lang = max(probs, key=probs.get)
print(f"Detected: {detected_lang}")
```

Or use the detection script:
```bash
python scripts/detect_language.py audio.mp3
```

## Special Considerations

### Languages Without Spaces

Chinese, Japanese, and Thai don't typically use spaces between words. Whisper handles these specially:

```python
# Japanese transcription with word timestamps
result = model.transcribe("japanese.mp3", language="ja", word_timestamps=True)

# Words are segmented by character boundaries, not spaces
for segment in result["segments"]:
    for word in segment.get("words", []):
        print(word)
```

### Dialect Support

Some language codes represent multiple dialects:

- `zh`: Mandarin Chinese (primary), also works with Cantonese
- `ar`: Modern Standard Arabic and major dialects
- `es`: Works with most Spanish dialects (European, Latin American)
- `pt`: Works with both European and Brazilian Portuguese
- `en`: Works with all major English dialects (US, UK, Australian, etc.)

### Translation Language Pairs

Translation always outputs English, regardless of source language:

```python
# Chinese to English
result = model.transcribe("chinese.mp3", language="zh", task="translate")

# Japanese to English
result = model.transcribe("japanese.mp3", language="ja", task="translate")

# Spanish to English
result = model.transcribe("spanish.mp3", language="es", task="translate")
```

## Language Performance

### High-Accuracy Languages

These languages typically achieve <5% WER with `large` model:

- English, Spanish, French, German, Italian, Portuguese
- Russian, Polish, Dutch, Turkish
- Japanese, Korean, Chinese (Mandarin)

### Medium-Accuracy Languages

These languages typically achieve 5-10% WER:

- Arabic, Hindi, Indonesian, Thai, Vietnamese
- Czech, Romanian, Swedish, Finnish, Hungarian

### Lower-Resource Languages

These languages may have higher error rates (>10% WER):

- Many African languages (Hausa, Shona, Yoruba)
- Some Central Asian languages (Tajik, Turkmen, Uzbek)
- Pacific languages (Hawaiian, Maori)
- Historical languages (Sanskrit, Latin)

## Improving Accuracy for Specific Languages

### Use Initial Prompt

Provide language-specific context:

```python
# Japanese meeting
result = model.transcribe(
    "meeting.mp3",
    language="ja",
    initial_prompt="これは会議の録音です。"  # "This is a meeting recording."
)

# Spanish medical
result = model.transcribe(
    "consultation.mp3",
    language="es",
    initial_prompt="Consulta médica sobre diagnóstico y tratamiento."
)
```

### Choose Right Model

For best results with non-English languages:

- Use multilingual models (not `.en` variants)
- Prefer `medium` or `large` for better accuracy
- `small` is usually sufficient for high-resource languages

### Specify Language Explicitly

Auto-detection can sometimes misidentify similar languages. Explicitly specify when known:

```python
# Don't rely on auto-detection for similar languages
result = model.transcribe("audio.mp3", language="sr")  # Serbian, not Croatian
result = model.transcribe("audio.mp3", language="no")  # Norwegian, not Danish
```
