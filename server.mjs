#!/usr/bin/env node
// Pinterest MCP server - talks to Pinterest REST API v5 over stdio JSON-RPC.
// Zero dependencies. Credentials live in .env next to this file (see README.md).

import { readFileSync, writeFileSync, existsSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import { dirname, join, extname } from 'node:path'

const ROOT = dirname(fileURLToPath(import.meta.url))
const ENV_PATH = join(ROOT, '.env')
const API = 'https://api.pinterest.com/v5'
const KEYS = ['PINTEREST_APP_ID', 'PINTEREST_APP_SECRET', 'PINTEREST_REDIRECT_URI', 'PINTEREST_ACCESS_TOKEN', 'PINTEREST_REFRESH_TOKEN']

function loadEnv () {
  const env = {}
  if (existsSync(ENV_PATH)) {
    for (const line of readFileSync(ENV_PATH, 'utf8').split(/\r?\n/)) {
      const m = line.match(/^\s*([A-Z0-9_]+)\s*=\s*(.*)$/)
      if (m) env[m[1]] = m[2].trim().replace(/^["']|["']$/g, '')
    }
  }
  for (const k of KEYS) if (process.env[k]) env[k] = process.env[k]
  return env
}

let env = loadEnv()

function saveEnv (patch) {
  env = { ...env, ...patch }
  const body = KEYS.filter(k => env[k]).map(k => `${k}=${env[k]}`).join('\n') + '\n'
  writeFileSync(ENV_PATH, body, { mode: 0o600 })
}

// Access tokens expire after ~30 days. Swap in a fresh one on the first 401.
async function refreshAccessToken () {
  const { PINTEREST_REFRESH_TOKEN: token, PINTEREST_APP_ID: id, PINTEREST_APP_SECRET: secret } = env
  if (!token || !id || !secret) return false
  const res = await fetch(`${API}/oauth/token`, {
    method: 'POST',
    headers: {
      Authorization: 'Basic ' + Buffer.from(`${id}:${secret}`).toString('base64'),
      'Content-Type': 'application/x-www-form-urlencoded'
    },
    body: new URLSearchParams({ grant_type: 'refresh_token', refresh_token: token })
  })
  if (!res.ok) return false
  const json = await res.json()
  saveEnv({
    PINTEREST_ACCESS_TOKEN: json.access_token,
    ...(json.refresh_token ? { PINTEREST_REFRESH_TOKEN: json.refresh_token } : {})
  })
  return true
}

async function api (method, path, { query, body, retry = true } = {}) {
  if (!env.PINTEREST_ACCESS_TOKEN) {
    throw new Error(`No Pinterest access token yet. Run: node "${join(ROOT, 'auth.mjs')}"`)
  }
  const url = new URL(API + path)
  for (const [k, v] of Object.entries(query || {})) {
    if (v === undefined || v === null || v === '') continue
    url.searchParams.set(k, Array.isArray(v) ? v.join(',') : String(v))
  }
  const res = await fetch(url, {
    method,
    headers: {
      Authorization: `Bearer ${env.PINTEREST_ACCESS_TOKEN}`,
      ...(body ? { 'Content-Type': 'application/json' } : {})
    },
    body: body ? JSON.stringify(body) : undefined
  })
  if (res.status === 401 && retry && await refreshAccessToken()) {
    return api(method, path, { query, body, retry: false })
  }
  const text = await res.text()
  if (!res.ok) throw new Error(`Pinterest ${method} ${path} -> ${res.status} ${text.slice(0, 800)}`)
  return text ? JSON.parse(text) : { ok: true }
}

const today = () => new Date().toISOString().slice(0, 10)
const daysAgo = n => new Date(Date.now() - n * 86400000).toISOString().slice(0, 10)
const DEFAULT_METRICS = 'IMPRESSION,PIN_CLICK,OUTBOUND_CLICK,SAVE'

const CONTENT_TYPES = { '.jpg': 'image/jpeg', '.jpeg': 'image/jpeg', '.png': 'image/png', '.webp': 'image/webp' }

function mediaSource ({ image_url, image_path, image_base64, content_type }) {
  if (image_url) return { source_type: 'image_url', url: image_url }
  if (image_path) {
    const ext = extname(image_path).toLowerCase()
    const type = content_type || CONTENT_TYPES[ext]
    if (!type) throw new Error(`Unsupported image type "${ext}". Use .jpg, .png or .webp, or pass content_type.`)
    return { source_type: 'image_base64', content_type: type, data: readFileSync(image_path).toString('base64') }
  }
  if (image_base64) return { source_type: 'image_base64', content_type: content_type || 'image/jpeg', data: image_base64 }
  throw new Error('Provide one of: image_url, image_path, image_base64')
}

const str = description => ({ type: 'string', description })
const num = description => ({ type: 'number', description })

const TOOLS = [
  {
    name: 'pinterest_whoami',
    description: 'Show the connected Pinterest account (username, account type, follower and pin counts). Use this to confirm the connection works.',
    inputSchema: { type: 'object', properties: {} },
    run: () => api('GET', '/user_account')
  },
  {
    name: 'list_boards',
    description: 'List boards on the connected account.',
    inputSchema: {
      type: 'object',
      properties: {
        privacy: { type: 'string', enum: ['ALL', 'PUBLIC', 'PROTECTED', 'SECRET'], description: 'Filter by board privacy. Default ALL.' },
        page_size: num('Boards per page, max 250. Default 25.'),
        bookmark: str('Pagination cursor returned by a previous call.')
      }
    },
    run: a => api('GET', '/boards', { query: a })
  },
  {
    name: 'create_board',
    description: 'Create a new board.',
    inputSchema: {
      type: 'object',
      properties: {
        name: str('Board name.'),
        description: str('Board description.'),
        privacy: { type: 'string', enum: ['PUBLIC', 'SECRET'], description: 'Default PUBLIC.' }
      },
      required: ['name']
    },
    run: a => api('POST', '/boards', { body: a })
  },
  {
    name: 'list_board_sections',
    description: 'List the sections of a board.',
    inputSchema: {
      type: 'object',
      properties: { board_id: str('Board id.'), page_size: num('Sections per page.'), bookmark: str('Pagination cursor.') },
      required: ['board_id']
    },
    run: ({ board_id, ...q }) => api('GET', `/boards/${board_id}/sections`, { query: q })
  },
  {
    name: 'list_board_pins',
    description: 'List the pins on a board.',
    inputSchema: {
      type: 'object',
      properties: { board_id: str('Board id.'), page_size: num('Pins per page, max 250.'), bookmark: str('Pagination cursor.') },
      required: ['board_id']
    },
    run: ({ board_id, ...q }) => api('GET', `/boards/${board_id}/pins`, { query: q })
  },
  {
    name: 'get_pin',
    description: 'Fetch a single pin by id.',
    inputSchema: { type: 'object', properties: { pin_id: str('Pin id.') }, required: ['pin_id'] },
    run: ({ pin_id }) => api('GET', `/pins/${pin_id}`)
  },
  {
    name: 'create_pin',
    description: 'Create a pin on a board. Supply the image as a hosted URL (image_url), a local file (image_path) or raw base64 (image_base64).',
    inputSchema: {
      type: 'object',
      properties: {
        board_id: str('Board to pin to.'),
        title: str('Pin title, up to 100 characters.'),
        description: str('Pin description, up to 500 characters.'),
        link: str('Destination URL the pin clicks through to.'),
        alt_text: str('Alt text for accessibility, up to 500 characters.'),
        image_url: str('Publicly reachable image URL.'),
        image_path: str('Absolute path to a local .jpg, .png or .webp file.'),
        image_base64: str('Base64 image data, without the data: prefix.'),
        content_type: str('MIME type for image_base64, e.g. image/jpeg.'),
        board_section_id: str('Optional section within the board.'),
        note: str('Private note, not shown publicly.')
      },
      required: ['board_id']
    },
    run: ({ image_url, image_path, image_base64, content_type, ...pin }) =>
      api('POST', '/pins', { body: { ...pin, media_source: mediaSource({ image_url, image_path, image_base64, content_type }) } })
  },
  {
    name: 'update_pin',
    description: 'Update an existing pin. Only the fields you pass are changed.',
    inputSchema: {
      type: 'object',
      properties: {
        pin_id: str('Pin id.'),
        title: str('New title.'),
        description: str('New description.'),
        link: str('New destination URL.'),
        alt_text: str('New alt text.'),
        board_id: str('Move the pin to this board.'),
        board_section_id: str('Move the pin to this section.'),
        note: str('New private note.')
      },
      required: ['pin_id']
    },
    run: ({ pin_id, ...body }) => api('PATCH', `/pins/${pin_id}`, { body })
  },
  {
    name: 'delete_pin',
    description: 'Permanently delete a pin. Requires confirm: true.',
    inputSchema: {
      type: 'object',
      properties: { pin_id: str('Pin id.'), confirm: { type: 'boolean', description: 'Must be true. Deletion cannot be undone.' } },
      required: ['pin_id', 'confirm']
    },
    run: ({ pin_id, confirm }) => {
      if (confirm !== true) throw new Error('delete_pin needs confirm: true')
      return api('DELETE', `/pins/${pin_id}`)
    }
  },
  {
    name: 'search_my_pins',
    description: "Search the connected account's own pins by keyword.",
    inputSchema: {
      type: 'object',
      properties: { query: str('Search terms.'), page_size: num('Results per page.'), bookmark: str('Pagination cursor.') },
      required: ['query']
    },
    run: a => api('GET', '/search/pins', { query: a })
  },
  {
    name: 'search_my_boards',
    description: "Search the connected account's own boards by keyword.",
    inputSchema: {
      type: 'object',
      properties: { query: str('Search terms.'), page_size: num('Results per page.'), bookmark: str('Pagination cursor.') },
      required: ['query']
    },
    run: a => api('GET', '/search/boards', { query: a })
  },
  {
    name: 'pin_analytics',
    description: 'Daily analytics for one pin. Defaults to the last 30 days.',
    inputSchema: {
      type: 'object',
      properties: {
        pin_id: str('Pin id.'),
        start_date: str('YYYY-MM-DD. Default 30 days ago.'),
        end_date: str('YYYY-MM-DD. Default today.'),
        metric_types: str(`Comma-separated. Default ${DEFAULT_METRICS}.`)
      },
      required: ['pin_id']
    },
    run: ({ pin_id, start_date, end_date, metric_types }) => api('GET', `/pins/${pin_id}/analytics`, {
      query: {
        start_date: start_date || daysAgo(30),
        end_date: end_date || today(),
        metric_types: metric_types || DEFAULT_METRICS
      }
    })
  },
  {
    name: 'account_analytics',
    description: 'Account-level analytics. Defaults to the last 30 days.',
    inputSchema: {
      type: 'object',
      properties: {
        start_date: str('YYYY-MM-DD. Default 30 days ago.'),
        end_date: str('YYYY-MM-DD. Default today.'),
        metric_types: str(`Comma-separated. Default ${DEFAULT_METRICS}.`)
      }
    },
    run: ({ start_date, end_date, metric_types } = {}) => api('GET', '/user_account/analytics', {
      query: {
        start_date: start_date || daysAgo(30),
        end_date: end_date || today(),
        metric_types: metric_types || DEFAULT_METRICS
      }
    })
  },
  {
    name: 'top_pins',
    description: 'Best performing pins on the account over a date range. Defaults to the last 30 days sorted by impressions.',
    inputSchema: {
      type: 'object',
      properties: {
        start_date: str('YYYY-MM-DD. Default 30 days ago.'),
        end_date: str('YYYY-MM-DD. Default today.'),
        sort_by: { type: 'string', enum: ['IMPRESSION', 'PIN_CLICK', 'OUTBOUND_CLICK', 'SAVE'], description: 'Default IMPRESSION.' },
        num_of_pins: num('How many pins to return, max 50. Default 10.')
      }
    },
    run: ({ start_date, end_date, sort_by, num_of_pins } = {}) => api('GET', '/user_account/analytics/top_pins', {
      query: {
        start_date: start_date || daysAgo(30),
        end_date: end_date || today(),
        sort_by: sort_by || 'IMPRESSION',
        num_of_pins: num_of_pins || 10,
        metric_types: DEFAULT_METRICS
      }
    })
  }
]

// --- MCP stdio plumbing -----------------------------------------------------

const send = msg => process.stdout.write(JSON.stringify(msg) + '\n')
const reply = (id, result) => { if (id !== undefined && id !== null) send({ jsonrpc: '2.0', id, result }) }

async function handle (msg) {
  const { id, method, params } = msg
  if (method === 'initialize') {
    return reply(id, {
      protocolVersion: params?.protocolVersion || '2025-06-18',
      capabilities: { tools: {} },
      serverInfo: { name: 'pinterest', version: '1.0.0' }
    })
  }
  if (method?.startsWith('notifications/')) return
  if (method === 'ping') return reply(id, {})
  if (method === 'tools/list') {
    return reply(id, { tools: TOOLS.map(({ name, description, inputSchema }) => ({ name, description, inputSchema })) })
  }
  if (method === 'tools/call') {
    const tool = TOOLS.find(t => t.name === params?.name)
    if (!tool) return reply(id, { content: [{ type: 'text', text: `Unknown tool: ${params?.name}` }], isError: true })
    try {
      const result = await tool.run(params.arguments || {})
      return reply(id, { content: [{ type: 'text', text: JSON.stringify(result, null, 2) }] })
    } catch (err) {
      return reply(id, { content: [{ type: 'text', text: String(err.message || err) }], isError: true })
    }
  }
  if (id !== undefined && id !== null) send({ jsonrpc: '2.0', id, error: { code: -32601, message: `Method not found: ${method}` } })
}

let buffer = ''
process.stdin.setEncoding('utf8')
process.stdin.on('data', chunk => {
  buffer += chunk
  let cut
  while ((cut = buffer.indexOf('\n')) >= 0) {
    const line = buffer.slice(0, cut).trim()
    buffer = buffer.slice(cut + 1)
    if (!line) continue
    let msg
    try { msg = JSON.parse(line) } catch { continue }
    handle(msg).catch(err => process.stderr.write(`pinterest-mcp: ${err.stack || err}\n`))
  }
})
// No exit handler on stdin end: Node exits by itself once stdin closes and any
// in-flight request has settled. Calling process.exit here would kill pending calls.
