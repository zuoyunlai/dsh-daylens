#!/usr/bin/env node
/** Generate a minimal CycloneDX 1.5 SBOM for dsh-daylens into dist/sbom.cdx.json. */
import fs from 'node:fs/promises'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { createHash } from 'node:crypto'

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
const pkg = JSON.parse(await fs.readFile(path.join(root, 'package.json'), 'utf8'))
const repo = typeof pkg.repository === 'string' ? pkg.repository : (pkg.repository && pkg.repository.url) || ''
const packageLockPath = path.join(root, 'package-lock.json')
let lockHash = ''
try { lockHash = createHash('sha256').update(await fs.readFile(packageLockPath)).digest('hex') } catch { /* optional */ }
const components = []
for (const [name, range] of Object.entries(pkg.peerDependencies || {})) {
  components.push({ type: 'library', name, version: String(range), scope: 'optional', properties: [{ name: 'dsh-daylens:peerOptional', value: String(Boolean(pkg.peerDependenciesMeta?.[name]?.optional)) }] })
}
const sbom = {
  bomFormat: 'CycloneDX',
  specVersion: '1.5',
  version: 1,
  metadata: {
    timestamp: new Date().toISOString(),
    tools: { components: [{ type: 'application', name: 'dsh-daylens-generate-sbom', version: '1' }] },
    component: {
      type: 'application', 'bom-ref': 'pkg:npm/' + encodeURIComponent(pkg.name), name: pkg.name, version: pkg.version,
      description: pkg.description || '', licenses: [{ license: { id: pkg.license || 'MIT' } }],
      purl: 'pkg:npm/' + encodeURIComponent(pkg.name) + '@' + pkg.version,
      externalReferences: repo ? [{ type: 'vcs', url: repo }, { type: 'website', url: String(pkg.homepage || repo) }] : [],
    },
    properties: [
      { name: 'dsh-daylens:runtimeDependencies', value: String(Object.keys(pkg.dependencies || {}).length) },
      { name: 'dsh-daylens:lockfileSha256', value: lockHash || 'none' },
      { name: 'dsh-daylens:nodeEngine', value: String(pkg.engines?.node || '') },
    ],
  },
  components,
}
const out = path.join(root, 'dist', 'sbom.cdx.json')
await fs.mkdir(path.dirname(out), { recursive: true })
await fs.writeFile(out, JSON.stringify(sbom, null, 2) + '\n', 'utf8')
console.log('SBOM written: ' + out + ' (' + components.length + ' peer-dependency components)')
