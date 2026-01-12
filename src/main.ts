/**
 * AI Meeting Recorder Plugin
 * Main plugin entry point
 */

import { Plugin, WorkspaceLeaf, Notice } from 'obsidian';
import { PluginSettings, DEFAULT_SETTINGS } from './types';
import { StateManager } from './core/StateManager';
import { FileManager } from './core/FileManager';
import { TemplateEngine } from './core/TemplateEngine';
import { ProcessManager } from './python/ProcessManager';
import { SettingsTab } from './ui/SettingsTab';
import { RecordingView, VIEW_TYPE_RECORDING } from './ui/RecordingView';
import { logger, LogLevel } from './utils/logger';

export default class AIMeetingRecorderPlugin extends Plugin {
	settings!: PluginSettings;
	stateManager!: StateManager;
	fileManager!: FileManager;
	templateEngine!: TemplateEngine;
	processManager!: ProcessManager;

	async onload() {
		logger.info('Loading AI Meeting Recorder plugin');

		// Load settings
		await this.loadSettings();

		// Initialize managers
		this.stateManager = new StateManager();
		this.fileManager = new FileManager(this.app);
		this.templateEngine = new TemplateEngine();

		// Initialize Python process manager
		try {
			const pluginDir = (this.manifest as any).dir || this.app.vault.configDir + '/plugins/ai-meeting-recorder';
			this.processManager = new ProcessManager(pluginDir);
			await this.processManager.initialize();
		} catch (error) {
			logger.error('Failed to initialize Python environment:', error as Error);
			new Notice('AI Meeting Recorder: Failed to initialize Python environment. Please install Python 3.9+');
		}

		// Register view
		this.registerView(
			VIEW_TYPE_RECORDING,
			(leaf) => new RecordingView(leaf, this)
		);

		// Add ribbon icon
		this.addRibbonIcon('microphone', 'AI Meeting Recorder', () => {
			this.activateView();
		});

		// Add command
		this.addCommand({
			id: 'open-meeting-recorder',
			name: 'Open Meeting Recorder',
			callback: () => {
				this.activateView();
			}
		});

		// Add settings tab
		this.addSettingTab(new SettingsTab(this.app, this));

		logger.info('AI Meeting Recorder plugin loaded');
	}

	async onunload() {
		logger.info('Unloading AI Meeting Recorder plugin');

		// Clean up Python processes
		if (this.processManager) {
			await this.processManager.dispose();
		}

		// Clean up state manager
		if (this.stateManager) {
			this.stateManager.clearListeners();
		}

		// Detach all leaves
		this.app.workspace.detachLeavesOfType(VIEW_TYPE_RECORDING);

		logger.info('AI Meeting Recorder plugin unloaded');
	}

	async loadSettings() {
		this.settings = Object.assign({}, DEFAULT_SETTINGS, await this.loadData());
	}

	async saveSettings() {
		await this.saveData(this.settings);
	}

	async activateView() {
		const { workspace } = this.app;

		let leaf: WorkspaceLeaf | null = null;
		const leaves = workspace.getLeavesOfType(VIEW_TYPE_RECORDING);

		if (leaves.length > 0) {
			// View already exists, activate it
			leaf = leaves[0];
		} else {
			// Create new view in right sidebar
			leaf = workspace.getRightLeaf(false);
			if (leaf) {
				await leaf.setViewState({
					type: VIEW_TYPE_RECORDING,
					active: true
				});
			}
		}

		if (leaf) {
			workspace.revealLeaf(leaf);
		}
	}
}
