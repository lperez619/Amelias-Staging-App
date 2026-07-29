# Pinterest app registration, field by field

What to put in each field on https://developers.pinterest.com/apps/

## Company website or App link

Needs a real public URL with a proper domain. `localhost` is rejected because it has no TLD.

Use the Pinterest profile itself, since there is no separate website:

```
https://www.pinterest.com/AmeliaCruzx0/
```

## Link to Privacy policy

Needs a public URL serving the text in `privacy-policy.md` from this folder. See hosting options at the bottom.

## Developer purpose

Select **MCP or AI connector**. That is what this is. The single user scale is
covered in the app purpose text below.

## App purpose

```
Amelia Finds is a Model Context Protocol (MCP) server that connects Claude, an
AI assistant, to my own Pinterest business account, @AmeliaCruzx0. It creates
pins on my own boards from images I make myself, updates pin titles,
descriptions and destination links, and reads my own pin and account analytics
so I can see which topics perform well. It runs locally on my own computer and
is used by one person on one account. It does not sign in other Pinterest
users, does not collect data from anyone else, and does not show Pinterest
content to third parties.
```

## Redirect URI

This is NOT on the creation form. After the app is created, open the app, go to
the **Configure** tab, scroll to **Redirect URIs**, and add:

```
https://localhost/oauth/pinterest
```

Pinterest allows localhost for testing but requires `https`, not `http`. The value
must match `PINTEREST_REDIRECT_URI` in `.env` character for character.

## Scopes

Request these on the Configure tab:

```
boards:read, boards:write, pins:read, pins:write, user_accounts:read
```

## Hosting the privacy policy

Any of these produce a public URL Pinterest will accept:

- **GitHub Pages**: push `privacy-policy.md` to a public repo, turn on Pages in
  repo settings, use the resulting `github.io` URL.
- **Google Docs**: paste the text into a doc, File > Share > Publish to web,
  use the published link.
- **Existing site**: if there is already a domain, put it at `/privacy`.
