/**
 * AudioEncoder
 * Converts audio blobs to WAV format
 */

import { AudioConfig } from '../types';

export class AudioEncoder {
	constructor(private config: AudioConfig) {}

	/**
	 * Convert blob to WAV format
	 */
	async convertToWav(blob: Blob): Promise<Blob> {
		const arrayBuffer = await blob.arrayBuffer();
		const audioContext = new AudioContext({
			sampleRate: this.config.sampleRate
		});

		try {
			const audioBuffer = await audioContext.decodeAudioData(arrayBuffer);
			const wavBlob = this.audioBufferToWav(audioBuffer);
			await audioContext.close();
			return wavBlob;
		} catch (error) {
			await audioContext.close();
			throw new Error(`Failed to convert audio to WAV: ${error}`);
		}
	}

	/**
	 * Convert AudioBuffer to WAV Blob
	 */
	private audioBufferToWav(buffer: AudioBuffer): Blob {
		const numberOfChannels = Math.min(buffer.numberOfChannels, this.config.channels);
		const length = buffer.length * numberOfChannels * 2; // 16-bit samples
		const arrayBuffer = new ArrayBuffer(44 + length);
		const view = new DataView(arrayBuffer);

		// Write WAV header
		this.writeString(view, 0, 'RIFF');
		view.setUint32(4, 36 + length, true);
		this.writeString(view, 8, 'WAVE');
		this.writeString(view, 12, 'fmt ');
		view.setUint32(16, 16, true); // PCM chunk size
		view.setUint16(20, 1, true); // PCM format
		view.setUint16(22, numberOfChannels, true);
		view.setUint32(24, this.config.sampleRate, true);
		view.setUint32(28, this.config.sampleRate * numberOfChannels * 2, true); // Byte rate
		view.setUint16(32, numberOfChannels * 2, true); // Block align
		view.setUint16(34, 16, true); // Bits per sample
		this.writeString(view, 36, 'data');
		view.setUint32(40, length, true);

		// Write audio data
		this.writeAudioData(view, 44, buffer, numberOfChannels);

		return new Blob([arrayBuffer], { type: 'audio/wav' });
	}

	/**
	 * Write audio samples to DataView
	 */
	private writeAudioData(view: DataView, offset: number, buffer: AudioBuffer, numChannels: number): void {
		const channels: Float32Array[] = [];
		for (let i = 0; i < numChannels; i++) {
			channels.push(buffer.getChannelData(i));
		}

		let pos = offset;
		for (let i = 0; i < buffer.length; i++) {
			for (let channel = 0; channel < numChannels; channel++) {
				const sample = Math.max(-1, Math.min(1, channels[channel][i]));
				view.setInt16(pos, sample < 0 ? sample * 0x8000 : sample * 0x7FFF, true);
				pos += 2;
			}
		}
	}

	/**
	 * Write string to DataView
	 */
	private writeString(view: DataView, offset: number, string: string): void {
		for (let i = 0; i < string.length; i++) {
			view.setUint8(offset + i, string.charCodeAt(i));
		}
	}

	/**
	 * Get estimated file size in bytes
	 */
	estimateFileSize(durationSeconds: number): number {
		const bytesPerSample = this.config.bitDepth / 8;
		const bytesPerSecond = this.config.sampleRate * this.config.channels * bytesPerSample;
		return Math.round(bytesPerSecond * durationSeconds) + 44; // +44 for WAV header
	}

	/**
	 * Format file size to human-readable string
	 */
	formatFileSize(bytes: number): string {
		const units = ['B', 'KB', 'MB', 'GB'];
		let size = bytes;
		let unitIndex = 0;

		while (size >= 1024 && unitIndex < units.length - 1) {
			size /= 1024;
			unitIndex++;
		}

		return `${size.toFixed(1)} ${units[unitIndex]}`;
	}
}
