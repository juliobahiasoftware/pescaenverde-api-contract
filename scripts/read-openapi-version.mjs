import { readFileSync } from 'node:fs';

const [, , specPath] = process.argv;
if (!specPath) {
  console.error('Usage: node scripts/read-openapi-version.mjs <path-to-openapi.yaml>');
  process.exit(1);
}

const content = readFileSync(specPath, 'utf-8');
const match = content.match(/^\s*version:\s*["']?([vV]?\d+\.\d+\.\d+(?:-[a-zA-Z0-9.]+)?)["']?\s*$/m);
if (!match) {
  console.error('ERROR: Could not extract info.version from spec');
  process.exit(1);
}

console.log(match[1]);
