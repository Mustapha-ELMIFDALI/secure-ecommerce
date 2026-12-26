// Crée .env à partir de .env.example avec des secrets aléatoires. Ne remplace jamais un .env existant.
import { randomBytes } from 'node:crypto'
import { existsSync, readFileSync, writeFileSync } from 'node:fs'

const root = new URL('../', import.meta.url)
const target = new URL('.env', root)
if (existsSync(target)) {
  console.log('.env existe déjà : rien n\'a été modifié.')
  process.exit(0)
}
const secret = (bytes) => randomBytes(bytes).toString('base64url')
const values = {
  DB_PASSWORD: secret(24),
  JWT_SECRET: secret(48),
  DEMO_ADMIN_PASSWORD: `demo-${secret(9)}`,
  DEMO_ALICE_PASSWORD: `demo-${secret(9)}`,
  DEMO_BOB_PASSWORD: `demo-${secret(9)}`,
}
const content = readFileSync(new URL('.env.example', root), 'utf8')
  .replace(/^([A-Z_]+)=$/gm, (line, key) => (values[key] ? `${key}=${values[key]}` : line))
writeFileSync(target, content, { mode: 0o600 })
console.log('.env créé. Les mots de passe des comptes de démonstration s\'y trouvent (DEMO_*).')
