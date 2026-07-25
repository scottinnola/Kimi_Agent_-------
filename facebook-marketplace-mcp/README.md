# facebook-marketplace-mcp

An [MCP](https://modelcontextprotocol.io) server that lets Claude search Facebook
Marketplace and fetch listing details.

> **Heads up:** Facebook does not offer a public Marketplace API. This server talks to
> the same unofficial GraphQL endpoint the facebook.com web client uses. It can break
> when Facebook rotates its persisted-query ids, and Facebook may rate-limit or
> login-wall anonymous requests. Use it for personal browsing of public listings and
> review Facebook's Terms of Service for your use case.

## Setup

```bash
cd facebook-marketplace-mcp
npm install
npm run build
```

Then register it with Claude Code (adjust the path to your clone):

```bash
claude mcp add facebook-marketplace -- node /path/to/facebook-marketplace-mcp/dist/index.js
```

## Tools

| Tool | What it does |
| --- | --- |
| `search_marketplace` | Search listings by query near a `city` or `latitude`/`longitude`, with price range, radius, recency, sort, and cursor pagination. |
| `get_listing` | Full details for one listing (description, photos, condition, seller) by id or item URL. |
| `list_known_cities` | City names the server can resolve to coordinates for you. |

## Configuration (optional environment variables)

| Variable | Purpose |
| --- | --- |
| `FB_COOKIE` | A logged-in facebook.com `Cookie` header value. Helps when anonymous requests hit a login wall or rate limit. |
| `FB_MARKETPLACE_SEARCH_DOC_ID` | Override the persisted-query id for search if Facebook rotates it. |
| `FB_MARKETPLACE_ITEM_DOC_ID` | Override the persisted-query id for listing details. |

Set them via `claude mcp add`'s `--env` flag, e.g.:

```bash
claude mcp add facebook-marketplace --env FB_COOKIE="..." -- node /path/to/facebook-marketplace-mcp/dist/index.js
```

## Development

```bash
npm run dev    # tsc --watch
npm start      # run the built server
```

The server speaks MCP over stdio; all logging goes to stderr.
