#!/usr/bin/env node
// One-time Pinterest OAuth helper. Run it twice:
//   1. node auth.mjs                      -> prints the URL to open in your browser
//   2. node auth.mjs "<url you landed on>" -> swaps the code for tokens, writes .env

import { readFileSync, writeFileSync, existsSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import { dirname, join } from 'node:path'
import { randomUUID } from 'node:crypto'

const ROOT = dirname(fileURLToPath(import.meta.url))
const ENV_PATH = join(ROOT, '.env')
const API = 'https://api.pinterest.com/v5'
const SCOPES = 'boards:read,boards:write,pins:read,pins:write,user_accounts:read'

const env = {}
if (existsSync(ENV_PATH)) {
  for (const line of readFileSync(ENV_PATH, 'utf8').split(/\r?\n/)) {
    const m = line.match(/^\s*([A-Z0-9_]+)\s*=\s*(.*)$/)
    if (m) env[m[1]] = m[2].trim().replace(/^["']|["']$/g, '')
  }
}

const { PINTEREST_APP_ID: appId, PINTEREST_APP_SECRET: appSecret, PINTEREST_REDIRECT_URI: redirectUri } = env
if (!appId || !appSecret || !redirectUri) {
  console.error(`Missing credentials in ${ENV_PATH}

Create that file with your Pinterest app details:

  PINTEREST_APP_ID=1234567
  PINTEREST_APP_SECRET=abc...
  PINTEREST_REDIRECT_URI=https://localhost/oauth/pinterest

The redirect URI must match one you registered on the app exactly.`)
  process.exit(1)
}

const input = process.argv[2]

if (!input) {
  const url = new URL('https://www.pinterest.com/oauth/')
  url.searchParams.set('client_id', appId)
  url.searchParams.set('redirect_uri', redirectUri)
  url.searchParams.set('response_type', 'code')
  url.searchParams.set('scope', SCOPES)
  url.searchParams.set('state', randomUUID())
  console.log(`Open this in your browser and approve access:\n\n${url}\n
Pinterest then sends you to ${redirectUri} with ?code=... on the end.
That page will probably fail to load. That is fine, the code is in the address bar.
Copy the whole address and run:\n\n  node auth.mjs "<paste the address here>"\n`)
  process.exit(0)
}

// Accept either the full redirect URL or a bare code.
let code = input
try { code = new URL(input).searchParams.get('code') || input } catch { /* bare code */ }
if (!code) {
  console.error('No ?code= found in that URL.')
  process.exit(1)
}

const res = await fetch(`${API}/oauth/token`, {
  method: 'POST',
  headers: {
    Authorization: 'Basic ' + Buffer.from(`${appId}:${appSecret}`).toString('base64'),
    'Content-Type': 'application/x-www-form-urlencoded'
  },
  body: new URLSearchParams({ grant_type: 'authorization_code', code, redirect_uri: redirectUri })
})

const text = await res.text()
if (!res.ok) {
  console.error(`Token exchange failed (${res.status}):\n${text}`)
  console.error('\nCommon causes: the code was already used (get a fresh one), or redirect_uri does not match the app exactly.')
  process.exit(1)
}

const token = JSON.parse(text)
const merged = {
  PINTEREST_APP_ID: appId,
  PINTEREST_APP_SECRET: appSecret,
  PINTEREST_REDIRECT_URI: redirectUri,
  PINTEREST_ACCESS_TOKEN: token.access_token,
  PINTEREST_REFRESH_TOKEN: token.refresh_token
}
writeFileSync(ENV_PATH, Object.entries(merged).map(([k, v]) => `${k}=${v}`).join('\n') + '\n', { mode: 0o600 })

const days = n => Math.round((n || 0) / 86400)
console.log(`Saved tokens to ${ENV_PATH}
  scope:         ${token.scope || SCOPES}
  access token:  expires in ~${days(token.expires_in)} days (refreshed automatically)
  refresh token: expires in ~${days(token.refresh_token_expires_in)} days

Restart Claude Code, then ask it to run pinterest_whoami.`)
