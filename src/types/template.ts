/**
 * Template type definitions
 */

import { ActionItem } from './recording';

export interface TemplateData {
	meetingName: string;
	date: string; // YYYY-MM-DD
	time: string; // HH:mm:ss
	duration: string; // HH:mm:ss
	participants: string[];
	transcription: string;
	summary: string;
	keyPoints: string[];
	actionItems: ActionItem[];
	customFields: Record<string, any>;
	generatedAt: string;
}

export interface TemplateVariables {
	'{{meetingName}}': string;
	'{{date}}': string;
	'{{time}}': string;
	'{{duration}}': string;
	'{{participants}}': string;
	'{{numParticipants}}': string;
	'{{transcription}}': string;
	'{{summary}}': string;
	'{{keyPoints}}': string;
	'{{actionItems}}': string;
	'{{generatedAt}}': string;
	[key: `{{custom.${string}}}`]: string;
}

export const DEFAULT_TEMPLATE = `---
created: {{date}} {{time}}
meeting: {{meetingName}}
participants: {{participants}}
---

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
`;

export interface ValidationResult {
	valid: boolean;
	errors: string[];
	warnings: string[];
}
