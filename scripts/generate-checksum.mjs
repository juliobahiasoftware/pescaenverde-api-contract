import { createHash } from 'node:crypto';
import { readFileSync, writeFileSync } from 'node:fs';

const specPath = 'v1/openapi.yaml';
const checksumPath = 'v1/openapi.yaml.sha256';

const content = readFileSync(specPath);
const hash = createHash('sha256').update(content).digest('hex');

// Formato compatible con sha256sum -c
writeFileSync(checksumPath, `${hash}  openapi.yaml\n`);
console.log(`SHA256: ${hash}`);
console.log(`Written to ${checksumPath}`);
