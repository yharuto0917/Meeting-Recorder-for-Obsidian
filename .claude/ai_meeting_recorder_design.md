# AI Meeting Recorder for Obsidian システム設計書

## 文書管理情報
- **バージョン**: v1.0
- **作成日**: 2025年1月12日
- **対象システム**: AI Meeting Recorder for Obsidian Plugin
- **関連文書**: AI自動議事録作成Obsidianプラグイン 要件定義書 v1.0

---

## 1. システムアーキテクチャ設計

### 1.1 全体アーキテクチャ

```
┌─────────────────────────────────────────────────────────────┐
│                    Obsidian Application                      │
│  ┌────────────────────────────────────────────────────────┐ │
│  │         AI Meeting Recorder Plugin (TypeScript)        │ │
│  │                                                          │ │
│  │  ┌──────────────┐  ┌──────────────┐  ┌──────────────┐ │ │
│  │  │ UI Layer     │  │ Core Logic   │  │ Audio Layer  │ │ │
│  │  │              │  │              │  │              │ │ │
│  │  │ - Recording  │  │ - State Mgmt │  │ - Web Audio  │ │ │
│  │  │   Controls   │  │ - File Mgmt  │  │   API        │ │ │
│  │  │ - Settings   │  │ - Template   │  │ - Recording  │ │ │
│  │  │ - Progress   │  │   Engine     │  │   Manager    │ │ │
│  │  └──────────────┘  └──────────────┘  └──────────────┘ │ │
│  │          │                 │                 │          │ │
│  │  ┌──────────────────────────────────────────────────┐  │ │
│  │  │          Python Process Manager                  │  │ │
│  │  │  - Child Process Spawning                        │  │ │
│  │  │  - JSON-RPC Communication                        │  │ │
│  │  │  - Process Lifecycle Management                  │  │ │
│  │  └──────────────────────────────────────────────────┘  │ │
│  └────────────────────────────────────────────────────────┘ │
└─────────────────────────────────────────────────────────────┘
                              │
                              │ Child Process (stdio)
                              ▼
┌─────────────────────────────────────────────────────────────┐
│              Python Backend Service (uv managed)             │
│                                                               │
│  ┌──────────────┐  ┌──────────────┐  ┌──────────────┐      │
│  │ RPC Server   │  │ Whisper      │  │ Pyannote     │      │
│  │              │  │ Service      │  │ Service      │      │
│  │ - Request    │  │              │  │              │      │
│  │   Handler    │  │ - Model Load │  │ - Diarization│      │
│  │ - Response   │  │ - Transcribe │  │ - Speaker ID │      │
│  │   Formatter  │  │              │  │              │      │
│  └──────────────┘  └──────────────┘  └──────────────┘      │
│         │                  │                  │              │
│  ┌──────────────────────────────────────────────────────┐  │
│  │              Gemini API Client                       │  │
│  │  - Authentication                                    │  │
│  │  - Summarization Request                             │  │
│  │  - Error Handling                                    │  │
│  └──────────────────────────────────────────────────────┘  │
│                              │                               │
└──────────────────────────────│───────────────────────────────┘
                               │
                               │ HTTPS
                               ▼
                    ┌─────────────────────┐
                    │   Gemini API        │
                    │   (Google Cloud)    │
                    └─────────────────────┘
```

### 1.2 レイヤー別責務

#### 1.2.1 UI Layer (TypeScript)
- **責務**: ユーザーインタラクションの管理
- **主要コンポーネント**:
  - RecordingView: 録音コントロール表示
  - SettingsTab: 設定画面
  - ProgressModal: 処理進捗表示
  - NotificationManager: 通知管理

#### 1.2.2 Core Logic Layer (TypeScript)
- **責務**: ビジネスロジックとデータ管理
- **主要コンポーネント**:
  - StateManager: アプリケーション状態管理
  - FileManager: ファイル操作
  - TemplateEngine: テンプレート処理
  - ConfigManager: 設定管理

#### 1.2.3 Audio Layer (TypeScript)
- **責務**: 音声録音とストリーム処理
- **主要コンポーネント**:
  - AudioRecorder: Web Audio API制御
  - WaveformVisualizer: 波形表示
  - AudioEncoder: WAV形式エンコーディング

#### 1.2.4 Python Backend Service
- **責務**: AI処理とAPI連携
- **主要コンポーネント**:
  - WhisperService: 音声認識
  - PyannoteService: 話者識別
  - GeminiClient: AI要約生成
  - RPCServer: TypeScriptとの通信

---

## 2. モジュール設計

### 2.1 TypeScript側モジュール構成

```
src/
├── main.ts                    # プラグインエントリーポイント
├── types/
│   ├── settings.ts           # 設定型定義
│   ├── recording.ts          # 録音関連型定義
│   └── rpc.ts               # RPC通信型定義
├── ui/
│   ├── RecordingView.ts     # 録音画面
│   ├── SettingsTab.ts       # 設定タブ
│   ├── ProgressModal.ts     # 進捗モーダル
│   └── components/
│       ├── RecordButton.ts  # 録音ボタン
│       ├── Timer.ts         # タイマー表示
│       └── Waveform.ts      # 波形表示
├── core/
│   ├── StateManager.ts      # 状態管理
│   ├── FileManager.ts       # ファイル管理
│   ├── TemplateEngine.ts    # テンプレートエンジン
│   └── ConfigManager.ts     # 設定管理
├── audio/
│   ├── AudioRecorder.ts     # 録音機能
│   ├── AudioEncoder.ts      # エンコーダー
│   └── WaveformVisualizer.ts # 波形可視化
├── python/
│   ├── PythonManager.ts     # Python環境管理
│   ├── ProcessManager.ts    # プロセス管理
│   └── RPCClient.ts         # RPC通信
└── utils/
    ├── logger.ts            # ログ機能
    ├── crypto.ts            # 暗号化
    └── validators.ts        # バリデーション
```

### 2.2 Python側モジュール構成

```
python/
├── main.py                   # エントリーポイント
├── rpc/
│   ├── server.py            # JSON-RPC サーバー
│   └── handlers.py          # リクエストハンドラー
├── services/
│   ├── whisper_service.py   # Whisper処理
│   ├── pyannote_service.py  # 話者識別
│   └── gemini_service.py    # Gemini API連携
├── models/
│   ├── model_manager.py     # モデル管理
│   └── cache.py             # モデルキャッシュ
└── utils/
    ├── audio_processor.py   # 音声前処理
    ├── logger.py            # ログ機能
    └── error_handler.py     # エラーハンドリング
```

### 2.3 主要クラス設計

#### 2.3.1 AudioRecorder (TypeScript)

```typescript
class AudioRecorder {
  private mediaStream: MediaStream | null;
  private audioContext: AudioContext | null;
  private recorder: MediaRecorder | null;
  private chunks: Blob[];
  private startTime: number;
  
  constructor(
    private config: AudioConfig,
    private onDataAvailable: (blob: Blob) => void,
    private onError: (error: Error) => void
  ) {}
  
  async initialize(): Promise<void>
  async start(): Promise<void>
  stop(): Blob
  getElapsedTime(): number
  getAudioLevel(): number
  dispose(): void
}

interface AudioConfig {
  sampleRate: 44100 | 48000;
  bitDepth: 16 | 24;
  channels: 1 | 2;
}
```

#### 2.3.2 StateManager (TypeScript)

```typescript
class StateManager {
  private state: AppState;
  private listeners: Map<string, Set<StateListener>>;
  
  constructor(private plugin: Plugin) {}
  
  getState(): Readonly<AppState>
  setState(updates: Partial<AppState>): void
  subscribe(key: keyof AppState, listener: StateListener): Unsubscribe
  reset(): void
}

interface AppState {
  isRecording: boolean;
  isProcessing: boolean;
  currentRecording: RecordingSession | null;
  processingQueue: ProcessingTask[];
  settings: PluginSettings;
}

interface RecordingSession {
  id: string;
  meetingName: string;
  startTime: Date;
  duration: number;
  audioLevel: number;
}
```

#### 2.3.3 ProcessManager (TypeScript)

```typescript
class ProcessManager {
  private activeProcesses: Map<string, ChildProcess>;
  private pythonPath: string;
  
  constructor(private config: PythonConfig) {}
  
  async initialize(): Promise<void>
  async spawn(scriptPath: string): Promise<PythonProcess>
  async kill(processId: string): Promise<void>
  async killAll(): Promise<void>
  isHealthy(): boolean
}

class PythonProcess {
  constructor(
    private process: ChildProcess,
    private rpcClient: RPCClient
  ) {}
  
  async call<T>(method: string, params: any): Promise<T>
  onStdout(callback: (data: string) => void): void
  onStderr(callback: (data: string) => void): void
  kill(): Promise<void>
}
```

#### 2.3.4 RPCClient (TypeScript)

```typescript
class RPCClient {
  private requestId: number = 0;
  private pendingRequests: Map<number, PendingRequest>;
  
  constructor(
    private stdin: Writable,
    private stdout: Readable
  ) {}
  
  async call<T>(method: string, params: any): Promise<T>
  async notify(method: string, params: any): Promise<void>
  private handleResponse(response: RPCResponse): void
  private handleError(error: RPCError): void
}

interface RPCRequest {
  jsonrpc: '2.0';
  id: number;
  method: string;
  params: any;
}

interface RPCResponse {
  jsonrpc: '2.0';
  id: number;
  result?: any;
  error?: RPCError;
}
```

#### 2.3.5 WhisperService (Python)

```python
class WhisperService:
    def __init__(self, model_manager: ModelManager):
        self.model_manager = model_manager
        self.current_model = None
        self.device = self._get_device()
    
    async def transcribe(
        self,
        audio_path: str,
        model_size: str,
        language: Optional[str] = None
    ) -> TranscriptionResult:
        """音声ファイルを文字起こし"""
        pass
    
    def _load_model(self, model_size: str) -> WhisperModel:
        """Whisperモデルをロード"""
        pass
    
    def _get_device(self) -> str:
        """使用可能なデバイスを取得（CUDA/CPU）"""
        pass

@dataclass
class TranscriptionResult:
    text: str
    segments: List[TranscriptionSegment]
    language: str
    duration: float

@dataclass
class TranscriptionSegment:
    start: float
    end: float
    text: str
    speaker: Optional[str] = None
```

#### 2.3.6 PyannoteService (Python)

```python
class PyannoteService:
    def __init__(self):
        self.pipeline = None
    
    async def initialize(self, auth_token: Optional[str] = None):
        """pyannoteパイプラインを初期化"""
        pass
    
    async def diarize(
        self,
        audio_path: str,
        num_speakers: Optional[int] = None
    ) -> DiarizationResult:
        """話者識別を実行"""
        pass
    
    def _merge_with_transcription(
        self,
        segments: List[TranscriptionSegment],
        diarization: DiarizationResult
    ) -> List[TranscriptionSegment]:
        """話者情報を文字起こしセグメントにマージ"""
        pass

@dataclass
class DiarizationResult:
    speakers: List[str]
    timeline: List[SpeakerSegment]

@dataclass
class SpeakerSegment:
    start: float
    end: float
    speaker: str
```

#### 2.3.7 GeminiService (Python)

```python
class GeminiService:
    def __init__(self, api_key: str):
        self.client = genai.GenerativeModel('gemini-pro')
        self.api_key = api_key
    
    async def summarize(
        self,
        text: str,
        system_prompt: str,
        temperature: float = 0.7
    ) -> SummaryResult:
        """テキストを要約"""
        pass
    
    async def extract_action_items(
        self,
        text: str
    ) -> List[ActionItem]:
        """アクションアイテムを抽出"""
        pass
    
    def _build_prompt(
        self,
        text: str,
        template: str
    ) -> str:
        """プロンプトを構築"""
        pass

@dataclass
class SummaryResult:
    summary: str
    key_points: List[str]
    action_items: List[ActionItem]
    metadata: Dict[str, Any]

@dataclass
class ActionItem:
    description: str
    assignee: Optional[str]
    deadline: Optional[str]
    priority: Optional[str]
```

#### 2.3.8 TemplateEngine (TypeScript)

```typescript
class TemplateEngine {
  private templates: Map<string, string>;
  
  constructor() {}
  
  loadTemplate(path: string): Promise<string>
  render(template: string, data: TemplateData): string
  validateTemplate(template: string): ValidationResult
  getAvailableVariables(): string[]
}

interface TemplateData {
  meetingName: string;
  date: string;
  time: string;
  duration: string;
  participants: string[];
  transcription: string;
  summary: string;
  keyPoints: string[];
  actionItems: ActionItem[];
  customFields: Record<string, any>;
}
```

---

## 3. データ設計

### 3.1 設定データ構造

```typescript
interface PluginSettings {
  // API設定
  geminiApiKey: string;
  
  // Whisper設定
  whisperModel: 'tiny' | 'base' | 'small' | 'medium' | 'large';
  whisperLanguage: 'auto' | 'ja' | 'en';
  
  // Pyannote設定
  enableSpeakerDiarization: boolean;
  pyannoteAuthToken?: string;
  defaultNumSpeakers?: number;
  
  // 音声設定
  audioConfig: {
    sampleRate: 44100 | 48000;
    bitDepth: 16 | 24;
    channels: 1 | 2;
  };
  
  // 保存設定
  saveAudioFiles: boolean;
  audioSavePath: string;  // Vault内の相対パス
  noteSavePath: string;   // Vault内の相対パス
  
  // テンプレート設定
  templatePath: string;
  customSystemPrompt: string;
  
  // UI設定
  showWaveform: boolean;
  showTimer: boolean;
  
  // 処理設定
  geminiTemperature: number;
  maxRetries: number;
  processingTimeout: number; // seconds
}

// デフォルト設定
const DEFAULT_SETTINGS: PluginSettings = {
  geminiApiKey: '',
  whisperModel: 'base',
  whisperLanguage: 'auto',
  enableSpeakerDiarization: false,
  audioConfig: {
    sampleRate: 44100,
    bitDepth: 16,
    channels: 1
  },
  saveAudioFiles: false,
  audioSavePath: 'recordings',
  noteSavePath: 'meetings',
  templatePath: '',
  customSystemPrompt: DEFAULT_SYSTEM_PROMPT,
  showWaveform: true,
  showTimer: true,
  geminiTemperature: 0.7,
  maxRetries: 3,
  processingTimeout: 3600
};
```

### 3.2 録音セッションデータ

```typescript
interface RecordingMetadata {
  id: string;                  // UUID
  meetingName: string;
  startTime: Date;
  endTime?: Date;
  duration: number;            // seconds
  audioFilePath?: string;
  noteFilePath?: string;
  status: RecordingStatus;
  error?: ErrorInfo;
}

enum RecordingStatus {
  RECORDING = 'recording',
  PROCESSING = 'processing',
  COMPLETED = 'completed',
  FAILED = 'failed',
  CANCELLED = 'cancelled'
}

interface ErrorInfo {
  code: string;
  message: string;
  stack?: string;
  timestamp: Date;
}
```

### 3.3 処理結果データ

```typescript
interface ProcessingResult {
  recordingId: string;
  transcription: TranscriptionData;
  summary: SummaryData;
  processingTime: {
    transcription: number;  // ms
    diarization: number;    // ms
    summarization: number;  // ms
    total: number;          // ms
  };
}

interface TranscriptionData {
  fullText: string;
  segments: TranscriptionSegment[];
  language: string;
  confidence: number;
}

interface TranscriptionSegment {
  start: number;          // seconds
  end: number;            // seconds
  text: string;
  speaker?: string;
  confidence: number;
}

interface SummaryData {
  summary: string;
  keyPoints: string[];
  actionItems: ActionItem[];
  participants: string[];
  topics: string[];
}

interface ActionItem {
  description: string;
  assignee?: string;
  deadline?: string;
  priority?: 'high' | 'medium' | 'low';
}
```

### 3.4 ファイル構造

```
{Vault}/
├── .obsidian/
│   └── plugins/
│       └── ai-meeting-recorder/
│           ├── data.json                    # 設定ファイル
│           ├── recordings/                  # 録音履歴メタデータ
│           │   └── {recording-id}.json
│           └── logs/                        # ログファイル
│               └── {date}.log
├── recordings/                              # 音声ファイル（オプション）
│   └── {Meeting Name}_YYYY-MM-DD_HH-mm_audio.wav
└── meetings/                                # 議事録ノート
    └── YYYY-MM-DD_{Meeting Name}.md
```

### 3.5 データベーススキーマ（将来拡張用）

```sql
-- 録音履歴テーブル
CREATE TABLE IF NOT EXISTS recordings (
    id TEXT PRIMARY KEY,
    meeting_name TEXT NOT NULL,
    start_time DATETIME NOT NULL,
    end_time DATETIME,
    duration INTEGER,
    audio_file_path TEXT,
    note_file_path TEXT,
    status TEXT NOT NULL,
    error_message TEXT,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    updated_at DATETIME DEFAULT CURRENT_TIMESTAMP
);

-- 処理履歴テーブル
CREATE TABLE IF NOT EXISTS processing_history (
    id TEXT PRIMARY KEY,
    recording_id TEXT NOT NULL,
    step TEXT NOT NULL,
    status TEXT NOT NULL,
    duration INTEGER,
    error_message TEXT,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (recording_id) REFERENCES recordings(id)
);

-- インデックス
CREATE INDEX idx_recordings_status ON recordings(status);
CREATE INDEX idx_recordings_created_at ON recordings(created_at);
CREATE INDEX idx_processing_history_recording_id ON processing_history(recording_id);
```

---

## 4. インターフェース設計

### 4.1 JSON-RPC プロトコル定義

#### 4.1.1 TypeScript → Python リクエスト

```typescript
// 文字起こしリクエスト
interface TranscribeRequest {
  method: 'transcribe';
  params: {
    audioPath: string;
    modelSize: 'tiny' | 'base' | 'small' | 'medium' | 'large';
    language?: string;
    enableDiarization: boolean;
    numSpeakers?: number;
  };
}

// 要約リクエスト
interface SummarizeRequest {
  method: 'summarize';
  params: {
    text: string;
    systemPrompt: string;
    temperature: number;
  };
}

// モデル初期化リクエスト
interface InitializeRequest {
  method: 'initialize';
  params: {
    whisperModel: string;
    pyannoteAuthToken?: string;
  };
}

// ヘルスチェック
interface HealthCheckRequest {
  method: 'health_check';
  params: {};
}
```

#### 4.1.2 Python → TypeScript レスポンス

```typescript
// 文字起こしレスポンス
interface TranscribeResponse {
  result: {
    text: string;
    segments: Array<{
      start: number;
      end: number;
      text: string;
      speaker?: string;
    }>;
    language: string;
    duration: number;
  };
}

// 要約レスポンス
interface SummarizeResponse {
  result: {
    summary: string;
    keyPoints: string[];
    actionItems: Array<{
      description: string;
      assignee?: string;
      deadline?: string;
      priority?: string;
    }>;
  };
}

// エラーレスポンス
interface ErrorResponse {
  error: {
    code: number;
    message: string;
    data?: any;
  };
}
```

#### 4.1.3 進捗通知（Notification）

```typescript
// Python → TypeScript 進捗通知
interface ProgressNotification {
  method: 'progress';
  params: {
    step: 'loading_model' | 'transcribing' | 'diarizing' | 'summarizing';
    progress: number;  // 0-100
    message: string;
  };
}
```

### 4.2 ファイルシステムインターフェース

#### 4.2.1 音声ファイル形式

```typescript
interface AudioFileSpec {
  format: 'WAV';
  encoding: 'PCM';
  sampleRate: 44100 | 48000;
  bitDepth: 16 | 24;
  channels: 1 | 2;
  byteOrder: 'little-endian';
}
```

#### 4.2.2 メタデータファイル形式（JSON）

```json
{
  "recordingId": "uuid-v4",
  "meetingName": "週次ミーティング",
  "startTime": "2025-01-12T10:00:00.000Z",
  "endTime": "2025-01-12T11:00:00.000Z",
  "duration": 3600,
  "audioFilePath": "recordings/週次ミーティング_2025-01-12_10-00_audio.wav",
  "noteFilePath": "meetings/2025-01-12_週次ミーティング.md",
  "status": "completed",
  "processingResult": {
    "transcription": {
      "language": "ja",
      "confidence": 0.95,
      "segments": []
    },
    "summary": {
      "keyPoints": [],
      "actionItems": []
    },
    "processingTime": {
      "transcription": 45000,
      "diarization": 30000,
      "summarization": 5000,
      "total": 80000
    }
  }
}
```

### 4.3 テンプレート変数仕様

```typescript
interface TemplateVariables {
  // 基本情報
  '{{meetingName}}': string;
  '{{date}}': string;           // YYYY-MM-DD
  '{{time}}': string;           // HH:mm:ss
  '{{duration}}': string;       // HH:mm:ss
  
  // 参加者情報
  '{{participants}}': string;   // 改行区切りリスト
  '{{numParticipants}}': string;
  
  // 内容
  '{{transcription}}': string;
  '{{summary}}': string;
  '{{keyPoints}}': string;      // 箇条書き
  '{{actionItems}}': string;    // 箇条書き
  
  // カスタムフィールド
  '{{custom.*}}': string;       // ユーザー定義
}
```

#### デフォルトテンプレート

```markdown
# {{meetingName}}

**日時**: {{date}} {{time}}
**所要時間**: {{duration}}
**参加者**: 
{{participants}}

## サマリー

{{summary}}

## 重要ポイント

{{keyPoints}}

## アクションアイテム

{{actionItems}}

## 全文書き起こし

{{transcription}}

---
生成日時: {{generatedAt}}
```

---

## 5. 処理フロー設計

### 5.1 録音・処理フロー詳細

```mermaid
sequenceDiagram
    actor User
    participant UI as RecordingView
    participant State as StateManager
    participant Audio as AudioRecorder
    participant File as FileManager
    participant Proc as ProcessManager
    participant Python as Python Backend
    participant Gemini as Gemini API
    participant Note as NoteCreator

    User->>UI: 録音開始ボタン押下
    UI->>State: setState({isRecording: true})
    State->>UI: 状態更新通知
    
    UI->>Audio: initialize()
    Audio->>Audio: マイク権限チェック
    alt 権限なし
        Audio-->>UI: PermissionError
        UI->>User: エラー通知
    end
    
    Audio->>Audio: AudioContext作成
    Audio->>Audio: MediaRecorder開始
    Audio-->>UI: 録音開始完了
    UI->>UI: タイマー開始
    
    loop 録音中
        Audio->>Audio: 音声データ収集
        Audio->>UI: 音声レベル通知
        UI->>UI: 波形更新
    end
    
    User->>UI: 録音停止ボタン押下
    UI->>Audio: stop()
    Audio->>Audio: Blob生成
    Audio-->>UI: audioBlob返却
    
    UI->>File: saveAudioFile(blob, metadata)
    File->>File: WAV変換
    File->>File: ファイル保存
    File-->>UI: audioPath返却
    
    UI->>State: setState({isProcessing: true})
    UI->>Proc: spawn('transcribe.py')
    Proc->>Python: 子プロセス起動
    
    UI->>Python: RPC: transcribe(audioPath, config)
    
    Python->>Python: Whisperモデルロード
    Python->>UI: Notification: progress(loading_model, 10%)
    UI->>User: 進捗表示更新
    
    Python->>Python: 音声ファイル読み込み
    Python->>Python: Whisper実行
    loop セグメント処理
        Python->>UI: Notification: progress(transcribing, %)
        UI->>User: 進捗表示更新
    end
    
    alt 話者識別有効
        Python->>Python: Pyannote実行
        Python->>UI: Notification: progress(diarizing, %)
        Python->>Python: セグメントとマージ
    end
    
    Python-->>UI: TranscribeResponse
    
    UI->>Python: RPC: summarize(text, prompt)
    Python->>Gemini: API呼び出し
    Python->>UI: Notification: progress(summarizing, 90%)
    
    alt API成功
        Gemini-->>Python: 要約結果
    else APIエラー
        Python->>Python: フォールバック要約生成
    end
    
    Python-->>UI: SummarizeResponse
    
    UI->>Note: createNote(result, template)
    Note->>Note: テンプレート読み込み
    Note->>Note: 変数置換
    Note->>Note: Markdownファイル生成
    Note-->>UI: notePath返却
    
    UI->>File: saveMetadata(recording)
    
    alt 音声ファイル削除設定
        UI->>File: deleteAudioFile(audioPath)
    end
    
    UI->>Proc: kill(pythonProcess)
    UI->>State: setState({isProcessing: false})
    UI->>User: 完了通知
```

### 5.2 並行処理制御

```typescript
class ConcurrentProcessingManager {
  private activeRecordings: Map<string, RecordingSession>;
  private processingTasks: Map<string, ProcessingTask>;
  
  constructor(private maxConcurrent: number = 3) {}
  
  async startRecording(meetingName: string): Promise<string> {
    const sessionId = uuidv4();
    const session = new RecordingSession(sessionId, meetingName);
    
    this.activeRecordings.set(sessionId, session);
    return sessionId;
  }
  
  async processRecording(
    recordingId: string,
    audioPath: string
  ): Promise<void> {
    // 並行処理数制限なし（要件による）
    const task = new ProcessingTask(recordingId, audioPath);
    this.processingTasks.set(recordingId, task);
    
    try {
      await task.execute();
    } finally {
      this.processingTasks.delete(recordingId);
    }
  }
  
  canStartNewRecording(): boolean {
    // 録音中のセッション数に制限なし
    return true;
  }
}
```

### 5.3 エラーリカバリーフロー

```typescript
class ErrorRecoveryManager {
  async handleTranscriptionError(
    error: Error,
    context: ProcessingContext
  ): Promise<void> {
    if (error instanceof ModelLoadError) {
      // モデル読み込みエラー → 軽量モデルに切り替え
      await this.retryWithSmallerModel(context);
    } else if (error instanceof OutOfMemoryError) {
      // メモリ不足 → チャンク処理に切り替え
      await this.processInChunks(context);
    } else if (error instanceof TimeoutError) {
      // タイムアウト → ユーザーに継続確認
      await this.askUserToContinue(context);
    } else {
      // その他のエラー → ログ記録して失敗通知
      await this.logAndNotify(error, context);
    }
  }
  
  async handleGeminiError(
    error: GeminiError,
    context: ProcessingContext
  ): Promise<SummaryData> {
    if (error.code === 'RATE_LIMIT') {
      // レート制限 → 指数バックオフで再試行
      return await this.retryWithBackoff(context);
    } else if (error.code === 'AUTH_ERROR') {
      // 認証エラー → ユーザーに通知
      await this.notifyAuthError();
      return this.generateFallbackSummary(context);
    } else if (error.code === 'NETWORK_ERROR') {
      // ネットワークエラー → オフライン要約
      return this.generateFallbackSummary(context);
    } else {
      return this.generateFallbackSummary(context);
    }
  }
  
  private generateFallbackSummary(
    context: ProcessingContext
  ): SummaryData {
    // 簡易的な要約生成（テンプレートベース）
    return {
      summary: this.extractFirstParagraph(context.text),
      keyPoints: this.extractSentences(context.text, 5),
      actionItems: this.extractActionLikePatterns(context.text),
      participants: [],
      topics: []
    };
  }
}
```

---

## 6. セキュリティ設計

### 6.1 APIキー管理

```typescript
class SecureKeyManager {
  private readonly ENCRYPTION_KEY = 'obsidian-vault-specific-key';
  
  async saveApiKey(key: string): Promise<void> {
    const encrypted = await this.encrypt(key);
    await this.plugin.saveData({
      ...this.plugin.settings,
      geminiApiKey: encrypted
    });
  }
  
  async loadApiKey(): Promise<string> {
    const encrypted = this.plugin.settings.geminiApiKey;
    if (!encrypted) return '';
    return await this.decrypt(encrypted);
  }
  
  private async encrypt(text: string): Promise<string> {
    // Web Crypto API使用
    const encoder = new TextEncoder();
    const data = encoder.encode(text);
    const key = await this.getEncryptionKey();
    
    const iv = crypto.getRandomValues(new Uint8Array(12));
    const encrypted = await crypto.subtle.encrypt(
      { name: 'AES-GCM', iv },
      key,
      data
    );
    
    return this.arrayBufferToBase64(iv) + ':' + 
           this.arrayBufferToBase64(encrypted);
  }
  
  private async decrypt(encrypted: string): Promise<string> {
    const [ivB64, dataB64] = encrypted.split(':');
    const iv = this.base64ToArrayBuffer(ivB64);
    const data = this.base64ToArrayBuffer(dataB64);
    const key = await this.getEncryptionKey();
    
    const decrypted = await crypto.subtle.decrypt(
      { name: 'AES-GCM', iv },
      key,
      data
    );
    
    const decoder = new TextDecoder();
    return decoder.decode(decrypted);
  }
}
```

### 6.2 一時ファイル管理

```typescript
class TempFileManager {
  private tempFiles: Set<string> = new Set();
  private readonly TEMP_DIR = '.obsidian/plugins/ai-meeting-recorder/temp';
  
  async createTempFile(prefix: string, extension: string): Promise<string> {
    const filename = `${prefix}_${Date.now()}_${uuidv4()}.${extension}`;
    const filepath = path.join(this.TEMP_DIR, filename);
    
    this.tempFiles.add(filepath);
    return filepath;
  }
  
  async deleteTempFile(filepath: string): Promise<void> {
    try {
      await fs.unlink(filepath);
      this.tempFiles.delete(filepath);
    } catch (error) {
      console.error('Failed to delete temp file:', error);
    }
  }
  
  async cleanup(): Promise<void> {
    const deletePromises = Array.from(this.tempFiles).map(
      filepath => this.deleteTempFile(filepath)
    );
    await Promise.allSettled(deletePromises);
  }
  
  // プラグインアンロード時に自動クリーンアップ
  async onunload(): Promise<void> {
    await this.cleanup();
  }
}
```

### 6.3 データ送信の最小化

```python
class PrivacyManager:
    def __init__(self):
        self.sent_data_log = []
    
    def prepare_for_api(self, transcription: str) -> str:
        """API送信前にデータを最小化"""
        # 個人情報のマスキング（オプション）
        masked = self._mask_sensitive_info(transcription)
        
        # 長さ制限（Gemini API制限考慮）
        truncated = self._truncate_if_needed(masked, max_length=30000)
        
        # 送信ログ記録（デバッグ用）
        self._log_api_send(len(transcription), len(truncated))
        
        return truncated
    
    def _mask_sensitive_info(self, text: str) -> str:
        """センシティブ情報のマスキング（オプション機能）"""
        # 電話番号、メールアドレスなどをマスク
        # ユーザー設定で有効/無効を切り替え
        return text
    
    def _log_api_send(self, original_length: int, sent_length: int):
        """送信データのログ記録"""
        self.sent_data_log.append({
            'timestamp': datetime.now(),
            'original_bytes': original_length,
            'sent_bytes': sent_length
        })
```

---

## 7. パフォーマンス設計

### 7.1 モデルローディング最適化

```python
class ModelManager:
    def __init__(self):
        self.whisper_cache = {}
        self.pyannote_cache = None
        self.cache_dir = Path.home() / '.cache' / 'ai-meeting-recorder'
    
    async def get_whisper_model(
        self,
        model_size: str,
        device: str = 'auto'
    ) -> WhisperModel:
        """キャッシュからWhisperモデルを取得"""
        cache_key = f"{model_size}_{device}"
        
        if cache_key in self.whisper_cache:
            return self.whisper_cache[cache_key]
        
        # モデルをロード
        model = await self._load_whisper(model_size, device)
        
        # メモリ管理: 2モデルまでキャッシュ
        if len(self.whisper_cache) >= 2:
            oldest_key = next(iter(self.whisper_cache))
            del self.whisper_cache[oldest_key]
        
        self.whisper_cache[cache_key] = model
        return model
    
    async def _load_whisper(
        self,
        model_size: str,
        device: str
    ) -> WhisperModel:
        """Whisperモデルを初回ダウンロード含めてロード"""
        model_path = self.cache_dir / f"whisper-{model_size}"
        
        if not model_path.exists():
            # 初回ダウンロード（進捗通知付き）
            await self._download_model(model_size, model_path)
        
        return whisper.load_model(
            str(model_path),
            device=device
        )
```

### 7.2 音声処理最適化

```python
class AudioProcessor:
    def __init__(self):
        self.target_sample_rate = 16000  # Whisper推奨
    
    async def preprocess_audio(
        self,
        audio_path: str
    ) -> np.ndarray:
        """音声ファイルの前処理"""
        # リサンプリング（必要な場合）
        audio, sr = librosa.load(audio_path, sr=self.target_sample_rate)
        
        # ノーマライゼーション
        audio = librosa.util.normalize(audio)
        
        # 無音区間の削除（オプション）
        # audio, _ = librosa.effects.trim(audio, top_db=20)
        
        return audio
    
    async def chunk_audio(
        self,
        audio: np.ndarray,
        chunk_duration: int = 300  # 5分
    ) -> List[np.ndarray]:
        """長時間音声をチャンク分割"""
        chunk_samples = chunk_duration * self.target_sample_rate
        chunks = []
        
        for i in range(0, len(audio), chunk_samples):
            chunk = audio[i:i + chunk_samples]
            chunks.append(chunk)
        
        return chunks
```

### 7.3 UI応答性の確保

```typescript
class PerformanceOptimizer {
  // Web Worker使用（将来拡張）
  private worker: Worker | null = null;
  
  // デバウンス処理
  debounce<T extends (...args: any[]) => void>(
    func: T,
    wait: number
  ): T {
    let timeout: NodeJS.Timeout;
    return ((...args: any[]) => {
      clearTimeout(timeout);
      timeout = setTimeout(() => func(...args), wait);
    }) as T;
  }
  
  // スロットル処理
  throttle<T extends (...args: any[]) => void>(
    func: T,
    limit: number
  ): T {
    let inThrottle: boolean;
    return ((...args: any[]) => {
      if (!inThrottle) {
        func(...args);
        inThrottle = true;
        setTimeout(() => (inThrottle = false), limit);
      }
    }) as T;
  }
  
  // 波形表示の最適化
  optimizeWaveformRendering(audioData: Float32Array): Float32Array {
    const targetPoints = 1000;  // 表示ポイント数
    const blockSize = Math.floor(audioData.length / targetPoints);
    const optimized = new Float32Array(targetPoints);
    
    for (let i = 0; i < targetPoints; i++) {
      const start = i * blockSize;
      const end = start + blockSize;
      const block = audioData.slice(start, end);
      optimized[i] = Math.max(...block);  // ピーク値
    }
    
    return optimized;
  }
}
```

---

## 8. テスト設計

### 8.1 単体テスト

```typescript
// AudioRecorder.test.ts
describe('AudioRecorder', () => {
  let recorder: AudioRecorder;
  
  beforeEach(() => {
    recorder = new AudioRecorder(
      defaultConfig,
      jest.fn(),
      jest.fn()
    );
  });
  
  test('should initialize with correct config', async () => {
    await recorder.initialize();
    expect(recorder.audioContext).toBeDefined();
  });
  
  test('should handle permission denial', async () => {
    // モックでpermission deniedをシミュレート
    const onError = jest.fn();
    recorder = new AudioRecorder(defaultConfig, jest.fn(), onError);
    
    await recorder.start();
    expect(onError).toHaveBeenCalledWith(
      expect.objectContaining({
        message: expect.stringContaining('permission')
      })
    );
  });
  
  test('should calculate elapsed time correctly', () => {
    recorder['startTime'] = Date.now() - 5000;
    expect(recorder.getElapsedTime()).toBeCloseTo(5, 0);
  });
});
```

```python
# test_whisper_service.py
import pytest
from services.whisper_service import WhisperService

class TestWhisperService:
    @pytest.fixture
    def service(self):
        return WhisperService(model_manager=MockModelManager())
    
    @pytest.mark.asyncio
    async def test_transcribe_japanese(self, service):
        result = await service.transcribe(
            'test_audio_ja.wav',
            model_size='tiny',
            language='ja'
        )
        
        assert result.language == 'ja'
        assert len(result.segments) > 0
        assert result.text != ''
    
    @pytest.mark.asyncio
    async def test_model_caching(self, service):
        # 同じモデルを2回ロード
        await service.transcribe('test1.wav', 'base')
        load_count_before = service.model_manager.load_count
        
        await service.transcribe('test2.wav', 'base')
        load_count_after = service.model_manager.load_count
        
        # キャッシュが効いていればロード回数は変わらない
        assert load_count_before == load_count_after
```

### 8.2 統合テスト

```typescript
// integration.test.ts
describe('End-to-End Recording Flow', () => {
  let plugin: AIMeetingRecorderPlugin;
  
  beforeAll(async () => {
    plugin = new AIMeetingRecorderPlugin(app, manifest);
    await plugin.onload();
  });
  
  test('complete recording and processing flow', async () => {
    // 1. 録音開始
    const recordingId = await plugin.startRecording('Test Meeting');
    expect(recordingId).toBeDefined();
    
    // 2. 2秒間録音
    await sleep(2000);
    
    // 3. 録音停止
    const audioPath = await plugin.stopRecording(recordingId);
    expect(audioPath).toMatch(/\.wav$/);
    
    // 4. 処理実行
    const result = await plugin.processRecording(recordingId, audioPath);
    
    // 5. 結果検証
    expect(result.transcription.text).toBeTruthy();
    expect(result.summary.summary).toBeTruthy();
    
    // 6. ノート作成確認
    const note = await plugin.getCreatedNote(recordingId);
    expect(note).toBeDefined();
    expect(note.content).toContain('Test Meeting');
  }, 60000);  // 60秒タイムアウト
});
```

### 8.3 パフォーマンステスト

```python
# performance_test.py
import pytest
import time
from services.whisper_service import WhisperService

class TestPerformance:
    @pytest.mark.performance
    def test_transcription_speed(self):
        """文字起こし速度が録音時間の2倍以内であることを確認"""
        service = WhisperService()
        audio_duration = 60  # 60秒の音声
        
        start_time = time.time()
        result = service.transcribe('60sec_audio.wav', 'base')
        processing_time = time.time() - start_time
        
        assert processing_time < audio_duration * 2
        assert result.duration == pytest.approx(audio_duration, rel=0.1)
    
    @pytest.mark.performance
    def test_memory_usage(self):
        """メモリ使用量が2GB以下であることを確認"""
        import psutil
        process = psutil.Process()
        
        service = WhisperService()
        service.transcribe('long_audio.wav', 'large')
        
        memory_mb = process.memory_info().rss / 1024 / 1024
        assert memory_mb < 2048
```

---

## 9. デプロイメント設計

### 9.1 ビルドプロセス

```json
// package.json
{
  "scripts": {
    "dev": "rollup -c -w",
    "build": "rollup -c && npm run build:python",
    "build:python": "cd python && uv build",
    "test": "jest",
    "test:python": "cd python && pytest",
    "lint": "eslint src --ext .ts",
    "format": "prettier --write 'src/**/*.ts'",
    "package": "npm run build && npm run package:plugin",
    "package:plugin": "node scripts/package.js"
  }
}
```

```javascript
// rollup.config.js
import typescript from '@rollup/plugin-typescript';
import { nodeResolve } from '@rollup/plugin-node-resolve';
import commonjs from '@rollup/plugin-commonjs';

export default {
  input: 'src/main.ts',
  output: {
    dir: 'dist',
    sourcemap: 'inline',
    format: 'cjs',
    exports: 'default'
  },
  external: ['obsidian', 'electron'],
  plugins: [
    typescript(),
    nodeResolve({ browser: false }),
    commonjs()
  ]
};
```

### 9.2 Python環境セットアップ

```python
# pyproject.toml
[project]
name = "ai-meeting-recorder-backend"
version = "1.0.0"
requires-python = ">=3.9"
dependencies = [
    "openai-whisper>=20231117",
    "pyannote.audio>=3.0",
    "google-generativeai>=0.3.0",
    "librosa>=0.10.0",
    "numpy>=1.24.0",
    "torch>=2.0.0"
]

[build-system]
requires = ["setuptools>=61.0"]
build-backend = "setuptools.build_meta"

[tool.uv]
dev-dependencies = [
    "pytest>=7.4.0",
    "pytest-asyncio>=0.21.0",
    "black>=23.0.0",
    "mypy>=1.5.0"
]
```

```bash
# install.sh (初回セットアップスクリプト)
#!/bin/bash

echo "Setting up Python environment..."

# uvがインストールされているか確認
if ! command -v uv &> /dev/null; then
    echo "Error: uv is not installed"
    echo "Please install uv first: pip install uv"
    exit 1
fi

# Python環境セットアップ
cd python
uv venv
source .venv/bin/activate  # Windows: .venv\Scripts\activate
uv pip install -e .

echo "Python environment setup complete"
```

### 9.3 配布パッケージ構成

```
ai-meeting-recorder-{version}.zip
├── main.js                    # ビルドされたTypeScript
├── manifest.json              # プラグインマニフェスト
├── styles.css                 # スタイルシート
├── python/
│   ├── main.py               # Pythonエントリーポイント
│   ├── requirements.txt      # 依存関係
│   └── src/                  # Pythonソースコード
│       ├── rpc/
│       ├── services/
│       └── utils/
└── README.md                  # ドキュメント
```

### 9.4 自動アップデート機構

```typescript
class UpdateChecker {
  private readonly CHECK_INTERVAL = 24 * 60 * 60 * 1000;  // 24時間
  private readonly GITHUB_API = 'https://api.github.com/repos/{owner}/{repo}/releases/latest';
  
  async checkForUpdates(): Promise<UpdateInfo | null> {
    try {
      const response = await fetch(this.GITHUB_API);
      const data = await response.json();
      
      const latestVersion = data.tag_name.replace('v', '');
      const currentVersion = this.plugin.manifest.version;
      
      if (this.isNewerVersion(latestVersion, currentVersion)) {
        return {
          version: latestVersion,
          downloadUrl: data.assets[0].browser_download_url,
          releaseNotes: data.body
        };
      }
      
      return null;
    } catch (error) {
      console.error('Update check failed:', error);
      return null;
    }
  }
  
  private isNewerVersion(latest: string, current: string): boolean {
    const latestParts = latest.split('.').map(Number);
    const currentParts = current.split('.').map(Number);
    
    for (let i = 0; i < 3; i++) {
      if (latestParts[i] > currentParts[i]) return true;
      if (latestParts[i] < currentParts[i]) return false;
    }
    
    return false;
  }
  
  async notifyUpdate(info: UpdateInfo): Promise<void> {
    new Notice(
      `新しいバージョン ${info.version} が利用可能です`,
      10000
    );
  }
}
```

---

## 10. 運用・保守設計

### 10.1 ログ設計

```typescript
// logger.ts
enum LogLevel {
  DEBUG = 0,
  INFO = 1,
  WARN = 2,
  ERROR = 3
}

class Logger {
  private logLevel: LogLevel = LogLevel.INFO;
  private logFile: string;
  
  constructor(private plugin: Plugin) {
    this.logFile = path.join(
      plugin.app.vault.configDir,
      'plugins',
      'ai-meeting-recorder',
      'logs',
      `${this.getDateString()}.log`
    );
  }
  
  debug(message: string, data?: any): void {
    this.log(LogLevel.DEBUG, message, data);
  }
  
  info(message: string, data?: any): void {
    this.log(LogLevel.INFO, message, data);
  }
  
  warn(message: string, data?: any): void {
    this.log(LogLevel.WARN, message, data);
  }
  
  error(message: string, error?: Error): void {
    this.log(LogLevel.ERROR, message, {
      message: error?.message,
      stack: error?.stack
    });
  }
  
  private log(level: LogLevel, message: string, data?: any): void {
    if (level < this.logLevel) return;
    
    const timestamp = new Date().toISOString();
    const levelName = LogLevel[level];
    const logEntry = {
      timestamp,
      level: levelName,
      message,
      data
    };
    
    // コンソール出力
    console.log(`[${timestamp}] ${levelName}: ${message}`, data);
    
    // ファイル出力
    this.writeToFile(JSON.stringify(logEntry) + '\n');
  }
  
  private async writeToFile(content: string): Promise<void> {
    try {
      await fs.appendFile(this.logFile, content);
    } catch (error) {
      console.error('Failed to write log file:', error);
    }
  }
  
  private getDateString(): string {
    const now = new Date();
    return now.toISOString().split('T')[0];
  }
}
```

### 10.2 エラー収集・レポート

```typescript
class ErrorReporter {
  private errors: ErrorReport[] = [];
  private readonly MAX_ERRORS = 100;
  
  captureError(error: Error, context?: any): void {
    const report: ErrorReport = {
      timestamp: new Date(),
      message: error.message,
      stack: error.stack,
      context,
      userAgent: navigator.userAgent,
      pluginVersion: this.plugin.manifest.version
    };
    
    this.errors.push(report);
    
    if (this.errors.length > this.MAX_ERRORS) {
      this.errors.shift();
    }
    
    // ローカルストレージに保存
    this.saveErrors();
  }
  
  async generateReport(): Promise<string> {
    const report = {
      generatedAt: new Date().toISOString(),
      pluginVersion: this.plugin.manifest.version,
      obsidianVersion: (this.plugin.app as any).appVersion,
      platform: process.platform,
      errors: this.errors
    };
    
    return JSON.stringify(report, null, 2);
  }
  
  async exportReport(): Promise<void> {
    const report = await this.generateReport();
    const blob = new Blob([report], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    
    const a = document.createElement('a');
    a.href = url;
    a.download = `error-report-${Date.now()}.json`;
    a.click();
    
    URL.revokeObjectURL(url);
  }
}
```

### 10.3 パフォーマンス監視

```typescript
class PerformanceMonitor {
  private metrics: Map<string, PerformanceMetric> = new Map();
  
  startMeasure(name: string): void {
    this.metrics.set(name, {
      name,
      startTime: performance.now(),
      endTime: null,
      duration: null
    });
  }
  
  endMeasure(name: string): number | null {
    const metric = this.metrics.get(name);
    if (!metric) return null;
    
    metric.endTime = performance.now();
    metric.duration = metric.endTime - metric.startTime;
    
    // 閾値チェック
    this.checkThreshold(metric);
    
    return metric.duration;
  }
  
  private checkThreshold(metric: PerformanceMetric): void {
    const thresholds = {
      'audio-recording': 100,      // 100ms
      'transcription': 300000,     // 5分
      'summarization': 30000,      // 30秒
      'file-save': 1000           // 1秒
    };
    
    const threshold = thresholds[metric.name];
    if (threshold && metric.duration! > threshold) {
      logger.warn(`Performance threshold exceeded for ${metric.name}`, {
        duration: metric.duration,
        threshold
      });
    }
  }
  
  getReport(): PerformanceReport {
    const metrics = Array.from(this.metrics.values());
    return {
      timestamp: new Date(),
      metrics,
      summary: {
        total: metrics.length,
        slow: metrics.filter(m => m.duration! > 5000).length
      }
    };
  }
}
```

---

## 11. UI設計

### 11.1 UI構成概要

#### 11.1.1 画面構成

```
┌─────────────────────────────────────────────────────────────┐
│                    Obsidian Application                      │
│  ┌──────────┬───────────────────────────────────┬─────────┐ │
│  │          │                                   │ Right   │ │
│  │  Left    │        Main Editor               │ Sidebar │ │
│  │  Sidebar │                                   │         │ │
│  │          │                                   │  ┌───┐  │ │
│  │  ┌────┐  │                                   │  │AI │  │ │
│  │  │File│  │                                   │  │Rec│  │ │
│  │  │Tree│  │                                   │  └───┘  │ │
│  │  └────┘  │                                   │    ▲    │ │
│  │          │                                   │    │    │ │
│  │          │                                   │  統合UI  │ │
│  └──────────┴───────────────────────────────────┴─────────┘ │
└─────────────────────────────────────────────────────────────┘
```

#### 11.1.2 サイドバー統合UI配置

AI Meeting Recorderはサイドバーにアイコンとして表示され、クリックすると統合UIが展開されます。

### 11.2 画面遷移設計

#### 11.2.1 状態遷移図

```mermaid
stateDiagram-v2
    [*] --> Idle: プラグイン起動
    
    Idle --> Recording: 録音開始
    Recording --> Paused: 一時停止
    Paused --> Recording: 録音再開
    Paused --> SavePrompt: 録音終了
    Recording --> SavePrompt: 録音終了
    
    SavePrompt --> Saving: 保存確認
    Saving --> ProcessingOptions: 保存完了
    
    ProcessingOptions --> Transcribing: 文字起こしのみ
    ProcessingOptions --> TranscribingWithSummary: 文字起こし+要約
    ProcessingOptions --> Idle: キャンセル
    
    Transcribing --> TranscriptionComplete: 処理完了
    TranscribingWithSummary --> PromptInput: プロンプト入力
    PromptInput --> Processing: 処理開始
    Processing --> Complete: 処理完了
    
    TranscriptionComplete --> Idle: 閉じる
    Complete --> Idle: 閉じる
    
    note right of Recording
        波形表示
        タイマー表示
        一時停止可能
    end note
    
    note right of ProcessingOptions
        ユーザー選択:
        1. 文字起こしのみ
        2. 文字起こし+要約
        3. キャンセル
    end note
    
    note right of PromptInput
        カスタムプロンプト
        入力フォーム表示
    end note
```

#### 11.2.2 ユーザーフロー

```mermaid
flowchart TD
    A[サイドバーアイコンをクリック] --> B[統合UIを開く]
    B --> C{初回起動?}
    C -->|Yes| D[設定ガイド表示]
    D --> E[APIキー・モデル設定]
    E --> F[待機画面]
    C -->|No| F
    
    F --> G[録音開始ボタン押下]
    G --> H{マイク権限?}
    H -->|なし| I[権限要求ダイアログ]
    I --> J{権限付与?}
    J -->|No| F
    J -->|Yes| K[録音開始]
    H -->|あり| K
    
    K --> L[録音中画面表示]
    L --> M{ユーザーアクション}
    
    M -->|一時停止| N[一時停止状態]
    N --> O{再開 or 終了?}
    O -->|再開| L
    O -->|終了| P[保存確認ダイアログ]
    
    M -->|終了| P
    
    P --> Q{保存する?}
    Q -->|No| R[破棄確認]
    R -->|破棄| F
    R -->|キャンセル| L
    Q -->|Yes| S[音声ファイル保存]
    
    S --> T[処理選択画面]
    T --> U{処理方法選択}
    
    U -->|文字起こしのみ| V[Whisper処理開始]
    V --> W[進捗表示]
    W --> X[文字起こし完了画面]
    
    U -->|文字起こし+要約| Y[カスタムプロンプト入力画面]
    Y --> Z{プロンプト入力}
    Z -->|デフォルト使用| AA[Whisper処理開始]
    Z -->|カスタム入力| AB[プロンプト確認]
    AB --> AA
    
    AA --> AC[Whisper進捗表示]
    AC --> AD[Gemini処理開始]
    AD --> AE[Gemini進捗表示]
    AE --> AF[処理完了画面]
    
    U -->|キャンセル| AG[キャンセル確認]
    AG -->|確認| F
    AG -->|戻る| T
    
    X --> AH[ファイルパス表示]
    AF --> AH
    AH --> AI{ユーザーアクション}
    AI -->|ノートを開く| AJ[該当ノートへ遷移]
    AI -->|閉じる| F
    
    AJ --> F
```

### 11.3 画面詳細設計

#### 11.3.1 待機画面（Idle State）

```
┌─────────────────────────────────┐
│ AI Meeting Recorder             │
├─────────────────────────────────┤
│                                 │
│  ┌───────────────────────────┐ │
│  │   🎤  録音を開始          │ │
│  └───────────────────────────┘ │
│                                 │
│  最近の録音:                    │
│  ┌─────────────────────────┐   │
│  │ 📄 2025-01-12_週次MTG    │   │
│  │    10:00 (45:23)        │   │
│  ├─────────────────────────┤   │
│  │ 📄 2025-01-11_1on1      │   │
│  │    15:30 (28:15)        │   │
│  └─────────────────────────┘   │
│                                 │
│  ⚙️  設定                       │
└─────────────────────────────────┘
```

**コンポーネント構成:**
```typescript
interface IdleViewProps {
  onStartRecording: () => void;
  recentRecordings: RecordingMetadata[];
  onOpenRecording: (id: string) => void;
  onOpenSettings: () => void;
}

class IdleView extends Component<IdleViewProps> {
  render() {
    return (
      <div className="ai-recorder-idle">
        <RecordButton 
          onClick={this.props.onStartRecording}
          label="録音を開始"
          icon="microphone"
        />
        
        <RecentRecordingsList
          recordings={this.props.recentRecordings}
          onSelect={this.props.onOpenRecording}
          maxItems={5}
        />
        
        <SettingsButton 
          onClick={this.props.onOpenSettings}
        />
      </div>
    );
  }
}
```

#### 11.3.2 録音中画面（Recording State）

```
┌─────────────────────────────────┐
│ 🔴 録音中                       │
├─────────────────────────────────┤
│                                 │
│  会議名: ________________       │
│                                 │
│  ⏱️  00:15:32                   │
│                                 │
│  ┌─────────────────────────┐   │
│  │ ▁▂▃▅▇▆▅▃▂▁▂▃▅▇▆▅▃▂▁   │   │ ← 波形表示
│  │ ▁▂▃▅▇▆▅▃▂▁▂▃▅▇▆▅▃▂▁   │   │
│  └─────────────────────────┘   │
│                                 │
│  音声レベル: ████████░░ 80%    │
│                                 │
│  ┌──────────┐  ┌──────────┐   │
│  │ ⏸️  一時停止│  │ ⏹️  終了  │   │
│  └──────────┘  └──────────┘   │
│                                 │
└─────────────────────────────────┘
```

**コンポーネント構成:**
```typescript
interface RecordingViewProps {
  meetingName: string;
  elapsedTime: number;
  audioLevel: number;
  waveformData: Float32Array;
  onPause: () => void;
  onStop: () => void;
  onMeetingNameChange: (name: string) => void;
}

class RecordingView extends Component<RecordingViewProps> {
  render() {
    return (
      <div className="ai-recorder-recording">
        <StatusIndicator status="recording" />
        
        <MeetingNameInput
          value={this.props.meetingName}
          onChange={this.props.onMeetingNameChange}
          placeholder="会議名を入力..."
        />
        
        <Timer elapsedTime={this.props.elapsedTime} />
        
        <WaveformVisualizer
          data={this.props.waveformData}
          height={80}
          color="#ff4444"
          animate={true}
        />
        
        <AudioLevelMeter 
          level={this.props.audioLevel}
        />
        
        <div className="button-group">
          <Button
            icon="pause"
            label="一時停止"
            onClick={this.props.onPause}
            variant="secondary"
          />
          <Button
            icon="stop"
            label="終了"
            onClick={this.props.onStop}
            variant="danger"
          />
        </div>
      </div>
    );
  }
}
```

**波形表示コンポーネント:**
```typescript
class WaveformVisualizer extends Component<WaveformProps> {
  private canvasRef: HTMLCanvasElement;
  private animationFrame: number;
  
  componentDidMount() {
    this.startAnimation();
  }
  
  startAnimation() {
    const draw = () => {
      const ctx = this.canvasRef.getContext('2d');
      const { width, height } = this.canvasRef;
      const data = this.props.data;
      
      // キャンバスクリア
      ctx.clearRect(0, 0, width, height);
      
      // 波形描画
      ctx.strokeStyle = this.props.color;
      ctx.lineWidth = 2;
      ctx.beginPath();
      
      const sliceWidth = width / data.length;
      let x = 0;
      
      for (let i = 0; i < data.length; i++) {
        const v = data[i];
        const y = (v + 1) * height / 2;
        
        if (i === 0) {
          ctx.moveTo(x, y);
        } else {
          ctx.lineTo(x, y);
        }
        
        x += sliceWidth;
      }
      
      ctx.stroke();
      
      this.animationFrame = requestAnimationFrame(draw);
    };
    
    draw();
  }
  
  componentWillUnmount() {
    cancelAnimationFrame(this.animationFrame);
  }
}
```

#### 11.3.3 一時停止画面（Paused State）

```
┌─────────────────────────────────┐
│ ⏸️  一時停止中                   │
├─────────────────────────────────┤
│                                 │
│  会議名: 週次ミーティング        │
│                                 │
│  ⏱️  00:15:32 (一時停止中)      │
│                                 │
│  ┌─────────────────────────┐   │
│  │ ▁▂▃▅▇▆▅▃▂▁▂▃▅▇▆▅▃▂▁   │   │
│  │ ─────────────────────── │   │ ← 静止波形
│  └─────────────────────────┘   │
│                                 │
│  ┌──────────┐  ┌──────────┐   │
│  │ ▶️  再開   │  │ ⏹️  終了  │   │
│  └──────────┘  └──────────┘   │
│                                 │
└─────────────────────────────────┘
```

#### 11.3.4 保存確認ダイアログ

```
┌─────────────────────────────────┐
│ 録音を保存しますか？             │
├─────────────────────────────────┤
│                                 │
│  会議名: 週次ミーティング        │
│  録音時間: 00:15:32             │
│  ファイルサイズ: 約 15 MB       │
│                                 │
│  保存場所:                      │
│  📁 meetings/                   │
│                                 │
│  ┌──────────┐  ┌──────────┐   │
│  │ 💾 保存   │  │ 🗑️  破棄  │   │
│  └──────────┘  └──────────┘   │
│                                 │
└─────────────────────────────────┘
```

**コンポーネント構成:**
```typescript
interface SaveConfirmDialogProps {
  meetingName: string;
  duration: number;
  estimatedSize: number;
  savePath: string;
  onConfirm: () => void;
  onDiscard: () => void;
}

class SaveConfirmDialog extends Modal {
  render() {
    return (
      <div className="ai-recorder-save-confirm">
        <h3>録音を保存しますか？</h3>
        
        <div className="info-grid">
          <InfoRow label="会議名" value={this.props.meetingName} />
          <InfoRow label="録音時間" value={formatDuration(this.props.duration)} />
          <InfoRow label="ファイルサイズ" value={formatSize(this.props.estimatedSize)} />
          <InfoRow label="保存場所" value={this.props.savePath} icon="folder" />
        </div>
        
        <div className="button-group">
          <Button
            label="保存"
            icon="save"
            onClick={this.props.onConfirm}
            variant="primary"
          />
          <Button
            label="破棄"
            icon="trash"
            onClick={this.props.onDiscard}
            variant="danger"
          />
        </div>
      </div>
    );
  }
}
```

#### 11.3.5 処理選択画面（Processing Options）

```
┌─────────────────────────────────┐
│ 次の処理を選択してください       │
├─────────────────────────────────┤
│                                 │
│  保存完了: 週次ミーティング      │
│  📁 meetings/2025-01-12_...wav │
│                                 │
│  処理オプション:                │
│                                 │
│  ┌───────────────────────────┐ │
│  │ 📝 文字起こしのみ          │ │
│  │    (Whisper処理)          │ │
│  └───────────────────────────┘ │
│                                 │
│  ┌───────────────────────────┐ │
│  │ ✨ 文字起こし + AI要約     │ │
│  │    (Whisper + Gemini)     │ │
│  └───────────────────────────┘ │
│                                 │
│  ┌───────────────────────────┐ │
│  │ ❌ 処理をスキップ          │ │
│  └───────────────────────────┘ │
│                                 │
└─────────────────────────────────┘
```

**コンポーネント構成:**
```typescript
interface ProcessingOptionsProps {
  recordingId: string;
  meetingName: string;
  audioPath: string;
  onSelectTranscribeOnly: () => void;
  onSelectTranscribeAndSummarize: () => void;
  onSkip: () => void;
}

class ProcessingOptionsView extends Component<ProcessingOptionsProps> {
  render() {
    return (
      <div className="ai-recorder-options">
        <h3>次の処理を選択してください</h3>
        
        <SavedFileInfo
          meetingName={this.props.meetingName}
          path={this.props.audioPath}
        />
        
        <div className="option-cards">
          <OptionCard
            icon="file-text"
            title="文字起こしのみ"
            description="Whisper処理"
            onClick={this.props.onSelectTranscribeOnly}
          />
          
          <OptionCard
            icon="sparkles"
            title="文字起こし + AI要約"
            description="Whisper + Gemini"
            onClick={this.props.onSelectTranscribeAndSummarize}
            highlighted={true}
          />
          
          <OptionCard
            icon="x"
            title="処理をスキップ"
            description="後で処理することもできます"
            onClick={this.props.onSkip}
            variant="secondary"
          />
        </div>
      </div>
    );
  }
}
```

#### 11.3.6 カスタムプロンプト入力画面

```
┌─────────────────────────────────┐
│ 要約プロンプトの設定             │
├─────────────────────────────────┤
│                                 │
│  プロンプトタイプ:              │
│  ● デフォルト                   │
│  ○ カスタム                     │
│                                 │
│  ┌─────────────────────────┐   │
│  │ 会議の内容を簡潔に要約し │   │
│  │ 以下の項目を含めてくださ │   │
│  │ い:                      │   │
│  │ - 主な議題               │   │
│  │ - 決定事項               │   │
│  │ - アクションアイテム     │   │
│  │                          │   │
│  │ [編集可能エリア]         │   │
│  └─────────────────────────┘   │
│                                 │
│  プリセット:                    │
│  [標準] [詳細] [要点のみ] [+]  │
│                                 │
│  ┌──────────┐  ┌──────────┐   │
│  │ 開始      │  │ キャンセル│   │
│  └──────────┘  └──────────┘   │
│                                 │
└─────────────────────────────────┘
```

**コンポーネント構成:**
```typescript
interface PromptInputProps {
  defaultPrompt: string;
  presets: PromptPreset[];
  onConfirm: (prompt: string) => void;
  onCancel: () => void;
}

interface PromptPreset {
  name: string;
  prompt: string;
}

class PromptInputView extends Component<PromptInputProps> {
  state = {
    promptType: 'default' as 'default' | 'custom',
    customPrompt: this.props.defaultPrompt
  };
  
  render() {
    return (
      <div className="ai-recorder-prompt-input">
        <h3>要約プロンプトの設定</h3>
        
        <RadioGroup
          value={this.state.promptType}
          onChange={(value) => this.setState({ promptType: value })}
          options={[
            { value: 'default', label: 'デフォルト' },
            { value: 'custom', label: 'カスタム' }
          ]}
        />
        
        <TextArea
          value={this.state.customPrompt}
          onChange={(value) => this.setState({ customPrompt: value })}
          disabled={this.state.promptType === 'default'}
          rows={10}
          placeholder="カスタムプロンプトを入力..."
        />
        
        <PromptPresetSelector
          presets={this.props.presets}
          onSelect={(preset) => this.setState({
            promptType: 'custom',
            customPrompt: preset.prompt
          })}
        />
        
        <div className="button-group">
          <Button
            label="開始"
            onClick={() => this.handleConfirm()}
            variant="primary"
          />
          <Button
            label="キャンセル"
            onClick={this.props.onCancel}
            variant="secondary"
          />
        </div>
      </div>
    );
  }
  
  handleConfirm() {
    const prompt = this.state.promptType === 'default'
      ? this.props.defaultPrompt
      : this.state.customPrompt;
    this.props.onConfirm(prompt);
  }
}
```

#### 11.3.7 処理進捗画面（Processing State）

```
┌─────────────────────────────────┐
│ 処理中...                       │
├─────────────────────────────────┤
│                                 │
│  ステップ 1/2: 文字起こし        │
│  ████████████░░░░░░░░ 60%      │
│                                 │
│  Whisperモデル読み込み中...     │
│                                 │
│  処理時間: 00:02:15             │
│  推定残り時間: 00:01:30         │
│                                 │
│  ━━━━━━━━━━━━━━━━━━━━━━━━     │
│                                 │
│  処理ログ:                      │
│  ┌─────────────────────────┐   │
│  │ ✓ 音声ファイル読み込み   │   │
│  │ ⟳ Whisperモデル初期化   │   │
│  │ ⏳ セグメント処理 15/25  │   │
│  └─────────────────────────┘   │
│                                 │
│  [キャンセル]                   │
│                                 │
└─────────────────────────────────┘
```

**コンポーネント構成:**
```typescript
interface ProcessingViewProps {
  currentStep: ProcessingStep;
  totalSteps: number;
  progress: number;
  statusMessage: string;
  elapsedTime: number;
  estimatedTimeRemaining: number;
  logs: ProcessingLog[];
  onCancel: () => void;
}

interface ProcessingStep {
  name: string;
  index: number;
}

interface ProcessingLog {
  timestamp: Date;
  status: 'success' | 'processing' | 'pending' | 'error';
  message: string;
}

class ProcessingView extends Component<ProcessingViewProps> {
  render() {
    return (
      <div className="ai-recorder-processing">
        <h3>処理中...</h3>
        
        <StepIndicator
          current={this.props.currentStep.index}
          total={this.props.totalSteps}
          label={this.props.currentStep.name}
        />
        
        <ProgressBar
          progress={this.props.progress}
          animated={true}
        />
        
        <StatusMessage message={this.props.statusMessage} />
        
        <TimeInfo
          elapsed={this.props.elapsedTime}
          remaining={this.props.estimatedTimeRemaining}
        />
        
        <Divider />
        
        <ProcessingLogView logs={this.props.logs} />
        
        <Button
          label="キャンセル"
          onClick={this.props.onCancel}
          variant="danger-outline"
        />
      </div>
    );
  }
}

class ProcessingLogView extends Component<{ logs: ProcessingLog[] }> {
  render() {
    return (
      <div className="processing-logs">
        <h4>処理ログ:</h4>
        <div className="log-container">
          {this.props.logs.map((log, index) => (
            <LogEntry key={index} log={log} />
          ))}
        </div>
      </div>
    );
  }
}

class LogEntry extends Component<{ log: ProcessingLog }> {
  getIcon() {
    switch (this.props.log.status) {
      case 'success': return '✓';
      case 'processing': return '⟳';
      case 'pending': return '⏳';
      case 'error': return '✗';
    }
  }
  
  render() {
    return (
      <div className={`log-entry log-${this.props.log.status}`}>
        <span className="log-icon">{this.getIcon()}</span>
        <span className="log-message">{this.props.log.message}</span>
      </div>
    );
  }
}
```

#### 11.3.8 完了画面（Complete State）

```
┌─────────────────────────────────┐
│ ✓ 処理が完了しました             │
├─────────────────────────────────┤
│                                 │
│  会議名: 週次ミーティング        │
│  処理時間: 00:03:45             │
│                                 │
│  作成されたファイル:             │
│                                 │
│  ┌─────────────────────────┐   │
│  │ 📄 文字起こし            │   │
│  │ meetings/2025-01-12...  │   │
│  │ [ノートを開く]           │   │
│  └─────────────────────────┘   │
│                                 │
│  ┌─────────────────────────┐   │
│  │ 🎤 音声ファイル          │   │
│  │ recordings/2025-01...   │   │
│  │ [フォルダを開く]         │   │
│  └─────────────────────────┘   │
│                                 │
│  処理詳細:                      │
│  • 文字起こし: 2,458文字        │
│  • 要約: 315文字                │
│  • アクションアイテム: 3件      │
│                                 │
│  ┌──────────┐  ┌──────────┐   │
│  │ 閉じる    │  │ 新規録音  │   │
│  └──────────┘  └──────────┘   │
│                                 │
└─────────────────────────────────┘
```

**コンポーネント構成:**
```typescript
interface CompleteViewProps {
  meetingName: string;
  processingTime: number;
  files: {
    transcription?: FileInfo;
    audio?: FileInfo;
  };
  statistics: ProcessingStatistics;
  onOpenNote: (path: string) => void;
  onOpenFolder: (path: string) => void;
  onClose: () => void;
  onNewRecording: () => void;
}

interface FileInfo {
  path: string;
  size: number;
}

interface ProcessingStatistics {
  transcriptionLength: number;
  summaryLength: number;
  actionItemCount: number;
}

class CompleteView extends Component<CompleteViewProps> {
  render() {
    return (
      <div className="ai-recorder-complete">
        <SuccessHeader title="処理が完了しました" />
        
        <MetadataInfo
          meetingName={this.props.meetingName}
          processingTime={this.props.processingTime}
        />
        
        <h4>作成されたファイル:</h4>
        
        {this.props.files.transcription && (
          <FileCard
            icon="file-text"
            title="文字起こし"
            path={this.props.files.transcription.path}
            action="ノートを開く"
            onClick={() => this.props.onOpenNote(
              this.props.files.transcription!.path
            )}
          />
        )}
        
        {this.props.files.audio && (
          <FileCard
            icon="mic"
            title="音声ファイル"
            path={this.props.files.audio.path}
            action="フォルダを開く"
            onClick={() => this.props.onOpenFolder(
              this.props.files.audio!.path
            )}
          />
        )}
        
        <StatisticsPanel stats={this.props.statistics} />
        
        <div className="button-group">
          <Button
            label="閉じる"
            onClick={this.props.onClose}
            variant="secondary"
          />
          <Button
            label="新規録音"
            onClick={this.props.onNewRecording}
            variant="primary"
          />
        </div>
      </div>
    );
  }
}

class FileCard extends Component<FileCardProps> {
  render() {
    return (
      <div className="file-card">
        <div className="file-info">
          <Icon name={this.props.icon} />
          <div>
            <div className="file-title">{this.props.title}</div>
            <div className="file-path">{this.props.path}</div>
          </div>
        </div>
        <Button
          label={this.props.action}
          onClick={this.props.onClick}
          size="small"
        />
      </div>
    );
  }
}
```

### 11.4 共通UIコンポーネント設計

#### 11.4.1 Button Component

```typescript
interface ButtonProps {
  label: string;
  icon?: string;
  onClick: () => void;
  variant?: 'primary' | 'secondary' | 'danger' | 'danger-outline';
  size?: 'small' | 'medium' | 'large';
  disabled?: boolean;
  loading?: boolean;
}

class Button extends Component<ButtonProps> {
  render() {
    const classes = [
      'ai-recorder-button',
      `variant-${this.props.variant || 'primary'}`,
      `size-${this.props.size || 'medium'}`,
      this.props.disabled && 'disabled',
      this.props.loading && 'loading'
    ].filter(Boolean).join(' ');
    
    return (
      <button
        className={classes}
        onClick={this.props.onClick}
        disabled={this.props.disabled || this.props.loading}
      >
        {this.props.loading ? (
          <LoadingSpinner size="small" />
        ) : this.props.icon && (
          <Icon name={this.props.icon} />
        )}
        <span>{this.props.label}</span>
      </button>
    );
  }
}
```

#### 11.4.2 ProgressBar Component

```typescript
interface ProgressBarProps {
  progress: number;  // 0-100
  animated?: boolean;
  color?: string;
  height?: number;
}

class ProgressBar extends Component<ProgressBarProps> {
  render() {
    return (
      <div className="progress-bar-container">
        <div 
          className={`progress-bar ${this.props.animated ? 'animated' : ''}`}
          style={{
            width: `${this.props.progress}%`,
            backgroundColor: this.props.color || '#4CAF50',
            height: this.props.height || 8
          }}
        />
        <span className="progress-text">{Math.round(this.props.progress)}%</span>
      </div>
    );
  }
}
```

#### 11.4.3 Timer Component

```typescript
interface TimerProps {
  elapsedTime: number;  // seconds
  format?: 'HH:mm:ss' | 'mm:ss';
}

class Timer extends Component<TimerProps> {
  formatTime(seconds: number): string {
    const hours = Math.floor(seconds / 3600);
    const minutes = Math.floor((seconds % 3600) / 60);
    const secs = Math.floor(seconds % 60);
    
    if (this.props.format === 'mm:ss') {
      return `${String(minutes).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
    }
    
    return `${String(hours).padStart(2, '0')}:${String(minutes).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
  }
  
  render() {
    return (
      <div className="timer">
        <Icon name="clock" />
        <span className="timer-value">
          {this.formatTime(this.props.elapsedTime)}
        </span>
      </div>
    );
  }
}
```

### 11.5 スタイリング設計

#### 11.5.1 CSS変数定義

```css
:root {
  /* Colors */
  --ai-recorder-primary: #6366f1;
  --ai-recorder-secondary: #8b5cf6;
  --ai-recorder-success: #10b981;
  --ai-recorder-danger: #ef4444;
  --ai-recorder-warning: #f59e0b;
  
  /* Recording State Colors */
  --ai-recorder-recording: #ef4444;
  --ai-recorder-paused: #f59e0b;
  
  /* Background */
  --ai-recorder-bg: var(--background-primary);
  --ai-recorder-bg-secondary: var(--background-secondary);
  
  /* Text */
  --ai-recorder-text: var(--text-normal);
  --ai-recorder-text-muted: var(--text-muted);
  
  /* Borders */
  --ai-recorder-border: var(--background-modifier-border);
  
  /* Spacing */
  --ai-recorder-spacing-xs: 4px;
  --ai-recorder-spacing-sm: 8px;
  --ai-recorder-spacing-md: 16px;
  --ai-recorder-spacing-lg: 24px;
  --ai-recorder-spacing-xl: 32px;
  
  /* Border Radius */
  --ai-recorder-radius-sm: 4px;
  --ai-recorder-radius-md: 8px;
  --ai-recorder-radius-lg: 12px;
  
  /* Transitions */
  --ai-recorder-transition: all 0.2s ease;
}
```

#### 11.5.2 主要コンポーネントスタイル

```css
/* サイドバーコンテナ */
.ai-recorder-sidebar {
  padding: var(--ai-recorder-spacing-md);
  height: 100%;
  display: flex;
  flex-direction: column;
  gap: var(--ai-recorder-spacing-md);
}

/* 録音ボタン */
.ai-recorder-button {
  display: flex;
  align-items: center;
  justify-content: center;
  gap: var(--ai-recorder-spacing-sm);
  padding: var(--ai-recorder-spacing-md);
  border: none;
  border-radius: var(--ai-recorder-radius-md);
  font-size: 14px;
  font-weight: 500;
  cursor: pointer;
  transition: var(--ai-recorder-transition);
}

.ai-recorder-button.variant-primary {
  background: var(--ai-recorder-primary);
  color: white;
}

.ai-recorder-button.variant-danger {
  background: var(--ai-recorder-danger);
  color: white;
}

.ai-recorder-button:hover {
  opacity: 0.9;
  transform: translateY(-1px);
}

.ai-recorder-button:active {
  transform: translateY(0);
}

.ai-recorder-button.disabled {
  opacity: 0.5;
  cursor: not-allowed;
}

/* 波形表示 */
.waveform-container {
  background: var(--ai-recorder-bg-secondary);
  border-radius: var(--ai-recorder-radius-md);
  padding: var(--ai-recorder-spacing-md);
  margin: var(--ai-recorder-spacing-md) 0;
}

.waveform-canvas {
  width: 100%;
  height: 80px;
  border-radius: var(--ai-recorder-radius-sm);
}

/* 進捗バー */
.progress-bar-container {
  position: relative;
  width: 100%;
  background: var(--ai-recorder-bg-secondary);
  border-radius: var(--ai-recorder-radius-sm);
  overflow: hidden;
  margin: var(--ai-recorder-spacing-sm) 0;
}

.progress-bar {
  height: 8px;
  background: var(--ai-recorder-success);
  transition: width 0.3s ease;
  border-radius: var(--ai-recorder-radius-sm);
}

.progress-bar.animated {
  animation: progress-shimmer 2s infinite;
}

@keyframes progress-shimmer {
  0% { opacity: 0.6; }
  50% { opacity: 1; }
  100% { opacity: 0.6; }
}

.progress-text {
  position: absolute;
  right: var(--ai-recorder-spacing-sm);
  top: 50%;
  transform: translateY(-50%);
  font-size: 12px;
  font-weight: 500;
  color: var(--ai-recorder-text-muted);
}

/* ファイルカード */
.file-card {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: var(--ai-recorder-spacing-md);
  background: var(--ai-recorder-bg-secondary);
  border-radius: var(--ai-recorder-radius-md);
  border: 1px solid var(--ai-recorder-border);
  margin: var(--ai-recorder-spacing-sm) 0;
  transition: var(--ai-recorder-transition);
}

.file-card:hover {
  border-color: var(--ai-recorder-primary);
  box-shadow: 0 2px 8px rgba(0, 0, 0, 0.1);
}

.file-info {
  display: flex;
  align-items: center;
  gap: var(--ai-recorder-spacing-md);
  flex: 1;
}

.file-title {
  font-weight: 500;
  color: var(--ai-recorder-text);
}

.file-path {
  font-size: 12px;
  color: var(--ai-recorder-text-muted);
  font-family: var(--font-monospace);
}

/* 処理ログ */
.processing-logs {
  background: var(--ai-recorder-bg-secondary);
  border-radius: var(--ai-recorder-radius-md);
  padding: var(--ai-recorder-spacing-md);
  max-height: 200px;
  overflow-y: auto;
}

.log-entry {
  display: flex;
  align-items: center;
  gap: var(--ai-recorder-spacing-sm);
  padding: var(--ai-recorder-spacing-xs) 0;
  font-size: 13px;
}

.log-icon {
  width: 16px;
  text-align: center;
}

.log-entry.log-success .log-icon {
  color: var(--ai-recorder-success);
}

.log-entry.log-processing .log-icon {
  color: var(--ai-recorder-primary);
  animation: spin 1s linear infinite;
}

.log-entry.log-error .log-icon {
  color: var(--ai-recorder-danger);
}

@keyframes spin {
  from { transform: rotate(0deg); }
  to { transform: rotate(360deg); }
}
```

### 11.6 レスポンシブ対応

```css
/* 狭いサイドバー対応 */
@media (max-width: 400px) {
  .ai-recorder-sidebar {
    padding: var(--ai-recorder-spacing-sm);
  }
  
  .ai-recorder-button {
    padding: var(--ai-recorder-spacing-sm);
    font-size: 12px;
  }
  
  .file-card {
    flex-direction: column;
    align-items: flex-start;
    gap: var(--ai-recorder-spacing-sm);
  }
  
  .waveform-canvas {
    height: 60px;
  }
}

/* タブレット・小さいウィンドウ */
@media (max-width: 768px) {
  .button-group {
    flex-direction: column;
  }
  
  .button-group .ai-recorder-button {
    width: 100%;
  }
}
```

### 11.7 アクセシビリティ対応

```typescript
// キーボードショートカット
class KeyboardShortcuts {
  private shortcuts: Map<string, () => void> = new Map();
  
  register(key: string, callback: () => void) {
    this.shortcuts.set(key, callback);
  }
  
  handleKeyPress(event: KeyboardEvent) {
    const key = this.getKeyString(event);
    const callback = this.shortcuts.get(key);
    
    if (callback) {
      event.preventDefault();
      callback();
    }
  }
  
  private getKeyString(event: KeyboardEvent): string {
    const parts = [];
    if (event.ctrlKey || event.metaKey) parts.push('Ctrl');
    if (event.shiftKey) parts.push('Shift');
    if (event.altKey) parts.push('Alt');
    parts.push(event.key);
    return parts.join('+');
  }
}

// デフォルトショートカット設定
const defaultShortcuts = {
  'Ctrl+R': () => startRecording(),
  'Ctrl+P': () => pauseRecording(),
  'Ctrl+S': () => stopRecording(),
  'Escape': () => closeModal()
};
```

```css
/* フォーカスインジケーター */
.ai-recorder-button:focus,
.ai-recorder-input:focus {
  outline: 2px solid var(--ai-recorder-primary);
  outline-offset: 2px;
}

/* スクリーンリーダー対応 */
.sr-only {
  position: absolute;
  width: 1px;
  height: 1px;
  padding: 0;
  margin: -1px;
  overflow: hidden;
  clip: rect(0, 0, 0, 0);
  white-space: nowrap;
  border-width: 0;
}

/* ARIA属性の活用 */
.ai-recorder-button[aria-pressed="true"] {
  background: var(--ai-recorder-primary-dark);
}

.ai-recorder-progress[role="progressbar"] {
  aria-valuemin: 0;
  aria-valuemax: 100;
}
```

### 11.8 アニメーション設計

```css
/* フェードイン */
@keyframes fadeIn {
  from {
    opacity: 0;
    transform: translateY(10px);
  }
  to {
    opacity: 1;
    transform: translateY(0);
  }
}

.ai-recorder-view {
  animation: fadeIn 0.3s ease;
}

/* パルスアニメーション（録音中） */
@keyframes pulse {
  0%, 100% {
    opacity: 1;
    transform: scale(1);
  }
  50% {
    opacity: 0.8;
    transform: scale(1.05);
  }
}

.recording-indicator {
  animation: pulse 2s infinite;
}

/* スケルトンローディング */
@keyframes skeleton-loading {
  0% {
    background-position: -200% 0;
  }
  100% {
    background-position: 200% 0;
  }
}

.skeleton {
  background: linear-gradient(
    90deg,
    var(--ai-recorder-bg-secondary) 25%,
    var(--ai-recorder-bg) 50%,
    var(--ai-recorder-bg-secondary) 75%
  );
  background-size: 200% 100%;
  animation: skeleton-loading 1.5s infinite;
}
```

### 11.9 エラー表示UI

```typescript
interface ErrorDisplayProps {
  error: Error;
  onRetry?: () => void;
  onDismiss: () => void;
}

class ErrorDisplay extends Component<ErrorDisplayProps> {
  render() {
    return (
      <div className="ai-recorder-error">
        <div className="error-icon">⚠️</div>
        <h3>エラーが発生しました</h3>
        <p className="error-message">{this.props.error.message}</p>
        
        {this.props.error.stack && (
          <details className="error-details">
            <summary>詳細を表示</summary>
            <pre>{this.props.error.stack}</pre>
          </details>
        )}
        
        <div className="button-group">
          {this.props.onRetry && (
            <Button
              label="再試行"
              icon="refresh"
              onClick={this.props.onRetry}
              variant="primary"
            />
          )}
          <Button
            label="閉じる"
            onClick={this.props.onDismiss}
            variant="secondary"
          />
        </div>
      </div>
    );
  }
}
```

```css
.ai-recorder-error {
  padding: var(--ai-recorder-spacing-lg);
  text-align: center;
}

.error-icon {
  font-size: 48px;
  margin-bottom: var(--ai-recorder-spacing-md);
}

.error-message {
  color: var(--ai-recorder-danger);
  font-size: 14px;
  margin: var(--ai-recorder-spacing-md) 0;
}

.error-details {
  margin: var(--ai-recorder-spacing-md) 0;
  text-align: left;
}

.error-details summary {
  cursor: pointer;
  color: var(--ai-recorder-text-muted);
  font-size: 12px;
}

.error-details pre {
  background: var(--ai-recorder-bg-secondary);
  padding: var(--ai-recorder-spacing-sm);
  border-radius: var(--ai-recorder-radius-sm);
  font-size: 11px;
  overflow-x: auto;
  max-height: 200px;
}
```

### 11.10 設定画面UI

```
┌─────────────────────────────────┐
│ AI Meeting Recorder - 設定      │
├─────────────────────────────────┤
│                                 │
│ 📡 API設定                      │
│ ┌─────────────────────────────┐ │
│ │ Gemini API Key:            │ │
│ │ [●●●●●●●●●●●●●●●●●●] [表示]│ │
│ │                             │ │
│ │ Pyannote Auth Token (任意):│ │
│ │ [●●●●●●●●●●●●] [表示]      │ │
│ └─────────────────────────────┘ │
│                                 │
│ 🎤 音声設定                     │
│ ┌─────────────────────────────┐ │
│ │ サンプルレート:             │ │
│ │ ○ 44.1kHz  ● 48kHz         │ │
│ │                             │ │
│ │ ビット深度:                 │ │
│ │ ● 16bit  ○ 24bit           │ │
│ │                             │ │
│ │ チャンネル:                 │ │
│ │ ● モノラル  ○ ステレオ     │ │
│ └─────────────────────────────┘ │
│                                 │
│ 🤖 AI設定                       │
│ ┌─────────────────────────────┐ │
│ │ Whisperモデル:              │ │
│ │ [base ▼]                   │ │
│ │                             │ │
│ │ 言語:                       │ │
│ │ [自動検出 ▼]               │ │
│ │                             │ │
│ │ ☑ 話者識別を有効化          │ │
│ │   デフォルト話者数: [2]    │ │
│ │                             │ │
│ │ Gemini Temperature:        │ │
│ │ [━━━━━●━━━━] 0.7          │ │
│ └─────────────────────────────┘ │
│                                 │
│ 💾 保存設定                     │
│ ┌─────────────────────────────┐ │
│ │ ☑ 音声ファイルを保存         │ │
│ │                             │ │
│ │ 音声保存先:                 │ │
│ │ [recordings] [参照]        │ │
│ │                             │ │
│ │ ノート保存先:               │ │
│ │ [meetings] [参照]          │ │
│ │                             │ │
│ │ テンプレートパス (任意):    │ │
│ │ [                ] [参照]  │ │
│ └─────────────────────────────┘ │
│                                 │
│ 🎨 UI設定                       │
│ ┌─────────────────────────────┐ │
│ │ ☑ 波形を表示                │ │
│ │ ☑ タイマーを表示            │ │
│ └─────────────────────────────┘ │
│                                 │
│ [保存] [キャンセル] [リセット]  │
│                                 │
└─────────────────────────────────┘
```

**設定画面コンポーネント:**

```typescript
interface SettingsTabProps {
  settings: PluginSettings;
  onSave: (settings: PluginSettings) => void;
  onCancel: () => void;
  onReset: () => void;
}

class SettingsTab extends PluginSettingTab {
  private settings: PluginSettings;
  
  constructor(app: App, plugin: Plugin, settings: PluginSettings) {
    super(app, plugin);
    this.settings = { ...settings };
  }
  
  display(): void {
    const { containerEl } = this;
    containerEl.empty();
    
    // API設定
    this.addSection(containerEl, '📡 API設定');
    
    new Setting(containerEl)
      .setName('Gemini API Key')
      .setDesc('Google Gemini APIキーを入力してください')
      .addText(text => text
        .setPlaceholder('sk-...')
        .setValue(this.settings.geminiApiKey)
        .onChange(value => {
          this.settings.geminiApiKey = value;
        })
      )
      .addButton(button => button
        .setButtonText('表示')
        .onClick(() => this.togglePasswordVisibility())
      );
    
    new Setting(containerEl)
      .setName('Pyannote Auth Token')
      .setDesc('Hugging Faceのアクセストークン（話者識別を使用する場合のみ）')
      .addText(text => text
        .setPlaceholder('hf_...')
        .setValue(this.settings.pyannoteAuthToken || '')
        .onChange(value => {
          this.settings.pyannoteAuthToken = value;
        })
      );
    
    // 音声設定
    this.addSection(containerEl, '🎤 音声設定');
    
    new Setting(containerEl)
      .setName('サンプルレート')
      .addDropdown(dropdown => dropdown
        .addOption('44100', '44.1kHz')
        .addOption('48000', '48kHz')
        .setValue(String(this.settings.audioConfig.sampleRate))
        .onChange(value => {
          this.settings.audioConfig.sampleRate = Number(value) as 44100 | 48000;
        })
      );
    
    new Setting(containerEl)
      .setName('ビット深度')
      .addDropdown(dropdown => dropdown
        .addOption('16', '16bit')
        .addOption('24', '24bit')
        .setValue(String(this.settings.audioConfig.bitDepth))
        .onChange(value => {
          this.settings.audioConfig.bitDepth = Number(value) as 16 | 24;
        })
      );
    
    new Setting(containerEl)
      .setName('チャンネル')
      .addDropdown(dropdown => dropdown
        .addOption('1', 'モノラル')
        .addOption('2', 'ステレオ')
        .setValue(String(this.settings.audioConfig.channels))
        .onChange(value => {
          this.settings.audioConfig.channels = Number(value) as 1 | 2;
        })
      );
    
    // AI設定
    this.addSection(containerEl, '🤖 AI設定');
    
    new Setting(containerEl)
      .setName('Whisperモデル')
      .setDesc('大きいモデルほど精度が高いですが、処理に時間がかかります')
      .addDropdown(dropdown => dropdown
        .addOption('tiny', 'Tiny (最速)')
        .addOption('base', 'Base (推奨)')
        .addOption('small', 'Small')
        .addOption('medium', 'Medium')
        .addOption('large', 'Large (最高精度)')
        .setValue(this.settings.whisperModel)
        .onChange(value => {
          this.settings.whisperModel = value as any;
        })
      );
    
    new Setting(containerEl)
      .setName('言語')
      .addDropdown(dropdown => dropdown
        .addOption('auto', '自動検出')
        .addOption('ja', '日本語')
        .addOption('en', '英語')
        .setValue(this.settings.whisperLanguage)
        .onChange(value => {
          this.settings.whisperLanguage = value as any;
        })
      );
    
    new Setting(containerEl)
      .setName('話者識別')
      .setDesc('複数の話者を自動識別します（処理時間が増加します）')
      .addToggle(toggle => toggle
        .setValue(this.settings.enableSpeakerDiarization)
        .onChange(value => {
          this.settings.enableSpeakerDiarization = value;
        })
      );
    
    new Setting(containerEl)
      .setName('デフォルト話者数')
      .setDesc('話者数がわかっている場合に指定します')
      .addText(text => text
        .setPlaceholder('2')
        .setValue(String(this.settings.defaultNumSpeakers || ''))
        .onChange(value => {
          this.settings.defaultNumSpeakers = value ? Number(value) : undefined;
        })
      );
    
    new Setting(containerEl)
      .setName('Gemini Temperature')
      .setDesc('出力のランダム性（0: 決定的、1: 創造的）')
      .addSlider(slider => slider
        .setLimits(0, 1, 0.1)
        .setValue(this.settings.geminiTemperature)
        .setDynamicTooltip()
        .onChange(value => {
          this.settings.geminiTemperature = value;
        })
      );
    
    // 保存設定
    this.addSection(containerEl, '💾 保存設定');
    
    new Setting(containerEl)
      .setName('音声ファイルを保存')
      .setDesc('文字起こし後も音声ファイルを保持します')
      .addToggle(toggle => toggle
        .setValue(this.settings.saveAudioFiles)
        .onChange(value => {
          this.settings.saveAudioFiles = value;
        })
      );
    
    new Setting(containerEl)
      .setName('音声保存先')
      .setDesc('Vault内の相対パス')
      .addText(text => text
        .setPlaceholder('recordings')
        .setValue(this.settings.audioSavePath)
        .onChange(value => {
          this.settings.audioSavePath = value;
        })
      );
    
    new Setting(containerEl)
      .setName('ノート保存先')
      .setDesc('Vault内の相対パス')
      .addText(text => text
        .setPlaceholder('meetings')
        .setValue(this.settings.noteSavePath)
        .onChange(value => {
          this.settings.noteSavePath = value;
        })
      );
    
    new Setting(containerEl)
      .setName('テンプレートパス')
      .setDesc('カスタムテンプレートファイルのパス（任意）')
      .addText(text => text
        .setPlaceholder('templates/meeting.md')
        .setValue(this.settings.templatePath)
        .onChange(value => {
          this.settings.templatePath = value;
        })
      )
      .addButton(button => button
        .setButtonText('参照')
        .onClick(() => this.browseFolders())
      );
    
    // UI設定
    this.addSection(containerEl, '🎨 UI設定');
    
    new Setting(containerEl)
      .setName('波形を表示')
      .addToggle(toggle => toggle
        .setValue(this.settings.showWaveform)
        .onChange(value => {
          this.settings.showWaveform = value;
        })
      );
    
    new Setting(containerEl)
      .setName('タイマーを表示')
      .addToggle(toggle => toggle
        .setValue(this.settings.showTimer)
        .onChange(value => {
          this.settings.showTimer = value;
        })
      );
    
    // ボタン
    const buttonContainer = containerEl.createDiv('button-container');
    
    new Setting(buttonContainer)
      .addButton(button => button
        .setButtonText('保存')
        .setCta()
        .onClick(async () => {
          await this.plugin.saveSettings(this.settings);
          new Notice('設定を保存しました');
        })
      )
      .addButton(button => button
        .setButtonText('キャンセル')
        .onClick(() => {
          this.close();
        })
      )
      .addButton(button => button
        .setButtonText('リセット')
        .setWarning()
        .onClick(async () => {
          const confirmed = await this.confirmReset();
          if (confirmed) {
            this.settings = DEFAULT_SETTINGS;
            this.display();
          }
        })
      );
  }
  
  private addSection(containerEl: HTMLElement, title: string): void {
    containerEl.createEl('h3', { text: title });
  }
  
  private async confirmReset(): Promise<boolean> {
    return new Promise(resolve => {
      const modal = new ConfirmationModal(
        this.app,
        '設定をリセット',
        'すべての設定をデフォルト値に戻しますか？',
        'リセット',
        () => resolve(true),
        () => resolve(false)
      );
      modal.open();
    });
  }
  
  private async browseFolders(): Promise<void> {
    // フォルダ選択ダイアログを表示
    const folderSuggest = new FolderSuggestModal(this.app);
    const folder = await folderSuggest.open();
    if (folder) {
      this.settings.templatePath = folder.path;
      this.display();
    }
  }
}
```

### 11.11 通知・トースト設計

```typescript
class NotificationManager {
  showSuccess(message: string, duration: number = 3000): void {
    new Notice(message, duration);
  }
  
  showError(message: string, duration: number = 5000): void {
    new Notice(`❌ ${message}`, duration);
  }
  
  showWarning(message: string, duration: number = 4000): void {
    new Notice(`⚠️ ${message}`, duration);
  }
  
  showInfo(message: string, duration: number = 3000): void {
    new Notice(`ℹ️ ${message}`, duration);
  }
  
  showProgress(
    message: string,
    onCancel?: () => void
  ): ProgressNotice {
    return new ProgressNotice(message, onCancel);
  }
}

class ProgressNotice extends Notice {
  private progressEl: HTMLElement;
  private messageEl: HTMLElement;
  
  constructor(message: string, private onCancel?: () => void) {
    super('', 0);  // 無期限表示
    
    this.noticeEl.empty();
    
    this.messageEl = this.noticeEl.createDiv('progress-notice-message');
    this.messageEl.setText(message);
    
    this.progressEl = this.noticeEl.createDiv('progress-notice-bar');
    
    if (onCancel) {
      const cancelBtn = this.noticeEl.createEl('button', {
        text: 'キャンセル'
      });
      cancelBtn.addEventListener('click', () => {
        this.onCancel?.();
        this.hide();
      });
    }
  }
  
  setProgress(progress: number): void {
    this.progressEl.style.width = `${progress}%`;
  }
  
  setMessage(message: string): void {
    this.messageEl.setText(message);
  }
  
  complete(message: string = '完了しました'): void {
    this.setProgress(100);
    this.setMessage(message);
    setTimeout(() => this.hide(), 2000);
  }
}
```

```css
.progress-notice-message {
  margin-bottom: var(--ai-recorder-spacing-sm);
  font-weight: 500;
}

.progress-notice-bar {
  height: 4px;
  background: var(--ai-recorder-primary);
  border-radius: 2px;
  transition: width 0.3s ease;
}
```

### 11.12 ツールチップ・ヘルプテキスト

```typescript
class Tooltip {
  private tooltipEl: HTMLElement;
  
  constructor(private targetEl: HTMLElement, private content: string) {
    this.setupTooltip();
  }
  
  private setupTooltip(): void {
    this.targetEl.addEventListener('mouseenter', () => this.show());
    this.targetEl.addEventListener('mouseleave', () => this.hide());
  }
  
  private show(): void {
    this.tooltipEl = document.createElement('div');
    this.tooltipEl.addClass('ai-recorder-tooltip');
    this.tooltipEl.setText(this.content);
    
    document.body.appendChild(this.tooltipEl);
    
    const rect = this.targetEl.getBoundingClientRect();
    this.tooltipEl.style.top = `${rect.bottom + 8}px`;
    this.tooltipEl.style.left = `${rect.left}px`;
  }
  
  private hide(): void {
    if (this.tooltipEl) {
      this.tooltipEl.remove();
    }
  }
}
```

```css
.ai-recorder-tooltip {
  position: fixed;
  background: var(--background-primary);
  border: 1px solid var(--background-modifier-border);
  border-radius: var(--ai-recorder-radius-sm);
  padding: var(--ai-recorder-spacing-sm);
  font-size: 12px;
  max-width: 200px;
  box-shadow: 0 2px 8px rgba(0, 0, 0, 0.15);
  z-index: 1000;
  pointer-events: none;
  animation: fadeIn 0.2s ease;
}
```

### 11.13 モバイル対応UI

```css
/* モバイル対応 */
@media (max-width: 768px) {
  .ai-recorder-sidebar {
    padding: var(--ai-recorder-spacing-sm);
  }
  
  /* ボタンを大きく */
  .ai-recorder-button {
    padding: var(--ai-recorder-spacing-md) var(--ai-recorder-spacing-lg);
    font-size: 16px;
    min-height: 44px;  /* タッチターゲット推奨サイズ */
  }
  
  /* 波形を小さく */
  .waveform-canvas {
    height: 50px;
  }
  
  /* モーダルを全画面に */
  .modal-container {
    max-width: 100%;
    max-height: 100%;
    margin: 0;
    border-radius: 0;
  }
  
  /* タッチスクロール最適化 */
  .processing-logs,
  .recent-recordings-list {
    -webkit-overflow-scrolling: touch;
  }
}

/* タブレット横向き */
@media (min-width: 769px) and (max-width: 1024px) {
  .ai-recorder-sidebar {
    max-width: 400px;
  }
}
```

### 11.14 ダークモード対応

```css
/* Obsidianのテーマカラーを自動継承 */
.theme-dark {
  --ai-recorder-primary: #818cf8;
  --ai-recorder-success: #34d399;
  --ai-recorder-danger: #f87171;
}

.theme-light {
  --ai-recorder-primary: #4f46e5;
  --ai-recorder-success: #10b981;
  --ai-recorder-danger: #dc2626;
}

/* コントラスト調整 */
@media (prefers-contrast: high) {
  .ai-recorder-button {
    border: 2px solid currentColor;
  }
  
  .waveform-canvas {
    filter: contrast(1.2);
  }
}

/* 動きの削減 */
@media (prefers-reduced-motion: reduce) {
  * {
    animation-duration: 0.01ms !important;
    animation-iteration-count: 1 !important;
    transition-duration: 0.01ms !important;
  }
}
```



## 12. 付録

### 12.1 用語集

| 用語 | 説明 |
|------|------|
| Whisper | OpenAIの音声認識モデル |
| Pyannote | 話者識別ライブラリ |
| Diarization | 話者識別（誰がいつ話したかを特定） |
| JSON-RPC | リモートプロシージャコール用のJSONベースプロトコル |
| Vault | Obsidianのノート保管場所 |
| uv | 高速なPythonパッケージマネージャー |

### 11.2 参考資料

- [Obsidian Plugin API](https://github.com/obsidianmd/obsidian-api)
- [OpenAI Whisper](https://github.com/openai/whisper)
- [Pyannote Audio](https://github.com/pyannote/pyannote-audio)
- [Google Gemini API](https://ai.google.dev/docs)
- [Web Audio API](https://developer.mozilla.org/en-US/docs/Web/API/Web_Audio_API)

### 11.3 変更履歴

| バージョン | 日付 | 変更内容 | 作成者 |
|-----------|------|---------|--------|
| v1.0 | 2025-01-12 | 初版作成 | - |

---

**文書承認**

| 役割 | 氏名 | 日付 | 署名 |
|------|------|------|------|
| システムアーキテクト | | | |
| テックリード | | | |
| プロジェクトマネージャー | | | |

**次のステップ**: 詳細設計フェーズへ移行
