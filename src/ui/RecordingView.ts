/**
 * RecordingView
 * Main UI for recording meetings
 */

import { ItemView, WorkspaceLeaf, Notice } from 'obsidian';
import AIMeetingRecorderPlugin from '../main';
import { AudioRecorder } from '../audio/AudioRecorder';
import { AudioEncoder } from '../audio/AudioEncoder';
import { RecordingStatus } from '../types';
import { uuidv4 } from '../utils/helpers';
import { logger } from '../utils/logger';

export const VIEW_TYPE_RECORDING = 'ai-meeting-recorder-view';

export class RecordingView extends ItemView {
	private plugin: AIMeetingRecorderPlugin;
	private recorder: AudioRecorder | null = null;
	private encoder: AudioEncoder | null = null;

	constructor(leaf: WorkspaceLeaf, plugin: AIMeetingRecorderPlugin) {
		super(leaf);
		this.plugin = plugin;
	}

	getViewType(): string {
		return VIEW_TYPE_RECORDING;
	}

	getDisplayText(): string {
		return 'AI Meeting Recorder';
	}

	getIcon(): string {
		return 'microphone';
	}

	async onOpen() {
		this.contentEl.empty();
		this.contentEl.addClass('ai-meeting-recorder-view');

		this.render();
	}

	async onClose() {
		// Clean up recorder
		if (this.recorder) {
			this.recorder.dispose();
		}
	}

	private render() {
		if (!this.contentEl) return;

		const state = this.plugin.stateManager.getState();

		// Header
		const header = this.contentEl.createDiv('recorder-header');
		header.createEl('h2', { text: 'AI Meeting Recorder' });

		// Status
		const statusEl = this.contentEl.createDiv('recorder-status');
		this.updateStatus(statusEl, state.isRecording, state.isPaused);

		// Recording controls
		if (!state.isRecording) {
			this.renderIdleState(this.contentEl);
		} else {
			this.renderRecordingState(this.contentEl);
		}
	}

	private renderIdleState(container: HTMLElement) {
		const controlsEl = container.createDiv('recorder-controls');

		// Meeting name input
		const inputGroup = controlsEl.createDiv('input-group');
		inputGroup.createEl('label', { text: 'Meeting Name:' });
		const meetingNameInput = inputGroup.createEl('input', {
			type: 'text',
			placeholder: 'Enter meeting name...'
		});

		// Start button
		const startButton = controlsEl.createEl('button', {
			text: '🎤 Start Recording',
			cls: 'mod-cta'
		});

		startButton.addEventListener('click', async () => {
			const meetingName = meetingNameInput.value.trim() || 'Untitled Meeting';
			await this.startRecording(meetingName);
		});
	}

	private renderRecordingState(container: HTMLElement) {
		const controlsEl = container.createDiv('recorder-controls');

		// Timer
		const timerEl = controlsEl.createDiv('recording-timer');
		timerEl.createEl('span', { text: '⏱️ 00:00:00' });

		// Stop button
		const stopButton = controlsEl.createEl('button', {
			text: '⏹️ Stop Recording',
			cls: 'mod-warning'
		});

		stopButton.addEventListener('click', async () => {
			await this.stopRecording();
		});

		// Update timer periodically
		const updateTimer = () => {
			if (this.recorder) {
				const elapsed = this.recorder.getElapsedTime();
				const hours = Math.floor(elapsed / 3600);
				const minutes = Math.floor((elapsed % 3600) / 60);
				const seconds = Math.floor(elapsed % 60);
				const timeStr = `${hours.toString().padStart(2, '0')}:${minutes.toString().padStart(2, '0')}:${seconds.toString().padStart(2, '0')}`;
				timerEl.textContent = `⏱️ ${timeStr}`;
			}
		};

		const timerInterval = setInterval(updateTimer, 1000);

		// Clean up interval when view is closed
		this.register(() => clearInterval(timerInterval));
	}

	private updateStatus(statusEl: HTMLElement, isRecording: boolean, isPaused: boolean) {
		statusEl.empty();

		if (isRecording) {
			if (isPaused) {
				statusEl.createEl('span', { text: '⏸️ Paused', cls: 'status-paused' });
			} else {
				statusEl.createEl('span', { text: '🔴 Recording...', cls: 'status-recording' });
			}
		} else {
			statusEl.createEl('span', { text: 'Ready', cls: 'status-idle' });
		}
	}

	private async startRecording(meetingName: string) {
		try {
			// Check if browser supports recording
			if (!AudioRecorder.isSupported()) {
				new Notice('Audio recording is not supported in this browser');
				return;
			}

			// Create recorder
			this.recorder = new AudioRecorder(
				this.plugin.settings.audioConfig,
				() => {}, // onDataAvailable
				(error) => {
					logger.error('Recording error:', error);
					new Notice(`Recording error: ${error.message}`);
				}
			);

			this.encoder = new AudioEncoder(this.plugin.settings.audioConfig);

			// Initialize and start
			await this.recorder.initialize();
			await this.recorder.start();

			// Update state
			this.plugin.stateManager.setState({
				isRecording: true,
				currentRecording: {
					id: uuidv4(),
					meetingName,
					startTime: new Date(),
					duration: 0,
					audioLevel: 0,
					status: RecordingStatus.RECORDING
				}
			});

			// Re-render
			this.render();

			new Notice('Recording started');
			logger.info('Recording started:', meetingName);

		} catch (error) {
			logger.error('Failed to start recording:', error as Error);
			new Notice(`Failed to start recording: ${(error as Error).message}`);
		}
	}

	private async stopRecording() {
		if (!this.recorder) return;

		try {
			new Notice('Stopping recording...');

			// Stop recorder
			const audioBlob = await this.recorder.stop();

			// Convert to WAV
			const wavBlob = await this.encoder!.convertToWav(audioBlob);

			// Save audio file
			const currentRecording = this.plugin.stateManager.get('currentRecording');
			if (currentRecording) {
				const audioPath = await this.plugin.fileManager.saveAudioFile(
					wavBlob,
					currentRecording.meetingName,
					this.plugin.settings.audioSavePath,
					currentRecording.startTime
				);

				new Notice(`Recording saved: ${audioPath}`);
				logger.info('Recording saved:', audioPath);

				// Update state
				this.plugin.stateManager.setState({
					isRecording: false,
					currentRecording: null
				});

				// Re-render
				this.render();
			}

			// Clean up
			this.recorder.dispose();
			this.recorder = null;

		} catch (error) {
			logger.error('Failed to stop recording:', error as Error);
			new Notice(`Failed to stop recording: ${(error as Error).message}`);
		}
	}
}
