#!/bin/bash

# Obsidian Plugin Development Environment Setup Script
# Creates symlink from plugin directory to Obsidian vault plugins folder
# Usage: ./setup_dev_env.sh <plugin-dir> <vault-path>

set -e

PLUGIN_DIR=$1
VAULT_PATH=$2

if [ -z "$PLUGIN_DIR" ] || [ -z "$VAULT_PATH" ]; then
    echo "Usage: ./setup_dev_env.sh <plugin-dir> <vault-path>"
    echo "Example: ./setup_dev_env.sh ./my-plugin ~/Documents/ObsidianVault"
    exit 1
fi

# Get absolute paths
PLUGIN_DIR=$(cd "$PLUGIN_DIR" && pwd)
VAULT_PATH=$(cd "$VAULT_PATH" && pwd)

# Extract plugin name from manifest.json
PLUGIN_NAME=$(grep -o '"id": *"[^"]*"' "$PLUGIN_DIR/manifest.json" | grep -o '"[^"]*"$' | tr -d '"')

if [ -z "$PLUGIN_NAME" ]; then
    echo "❌ Error: Could not find plugin id in manifest.json"
    exit 1
fi

PLUGINS_DIR="$VAULT_PATH/.obsidian/plugins"
TARGET_DIR="$PLUGINS_DIR/$PLUGIN_NAME"

echo "🔧 Setting up development environment for: $PLUGIN_NAME"
echo "   Plugin directory: $PLUGIN_DIR"
echo "   Vault path: $VAULT_PATH"
echo "   Target directory: $TARGET_DIR"

# Create plugins directory if it doesn't exist
mkdir -p "$PLUGINS_DIR"

# Remove existing directory/symlink if it exists
if [ -e "$TARGET_DIR" ]; then
    echo "⚠️  Removing existing directory/symlink: $TARGET_DIR"
    rm -rf "$TARGET_DIR"
fi

# Create symlink
echo "🔗 Creating symlink..."
ln -s "$PLUGIN_DIR" "$TARGET_DIR"

echo ""
echo "✅ Development environment setup complete!"
echo ""
echo "Next steps:"
echo "  1. cd $PLUGIN_DIR"
echo "  2. npm run dev"
echo "  3. Enable the plugin in Obsidian settings"
echo "  4. Reload Obsidian (Ctrl/Cmd + R) after making changes"
