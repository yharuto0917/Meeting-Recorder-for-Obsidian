# Obsidian API Reference

Comprehensive reference for all Obsidian API classes and methods. Load this file when you need detailed information about specific APIs.

## Table of Contents

1. [App](#app)
2. [Vault](#vault)
3. [Workspace](#workspace)
4. [MetadataCache](#metadataCache)
5. [Plugin](#plugin)
6. [Editor](#editor)
7. [MarkdownView](#markdownview)
8. [FileManager](#filemanager)

## App

The `App` interface is the global object that provides access to all other interfaces.

Access via: `this.app` inside your plugin

### Properties

- `vault: Vault` - File system interface
- `workspace: Workspace` - UI and layout interface
- `metadataCache: MetadataCache` - Metadata and cache interface
- `fileManager: FileManager` - File operations interface
- `lastEvent: UserEvent | null` - Last user event

### Methods

#### `loadLocalStorage(key: string): string | null`
Load data from local storage.

#### `saveLocalStorage(key: string, value: string): void`
Save data to local storage.

#### `clearLocalStorage(): void`
Clear all local storage data.

## Vault

Interface for interacting with files and folders in the vault.

Access via: `this.app.vault`

### Methods

#### File Operations

##### `create(path: string, data: string): Promise<TFile>`
Create a new file with the given path and content.

**Parameters:**
- `path`: File path (e.g., "folder/file.md")
- `data`: File content

**Returns:** Promise resolving to the created TFile

**Example:**
```typescript
const file = await this.app.vault.create('notes/my-note.md', '# Hello World');
```

##### `read(file: TFile): Promise<string>`
Read the content of a file.

**Parameters:**
- `file`: TFile object

**Returns:** Promise resolving to file content as string

##### `modify(file: TFile, data: string): Promise<void>`
Modify the content of an existing file.

**Parameters:**
- `file`: TFile object
- `data`: New file content

##### `delete(file: TFile): Promise<void>`
Delete a file permanently.

**Parameters:**
- `file`: TFile object

##### `trash(file: TFile, system: boolean): Promise<void>`
Move file to trash.

**Parameters:**
- `file`: TFile object
- `system`: If true, use system trash; if false, use Obsidian's .trash folder

##### `rename(file: TFile, newPath: string): Promise<void>`
Rename or move a file.

**Parameters:**
- `file`: TFile object
- `newPath`: New file path

##### `copy(file: TFile, newPath: string): Promise<TFile>`
Copy a file to a new location.

**Parameters:**
- `file`: TFile object to copy
- `newPath`: Destination path

**Returns:** Promise resolving to the copied TFile

##### `readBinary(file: TFile): Promise<ArrayBuffer>`
Read file as binary data.

**Parameters:**
- `file`: TFile object

**Returns:** Promise resolving to ArrayBuffer

##### `modifyBinary(file: TFile, data: ArrayBuffer): Promise<void>`
Modify file with binary data.

**Parameters:**
- `file`: TFile object
- `data`: Binary data as ArrayBuffer

#### Folder Operations

##### `createFolder(path: string): Promise<TFolder>`
Create a new folder.

**Parameters:**
- `path`: Folder path

**Returns:** Promise resolving to created TFolder

**Note:** Throws error if folder already exists

##### `adapter.exists(path: string): Promise<boolean>`
Check if file or folder exists.

**Parameters:**
- `path`: File or folder path

**Returns:** Promise resolving to boolean

#### Query Operations

##### `getAbstractFileByPath(path: string): TAbstractFile | null`
Get file or folder by path.

**Parameters:**
- `path`: File or folder path

**Returns:** TFile, TFolder, or null

##### `getMarkdownFiles(): TFile[]`
Get all markdown files in the vault.

**Returns:** Array of TFile objects

##### `getFiles(): TFile[]`
Get all files in the vault.

**Returns:** Array of TFile objects

##### `getAllLoadedFiles(): TAbstractFile[]`
Get all loaded files and folders.

**Returns:** Array of TAbstractFile objects

##### `getRoot(): TFolder`
Get the root folder of the vault.

**Returns:** Root TFolder object

#### Events

Events can be registered using `this.registerEvent()`.

##### `on('create', callback: (file: TAbstractFile) => void)`
Triggered when a file or folder is created.

##### `on('modify', callback: (file: TAbstractFile) => void)`
Triggered when a file is modified.

##### `on('delete', callback: (file: TAbstractFile) => void)`
Triggered when a file or folder is deleted.

##### `on('rename', callback: (file: TAbstractFile, oldPath: string) => void)`
Triggered when a file or folder is renamed.

## Workspace

Interface for interacting with the UI and layout.

Access via: `this.app.workspace`

### Properties

- `activeLeaf: WorkspaceLeaf | null` - Currently active leaf
- `leftSplit: WorkspaceSplit` - Left sidebar
- `rightSplit: WorkspaceSplit` - Right sidebar
- `rootSplit: WorkspaceSplit` - Main content area

### Methods

#### Leaf Management

##### `getLeaf(newLeaf?: boolean | 'tab' | 'split' | 'window'): WorkspaceLeaf`
Get a leaf to open a view.

**Parameters:**
- `newLeaf`:
  - `false` or undefined: Use active leaf
  - `true`: Create new leaf in current tab group
  - `'tab'`: Create new tab
  - `'split'`: Create new split
  - `'window'`: Create new window (requires Obsidian 1.0+)

**Returns:** WorkspaceLeaf object

##### `getActiveFile(): TFile | null`
Get the currently active file.

**Returns:** TFile or null

##### `getActiveViewOfType<T extends View>(type: Constructor<T>): T | null`
Get active view of specific type.

**Parameters:**
- `type`: View class (e.g., MarkdownView, FileView)

**Returns:** View instance or null

**Example:**
```typescript
const view = this.app.workspace.getActiveViewOfType(MarkdownView);
if (view) {
	const editor = view.editor;
}
```

##### `setActiveLeaf(leaf: WorkspaceLeaf, params?: {focus?: boolean}): void`
Set the active leaf.

**Parameters:**
- `leaf`: Leaf to activate
- `params`: Optional parameters
  - `focus`: Whether to focus the leaf

#### Layout Operations

##### `onLayoutReady(callback: () => void): void`
Execute callback when layout is fully loaded.

**Parameters:**
- `callback`: Function to execute

**Example:**
```typescript
this.app.workspace.onLayoutReady(() => {
	console.log('Layout ready');
});
```

##### `revealLeaf(leaf: WorkspaceLeaf): void`
Make a leaf visible.

**Parameters:**
- `leaf`: Leaf to reveal

#### Events

##### `on('active-leaf-change', callback: (leaf: WorkspaceLeaf | null) => void)`
Triggered when active leaf changes.

##### `on('file-open', callback: (file: TFile | null) => void)`
Triggered when a file is opened.

##### `on('layout-change', callback: () => void)`
Triggered when layout changes.

##### `on('resize', callback: () => void)`
Triggered when workspace is resized.

##### `on('css-change', callback: () => void)`
Triggered when CSS changes.

##### `on('quit', callback: () => void)`
Triggered when Obsidian is about to quit.

## MetadataCache

Interface for accessing file metadata and cache.

Access via: `this.app.metadataCache`

### Methods

#### `getFileCache(file: TFile): CachedMetadata | null`
Get cached metadata for a file.

**Parameters:**
- `file`: TFile object

**Returns:** CachedMetadata or null

**CachedMetadata Properties:**
- `frontmatter`: Frontmatter data
- `tags`: Array of tag objects
- `links`: Array of link objects
- `headings`: Array of heading objects
- `sections`: Array of section objects
- `blocks`: Object mapping block IDs to positions

#### `getBacklinksForFile(file: TFile): Record<string, LinkCache[]>`
Get backlinks to a file.

**Parameters:**
- `file`: TFile object

**Returns:** Object mapping file paths to arrays of LinkCache objects

#### Events

##### `on('changed', callback: (file: TFile) => void)`
Triggered when file metadata changes.

##### `on('resolved', callback: () => void)`
Triggered when all metadata is resolved.

## Plugin

Base class for Obsidian plugins.

### Properties

- `app: App` - Reference to App instance
- `manifest: PluginManifest` - Plugin manifest data

### Methods

#### Lifecycle

##### `onload(): void`
Called when plugin is loaded. Override this method to initialize your plugin.

##### `onunload(): void`
Called when plugin is unloaded. Override this method to clean up resources.

#### Registration Methods

##### `addCommand(command: Command): Command`
Register a command.

**Parameters:**
- `command`: Command object with properties:
  - `id`: Unique command ID
  - `name`: Display name
  - `callback?`: Function to execute
  - `editorCallback?`: Function with editor and view parameters
  - `hotkeys?`: Array of hotkey objects
  - `checkCallback?`: Function returning boolean for conditional execution

**Returns:** Command object

##### `addRibbonIcon(icon: string, title: string, callback: (evt: MouseEvent) => void): HTMLElement`
Add an icon to the ribbon.

**Parameters:**
- `icon`: Icon ID (e.g., 'dice', 'gear')
- `title`: Tooltip text
- `callback`: Click handler

**Returns:** HTMLElement of the ribbon icon

##### `addStatusBarItem(): HTMLElement`
Add an item to the status bar.

**Returns:** HTMLElement for status bar item

##### `addSettingTab(settingTab: PluginSettingTab): void`
Register a settings tab.

**Parameters:**
- `settingTab`: PluginSettingTab instance

##### `registerEvent(eventRef: EventRef): void`
Register an event to be automatically cleaned up on plugin unload.

**Parameters:**
- `eventRef`: Event reference from `on()` calls

##### `registerInterval(id: number): number`
Register an interval to be automatically cleared on plugin unload.

**Parameters:**
- `id`: Interval ID from setInterval

**Returns:** Interval ID

##### `registerDomEvent<K extends keyof WindowEventMap>(el: Window, type: K, callback: (this: HTMLElement, ev: WindowEventMap[K]) => any): void`
Register a DOM event listener.

**Parameters:**
- `el`: Element to attach listener to
- `type`: Event type
- `callback`: Event handler

#### Data Persistence

##### `loadData(): Promise<any>`
Load plugin data from disk.

**Returns:** Promise resolving to saved data

##### `saveData(data: any): Promise<void>`
Save plugin data to disk.

**Parameters:**
- `data`: Data to save

## Editor

Interface for interacting with the markdown editor.

Access via: `MarkdownView.editor`

### Methods

#### Content Operations

##### `getValue(): string`
Get the entire document content.

**Returns:** Document content as string

##### `setValue(content: string): void`
Set the entire document content.

**Parameters:**
- `content`: New document content

##### `getLine(line: number): string`
Get content of a specific line.

**Parameters:**
- `line`: Line number (0-indexed)

**Returns:** Line content

##### `lineCount(): number`
Get total number of lines.

**Returns:** Line count

##### `lastLine(): number`
Get the last line number.

**Returns:** Last line number (0-indexed)

#### Selection Operations

##### `getSelection(): string`
Get selected text.

**Returns:** Selected text

##### `replaceSelection(replacement: string): void`
Replace selected text.

**Parameters:**
- `replacement`: Text to insert

##### `getCursor(string?: 'from' | 'to' | 'head' | 'anchor'): EditorPosition`
Get cursor position.

**Parameters:**
- `string`: Position type (optional)

**Returns:** EditorPosition object with `line` and `ch` properties

##### `setCursor(pos: EditorPosition): void`
Set cursor position.

**Parameters:**
- `pos`: Position object with `line` and `ch` properties

##### `getRange(from: EditorPosition, to: EditorPosition): string`
Get text in a range.

**Parameters:**
- `from`: Start position
- `to`: End position

**Returns:** Text in range

##### `replaceRange(replacement: string, from: EditorPosition, to?: EditorPosition): void`
Replace text in a range.

**Parameters:**
- `replacement`: Text to insert
- `from`: Start position
- `to`: End position (optional, defaults to `from`)

#### Transaction Operations

##### `transaction(tx: EditorTransaction): void`
Execute editor transaction.

**Parameters:**
- `tx`: Transaction object

## MarkdownView

View for markdown files.

Access via: `this.app.workspace.getActiveViewOfType(MarkdownView)`

### Properties

- `editor: Editor` - Editor instance
- `file: TFile` - Current file

### Methods

##### `getMode(): 'source' | 'preview'`
Get current view mode.

**Returns:** 'source' or 'preview'

##### `getViewData(): string`
Get the content being displayed.

**Returns:** Content as string

##### `setViewData(data: string, clear: boolean): void`
Set the content to display.

**Parameters:**
- `data`: Content to display
- `clear`: Whether to clear undo history

## FileManager

Interface for managing files.

Access via: `this.app.fileManager`

### Methods

##### `processFrontMatter(file: TFile, fn: (frontmatter: any) => void): Promise<void>`
Process and update frontmatter.

**Parameters:**
- `file`: TFile object
- `fn`: Function to modify frontmatter

**Example:**
```typescript
await this.app.fileManager.processFrontMatter(file, (frontmatter) => {
	frontmatter.tags = ['tag1', 'tag2'];
	frontmatter.modified = new Date().toISOString();
});
```

##### `renameFile(file: TFile, newPath: string): Promise<void>`
Rename file and update all links.

**Parameters:**
- `file`: TFile object
- `newPath`: New file path

##### `generateMarkdownLink(file: TFile, sourcePath: string, subpath?: string, alias?: string): string`
Generate markdown link to file.

**Parameters:**
- `file`: Target file
- `sourcePath`: Source file path
- `subpath`: Optional subpath (e.g., "#heading")
- `alias`: Optional link alias

**Returns:** Markdown link string

## Common Types

### TFile
Represents a file in the vault.

**Properties:**
- `name: string` - File name with extension
- `basename: string` - File name without extension
- `extension: string` - File extension
- `path: string` - Full file path
- `parent: TFolder` - Parent folder
- `vault: Vault` - Reference to vault

### TFolder
Represents a folder in the vault.

**Properties:**
- `name: string` - Folder name
- `path: string` - Full folder path
- `children: TAbstractFile[]` - Child files and folders
- `parent: TFolder` - Parent folder
- `vault: Vault` - Reference to vault

### EditorPosition
Represents a position in the editor.

**Properties:**
- `line: number` - Line number (0-indexed)
- `ch: number` - Character position (0-indexed)

### EditorTransaction
Transaction object for batch editor operations.

**Properties:**
- `changes?: EditorChange[]` - Array of changes
- `selection?: EditorSelection` - New selection
- `selections?: EditorSelection[]` - Multiple selections

### EditorChange
Single editor change.

**Properties:**
- `from: EditorPosition` - Start position
- `to: EditorPosition` - End position
- `text: string` - Replacement text
