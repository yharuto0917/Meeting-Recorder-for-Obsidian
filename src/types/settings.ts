/**
 * Settings type definitions for AI Meeting Recorder plugin
 */

export type WhisperModel = 'tiny' | 'base' | 'small' | 'medium' | 'large';
export type WhisperLanguage = 'auto' | 'ja' | 'en';

export interface AudioConfig {
	sampleRate: 44100 | 48000;
	bitDepth: 16 | 24;
	channels: 1 | 2;
}

export interface PluginSettings {
	// API Settings
	geminiApiKey: string;

	// Whisper Settings
	whisperModel: WhisperModel;
	whisperLanguage: WhisperLanguage;

	// Pyannote Settings
	enableSpeakerDiarization: boolean;
	pyannoteAuthToken?: string;
	defaultNumSpeakers?: number;

	// Audio Settings
	audioConfig: AudioConfig;

	// Save Settings
	saveAudioFiles: boolean;
	audioSavePath: string;
	noteSavePath: string;

	// Template Settings
	templatePath: string;
	customSystemPrompt: string;

	// UI Settings
	showWaveform: boolean;
	showTimer: boolean;

	// Processing Settings
	geminiTemperature: number;
	maxRetries: number;
	processingTimeout: number;
}

export const DEFAULT_SYSTEM_PROMPT = `会議の内容を簡潔に要約し、以下の項目を含めてください:

## サマリー
会議全体の概要を2-3段落で記述

## 重要ポイント
- 議論された主要なトピック
- 決定事項
- 重要な意見や提案

## アクションアイテム
- [ ] 具体的なタスクと担当者
- [ ] 期限が明示されている場合は記載

## 参加者
議論に参加した人物のリスト`;

export const DEFAULT_SETTINGS: PluginSettings = {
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
