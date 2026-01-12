/**
 * Type definitions index
 * Exports all type definitions for the AI Meeting Recorder plugin
 */

export * from './settings';
export * from './recording';
export * from './rpc';
export * from './template';

// Common utility types
export type Unsubscribe = () => void;
export type StateListener<T = any> = (value: T) => void;

export interface FileInfo {
	path: string;
	size: number;
	created: Date;
	modified: Date;
}

export interface ProcessingStatistics {
	transcriptionLength: number;
	summaryLength: number;
	actionItemCount: number;
	segmentCount: number;
	speakers: string[];
}

export interface PromptPreset {
	name: string;
	description: string;
	prompt: string;
}

export const PROMPT_PRESETS: PromptPreset[] = [
	{
		name: '標準',
		description: '標準的な会議の要約',
		prompt: `会議の内容を簡潔に要約し、以下の項目を含めてください:
- 主な議題
- 決定事項
- アクションアイテム`
	},
	{
		name: '詳細',
		description: '詳細な会議記録',
		prompt: `会議の内容を詳細に要約し、以下の項目を含めてください:
- 議論の経緯
- 各参加者の意見
- 決定事項とその理由
- アクションアイテムと担当者
- 次回のアジェンダ`
	},
	{
		name: '要点のみ',
		description: '簡潔な要点のみ',
		prompt: `会議の要点を箇条書きで簡潔にまとめてください。
- 決定事項
- アクションアイテム
のみを記載してください。`
	}
];
