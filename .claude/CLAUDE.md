# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## プロジェクト概要

AI Meeting Recorder for Obsidian - OpenAI WhisperとGemini APIを活用した自動議事録作成Obsidianプラグイン

## 詳細な要件定義書
@ai_meeting_recorder_requirements.md を参照しなさい

## 詳細なシステム設計書
@ai_meeting_recorder_design.md を参照しなさい

### アーキテクチャ

このプロジェクトは2層構成:

1. **TypeScript フロントエンド** (Obsidian Plugin API)
   - Web Audio APIを使用した音声録音
   - Pythonバックエンドとの通信 (JSON-RPC)
   - Markdownノート生成とObsidianへの保存

2. **Python バックエンド** (ローカル処理)
   - OpenAI Whisperによる文字起こし (オフライン)
   - Gemini APIによる要約生成 (オンライン)
   - TypeScriptからChild processとして起動

### データフロー

```
録音(TypeScript/Web Audio API)
  → WAVファイル保存
  → Python起動
  → Whisper文字起こし(ローカル)
  → Gemini要約(API)
  → Markdown生成(TypeScript)
  → Obsidianノート保存
```

## 開発コマンド

### TypeScript側
```bash
pnpm install           # 依存関係のインストール
pnpm run dev          # 開発モード(ウォッチビルド)
pnpm run build        # プロダクションビルド
pnpm test             # Jestテスト実行
```

### Python側
```bash
# uvxを使用した環境セットアップ
uvx --python 3.14 <command>

# Whisperのインストール
uv install openai-whisper

# Gemini APIのインストール
uv install google-genai

# テスト実行
uv run unittest discover
```

### GitHub
```bash
# リポジトリ作成
gh repo create

# プルリクエスト作成
gh pr create

# プッシュ
gh repo push

# プルリクエスト
gh pr list

#
```

## 重要な技術的制約

### セキュリティとプライバシー
- **音声データ**: すべてローカル処理 (Whisper)。クラウドには送信しない
- **APIキー**: ローカル暗号化保存必須
- **一時ファイル**: 処理完了後に確実に削除
- テキストデータのみGemini APIに送信

### パフォーマンス要件
- 録音遅延: 100ms以下
- 文字起こし処理時間: 録音時間の1/2以下が目標
- UI応答時間: 1秒以内
- 最大録音時間: 3時間

### プロセス間通信
- TypeScript → Python: Child process + JSON-RPC
- データ受け渡し: ファイルベース (音声ファイル、結果JSON)
- エラーハンドリング: 各ステップで詳細なエラー情報を返す

## Whisperモデル選択

複数モデルをサポート (サイズと精度のトレードオフ):
- `tiny`: 最速、低精度
- `base`: 高速、基本精度
- `small`: バランス型 (推奨デフォルト)
- `medium`: 高精度、やや遅い
- `large`: 最高精度、最も遅い

エラー時は軽量モデルへのフォールバック機能を実装すること。

## エラーハンドリング戦略

1. **マイク権限エラー**: 権限設定ガイドを表示
2. **Whisperエラー**: 軽量モデルへの切り替えを提案
3. **Gemini APIエラー**:
   - レート制限: 30秒待機後に再試行
   - 認証エラー: APIキー再入力を促す
   - ネットワークエラー: オフライン基本要約を提供
4. **ファイル保存エラー**: 代替保存場所の選択を提示

## テンプレート設計

### 出力Markdownフォーマット
```markdown
---
created: YYYY-MM-DD HH:mm
meeting: [会議名]
participants: [参加者]
---

# [会議タイトル]

## 要約
[Gemini生成要約]

## 重要ポイント
- [ポイント1]
- [ポイント2]

## アクションアイテム
- [ ] [タスク1]
- [ ] [タスク2]

## 全文書き起こし
[Whisper生成テキスト]
```

ユーザーがカスタマイズ可能なテンプレートシステムを実装すること。

## ライセンスとコンプライアンス

- **プロジェクトライセンス**: MIT
- **依存ライブラリ**: MITと互換性のあるライセンスのみ使用
- **GDPR準拠**: 企業利用を考慮した設計
- **プラットフォーム**: Windows 10+, macOS 10.15+, Ubuntu 20.04+

## 品質目標

- 文字起こし精度: 95%以上 (日本語)
- クラッシュ率: 0.1%以下
- ユーザー満足度: 4.0以上 (5点満点)

## Build制約
- 全ての変更に対してPull Requestを作成すること
- Pull Requestは英語で作成すること
- Pull Requestをもってユーザーによるコードレビューとする
- Pull Requestは変更を簡潔に記述しなさい
- commitはcommit-guideのSkillsを参照して簡潔に記述しなさい
- Gemini APIを使用する際は、必ず google-genai skills を参照すること
- Obsidianプラグインの開発に関しては、必ず obsidian-plugin-dev skills を参照すること
- Whisperを使用する際は、必ず openai-whisper skills を参照すること