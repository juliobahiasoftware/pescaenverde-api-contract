# pescaenverde-api-contract

Contrato OpenAPI (fuente de verdad) para la API de PESCAENVERDE.

## Estructura

```
v1/openapi.yaml          ← especificación OpenAPI 3.0
scripts/
  check-openapi-semver.mjs   ← valida bump de versión en PRs
  generate-checksum.mjs      ← genera SHA256 para releases
  read-openapi-version.mjs   ← lee info.version del spec
```

## Versión actual

La versión vive en `v1/openapi.yaml` → `info.version`.

## Scripts

```bash
npm run validate       # valida el spec con swagger-cli
npm run checksum       # genera v1/openapi.yaml.sha256
npm run version:read   # imprime la versión actual del spec
```

## Releases

Cada tag `v*` genera una GitHub Release con:
- `openapi.yaml` — el contrato
- `openapi.yaml.sha256` — checksum SHA256 (formato `sha256sum -c`)

Tags con `-rc.N` se marcan como prerelease.

## Protocolo de cambios coordinados (prereleases)

Para cambios que tocan contrato + backend + frontend:

1. PR con bump a `v1.2.0-rc.1` → merge → `git tag v1.2.0-rc.1` → prerelease
2. Backend y frontend actualizan `.openapi-contract-version` a `v1.2.0-rc.1`
3. Cuando todo está estable: `git tag v1.2.0` → release estable

## Reglas de versionado

- **Breaking changes** (endpoints eliminados, campos requeridos añadidos) → bump major
- **Cambios aditivos** → bump minor
- **Fixes de documentación** → bump patch
- PRs con cambios al spec deben actualizar `info.version`; CI falla si no
