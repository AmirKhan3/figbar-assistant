#!/usr/bin/env node
/**
 * Post-build script to:
 * 1. Rename index.html to ui.html
 * 2. Remove type="module" and crossorigin attributes for Figma compatibility
 */

const fs = require('fs');
const path = require('path');

const distDir = path.join(__dirname, '..', 'dist');
const srcFile = path.join(distDir, 'index.html');
const destFile = path.join(distDir, 'ui.html');

try {
  if (fs.existsSync(srcFile)) {
    let content = fs.readFileSync(srcFile, 'utf8');

    // Remove type="module" and crossorigin attributes for Figma compatibility
    content = content.replace(/<script type="module" crossorigin>/g, '<script>');
    content = content.replace(/<script type="module">/g, '<script>');

    fs.writeFileSync(destFile, content, 'utf8');
    fs.unlinkSync(srcFile);

    console.log('✓ UI build complete: dist/ui.html');
  } else {
    console.log('⚠ No index.html found in dist');
  }
} catch (error) {
  console.error('Error:', error);
  process.exit(1);
}
