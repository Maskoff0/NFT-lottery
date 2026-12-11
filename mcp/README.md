# NFT Gambling MCP Server

A read-only Model Context Protocol (MCP) server that exposes the `E:\NFTgambling` codebase to MCP clients (Claude Desktop, Cursor, VS Code, etc.).

## What it does

Lets an LLM assistant introspect the codebase — Gno smart contracts, React frontend, types, hooks, pages, and configuration — with exact file:line references. All handlers are read-only.

## Install

```bash
cd E:\NFTgambling\mcp
npm install
npm run build
```

## Connect an MCP client

### Claude Desktop

Add to `claude_desktop_config.json`:

```json
{
  "mcpServers": {
    "nft-gambling-codebase": {
      "command": "npx",
      "args": ["tsx", "E:/NFTgambling/mcp/src/index.ts"],
      "env": {
        "MCP_REPO_ROOT": "E:/NFTgambling"
      }
    }
  }
}
```

### Cursor / VS Code

Use `.vscode/mcp.json` or Cursor settings with the same `command`/`args`.

## Available tools

| Tool | Description |
|------|-------------|
| `read_file` | Read full contents of a single file |
| `read_multiple_files` | Batch-read several files |
| `list_directory` | List directory entries (optionally recursive) |
| `get_file_info` | File metadata (size, lines, mtime, extension) |
| `search_code` | Ripgrep-style search across the codebase |
| `get_codebase_overview` | High-level project structure and tech stack |
| `get_contract_functions` | List functions in a `.gno` contract |
| `get_frontend_symbols` | List React components, hooks, pages, exports |
| `get_type_definitions` | Show a TypeScript type/interface definition |
| `trace_data_flow` | Trace a contract function → gnoClient → hook → UI page |
| `get_dependencies` | List npm deps (frontend) or Gno module config |
| `get_realm_config` | gnomod.toml, gnowork.toml, frontend env vars |

## Available resources

| URI | Description |
|-----|-------------|
| `file://{path}` | Raw file contents |
| `directory://{path}` | JSON directory listing |
| `codebase://overview` | Project overview JSON |

## Available prompts

| Prompt | Description |
|--------|-------------|
| `explain_contract` | Explain a contract function in detail |
| `trace_listing_flow` | Trace List/Buy/Cancel flow end-to-end |
| `find_usage` | Find all usages of a symbol |
| `review_file` | Review a file for bugs/issues |
| `onboard_developer` | Codebase tour for new developers |

## Security

- Read-only: no write, delete, or shell access.
- Path safety: all paths resolved against `E:\NFTgambling`; traversal outside root is rejected.
- Secrets: `.env`, `.env.local`, `*secret*`, `*credential*` files are redacted/blocked.
- No blockchain RPC or wallet access — source code inspection only.

## Scripts

- `npm run dev` — run via tsx (development)
- `npm run build` — compile TypeScript to `dist/`
- `npm start` — run compiled `dist/index.js`
