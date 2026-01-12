/**
 * Recording type definitions
 */

export enum RecordingStatus {
	RECORDING = 'recording',
	PAUSED = 'paused',
	PROCESSING = 'processing',
	COMPLETED = 'completed',
	FAILED = 'failed',
	CANCELLED = 'cancelled'
}

export interface RecordingSession {
	id: string;
	meetingName: string;
	startTime: Date;
	endTime?: Date;
	duration: number; // seconds
	audioLevel: number;
	status: RecordingStatus;
}

export interface RecordingMetadata {
	id: string;
	meetingName: string;
	startTime: Date;
	endTime?: Date;
	duration: number;
	audioFilePath?: string;
	noteFilePath?: string;
	status: RecordingStatus;
	error?: ErrorInfo;
}

export interface ErrorInfo {
	code: string;
	message: string;
	stack?: string;
	timestamp: Date;
}

export interface TranscriptionSegment {
	start: number; // seconds
	end: number; // seconds
	text: string;
	speaker?: string;
	confidence: number;
}

export interface TranscriptionData {
	fullText: string;
	segments: TranscriptionSegment[];
	language: string;
	confidence: number;
}

export interface ActionItem {
	description: string;
	assignee?: string;
	deadline?: string;
	priority?: 'high' | 'medium' | 'low';
}

export interface SummaryData {
	summary: string;
	keyPoints: string[];
	actionItems: ActionItem[];
	participants: string[];
	topics: string[];
}

export interface ProcessingResult {
	recordingId: string;
	transcription: TranscriptionData;
	summary?: SummaryData;
	processingTime: {
		transcription: number; // ms
		diarization?: number; // ms
		summarization?: number; // ms
		total: number; // ms
	};
}

export interface ProcessingTask {
	id: string;
	recordingId: string;
	audioPath: string;
	step: ProcessingStep;
	progress: number;
	status: 'pending' | 'running' | 'completed' | 'failed';
	error?: Error;
}

export type ProcessingStep =
	| 'loading_model'
	| 'transcribing'
	| 'diarizing'
	| 'summarizing'
	| 'generating_note';

export interface AppState {
	isRecording: boolean;
	isPaused: boolean;
	isProcessing: boolean;
	currentRecording: RecordingSession | null;
	processingQueue: ProcessingTask[];
	recentRecordings: RecordingMetadata[];
}
