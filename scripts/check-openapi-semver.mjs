import fs from 'node:fs';
import { spawnSync } from 'node:child_process';

function fail(message) {
  console.error(`ERROR: ${message}`);
  process.exit(1);
}

function extractVersion(specContent, label) {
  const match = specContent.match(/^\s*version:\s*["']?([vV]?\d+\.\d+\.\d+(?:-[a-zA-Z0-9.]+)?)["']?\s*$/m);
  if (!match) {
    fail(`No se pudo extraer 'info.version' de ${label}. Usa formato semver (ej: v1.2.3 o v1.2.3-rc.1).`);
  }
  return match[1];
}

function parseVersion(versionText, label) {
  const normalized = versionText.replace(/^v/i, '');
  const semverRegex = /^(\d+)\.(\d+)\.(\d+)(?:-([a-zA-Z0-9.]+))?$/;
  const m = normalized.match(semverRegex);
  if (!m) fail(`Versión inválida en ${label}: ${versionText}`);
  return {
    major: Number(m[1]),
    minor: Number(m[2]),
    patch: Number(m[3]),
    pre: m[4] ?? null,
    raw: versionText,
  };
}

// Prereleases tienen menor precedencia que la misma versión estable (v1.2.0-rc.1 < v1.2.0)
function compareSemver(a, b) {
  if (a.major !== b.major) return a.major - b.major;
  if (a.minor !== b.minor) return a.minor - b.minor;
  if (a.patch !== b.patch) return a.patch - b.patch;
  if (a.pre === null && b.pre !== null) return 1;   // stable > prerelease
  if (a.pre !== null && b.pre === null) return -1;  // prerelease < stable
  if (a.pre !== null && b.pre !== null) return a.pre.localeCompare(b.pre);
  return 0;
}

const args = process.argv.slice(2);
let basePath, headPath;

if (args.includes('--base') && args.includes('--head')) {
  basePath = args[args.indexOf('--base') + 1];
  headPath = args[args.indexOf('--head') + 1];
} else if (args.length === 2) {
  [basePath, headPath] = args;
} else {
  fail('Uso: node scripts/check-openapi-semver.mjs --base <base-openapi.yaml> --head <head-openapi.yaml>');
}

if (!fs.existsSync(basePath)) fail(`No existe el archivo base: ${basePath}`);
if (!fs.existsSync(headPath)) fail(`No existe el archivo actual: ${headPath}`);

const baseSpec = fs.readFileSync(basePath, 'utf8');
const headSpec = fs.readFileSync(headPath, 'utf8');

const baseVersion = parseVersion(extractVersion(baseSpec, basePath), basePath);
const headVersion = parseVersion(extractVersion(headSpec, headPath), headPath);

if (compareSemver(headVersion, baseVersion) < 0) {
  fail(`La versión del contrato no puede decrecer (${baseVersion.raw} -> ${headVersion.raw}).`);
}

if (baseSpec === headSpec) {
  console.log(`OpenAPI sin cambios: versión actual ${headVersion.raw}.`);
  process.exit(0);
}

const diff = spawnSync('npx', ['--yes', 'openapi-diff', basePath, headPath], { encoding: 'utf8' });
const diffOutput = `${diff.stdout || ''}\n${diff.stderr || ''}`.trim();
const noSemanticChanges = /No changes found between the two specifications/i.test(diffOutput);
const hasBreakingChanges = diff.status !== 0;

if (hasBreakingChanges) {
  if (headVersion.major <= baseVersion.major) {
    fail(`Se detectaron breaking changes. Debes incrementar major (${baseVersion.raw} -> v${baseVersion.major + 1}.0.0 o superior).`);
  }
  console.log(`Breaking changes detectados y major incrementado (${baseVersion.raw} -> ${headVersion.raw}).`);
  process.exit(0);
}

if (noSemanticChanges) {
  console.log(`Sin cambios semánticos en OpenAPI. Versión ${headVersion.raw} aceptada.`);
  process.exit(0);
}

if (headVersion.major !== baseVersion.major) {
  fail(`No hay breaking changes; major no debe cambiar (${baseVersion.raw} -> ${headVersion.raw}).`);
}

if (compareSemver(headVersion, baseVersion) === 0) {
  fail(`Hay cambios en el contrato sin subir versión (${baseVersion.raw}).`);
}

console.log(`Cambios no rompientes detectados con versión válida (${baseVersion.raw} -> ${headVersion.raw}).`);
