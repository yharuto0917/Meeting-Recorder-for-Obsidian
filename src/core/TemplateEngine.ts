/**
 * TemplateEngine
 * Processes templates and generates markdown notes
 */

import { TemplateData, ValidationResult, DEFAULT_TEMPLATE } from '../types';

export class TemplateEngine {
	/**
	 * Render template with data
	 */
	render(template: string, data: TemplateData): string {
		let result = template;

		// Replace basic variables
		result = result.replace(/\{\{meetingName\}\}/g, data.meetingName);
		result = result.replace(/\{\{date\}\}/g, data.date);
		result = result.replace(/\{\{time\}\}/g, data.time);
		result = result.replace(/\{\{duration\}\}/g, data.duration);
		result = result.replace(/\{\{transcription\}\}/g, data.transcription);
		result = result.replace(/\{\{summary\}\}/g, data.summary);
		result = result.replace(/\{\{generatedAt\}\}/g, data.generatedAt);

		// Replace participants (formatted as list)
		const participantsList = data.participants.length > 0
			? data.participants.map(p => `- ${p}`).join('\n')
			: '- (参加者情報なし)';
		result = result.replace(/\{\{participants\}\}/g, participantsList);
		result = result.replace(/\{\{numParticipants\}\}/g, String(data.participants.length));

		// Replace key points (formatted as list)
		const keyPointsList = data.keyPoints.length > 0
			? data.keyPoints.map(p => `- ${p}`).join('\n')
			: '- (重要ポイントなし)';
		result = result.replace(/\{\{keyPoints\}\}/g, keyPointsList);

		// Replace action items (formatted as checklist)
		const actionItemsList = data.actionItems.length > 0
			? data.actionItems.map(item => {
				let line = `- [ ] ${item.description}`;
				if (item.assignee) {
					line += ` (@${item.assignee})`;
				}
				if (item.deadline) {
					line += ` [期限: ${item.deadline}]`;
				}
				if (item.priority) {
					line += ` [優先度: ${item.priority}]`;
				}
				return line;
			}).join('\n')
			: '- [ ] (アクションアイテムなし)';
		result = result.replace(/\{\{actionItems\}\}/g, actionItemsList);

		// Replace custom fields
		for (const [key, value] of Object.entries(data.customFields)) {
			const pattern = new RegExp(`\\{\\{custom\\.${key}\\}\\}`, 'g');
			result = result.replace(pattern, String(value));
		}

		return result;
	}

	/**
	 * Validate template syntax
	 */
	validateTemplate(template: string): ValidationResult {
		const errors: string[] = [];
		const warnings: string[] = [];

		// Check for unmatched braces
		const openBraces = (template.match(/\{\{/g) || []).length;
		const closeBraces = (template.match(/\}\}/g) || []).length;

		if (openBraces !== closeBraces) {
			errors.push('Unmatched braces: template contains unclosed or unopened variable placeholders');
		}

		// Extract all variables
		const variables = template.match(/\{\{[^}]+\}\}/g) || [];
		const validVariables = [
			'{{meetingName}}',
			'{{date}}',
			'{{time}}',
			'{{duration}}',
			'{{participants}}',
			'{{numParticipants}}',
			'{{transcription}}',
			'{{summary}}',
			'{{keyPoints}}',
			'{{actionItems}}',
			'{{generatedAt}}'
		];

		// Check for invalid variables
		for (const variable of variables) {
			// Skip custom variables
			if (variable.startsWith('{{custom.')) {
				continue;
			}

			if (!validVariables.includes(variable)) {
				warnings.push(`Unknown variable: ${variable}`);
			}
		}

		// Check for required variables
		if (!template.includes('{{meetingName}}')) {
			warnings.push('Template does not include {{meetingName}}');
		}

		if (!template.includes('{{transcription}}')) {
			warnings.push('Template does not include {{transcription}}');
		}

		return {
			valid: errors.length === 0,
			errors,
			warnings
		};
	}

	/**
	 * Get list of available template variables
	 */
	getAvailableVariables(): string[] {
		return [
			'{{meetingName}}',
			'{{date}}',
			'{{time}}',
			'{{duration}}',
			'{{participants}}',
			'{{numParticipants}}',
			'{{transcription}}',
			'{{summary}}',
			'{{keyPoints}}',
			'{{actionItems}}',
			'{{generatedAt}}',
			'{{custom.*}}'
		];
	}

	/**
	 * Get default template
	 */
	getDefaultTemplate(): string {
		return DEFAULT_TEMPLATE;
	}

	/**
	 * Create template data from processing result
	 */
	createTemplateData(
		meetingName: string,
		startTime: Date,
		duration: number,
		transcription: string,
		summary?: {
			summary: string;
			keyPoints: string[];
			actionItems: any[];
			participants: string[];
		},
		customFields: Record<string, any> = {}
	): TemplateData {
		const now = new Date();

		return {
			meetingName,
			date: this.formatDate(startTime),
			time: this.formatTime(startTime),
			duration: this.formatDuration(duration),
			participants: summary?.participants || [],
			transcription,
			summary: summary?.summary || '(要約なし)',
			keyPoints: summary?.keyPoints || [],
			actionItems: summary?.actionItems || [],
			customFields,
			generatedAt: this.formatDateTime(now)
		};
	}

	/**
	 * Format date as YYYY-MM-DD
	 */
	private formatDate(date: Date): string {
		return date.toISOString().split('T')[0];
	}

	/**
	 * Format time as HH:mm:ss
	 */
	private formatTime(date: Date): string {
		return date.toTimeString().split(' ')[0];
	}

	/**
	 * Format duration as HH:mm:ss
	 */
	private formatDuration(seconds: number): string {
		const hours = Math.floor(seconds / 3600);
		const minutes = Math.floor((seconds % 3600) / 60);
		const secs = Math.floor(seconds % 60);

		return [
			hours.toString().padStart(2, '0'),
			minutes.toString().padStart(2, '0'),
			secs.toString().padStart(2, '0')
		].join(':');
	}

	/**
	 * Format date and time
	 */
	private formatDateTime(date: Date): string {
		return `${this.formatDate(date)} ${this.formatTime(date)}`;
	}
}
