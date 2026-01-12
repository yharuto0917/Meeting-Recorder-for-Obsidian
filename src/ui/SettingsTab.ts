/**
 * SettingsTab
 * Plugin settings UI
 */

import { App, PluginSettingTab, Setting } from 'obsidian';
import AIMeetingRecorderPlugin from '../main';

export class SettingsTab extends PluginSettingTab {
	plugin: AIMeetingRecorderPlugin;

	constructor(app: App, plugin: AIMeetingRecorderPlugin) {
		super(app, plugin);
		this.plugin = plugin;
	}

	display(): void {
		const { containerEl } = this;
		containerEl.empty();

		containerEl.createEl('h2', { text: 'AI Meeting Recorder Settings' });

		// API Settings
		containerEl.createEl('h3', { text: 'API Settings' });

		new Setting(containerEl)
			.setName('Gemini API Key')
			.setDesc('Your Google Gemini API key for AI summarization')
			.addText(text => text
				.setPlaceholder('Enter API key...')
				.setValue(this.plugin.settings.geminiApiKey)
				.onChange(async (value) => {
					this.plugin.settings.geminiApiKey = value;
					await this.plugin.saveSettings();
				}));

		// Whisper Settings
		containerEl.createEl('h3', { text: 'Whisper Settings' });

		new Setting(containerEl)
			.setName('Whisper Model')
			.setDesc('Larger models are more accurate but slower')
			.addDropdown(dropdown => dropdown
				.addOption('tiny', 'Tiny (fastest)')
				.addOption('base', 'Base (recommended)')
				.addOption('small', 'Small')
				.addOption('medium', 'Medium')
				.addOption('large', 'Large (most accurate)')
				.setValue(this.plugin.settings.whisperModel)
				.onChange(async (value: any) => {
					this.plugin.settings.whisperModel = value;
					await this.plugin.saveSettings();
				}));

		new Setting(containerEl)
			.setName('Language')
			.setDesc('Language for transcription')
			.addDropdown(dropdown => dropdown
				.addOption('auto', 'Auto-detect')
				.addOption('ja', 'Japanese')
				.addOption('en', 'English')
				.setValue(this.plugin.settings.whisperLanguage)
				.onChange(async (value: any) => {
					this.plugin.settings.whisperLanguage = value;
					await this.plugin.saveSettings();
				}));

		// Audio Settings
		containerEl.createEl('h3', { text: 'Audio Settings' });

		new Setting(containerEl)
			.setName('Sample Rate')
			.addDropdown(dropdown => dropdown
				.addOption('44100', '44.1 kHz')
				.addOption('48000', '48 kHz')
				.setValue(String(this.plugin.settings.audioConfig.sampleRate))
				.onChange(async (value) => {
					this.plugin.settings.audioConfig.sampleRate = Number(value) as 44100 | 48000;
					await this.plugin.saveSettings();
				}));

		new Setting(containerEl)
			.setName('Channels')
			.addDropdown(dropdown => dropdown
				.addOption('1', 'Mono')
				.addOption('2', 'Stereo')
				.setValue(String(this.plugin.settings.audioConfig.channels))
				.onChange(async (value) => {
					this.plugin.settings.audioConfig.channels = Number(value) as 1 | 2;
					await this.plugin.saveSettings();
				}));

		// Save Settings
		containerEl.createEl('h3', { text: 'Save Settings' });

		new Setting(containerEl)
			.setName('Save Audio Files')
			.setDesc('Keep audio files after transcription')
			.addToggle(toggle => toggle
				.setValue(this.plugin.settings.saveAudioFiles)
				.onChange(async (value) => {
					this.plugin.settings.saveAudioFiles = value;
					await this.plugin.saveSettings();
				}));

		new Setting(containerEl)
			.setName('Audio Save Path')
			.setDesc('Folder for saving audio files')
			.addText(text => text
				.setPlaceholder('recordings')
				.setValue(this.plugin.settings.audioSavePath)
				.onChange(async (value) => {
					this.plugin.settings.audioSavePath = value;
					await this.plugin.saveSettings();
				}));

		new Setting(containerEl)
			.setName('Notes Save Path')
			.setDesc('Folder for saving meeting notes')
			.addText(text => text
				.setPlaceholder('meetings')
				.setValue(this.plugin.settings.noteSavePath)
				.onChange(async (value) => {
					this.plugin.settings.noteSavePath = value;
					await this.plugin.saveSettings();
				}));

		// UI Settings
		containerEl.createEl('h3', { text: 'UI Settings' });

		new Setting(containerEl)
			.setName('Show Waveform')
			.addToggle(toggle => toggle
				.setValue(this.plugin.settings.showWaveform)
				.onChange(async (value) => {
					this.plugin.settings.showWaveform = value;
					await this.plugin.saveSettings();
				}));

		new Setting(containerEl)
			.setName('Show Timer')
			.addToggle(toggle => toggle
				.setValue(this.plugin.settings.showTimer)
				.onChange(async (value) => {
					this.plugin.settings.showTimer = value;
					await this.plugin.saveSettings();
				}));
	}
}
