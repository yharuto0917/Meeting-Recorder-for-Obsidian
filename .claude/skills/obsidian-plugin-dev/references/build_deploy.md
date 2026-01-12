# Build and Deploy Guide

Complete guide for building, testing, and deploying Obsidian plugins.

## Table of Contents

1. [Development Workflow](#development-workflow)
2. [Build Configuration](#build-configuration)
3. [Testing](#testing)
4. [Debugging](#debugging)
5. [Publishing](#publishing)

## Development Workflow

### Initial Setup

1. **Create plugin project**
   ```bash
   ./scripts/init_plugin.sh my-plugin ./my-plugin
   cd my-plugin
   ```

2. **Setup development environment**
   ```bash
   ../scripts/setup_dev_env.sh . ~/path/to/vault
   ```

3. **Start development build**
   ```bash
   npm run dev
   ```

4. **Enable plugin in Obsidian**
   - Open Settings → Community plugins
   - Enable your plugin
   - Reload Obsidian (Ctrl/Cmd + R) when making changes

### Development Cycle

1. Make changes to your code
2. Save the file (esbuild will automatically rebuild)
3. Reload Obsidian (Ctrl/Cmd + R)
4. Test your changes

### Hot Reload Setup (Optional)

Install the Hot Reload plugin for automatic reloading:

1. Install "Hot Reload" plugin from community plugins
2. Enable it in settings
3. Your plugin will auto-reload on rebuild

## Build Configuration

### Package.json Scripts

Add these scripts to your package.json:

```json
{
  "scripts": {
    "dev": "node esbuild.config.mjs",
    "build": "node esbuild.config.mjs production",
    "version": "node version-bump.mjs && git add manifest.json versions.json"
  }
}
```

### Esbuild Configuration

The default esbuild.config.mjs provides:

- Development mode with watch and sourcemaps
- Production mode with tree-shaking and minification
- Proper externals configuration
- Bundle optimization

#### Custom Build Options

Modify esbuild.config.mjs for custom needs:

```javascript
const context = await esbuild.context({
	// ... existing config ...

	// Add custom plugins
	plugins: [
		// Custom plugin
	],

	// Minify in production
	minify: prod,

	// Custom banner
	banner: {
		js: '/* Custom banner */',
	},
});
```

### TypeScript Configuration

#### Strict Mode (Recommended)

```json
{
  "compilerOptions": {
    "strict": true,
    "strictNullChecks": true,
    "noImplicitAny": true,
    "noImplicitThis": true,
    "alwaysStrict": true
  }
}
```

#### Relaxed Mode

```json
{
  "compilerOptions": {
    "strict": false,
    "noImplicitAny": false
  }
}
```

## Testing

### Manual Testing

1. **Test in multiple vaults**
   - Create test vaults with different configurations
   - Test with different themes
   - Test with other plugins enabled/disabled

2. **Test edge cases**
   - Empty vault
   - Very large vault (1000+ files)
   - Special characters in file names
   - Network offline (for API-dependent features)

3. **Test performance**
   - Large files (>10MB)
   - Rapid operations
   - Memory usage over time

### Automated Testing

#### Jest Setup

```bash
npm install --save-dev jest @types/jest ts-jest
```

Create jest.config.js:

```javascript
module.exports = {
  preset: 'ts-jest',
  testEnvironment: 'node',
  roots: ['<rootDir>/src'],
  testMatch: ['**/__tests__/**/*.ts', '**/?(*.)+(spec|test).ts'],
  transform: {
    '^.+\\.ts$': 'ts-jest',
  },
};
```

#### Example Test

```typescript
// src/__tests__/utils.test.ts
import { myFunction } from '../utils';

describe('myFunction', () => {
  it('should return expected value', () => {
    expect(myFunction('input')).toBe('expected output');
  });
});
```

Add test script to package.json:

```json
{
  "scripts": {
    "test": "jest",
    "test:watch": "jest --watch"
  }
}
```

## Debugging

### Console Logging

Open Developer Console in Obsidian:
- macOS: Cmd + Option + I
- Windows/Linux: Ctrl + Shift + I

### Debugging with VSCode

Create .vscode/launch.json:

```json
{
  "version": "0.2.0",
  "configurations": [
    {
      "type": "node",
      "request": "attach",
      "name": "Attach to Obsidian",
      "port": 9229,
      "skipFiles": ["<node_internals>/**"]
    }
  ]
}
```

Start Obsidian with debugging:

```bash
# macOS
/Applications/Obsidian.app/Contents/MacOS/Obsidian --remote-debugging-port=9229

# Windows
"%LOCALAPPDATA%\Obsidian\Obsidian.exe" --remote-debugging-port=9229

# Linux
obsidian --remote-debugging-port=9229
```

### Common Debugging Techniques

1. **Check plugin load status**
   ```typescript
   console.log('Plugin loaded:', this.manifest.id);
   ```

2. **Log API calls**
   ```typescript
   console.log('Creating file:', path);
   const file = await this.app.vault.create(path, content);
   console.log('File created:', file.path);
   ```

3. **Catch errors**
   ```typescript
   try {
     await this.someOperation();
   } catch (error) {
     console.error('Operation failed:', error);
     new Notice('Operation failed: ' + error.message);
   }
   ```

## Publishing

### Prerequisites

1. **GitHub account**
2. **GitHub repository** for your plugin
3. **Clean git history**

### Prepare for Release

#### 1. Update Version

Create version-bump.mjs:

```javascript
import { readFileSync, writeFileSync } from "fs";

const targetVersion = process.env.npm_package_version;

// Read manifest.json
let manifest = JSON.parse(readFileSync("manifest.json", "utf8"));
const { minAppVersion } = manifest;
manifest.version = targetVersion;
writeFileSync("manifest.json", JSON.stringify(manifest, null, "\t"));

// Update versions.json
let versions = JSON.parse(readFileSync("versions.json", "utf8"));
versions[targetVersion] = minAppVersion;
writeFileSync("versions.json", JSON.stringify(versions, null, "\t"));
```

Update version:

```bash
npm version patch  # 1.0.0 -> 1.0.1
npm version minor  # 1.0.0 -> 1.1.0
npm version major  # 1.0.0 -> 2.0.0
```

#### 2. Build Production Version

```bash
npm run build
```

Verify output:
- main.js
- manifest.json
- styles.css (if applicable)

#### 3. Test Production Build

1. Copy files to test vault plugin folder
2. Test all features
3. Check console for errors

### Submit to Community Plugins

#### First Release

1. **Fork obsidian-releases repository**
   ```bash
   gh repo fork obsidianmd/obsidian-releases
   ```

2. **Add your plugin to community-plugins.json**
   ```json
   {
     "id": "your-plugin-id",
     "name": "Your Plugin Name",
     "author": "Your Name",
     "description": "Plugin description",
     "repo": "username/repo-name"
   }
   ```

3. **Create pull request**
   ```bash
   git checkout -b add-your-plugin
   git add community-plugins.json
   git commit -m "Add Your Plugin"
   git push origin add-your-plugin
   gh pr create
   ```

#### Subsequent Releases

1. **Create GitHub release**
   ```bash
   git tag -a 1.0.1 -m "Release 1.0.1"
   git push origin 1.0.1
   ```

2. **Upload release assets**
   - main.js
   - manifest.json
   - styles.css (if applicable)

3. **Add release notes**
   ```markdown
   ## What's New
   - Feature 1
   - Feature 2

   ## Bug Fixes
   - Fix 1
   - Fix 2

   ## Breaking Changes
   - Change 1 (if any)
   ```

### Publishing Checklist

- [ ] Code is clean and well-commented
- [ ] All features tested
- [ ] No console errors
- [ ] README.md is complete
- [ ] manifest.json is accurate
- [ ] versions.json is updated
- [ ] Production build created
- [ ] Git tag created
- [ ] GitHub release created
- [ ] Release assets uploaded
- [ ] Release notes written

### Plugin Guidelines

Follow Obsidian's plugin guidelines:

1. **Do not collect user data** without explicit consent
2. **Respect user privacy** - no telemetry without opt-in
3. **Be respectful** of vault data
4. **Provide clear documentation**
5. **Follow semver** for versioning
6. **Test thoroughly** before releasing
7. **Respond to issues** and maintain your plugin
8. **Use appropriate licensing** (MIT recommended)

### Distribution Channels

1. **Obsidian Community Plugins** (Primary)
   - Vetted by Obsidian team
   - Automatic updates
   - Built-in installation

2. **GitHub Releases** (Alternative)
   - For beta testing
   - For users who can't access community plugins
   - Manual installation required

3. **BRAT Plugin** (Beta Testing)
   - For early adopters
   - Test features before release
   - Requires BRAT plugin installed

### Beta Testing with BRAT

1. User installs BRAT plugin
2. User adds your repo URL
3. BRAT installs from your main branch
4. Updates automatically with each commit

Setup for BRAT:

```json
// manifest.json
{
  "version": "1.0.0-beta.1",
  "minAppVersion": "0.15.0"
}
```

### Post-Release

1. **Monitor issues**
   - Respond promptly
   - Triage bugs vs features
   - Fix critical bugs quickly

2. **Update documentation**
   - Keep README current
   - Update wiki if applicable
   - Respond to questions

3. **Plan next release**
   - Collect feedback
   - Prioritize features
   - Set milestones

4. **Maintain changelog**
   ```markdown
   # Changelog

   ## [1.0.1] - 2024-01-15
   ### Added
   - New feature

   ### Fixed
   - Bug fix

   ## [1.0.0] - 2024-01-01
   ### Initial Release
   - First version
   ```

## Troubleshooting

### Build Issues

**Error: Cannot find module 'obsidian'**
```bash
npm install obsidian
```

**Error: TypeScript errors**
```bash
npm install --save-dev @types/node
```

**Build output not updating**
- Check esbuild process is running
- Restart build process
- Clear node_modules and reinstall

### Plugin Not Loading

1. Check console for errors
2. Verify manifest.json is valid
3. Ensure minAppVersion is compatible
4. Check plugin is enabled in settings
5. Try disabling other plugins

### Plugin Not Updating

1. Increase version in manifest.json
2. Reload Obsidian
3. Check if Hot Reload is working
4. Manually delete .obsidian/plugins/your-plugin and reinstall
