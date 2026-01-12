/**
 * JSON-RPC protocol type definitions
 */

export interface RPCRequest {
	jsonrpc: '2.0';
	id: number;
	method: string;
	params: any;
}

export interface RPCResponse {
	jsonrpc: '2.0';
	id: number;
	result?: any;
	error?: RPCError;
}

export interface RPCError {
	code: number;
	message: string;
	data?: any;
}

export interface RPCNotification {
	jsonrpc: '2.0';
	method: string;
	params: any;
}

// Request parameter types
export interface TranscribeParams {
	audioPath: string;
	modelSize: 'tiny' | 'base' | 'small' | 'medium' | 'large';
	language?: string;
	enableDiarization: boolean;
	numSpeakers?: number;
	pyannoteAuthToken?: string;
}

export interface SummarizeParams {
	text: string;
	systemPrompt: string;
	temperature: number;
	apiKey: string;
}

export interface InitializeParams {
	whisperModel: string;
	pyannoteAuthToken?: string;
}

// Response result types
export interface TranscribeResult {
	text: string;
	segments: Array<{
		start: number;
		end: number;
		text: string;
		speaker?: string;
	}>;
	language: string;
	duration: number;
}

export interface SummarizeResult {
	summary: string;
	keyPoints: string[];
	actionItems: Array<{
		description: string;
		assignee?: string;
		deadline?: string;
		priority?: string;
	}>;
	participants: string[];
	topics: string[];
}

export interface HealthCheckResult {
	status: 'ok' | 'error';
	whisper: {
		available: boolean;
		model?: string;
	};
	pyannote: {
		available: boolean;
		authenticated: boolean;
	};
	gemini: {
		available: boolean;
		authenticated: boolean;
	};
}

// Progress notification types
export interface ProgressParams {
	step: 'loading_model' | 'transcribing' | 'diarizing' | 'summarizing';
	progress: number; // 0-100
	message: string;
}

// Error codes
export enum RPCErrorCode {
	PARSE_ERROR = -32700,
	INVALID_REQUEST = -32600,
	METHOD_NOT_FOUND = -32601,
	INVALID_PARAMS = -32602,
	INTERNAL_ERROR = -32603,

	// Custom error codes
	MODEL_LOAD_ERROR = -32001,
	TRANSCRIPTION_ERROR = -32002,
	DIARIZATION_ERROR = -32003,
	SUMMARIZATION_ERROR = -32004,
	FILE_NOT_FOUND = -32005,
	API_KEY_ERROR = -32006,
	NETWORK_ERROR = -32007
}
