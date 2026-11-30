import { cpSync, existsSync, mkdirSync, readdirSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);

const webRoot = resolve(__dirname, '..');
const outputRoot = resolve(webRoot, '..', 'output');
const targetDir = resolve(webRoot, 'src', 'data', 'json');

if (!existsSync(outputRoot)) {
  console.error(`Source output directory not found: ${outputRoot}`);
  process.exit(1);
}

mkdirSync(targetDir, { recursive: true });

let copiedCount = 0;
for (const entry of readdirSync(outputRoot, { withFileTypes: true })) {
  if (!entry.isDirectory() || !entry.name.startsWith('batch')) {
    continue;
  }
  const batchDir = join(outputRoot, entry.name);
  for (const file of readdirSync(batchDir, { withFileTypes: true })) {
    if (file.isFile() && file.name.endsWith('.json')) {
      cpSync(join(batchDir, file.name), join(targetDir, file.name));
      copiedCount += 1;
    }
  }
}

console.log(`Synced ${copiedCount} curriculum JSON files into src/data/json/`);
