# Obsidian API Usage Guide

This guide covers the most commonly used Obsidian APIs with practical examples.

## Table of Contents

1. [Plugin Lifecycle](#plugin-lifecycle)
2. [Working with Files (Vault)](#working-with-files-vault)
3. [Working with UI (Workspace)](#working-with-ui-workspace)
4. [Metadata and Cache](#metadata-and-cache)
5. [Commands and Hotkeys](#commands-and-hotkeys)
6. [Settings](#settings)
7. [Events and Listeners](#events-and-listeners)

## Plugin Lifecycle

### Basic Plugin Structure

```typescript
import { Plugin } from 'obsidian';

export default class MyPlugin extends Plugin {
	async onload() {
		console.log('Loading plugin');
		// Initialize your plugin here
		await this.loadSettings();
		this.registerCommands();
		this.registerEvents();
	}

	onunload() {
		console.log('Unloading plugin');
		// Clean up resources here
	}
}
```

### Async Initialization

```typescript
async onload() {
	// Wait for workspace to be ready
	this.app.workspace.onLayoutReady(() => {
		// Workspace is fully loaded
		this.initializeAfterLayout();
	});
}
```

## Working with Files (Vault)

### Creating Files

```typescript
// Create a new markdown file
async createNote(filename: string, content: string) {
	const file = await this.app.vault.create(
		`${filename}.md`,
		content
	);
	return file;
}

// Create file in specific folder
async createNoteInFolder(folder: string, filename: string, content: string) {
	const file = await this.app.vault.create(
		`${folder}/${filename}.md`,
		content
	);
	return file;
}
```

### Reading Files

```typescript
// Read file content
async readNote(file: TFile): Promise<string> {
	const content = await this.app.vault.read(file);
	return content;
}

// Get file by path
getFileByPath(path: string): TFile | null {
	const file = this.app.vault.getAbstractFileByPath(path);
	if (file instanceof TFile) {
		return file;
	}
	return null;
}
```

### Modifying Files

```typescript
// Modify existing file
async modifyNote(file: TFile, newContent: string) {
	await this.app.vault.modify(file, newContent);
}

// Append to file
async appendToNote(file: TFile, additionalContent: string) {
	const currentContent = await this.app.vault.read(file);
	await this.app.vault.modify(file, currentContent + additionalContent);
}
```

### Deleting Files

```typescript
// Delete file
async deleteNote(file: TFile) {
	await this.app.vault.delete(file);
}

// Move to trash (safer)
async trashNote(file: TFile) {
	await this.app.vault.trash(file, true);
}
```

### Working with Folders

```typescript
// Create folder
async createFolder(folderPath: string) {
	try {
		await this.app.vault.createFolder(folderPath);
	} catch (error) {
		// Folder might already exist
		console.log('Folder exists or error:', error);
	}
}

// Get all files in folder
getFilesInFolder(folderPath: string): TFile[] {
	const folder = this.app.vault.getAbstractFileByPath(folderPath);
	if (folder instanceof TFolder) {
		return folder.children.filter(child => child instanceof TFile) as TFile[];
	}
	return [];
}

// Get all markdown files
getAllMarkdownFiles(): TFile[] {
	return this.app.vault.getMarkdownFiles();
}
```

## Working with UI (Workspace)

### Opening Files

```typescript
// Open file in new leaf
async openFile(file: TFile) {
	const leaf = this.app.workspace.getLeaf('tab');
	await leaf.openFile(file);
}

// Open file in specific position
async openFileInSplit(file: TFile) {
	const leaf = this.app.workspace.getLeaf('split');
	await leaf.openFile(file);
}

// Open file and focus
async openAndFocusFile(file: TFile) {
	const leaf = this.app.workspace.getLeaf(false);
	await leaf.openFile(file);
	this.app.workspace.setActiveLeaf(leaf, { focus: true });
}
```

### Getting Active Elements

```typescript
// Get active file
getActiveFile(): TFile | null {
	return this.app.workspace.getActiveFile();
}

// Get active editor
getActiveEditor() {
	const view = this.app.workspace.getActiveViewOfType(MarkdownView);
	if (view) {
		return view.editor;
	}
	return null;
}

// Get active leaf
getActiveLeaf() {
	return this.app.workspace.activeLeaf;
}
```

### Working with Editor

```typescript
// Insert text at cursor
insertTextAtCursor(text: string) {
	const editor = this.getActiveEditor();
	if (editor) {
		editor.replaceSelection(text);
	}
}

// Get selected text
getSelectedText(): string | null {
	const editor = this.getActiveEditor();
	if (editor) {
		return editor.getSelection();
	}
	return null;
}

// Replace selected text
replaceSelectedText(newText: string) {
	const editor = this.getActiveEditor();
	if (editor) {
		editor.replaceSelection(newText);
	}
}

// Get entire document content
getDocumentContent(): string | null {
	const editor = this.getActiveEditor();
	if (editor) {
		return editor.getValue();
	}
	return null;
}
```

### Status Bar

```typescript
onload() {
	// Add status bar item
	const statusBarItem = this.addStatusBarItem();
	statusBarItem.setText('My Plugin Status');

	// Update status bar
	statusBarItem.setText('Updated Status');
}
```

### Ribbon Icons

```typescript
onload() {
	// Add ribbon icon
	this.addRibbonIcon('dice', 'My Plugin', (evt: MouseEvent) => {
		console.log('Ribbon icon clicked');
		this.handleRibbonClick();
	});
}
```

## Metadata and Cache

### Reading Frontmatter

```typescript
// Get frontmatter from file
getFrontmatter(file: TFile): any {
	const cache = this.app.metadataCache.getFileCache(file);
	return cache?.frontmatter;
}

// Check if file has specific tag
hasTag(file: TFile, tag: string): boolean {
	const cache = this.app.metadataCache.getFileCache(file);
	const tags = cache?.tags?.map(t => t.tag) || [];
	return tags.includes(`#${tag}`);
}
```

### Working with Links

```typescript
// Get all links in file
getLinks(file: TFile): string[] {
	const cache = this.app.metadataCache.getFileCache(file);
	return cache?.links?.map(link => link.link) || [];
}

// Get backlinks to file
getBacklinks(file: TFile): string[] {
	const backlinks = this.app.metadataCache.getBacklinksForFile(file);
	return Array.from(backlinks.keys());
}
```

## Commands and Hotkeys

### Registering Commands

```typescript
onload() {
	// Simple command
	this.addCommand({
		id: 'my-command',
		name: 'My Command',
		callback: () => {
			console.log('Command executed');
		}
	});

	// Command with editor check
	this.addCommand({
		id: 'editor-command',
		name: 'Editor Command',
		editorCallback: (editor: Editor, view: MarkdownView) => {
			const selection = editor.getSelection();
			editor.replaceSelection(selection.toUpperCase());
		}
	});

	// Command with hotkey
	this.addCommand({
		id: 'hotkey-command',
		name: 'Hotkey Command',
		hotkeys: [{
			modifiers: ['Mod', 'Shift'],
			key: 'K'
		}],
		callback: () => {
			console.log('Hotkey command executed');
		}
	});
}
```

## Settings

### Basic Settings Structure

```typescript
interface MyPluginSettings {
	setting1: string;
	setting2: boolean;
	setting3: number;
}

const DEFAULT_SETTINGS: MyPluginSettings = {
	setting1: 'default',
	setting2: false,
	setting3: 42
}

export default class MyPlugin extends Plugin {
	settings: MyPluginSettings;

	async onload() {
		await this.loadSettings();
		this.addSettingTab(new MySettingTab(this.app, this));
	}

	async loadSettings() {
		this.settings = Object.assign({}, DEFAULT_SETTINGS, await this.loadData());
	}

	async saveSettings() {
		await this.saveData(this.settings);
	}
}
```

### Settings Tab

```typescript
import { App, PluginSettingTab, Setting } from 'obsidian';

class MySettingTab extends PluginSettingTab {
	plugin: MyPlugin;

	constructor(app: App, plugin: MyPlugin) {
		super(app, plugin);
		this.plugin = plugin;
	}

	display(): void {
		const { containerEl } = this;
		containerEl.empty();

		// Text setting
		new Setting(containerEl)
			.setName('Text Setting')
			.setDesc('Enter some text')
			.addText(text => text
				.setPlaceholder('Enter text')
				.setValue(this.plugin.settings.setting1)
				.onChange(async (value) => {
					this.plugin.settings.setting1 = value;
					await this.plugin.saveSettings();
				}));

		// Toggle setting
		new Setting(containerEl)
			.setName('Toggle Setting')
			.setDesc('Enable or disable feature')
			.addToggle(toggle => toggle
				.setValue(this.plugin.settings.setting2)
				.onChange(async (value) => {
					this.plugin.settings.setting2 = value;
					await this.plugin.saveSettings();
				}));

		// Dropdown setting
		new Setting(containerEl)
			.setName('Dropdown Setting')
			.setDesc('Select an option')
			.addDropdown(dropdown => dropdown
				.addOption('option1', 'Option 1')
				.addOption('option2', 'Option 2')
				.setValue('option1')
				.onChange(async (value) => {
					console.log('Selected:', value);
					await this.plugin.saveSettings();
				}));
	}
}
```

## Events and Listeners

### File Events

```typescript
onload() {
	// File created
	this.registerEvent(
		this.app.vault.on('create', (file) => {
			console.log('File created:', file.path);
		})
	);

	// File modified
	this.registerEvent(
		this.app.vault.on('modify', (file) => {
			console.log('File modified:', file.path);
		})
	);

	// File deleted
	this.registerEvent(
		this.app.vault.on('delete', (file) => {
			console.log('File deleted:', file.path);
		})
	);

	// File renamed
	this.registerEvent(
		this.app.vault.on('rename', (file, oldPath) => {
			console.log('File renamed:', oldPath, '->', file.path);
		})
	);
}
```

### Workspace Events

```typescript
onload() {
	// Active leaf changed
	this.registerEvent(
		this.app.workspace.on('active-leaf-change', (leaf) => {
			console.log('Active leaf changed');
		})
	);

	// File opened
	this.registerEvent(
		this.app.workspace.on('file-open', (file) => {
			console.log('File opened:', file?.path);
		})
	);

	// Layout changed
	this.registerEvent(
		this.app.workspace.on('layout-change', () => {
			console.log('Layout changed');
		})
	);
}
```

### Metadata Cache Events

```typescript
onload() {
	// Metadata changed
	this.registerEvent(
		this.app.metadataCache.on('changed', (file) => {
			console.log('Metadata changed:', file.path);
		})
	);

	// Metadata resolved
	this.registerEvent(
		this.app.metadataCache.on('resolved', () => {
			console.log('All metadata resolved');
		})
	);
}
```

## Common Patterns

### Debouncing

```typescript
import { debounce } from 'obsidian';

class MyPlugin extends Plugin {
	debouncedFunction = debounce(
		() => {
			console.log('Debounced function called');
		},
		500, // delay in ms
		true // immediate
	);

	onload() {
		this.registerEvent(
			this.app.vault.on('modify', () => {
				this.debouncedFunction();
			})
		);
	}
}
```

### Notice Messages

```typescript
import { Notice } from 'obsidian';

// Show success message
new Notice('Operation successful!');

// Show error message
new Notice('Error: Something went wrong', 5000); // 5 seconds

// Custom notice
new Notice('Custom message', 0); // Stays until dismissed
```

### Modal Dialogs

```typescript
import { Modal, App } from 'obsidian';

class MyModal extends Modal {
	constructor(app: App) {
		super(app);
	}

	onOpen() {
		const { contentEl } = this;
		contentEl.setText('This is a modal');
	}

	onClose() {
		const { contentEl } = this;
		contentEl.empty();
	}
}

// Open modal
new MyModal(this.app).open();
```

## Best Practices

1. **Always use `registerEvent`** for event listeners to ensure proper cleanup
2. **Use `async/await`** for file operations
3. **Check for null/undefined** when accessing active elements
4. **Use debouncing** for frequent operations
5. **Provide user feedback** with notices
6. **Handle errors gracefully** with try/catch blocks
7. **Clean up resources** in `onunload()`
8. **Test with multiple vaults** and configurations
