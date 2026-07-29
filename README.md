# Pinterest MCP

Connects Claude to the Pinterest REST API v5. One file, no dependencies, Node 18+.

## Setup

### 1. Create a Pinterest app

Go to https://developers.pinterest.com/apps/ and create an app.

- Under **Redirect URIs**, add `https://localhost/oauth/pinterest`. It never has to load, it just has to match.
- Request these scopes: `boards:read`, `boards:write`, `pins:read`, `pins:write`, `user_accounts:read`.
- Copy the **App ID** and **App secret**.

New apps start in trial access, which works against your own account. That is all this server needs.

### 2. Put the app details in `.env`

Create `.env` next to `server.mjs`:

```
PINTEREST_APP_ID=1234567
PINTEREST_APP_SECRET=your_app_secret
PINTEREST_REDIRECT_URI=https://localhost/oauth/pinterest
```

### 3. Get a token

```bash
node auth.mjs
```

It prints a URL. Open it, approve access, and you land on a page that fails to load. Copy that whole address out of the address bar and run:

```bash
node auth.mjs "https://localhost/oauth/pinterest?code=..."
```

Tokens get written back to `.env`. The access token lasts about 30 days and the server refreshes it automatically, so this is a one-time step until the refresh token expires in about a year.

### 4. Register the server

Already registered in `~/.claude.json` as `pinterest`. To add it elsewhere:

```bash
claude mcp add pinterest -- node C:\Users\laper\Workflows\pinterest-mcp\server.mjs
```

Restart Claude Code and ask it to run `pinterest_whoami`.

## Tools

| Tool | What it does |
| --- | --- |
| `pinterest_whoami` | Confirm which account is connected |
| `list_boards` | List boards |
| `create_board` | Create a board |
| `list_board_sections` | List sections on a board |
| `list_board_pins` | List pins on a board |
| `get_pin` | Fetch one pin |
| `create_pin` | Create a pin from a URL, local file, or base64 |
| `update_pin` | Edit title, description, link, alt text, or move it |
| `delete_pin` | Delete a pin, needs `confirm: true` |
| `search_my_pins` | Keyword search across your own pins |
| `search_my_boards` | Keyword search across your own boards |
| `pin_analytics` | Per-pin metrics, last 30 days by default |
| `account_analytics` | Account-wide metrics, last 30 days by default |
| `top_pins` | Best performing pins over a date range |

Board deletion is deliberately left out, since it takes every pin on the board with it. Do that in the Pinterest UI.

## Notes

- `create_pin` takes `image_url` (already hosted), `image_path` (a local .jpg/.png/.webp) or `image_base64`. For TidyNest, `publish-pins.ps1` uploads to Cloudinary first, so pass those `res.cloudinary.com` URLs as `image_url`.
- Search covers your own pins and boards. Pinterest does not expose sitewide search on this API tier.
- Analytics lag by a day or so, so today's numbers will read low.
- `.env` holds live credentials and is gitignored. Keep it that way.
