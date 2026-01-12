/**
 * AudioRecorder
 * Handles audio recording using Web Audio API
 */

import { AudioConfig } from '../types';

export class AudioRecorder {
	private mediaStream: MediaStream | null = null;
	private audioContext: AudioContext | null = null;
	private mediaRecorder: MediaRecorder | null = null;
	private audioChunks: Blob[] = [];
	private startTime: number = 0;
	private analyser: AnalyserNode | null = null;
	private dataArray: Uint8Array | null = null;

	constructor(
		private config: AudioConfig,
		private onDataAvailable: (blob: Blob) => void,
		private onError: (error: Error) => void
	) {}

	/**
	 * Initialize audio context and request microphone access
	 */
	async initialize(): Promise<void> {
		try {
			// Request microphone access
			this.mediaStream = await navigator.mediaDevices.getUserMedia({
				audio: {
					sampleRate: this.config.sampleRate,
					channelCount: this.config.channels,
					echoCancellation: true,
					noiseSuppression: true,
					autoGainControl: true
				}
			});

			// Create audio context
			this.audioContext = new AudioContext({
				sampleRate: this.config.sampleRate
			});

			// Create analyser for audio level monitoring
			this.analyser = this.audioContext.createAnalyser();
			this.analyser.fftSize = 2048;
			const bufferLength = this.analyser.frequencyBinCount;
			this.dataArray = new Uint8Array(bufferLength);

			const source = this.audioContext.createMediaStreamSource(this.mediaStream);
			source.connect(this.analyser);

			// Create MediaRecorder
			const mimeType = this.getSupportedMimeType();
			this.mediaRecorder = new MediaRecorder(this.mediaStream, {
				mimeType,
				audioBitsPerSecond: this.config.sampleRate * this.config.bitDepth * this.config.channels
			});

			this.mediaRecorder.ondataavailable = (event) => {
				if (event.data.size > 0) {
					this.audioChunks.push(event.data);
				}
			};

			this.mediaRecorder.onerror = (event: any) => {
				this.onError(new Error(`MediaRecorder error: ${event.error}`));
			};

		} catch (error) {
			this.onError(error as Error);
			throw error;
		}
	}

	/**
	 * Start recording
	 */
	async start(): Promise<void> {
		if (!this.mediaRecorder) {
			throw new Error('MediaRecorder not initialized. Call initialize() first.');
		}

		if (this.mediaRecorder.state === 'recording') {
			return;
		}

		this.audioChunks = [];
		this.startTime = Date.now();

		this.mediaRecorder.start(100); // Collect data every 100ms
	}

	/**
	 * Pause recording
	 */
	pause(): void {
		if (this.mediaRecorder && this.mediaRecorder.state === 'recording') {
			this.mediaRecorder.pause();
		}
	}

	/**
	 * Resume recording
	 */
	resume(): void {
		if (this.mediaRecorder && this.mediaRecorder.state === 'paused') {
			this.mediaRecorder.resume();
		}
	}

	/**
	 * Stop recording and return the recorded audio blob
	 */
	stop(): Promise<Blob> {
		return new Promise((resolve, reject) => {
			if (!this.mediaRecorder) {
				reject(new Error('MediaRecorder not initialized'));
				return;
			}

			if (this.mediaRecorder.state === 'inactive') {
				resolve(new Blob(this.audioChunks));
				return;
			}

			this.mediaRecorder.onstop = () => {
				const blob = new Blob(this.audioChunks, {
					type: this.getSupportedMimeType()
				});
				this.onDataAvailable(blob);
				resolve(blob);
			};

			this.mediaRecorder.stop();
		});
	}

	/**
	 * Get elapsed recording time in seconds
	 */
	getElapsedTime(): number {
		if (this.startTime === 0) {
			return 0;
		}
		return (Date.now() - this.startTime) / 1000;
	}

	/**
	 * Get current audio level (0-100)
	 */
	getAudioLevel(): number {
		if (!this.analyser || !this.dataArray) {
			return 0;
		}

		this.analyser.getByteTimeDomainData(this.dataArray as any);

		let sum = 0;
		for (let i = 0; i < this.dataArray.length; i++) {
			const value = (this.dataArray[i] - 128) / 128;
			sum += value * value;
		}

		const rms = Math.sqrt(sum / this.dataArray.length);
		return Math.min(100, Math.round(rms * 100 * 10)); // Amplify for visibility
	}

	/**
	 * Get waveform data for visualization
	 */
	getWaveformData(): Float32Array {
		if (!this.analyser || !this.dataArray) {
			return new Float32Array(0);
		}

		this.analyser.getByteTimeDomainData(this.dataArray as any);

		// Downsample to 100 points for visualization
		const targetPoints = 100;
		const blockSize = Math.floor(this.dataArray.length / targetPoints);
		const waveform = new Float32Array(targetPoints);

		for (let i = 0; i < targetPoints; i++) {
			const start = i * blockSize;
			const end = start + blockSize;
			let sum = 0;

			for (let j = start; j < end && j < this.dataArray.length; j++) {
				sum += Math.abs((this.dataArray[j] - 128) / 128);
			}

			waveform[i] = sum / blockSize;
		}

		return waveform;
	}

	/**
	 * Check recording state
	 */
	isRecording(): boolean {
		return this.mediaRecorder?.state === 'recording';
	}

	isPaused(): boolean {
		return this.mediaRecorder?.state === 'paused';
	}

	/**
	 * Clean up resources
	 */
	dispose(): void {
		if (this.mediaRecorder && this.mediaRecorder.state !== 'inactive') {
			this.mediaRecorder.stop();
		}

		if (this.mediaStream) {
			this.mediaStream.getTracks().forEach(track => track.stop());
		}

		if (this.audioContext) {
			this.audioContext.close();
		}

		this.mediaStream = null;
		this.audioContext = null;
		this.mediaRecorder = null;
		this.analyser = null;
		this.dataArray = null;
		this.audioChunks = [];
	}

	/**
	 * Get supported MIME type for MediaRecorder
	 */
	private getSupportedMimeType(): string {
		const types = [
			'audio/webm;codecs=opus',
			'audio/webm',
			'audio/ogg;codecs=opus',
			'audio/mp4'
		];

		for (const type of types) {
			if (MediaRecorder.isTypeSupported(type)) {
				return type;
			}
		}

		return 'audio/webm'; // Fallback
	}

	/**
	 * Check if browser supports audio recording
	 */
	static isSupported(): boolean {
		return !!(
			navigator.mediaDevices &&
			typeof navigator.mediaDevices.getUserMedia === 'function' &&
			typeof MediaRecorder !== 'undefined'
		);
	}
}
