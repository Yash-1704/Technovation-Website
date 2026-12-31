import fs from 'node:fs';
import path from 'node:path';

const distDir = path.resolve('dist');
const jsFiles = [];

function collectJavaScriptFiles(directory) {
  if (!fs.existsSync(directory)) return;

  for (const entry of fs.readdirSync(directory, { withFileTypes: true })) {
    const entryPath = path.join(directory, entry.name);
    if (entry.isDirectory()) collectJavaScriptFiles(entryPath);
    else if (entry.isFile() && entry.name.endsWith('.js')) jsFiles.push(entryPath);
  }
}

collectJavaScriptFiles(path.join(distDir, 'assets'));

if (jsFiles.length === 0) {
  console.error('CSS asset check failed: no generated JavaScript files found in dist/assets.');
  process.exit(1);
}

// Vite stores local CSS preload dependencies as quoted assets/*.css paths.
// This intentionally ignores external URLs and ordinary CSS prose.
const cssPathPattern = /(["'`])((?:\/)?assets\/[^"'`\\?#]+\.css(?:\?[^"'`]*)?)\1/g;
const references = new Map();

for (const jsFile of jsFiles) {
  const source = fs.readFileSync(jsFile, 'utf8');
  for (const match of source.matchAll(cssPathPattern)) {
    const assetPath = decodeURIComponent(match[2].split('?')[0]).replace(/^\//, '');
    const resolvedPath = path.resolve(distDir, assetPath);
    const callers = references.get(resolvedPath) ?? new Set();
    callers.add(path.relative(distDir, jsFile));
    references.set(resolvedPath, callers);
  }
}

const missing = [...references.entries()].filter(([assetPath]) => {
  return !assetPath.startsWith(`${distDir}${path.sep}`) || !fs.existsSync(assetPath) || !fs.statSync(assetPath).isFile();
});

if (missing.length > 0) {
  console.error('CSS asset check failed. Generated JavaScript references missing local CSS files:');
  for (const [assetPath, callers] of missing) {
    console.error(`  ${path.relative(distDir, assetPath)} (referenced by ${[...callers].join(', ')})`);
  }
  process.exit(1);
}

console.log(`Verified ${references.size} generated JavaScript CSS asset reference(s) in dist.`);
