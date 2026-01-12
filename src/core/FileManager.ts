/**
 * FileManager
 * Handles file operations for audio and notes
 */

import { App, TFile, TFolder, normalizePath } from 'obsidian';
import { RecordingMetadata } from '../types';

export class FileManager {
	constructor(private app: App) {}

	/**
	 * Save audio blob to vault
	 */
	async saveAudioFile(
		blob: Blob,
		meetingName: string,
		savePath: string,
		timestamp: Date
	): Promise<string> {
		const fileName = this.generateFileName(meetingName, timestamp, 'wav');
		const fullPath = normalizePath(`${savePath}/${fileName}`);

		// Ensure directory exists
		await this.ensureDirectoryExists(savePath);

		// Convert blob to array buffer
		const arrayBuffer = await blob.arrayBuffer();

		// Save file
		await this.app.vault.adapter.writeBinary(fullPath, arrayBuffer as ArrayBuffer);

		return fullPath;
	}

	/**
	 * Save note to vault
	 */
	async saveNote(content: string, savePath: string, fileName: string): Promise<string> {
		const fullPath = normalizePath(`${savePath}/${fileName}`);

		// Ensure directory exists
		await this.ensureDirectoryExists(savePath);

		// Check if file exists
		const existingFile = this.app.vault.getAbstractFileByPath(fullPath);
		if (existingFile instanceof TFile) {
			// Update existing file
			await this.app.vault.modify(existingFile, content);
		} else {
			// Create new file
			await this.app.vault.create(fullPath, content);
		}

		return fullPath;
	}

	/**
	 * Delete file from vault
	 */
	async deleteFile(path: string): Promise<void> {
		const file = this.app.vault.getAbstractFileByPath(path);
		if (file instanceof TFile) {
			await this.app.vault.delete(file);
		}
	}

	/**
	 * Read file content
	 */
	async readFile(path: string): Promise<string> {
		const file = this.app.vault.getAbstractFileByPath(path);
		if (file instanceof TFile) {
			return await this.app.vault.read(file);
		}
		throw new Error(`File not found: ${path}`);
	}

	/**
	 * Check if file exists
	 */
	fileExists(path: string): boolean {
		return this.app.vault.getAbstractFileByPath(path) !== null;
	}

	/**
	 * Get file size in bytes
	 */
	async getFileSize(path: string): Promise<number> {
		const file = this.app.vault.getAbstractFileByPath(path);
		if (file instanceof TFile) {
			const stat = await this.app.vault.adapter.stat(path);
			return stat?.size || 0;
		}
		return 0;
	}

	/**
	 * Ensure directory exists, create if not
	 */
	private async ensureDirectoryExists(path: string): Promise<void> {
		const normalizedPath = normalizePath(path);
		const folder = this.app.vault.getAbstractFileByPath(normalizedPath);

		if (!folder) {
			// Create directory and all parent directories
			await this.app.vault.createFolder(normalizedPath);
		} else if (!(folder instanceof TFolder)) {
			throw new Error(`Path exists but is not a folder: ${path}`);
		}
	}

	/**
	 * Generate file name with timestamp
	 */
	private generateFileName(
		meetingName: string,
		timestamp: Date,
		extension: string
	): string {
		const dateStr = this.formatDate(timestamp);
		const timeStr = this.formatTime(timestamp);
		const sanitizedName = this.sanitizeFileName(meetingName);

		return `${dateStr}_${sanitizedName}_${timeStr}.${extension}`;
	}

	/**
	 * Format date as YYYY-MM-DD
	 */
	formatDate(date: Date): string {
		const year = date.getFullYear();
		const month = String(date.getMonth() + 1).padStart(2, '0');
		const day = String(date.getDate()).padStart(2, '0');
		return `${year}-${month}-${day}`;
	}

	/**
	 * Format time as HH-mm-ss
	 */
	formatTime(date: Date): string {
		const hours = String(date.getHours()).padStart(2, '0');
		const minutes = String(date.getMinutes()).padStart(2, '0');
		const seconds = String(date.getSeconds()).padStart(2, '0');
		return `${hours}-${minutes}-${seconds}`;
	}

	/**
	 * Format duration as HH:mm:ss
	 */
	formatDuration(seconds: number): string {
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
	 * Sanitize file name (remove invalid characters)
	 */
	private sanitizeFileName(name: string): string {
		return name
			.replace(/[<>:"/\\|?*]/g, '-')
			.replace(/\s+/g, '_')
			.substring(0, 100); // Limit length
	}

	/**
	 * Save recording metadata
	 */
	async saveMetadata(metadata: RecordingMetadata, metadataPath: string): Promise<void> {
		const fileName = `${metadata.id}.json`;
		const content = JSON.stringify(metadata, null, 2);
		await this.saveNote(content, metadataPath, fileName);
	}

	/**
	 * Load recording metadata
	 */
	async loadMetadata(metadataPath: string, id: string): Promise<RecordingMetadata | null> {
		const filePath = normalizePath(`${metadataPath}/${id}.json`);

		try {
			const content = await this.readFile(filePath);
			const metadata = JSON.parse(content) as RecordingMetadata;

			// Convert date strings back to Date objects
			metadata.startTime = new Date(metadata.startTime);
			if (metadata.endTime) {
				metadata.endTime = new Date(metadata.endTime);
			}
			if (metadata.error?.timestamp) {
				metadata.error.timestamp = new Date(metadata.error.timestamp);
			}

			return metadata;
		} catch (error) {
			console.error(`Failed to load metadata for ${id}:`, error);
			return null;
		}
	}

	/**
	 * List all recording metadata
	 */
	async listMetadata(metadataPath: string): Promise<RecordingMetadata[]> {
		const normalizedPath = normalizePath(metadataPath);
		const folder = this.app.vault.getAbstractFileByPath(normalizedPath);

		if (!(folder instanceof TFolder)) {
			return [];
		}

		const metadataList: RecordingMetadata[] = [];

		for (const file of folder.children) {
			if (file instanceof TFile && file.extension === 'json') {
				const id = file.basename;
				const metadata = await this.loadMetadata(metadataPath, id);
				if (metadata) {
					metadataList.push(metadata);
				}
			}
		}

		// Sort by start time (newest first)
		metadataList.sort((a, b) => b.startTime.getTime() - a.startTime.getTime());

		return metadataList;
	}
}
