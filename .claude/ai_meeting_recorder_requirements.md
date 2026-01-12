# AI自動議事録作成Obsidianプラグイン 要件定義書

## 1. プロジェクト概要

### 1.1 プロジェクト名
AI Meeting Recorder for Obsidian

### 1.2 目的
OpenAI WhisperとGemini APIを活用し、会議の音声録音から自動的に文字起こしと要約を生成し、Obsidianのノートとして保存するプラグインの開発

### 1.3 背景
- ビジネスパーソンの議事録作成業務の効率化
- オンデバイス処理によるプライバシー保護
- オープンソースによる透明性と拡張性の確保

## 2. 対象ユーザー

### 2.1 主要ターゲット
- **年齢層**: 20代〜60代のビジネスパーソン
- **職種**: 会議が多い職種（マネージャー、コンサルタント、営業、エンジニア等）
- **技術レベル**: 基本的なObsidian操作ができるレベル

### 2.2 ユーザーニーズ
- 会議中のメモ取り負担軽減
- 議事録作成時間の短縮
- 重要なポイントの見落とし防止
- 過去の議事録の検索・参照の効率化

## 3. 機能要件

### 3.1 必須機能（MVP）

#### 3.1.1 音声録音機能
- デバイスマイクからの音声録音
- 録音開始/停止の手動制御
- 録音時間の表示
- 音声品質の選択（44.1kHz/48kHz、16bit/24bit）

#### 3.1.2 文字起こし機能
- OpenAI Whisperによる音声→テキスト変換
- 複数のWhisperモデル選択対応（tiny, base, small, medium, large）
- 日本語・英語の自動言語検出
- 話者識別（基本レベル）

#### 3.1.3 AI要約機能
- Gemini APIによる議事録要約生成
- カスタマイズ可能な要約テンプレート
- 重要ポイントの抽出
- アクションアイテムの識別

#### 3.1.4 ノート出力機能
- Markdownフォーマットでの出力
- Obsidianノートとしての自動保存
- メタデータ（日時、参加者、会議名等）の付与
- カスタマイズ可能な出力テンプレート

### 3.2 拡張機能（将来実装）

#### 3.2.1 高度な音声処理
- ノイズキャンセリング
- 音声の自動レベル調整
- 複数話者の精密な識別

#### 3.2.2 統合機能
- カレンダー連携（会議情報の自動取得）
- 他のObsidianプラグインとの連携
- 外部タスク管理ツールとの連携

## 4. 非機能要件

### 4.1 性能要件
- 録音遅延: 100ms以下
- 文字起こし処理時間: 録音時間の1/2以下（目安）
- UI応答時間: 1秒以内
- 同時録音時間: 最大3時間

### 4.2 可用性要件
- オフライン動作: Whisper処理は完全オフライン
- 安定性: 連続3時間の録音でも安定動作
- 復旧性: 異常終了時の録音データ保護

### 4.3 セキュリティ要件
- APIキーのローカル暗号化保存
- 音声データの一時ファイル自動削除
- ネットワーク通信はGemini APIのみ

### 4.4 ユーザビリティ要件
- 直感的なUI設計
- ワンクリック録音開始
- 進捗表示とキャンセル機能
- エラーメッセージの日本語表示

## 5. 技術要件

### 5.1 開発環境
- **フロントエンド**: TypeScript 4.9+
- **バックエンド**: Python 3.9+
- **フレームワーク**: Obsidian Plugin API
- **ビルドツール**: Rollup, esbuild

### 5.2 依存ライブラリ

#### TypeScript側
- Obsidian API
- Web Audio API
- Electron APIs
- DOM manipulation libraries

#### Python側
- OpenAI Whisper
- Google Generative AI (Gemini)
- Audio processing libraries (librosa, pyaudio)
- HTTP client libraries (requests)

### 5.3 外部サービス
- **Gemini API**: テキスト要約・分析
- **OpenAI Whisper**: ローカル音声認識

## 6. システム構成

### 6.1 アーキテクチャ概要
```
┌─────────────────┐    ┌─────────────────┐    ┌─────────────────┐
│   Obsidian UI   │    │  Python Backend │    │   Gemini API    │
│   (TypeScript)  │◄──►│   (Local)       │◄──►│   (Cloud)       │
└─────────────────┘    └─────────────────┘    └─────────────────┘
         │                       │
         ▼                       ▼
┌─────────────────┐    ┌─────────────────┐
│   Audio Input   │    │ Whisper Engine  │
│   (Microphone)  │    │   (Local)       │
└─────────────────┘    └─────────────────┘
```

### 6.2 プロセス間通信
- TypeScript ↔ Python: Child process + JSON-RPC
- ファイルベース通信（音声ファイル、結果JSON）

### 6.3 データフロー
1. **録音**: TypeScript → Web Audio API → WAVファイル保存
2. **文字起こし**: Python → Whisper → テキスト出力
3. **要約**: Python → Gemini API → 要約テキスト
4. **出力**: TypeScript → Markdown生成 → Obsidianノート保存

### 6.4 システム動作フロー

```mermaid
flowchart TD
    A[プラグイン起動] --> B{初期設定済み?}
    B -->|No| C[設定画面表示]
    C --> D[APIキー・モデル設定]
    D --> E[設定保存]
    E --> F[メイン画面表示]
    B -->|Yes| F
    
    F --> G[録音開始ボタン押下]
    G --> H[マイク権限確認]
    H --> I{権限あり?}
    I -->|No| J[権限エラー表示]
    J --> F
    I -->|Yes| K[Web Audio API初期化]
    
    K --> L[録音開始]
    L --> M[音声データ取得]
    M --> N[リアルタイム波形表示]
    N --> O{録音停止?}
    O -->|No| M
    O -->|Yes| P[WAVファイル保存]
    
    P --> Q[Python子プロセス起動]
    Q --> R[音声ファイルをPythonに渡す]
    R --> S[Whisperモデル読み込み]
    S --> T[文字起こし実行]
    T --> U{文字起こし成功?}
    U -->|No| V[エラーハンドリング]
    V --> W[エラー表示]
    W --> F
    
    U -->|Yes| X[テキストデータ取得]
    X --> Y[Gemini API呼び出し]
    Y --> Z{API成功?}
    Z -->|No| AA[APIエラーハンドリング]
    AA --> BB[基本テンプレート使用]
    BB --> CC[Markdownファイル生成]
    Z -->|Yes| DD[要約テキスト取得]
    DD --> CC
    
    CC --> EE[メタデータ付与]
    EE --> FF[Obsidianノート保存]
    FF --> GG[一時ファイル削除]
    GG --> HH[完了通知表示]
    HH --> F
```

### 6.5 コンポーネント間通信フロー

```mermaid
sequenceDiagram
    participant UI as TypeScript UI
    participant Audio as Web Audio API
    participant FS as File System
    participant PY as Python Backend
    participant Whisper as Whisper Engine
    participant Gemini as Gemini API
    participant Obs as Obsidian

    UI->>Audio: 録音開始
    Audio->>Audio: 音声データ収集
    UI->>Audio: 録音停止
    Audio->>FS: WAVファイル保存
    FS-->>UI: ファイルパス返却
    
    UI->>PY: 処理開始要求
    Note over UI,PY: JSON-RPC通信
    PY->>FS: 音声ファイル読み込み
    PY->>Whisper: 文字起こし要求
    Whisper-->>PY: テキスト返却
    
    PY->>Gemini: 要約生成要求
    Note over PY,Gemini: HTTPS API
    Gemini-->>PY: 要約テキスト返却
    
    PY-->>UI: 処理結果返却
    UI->>Obs: Markdownノート作成
    UI->>FS: 一時ファイル削除
    UI->>UI: 完了通知表示
```

### 6.6 エラーハンドリングフロー

```mermaid
sequenceDiagram
    participant User as ユーザー
    participant UI as TypeScript UI
    participant Audio as Audio API
    participant PY as Python Backend
    participant Whisper as Whisper Engine
    participant Gemini as Gemini API
    participant FS as File System

    User->>UI: 録音開始
    UI->>Audio: マイク権限要求
    
    alt マイク権限エラー
        Audio-->>UI: 権限拒否エラー
        UI->>UI: エラー状態設定
        UI->>User: 権限設定ガイド表示
        Note over User,UI: "マイクの使用を許可してください"
        User->>UI: 設定後に再試行
        UI->>Audio: 権限再要求
    end
    
    Audio-->>UI: 権限許可
    UI->>Audio: 録音開始
    
    alt 録音デバイスエラー
        Audio-->>UI: デバイスエラー
        UI->>UI: エラーログ記録
        UI->>User: デバイス確認ダイアログ表示
        Note over User,UI: "マイクが正しく接続されているか確認してください"
        User->>UI: デバイス確認後に再試行
    else 録音成功
        Audio-->>UI: 録音データ
        User->>UI: 録音停止
        UI->>FS: WAVファイル保存
        UI->>PY: 処理開始要求
    end
    
    PY->>Whisper: 文字起こし実行
    
    alt Whisperエラー
        Whisper-->>PY: 処理失敗エラー
        PY->>PY: エラー詳細ログ
        PY-->>UI: Whisperエラー通知
        UI->>User: モデル選択ダイアログ表示
        Note over User,UI: "軽量モデルに変更しますか？"
        User->>UI: モデル変更承認
        UI->>PY: 新しいモデルで再実行
        PY->>Whisper: 軽量モデルで再処理
    end
    
    Whisper-->>PY: 文字起こし結果
    PY->>Gemini: 要約生成要求
    
    alt Gemini APIエラー
        Gemini-->>PY: APIエラー (レート制限/認証/ネットワーク)
        PY->>PY: エラー種類判定
        PY-->>UI: APIエラー通知
        
        alt レート制限エラー
            UI->>User: 待機ダイアログ表示
            Note over User,UI: "API制限のため30秒後に再試行します"
            UI->>UI: 30秒待機
            UI->>PY: 再試行要求
            PY->>Gemini: 再要求
        else 認証エラー
            UI->>User: APIキー確認ダイアログ表示
            User->>UI: 新しいAPIキー入力
            UI->>PY: 新しいキーで再試行
        else ネットワークエラー
            UI->>User: オフライン要約選択ダイアログ
            Note over User,UI: "オフラインで基本要約を作成しますか？"
            User->>UI: オフライン要約承認
            PY->>PY: ローカル要約生成
        end
    end
    
    alt 要約成功
        Gemini-->>PY: 要約結果
    else オフライン要約
        PY->>PY: テンプレートベース要約生成
    end
    
    PY-->>UI: 最終結果
    UI->>FS: Markdownノート作成
    
    alt ファイル保存エラー
        FS-->>UI: 保存失敗エラー
        UI->>User: 保存場所選択ダイアログ
        Note over User,UI: "別の場所に保存しますか？"
        User->>UI: 代替保存場所選択
        UI->>FS: 代替場所に保存
    end
    
    FS-->>UI: 保存完了
    UI->>FS: 一時ファイル削除
    UI->>User: 完了通知表示
    Note over User,UI: "議事録が正常に作成されました"
```

## 7. ユーザーインターフェース要件

### 7.1 メイン画面
- 録音ボタン（大きく目立つデザイン）
- 録音時間表示
- 進捗インジケーター
- 設定アクセスボタン

### 7.2 設定画面
- APIキー設定（Gemini）
- Whisperモデル選択
- 音質設定
- テンプレート設定
- 保存先フォルダ設定

### 7.3 処理状況画面
- リアルタイム処理状況
- 各ステップの進捗表示
- キャンセル機能
- エラー表示

## 8. セキュリティ・プライバシー要件

### 8.1 データ保護
- 音声データの暗号化（録音中）
- APIキーの安全な保存
- 一時ファイルの確実な削除

### 8.2 プライバシー保護
- 音声データのローカル処理（Whisper）
- テキストのみクラウド送信（Gemini）
- ユーザー同意の明示

### 8.3 コンプライアンス
- GDPR準拠設計
- 企業での利用を考慮したセキュリティ

## 9. 運用要件

### 9.1 インストール要件
- Python環境の自動セットアップ（uv・uvx使用）
- 必要ライブラリの自動インストール
- 設定ガイドの提供

### 9.2 メンテナンス要件
- ログ機能の実装
- エラーレポート機能
- 自動アップデート通知

### 9.3 サポート要件
- ドキュメントの多言語対応
- FAQ・トラブルシューティング
- GitHub Issues対応

## 10. 制約事項

### 10.1 技術制約
- Obsidianプラグインの制限事項
- Electronの制約
- Pythonランタイムの要求

### 10.2 ライセンス制約
- オープンソースライセンス（MIT）
- 商用利用可能
- 第三者ライブラリのライセンス互換性

### 10.3 プラットフォーム制約
- Windows 10以降
- macOS 10.15以降
- Linux（Ubuntu 20.04以降）

## 11. 品質保証

### 11.1 テスト要件
- 単体テスト（Jest/Python unittest）
- 統合テスト
- ユーザビリティテスト
- パフォーマンステスト

### 11.2 品質指標
- 文字起こし精度: 95%以上（日本語）
- クラッシュ率: 0.1%以下
- ユーザー満足度: 4.0以上（5点満点）

## 12. 開発スケジュール（概要）

### Phase 1: MVP開発（8週間）
- Week 1-2: 基本アーキテクチャ設計・実装
- Week 3-4: 録音・文字起こし機能
- Week 5-6: Gemini連携・要約機能
- Week 7-8: UI実装・テスト

### Phase 2: β版リリース（4週間）
- Week 9-10: ユーザーテスト・バグ修正
- Week 11-12: ドキュメント作成・パッケージング

### Phase 3: 正式リリース（2週間）
- Week 13-14: 最終テスト・リリース準備

## 13. リスク分析

### 13.1 技術リスク
- **高**: Whisperの処理速度・精度
- **中**: Python-TypeScript間通信
- **低**: Gemini API制限

### 13.2 ビジネスリスク
- **中**: 競合プラグインの登場
- **低**: API料金体系の変更

### 13.3 対策
- プロトタイプでの早期検証
- 代替技術の調査・準備
- ユーザーフィードバックの早期収集

---

**文書バージョン**: v1.0  
**作成日**: 2025年9月15日  
**次回更新予定**: 設計完了時