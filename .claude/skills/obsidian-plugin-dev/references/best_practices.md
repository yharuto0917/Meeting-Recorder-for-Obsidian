# Obsidian Plugin Development Best Practices

Guidelines and best practices for creating high-quality Obsidian plugins.

## Table of Contents

1. [Code Quality](#code-quality)
2. [Performance](#performance)
3. [User Experience](#user-experience)
4. [Security and Privacy](#security-and-privacy)
5. [Compatibility](#compatibility)
6. [Error Handling](#error-handling)
7. [Documentation](#documentation)

## Code Quality

### TypeScript Best Practices

#### Use Strict Mode

```typescript
// tsconfig.json
{
  "compilerOptions": {
    "strict": true,
    "strictNullChecks": true,
    "noImplicitAny": true
  }
}
```

#### Type Everything

```typescript
// Good
async function createNote(title: string, content: string): Promise<TFile> {
  return await this.app.vault.create(`${title}.md`, content);
}

// Avoid
async function createNote(title, content) {
  return await this.app.vault.create(`${title}.md`, content);
}
```

#### Use Interfaces for Settings

```typescript
interface MyPluginSettings {
  setting1: string;
  setting2: boolean;
  setting3: number;
}

const DEFAULT_SETTINGS: MyPluginSettings = {
  setting1: 'default',
  setting2: false,
  setting3: 0
}
```

### Code Organization

#### Separate Concerns

```
src/
├── main.ts              # Plugin entry point
├── settings.ts          # Settings tab
├── modals/              # Modal dialogs
│   ├── ConfirmModal.ts
│   └── InputModal.ts
├── views/               # Custom views
│   └── CustomView.ts
├── commands/            # Command handlers
│   ├── CreateNote.ts
│   └── FormatText.ts
└── utils/               # Utility functions
    ├── fileUtils.ts
    └── textUtils.ts
```

#### Single Responsibility Principle

```typescript
// Good - each class has one responsibility
class FileCreator {
  async createNote(title: string, content: string): Promise<TFile> {
    return await this.vault.create(`${title}.md`, content);
  }
}

class FileFormatter {
  formatContent(content: string): string {
    return content.trim().replace(/\n{3,}/g, '\n\n');
  }
}

// Avoid - class doing too much
class FileManager {
  createNote() { /* ... */ }
  formatNote() { /* ... */ }
  deleteNote() { /* ... */ }
  searchNotes() { /* ... */ }
  exportNotes() { /* ... */ }
}
```

### Clean Code Principles

#### Meaningful Names

```typescript
// Good
async function createDailyNote(date: Date): Promise<TFile> {
  const filename = formatDate(date);
  const content = generateDailyNoteTemplate(date);
  return await this.app.vault.create(filename, content);
}

// Avoid
async function crt(d: Date): Promise<TFile> {
  const fn = fmt(d);
  const c = gen(d);
  return await this.app.vault.create(fn, c);
}
```

#### Small Functions

```typescript
// Good - small, focused functions
function validateFilename(filename: string): boolean {
  return filename.length > 0 && !filename.includes('/');
}

function sanitizeFilename(filename: string): string {
  return filename.replace(/[<>:"/\\|?*]/g, '-');
}

async function createNote(filename: string, content: string): Promise<TFile> {
  if (!validateFilename(filename)) {
    throw new Error('Invalid filename');
  }
  const sanitized = sanitizeFilename(filename);
  return await this.app.vault.create(`${sanitized}.md`, content);
}

// Avoid - large function doing too much
async function createNote(filename: string, content: string): Promise<TFile> {
  if (filename.length === 0 || filename.includes('/')) {
    throw new Error('Invalid filename');
  }
  const sanitized = filename.replace(/[<>:"/\\|?*]/g, '-');
  const formatted = content.trim().replace(/\n{3,}/g, '\n\n');
  const withFrontmatter = `---\ncreated: ${new Date().toISOString()}\n---\n\n${formatted}`;
  const file = await this.app.vault.create(`${sanitized}.md`, withFrontmatter);
  await this.app.fileManager.processFrontMatter(file, (fm) => {
    fm.tags = ['auto-created'];
  });
  return file;
}
```

## Performance

### Debounce Frequent Operations

```typescript
import { debounce } from 'obsidian';

class MyPlugin extends Plugin {
  // Debounce file operations
  debouncedSave = debounce(
    async () => {
      await this.saveData(this.data);
    },
    1000,
    true
  );

  onload() {
    // Use debounced function
    this.registerEvent(
      this.app.vault.on('modify', () => {
        this.debouncedSave();
      })
    );
  }
}
```

### Cache Expensive Operations

```typescript
class MyPlugin extends Plugin {
  private fileCache: Map<string, string> = new Map();

  async getFileContent(file: TFile): Promise<string> {
    // Check cache first
    const cached = this.fileCache.get(file.path);
    if (cached) {
      return cached;
    }

    // Read and cache
    const content = await this.app.vault.read(file);
    this.fileCache.set(file.path, content);
    return content;
  }

  onload() {
    // Clear cache when file is modified
    this.registerEvent(
      this.app.vault.on('modify', (file) => {
        this.fileCache.delete(file.path);
      })
    );
  }
}
```

### Batch Operations

```typescript
// Good - batch operation
async function processAllFiles(files: TFile[]) {
  const promises = files.map(file => processFile(file));
  await Promise.all(promises);
}

// Avoid - sequential processing
async function processAllFiles(files: TFile[]) {
  for (const file of files) {
    await processFile(file);
  }
}
```

### Lazy Loading

```typescript
class MyPlugin extends Plugin {
  private heavyData: HeavyData | null = null;

  async getHeavyData(): Promise<HeavyData> {
    // Load only when needed
    if (!this.heavyData) {
      this.heavyData = await loadHeavyData();
    }
    return this.heavyData;
  }
}
```

## User Experience

### Provide Feedback

```typescript
import { Notice } from 'obsidian';

// Always notify user of operations
async function createNote(title: string): Promise<void> {
  try {
    const file = await this.app.vault.create(`${title}.md`, '');
    new Notice(`Created note: ${title}`);
  } catch (error) {
    new Notice(`Failed to create note: ${error.message}`);
  }
}
```

### Confirm Destructive Actions

```typescript
import { Modal } from 'obsidian';

class ConfirmModal extends Modal {
  constructor(app: App, private onConfirm: () => void) {
    super(app);
  }

  onOpen() {
    const { contentEl } = this;
    contentEl.createEl('p', { text: 'Are you sure you want to delete this note?' });

    const buttonContainer = contentEl.createDiv({ cls: 'modal-button-container' });

    buttonContainer.createEl('button', { text: 'Cancel' })
      .addEventListener('click', () => this.close());

    buttonContainer.createEl('button', { text: 'Delete', cls: 'mod-warning' })
      .addEventListener('click', () => {
        this.onConfirm();
        this.close();
      });
  }
}

// Usage
async function deleteNote(file: TFile) {
  new ConfirmModal(this.app, async () => {
    await this.app.vault.delete(file);
    new Notice('Note deleted');
  }).open();
}
```

### Keyboard Navigation

```typescript
// Support keyboard shortcuts
this.addCommand({
  id: 'create-note',
  name: 'Create new note',
  hotkeys: [{ modifiers: ['Mod', 'Shift'], key: 'n' }],
  callback: () => this.createNote()
});
```

### Responsive UI

```typescript
// Use async/await for long operations
async function processLargeFile(file: TFile) {
  new Notice('Processing...');

  // Long operation
  await heavyProcessing(file);

  new Notice('Processing complete');
}
```

## Security and Privacy

### Never Collect Data Without Consent

```typescript
// Bad - silent telemetry
async function sendUsageData() {
  await fetch('https://api.example.com/track', {
    method: 'POST',
    body: JSON.stringify({ usage: this.usageStats })
  });
}

// Good - opt-in with clear consent
interface Settings {
  enableTelemetry: boolean;
}

async function sendUsageData() {
  if (this.settings.enableTelemetry) {
    await fetch('https://api.example.com/track', {
      method: 'POST',
      body: JSON.stringify({ usage: this.usageStats })
    });
  }
}
```

### Sanitize User Input

```typescript
// Always sanitize filenames
function sanitizeFilename(filename: string): string {
  return filename
    .replace(/[<>:"/\\|?*]/g, '-')
    .replace(/\.+$/, '')
    .trim();
}

// Validate paths
function isValidPath(path: string): boolean {
  return !path.includes('..') && !path.startsWith('/');
}
```

### Handle API Keys Securely

```typescript
// Store API keys in plugin data (encrypted by Obsidian)
interface Settings {
  apiKey: string;
}

// Never log API keys
console.log('API Key:', '***'); // Good
console.log('API Key:', this.settings.apiKey); // Bad
```

## Compatibility

### Check Obsidian Version

```typescript
import { Platform } from 'obsidian';

onload() {
  // Check if feature is available
  if (this.app.vault.adapter.exists) {
    // Use newer API
  } else {
    // Fallback for older versions
  }
}
```

### Platform-Specific Code

```typescript
import { Platform } from 'obsidian';

function getDataPath(): string {
  if (Platform.isMobile) {
    return 'mobile/path';
  } else if (Platform.isMacOS) {
    return 'macos/path';
  } else if (Platform.isWin) {
    return 'windows/path';
  } else {
    return 'linux/path';
  }
}
```

### Test on Multiple Platforms

- Desktop: Windows, macOS, Linux
- Mobile: iOS, Android
- Different Obsidian versions

## Error Handling

### Always Handle Errors

```typescript
// Good - proper error handling
async function createNote(title: string, content: string): Promise<TFile | null> {
  try {
    return await this.app.vault.create(`${title}.md`, content);
  } catch (error) {
    console.error('Failed to create note:', error);
    new Notice(`Failed to create note: ${error.message}`);
    return null;
  }
}

// Avoid - unhandled errors
async function createNote(title: string, content: string): Promise<TFile> {
  return await this.app.vault.create(`${title}.md`, content);
}
```

### Graceful Degradation

```typescript
async function getFileMetadata(file: TFile): Promise<Metadata> {
  try {
    const cache = this.app.metadataCache.getFileCache(file);
    return parseMetadata(cache);
  } catch (error) {
    console.error('Failed to get metadata:', error);
    // Return default metadata
    return { title: file.basename, tags: [] };
  }
}
```

### Informative Error Messages

```typescript
// Good - clear error message
if (!file) {
  throw new Error('File not found: ' + path);
}

// Avoid - vague error message
if (!file) {
  throw new Error('Error');
}
```

## Documentation

### Code Comments

```typescript
/**
 * Creates a daily note for the specified date.
 *
 * @param date - The date for the daily note
 * @returns Promise resolving to the created TFile
 * @throws Error if file already exists or creation fails
 */
async function createDailyNote(date: Date): Promise<TFile> {
  const filename = formatDate(date);

  // Check if note already exists
  const existing = this.app.vault.getAbstractFileByPath(filename);
  if (existing) {
    throw new Error(`Daily note already exists: ${filename}`);
  }

  // Generate template content
  const content = generateDailyNoteTemplate(date);

  // Create the note
  return await this.app.vault.create(filename, content);
}
```

### README Documentation

Essential sections:

1. **Description** - What the plugin does
2. **Features** - Key features list
3. **Installation** - How to install
4. **Usage** - How to use with examples
5. **Settings** - Available settings
6. **Development** - How to build/develop
7. **License** - License information

### Changelog

```markdown
# Changelog

## [1.1.0] - 2024-01-15
### Added
- New command to create daily notes
- Support for custom date formats

### Fixed
- Fixed bug with file creation in nested folders

## [1.0.0] - 2024-01-01
### Initial Release
- Basic note creation
- Settings tab
```

## Common Pitfalls to Avoid

### Don't Block the UI

```typescript
// Bad - blocks UI
function processFiles() {
  for (let i = 0; i < 1000000; i++) {
    // Heavy computation
  }
}

// Good - use async
async function processFiles() {
  for (let i = 0; i < 1000000; i++) {
    if (i % 1000 === 0) {
      await sleep(0); // Yield to UI
    }
    // Heavy computation
  }
}
```

### Don't Forget to Unregister

```typescript
// Good - using registerEvent
onload() {
  this.registerEvent(
    this.app.vault.on('modify', () => {
      // Handler
    })
  );
}

// Bad - manual event listener without cleanup
onload() {
  this.app.vault.on('modify', () => {
    // Handler - will leak!
  });
}
```

### Don't Mutate Obsidian Objects

```typescript
// Bad - modifying Obsidian object
function processFile(file: TFile) {
  file.path = 'new/path'; // Don't do this!
}

// Good - use Vault API
async function moveFile(file: TFile, newPath: string) {
  await this.app.fileManager.renameFile(file, newPath);
}
```

### Don't Assume File Existence

```typescript
// Bad - assuming file exists
function getFile(path: string): TFile {
  return this.app.vault.getAbstractFileByPath(path) as TFile;
}

// Good - check for null
function getFile(path: string): TFile | null {
  const file = this.app.vault.getAbstractFileByPath(path);
  if (file instanceof TFile) {
    return file;
  }
  return null;
}
```

## Testing Best Practices

### Test Different Scenarios

1. Empty vault
2. Large vault (1000+ files)
3. Special characters in filenames
4. Long file paths
5. Concurrent operations
6. Network offline (for API calls)

### Create Test Helpers

```typescript
// test-utils.ts
export function createMockFile(path: string): TFile {
  return {
    path,
    name: path.split('/').pop() || '',
    basename: path.split('/').pop()?.replace(/\.md$/, '') || '',
    extension: 'md',
    // ... other properties
  } as TFile;
}

// Usage in tests
const mockFile = createMockFile('test/note.md');
```

## Resources

- [Obsidian API Documentation](https://docs.obsidian.md/)
- [Sample Plugin Repository](https://github.com/obsidianmd/obsidian-sample-plugin)
- [Plugin Guidelines](https://docs.obsidian.md/Plugins/Releasing/Plugin+guidelines)
- [Community Plugins](https://obsidian.md/plugins)
