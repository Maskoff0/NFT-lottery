# MCP Server Implementation Plan — NFT Gambling Codebase Introspection

## Goal

Build a read-only Model Context Protocol (MCP) server under `E:\NFTgambling\mcp\` that exposes the full `E:\NFTgambling` codebase to an MCP client (Claude Desktop, Cursor, VS Code). The server lets an LLM assistant answer detailed questions about Gno smart contracts, React frontend, types, hooks, pages, and configuration — citing exact files and line numbers.

## Scope

**In scope:** all files under `E:\NFTgambling` (contracts `*.gno`, frontend `*.ts`/`*.tsx`/`*.json`/`*.css`, config, docs).  
**Out of scope:** writing/modifying code, executing contracts, connecting to live Gno RPC or Adena wallet, network access beyond stdio. All handlers are read-only.

## Architecture

```
MCP Client (stdio, JSON-RPC 2.0)
    │
    ▼
MCP Server (Node.js + TypeScript, @modelcontextprotocol/sdk)
    ├─ tools/        (executable introspection actions)
    ├─ resources/    (read-only data URIs: file://, codebase://)
    ├─ prompts/      (templated queries)
    └─ indexer/      (lightweight .gno and TS symbol extraction)
    │
    ▼ (read-only filesystem)
Codebase: E:\NFTgambling
    ├─ contracts/    (Gno VM contracts)
    ├─ frontend/     (React + TS + Vite + Tailwind)
    └─ plan.md, README.md, gnomod.toml, package.json, …
```

- **Transport:** stdio
- **Language:** TypeScript
- **SDK:** `@modelcontextprotocol/sdk`
- **Runtime:** Node.js 18+ (Node 22 installer present in `E:\`)

## Files to Create

```
mcp/
├── package.json
├── tsconfig.json
├── .mcpignore
├── mcp.config.json
├── README.md
└── src/
    ├── index.ts            # entry point, stdio transport
    ├── server.ts           # MCP server instance + capability declaration
    ├── tools/
    │   ├── base.ts         # repo root resolution, path safety helpers
    │   ├── readFile.ts
    │   ├── readMultipleFiles.ts
    │   ├── listDirectory.ts
    │   ├── searchCode.ts
    │   ├── getFileInfo.ts
    │   ├── getCodebaseOverview.ts
    │   ├── getContractFunctions.ts
    │   ├── getFrontendSymbols.ts
    │   ├── getTypeDefinitions.ts
    │   ├── traceDataFlow.ts
    │   ├── getDependencies.ts
    │   └── getRealmConfig.ts
    ├── resources/
    │   ├── index.ts
    │   └── fileResource.ts
    ├── prompts/
    │   └── index.ts
    └── indexer/
        ├── gnoParser.ts
        └── tsParser.ts
```

## Implementation Order

1. **Setup** — `package.json`, `tsconfig.json`, install deps (`@modelcontextprotocol/sdk`, `typescript`, `tsx`, `@types/node`)
2. **Core** — `src/index.ts`, `src/server.ts`, `src/tools/base.ts` (repo root, path safety)
3. **Read tools** — `readFile`, `readMultipleFiles`, `listDirectory`, `getFileInfo`, `searchCode`
4. **Codebase tools** — `getCodebaseOverview`, `getContractFunctions`, `getFrontendSymbols`, `getTypeDefinitions`, `traceDataFlow`, `getDependencies`, `getRealmConfig`
5. **Resources** — `src/resources/index.ts`, `fileResource.ts`
6. **Prompts** — `src/prompts/index.ts` (4–5 templates)
7. **Indexers** — `gnoParser.ts`, `tsParser.ts`
8. **Config/docs** — `.mcpignore`, `mcp.config.json`, `README.md`
9. **Build & smoke test** — compile, run, connect Claude Desktop, verify `tools/list` and a sample call

## Tool Specifications

| Tool | Input | Output |
|------|-------|--------|
| `read_file` | `path` | `content`, `size`, `lineCount` |
| `read_multiple_files` | `paths[]` | `{path, content, error?}[]` |
| `list_directory` | `path`, `recursive?`, `maxDepth?` | `{name, type, path}[]` |
| `search_code` | `pattern`, `include?`, `path?` | `{file, line, lineNumber, match}[]` |
| `get_file_info` | `path` | `size`, `lines`, `mtime`, `extension`, `isBinary` |
| `get_codebase_overview` | none | project tree, tech stack, key files |
| `get_contract_functions` | `file` | `{name, visibility, params, returns?}[]` |
| `get_frontend_symbols` | `file?` | `{name, kind, file, line}[]` |
| `get_type_definitions` | `typeName` | `definition`, `file` |
| `trace_data_flow` | `functionName` or `page` | chain of files/links with line numbers |
| `get_dependencies` | `scope?` | dependency list |
| `get_realm_config` | none | realm path, gno version, RPC URL, env vars |

## Security

- Read-only: no write/delete/shell tools.
- Path safety: resolve all paths against repo root; reject `..` traversal and absolute paths outside root.
- Secrets: block `.env`, `.env.local`, and files matching `*secret*`/`*credential*` from `read_file`.
- No blockchain/RPC/wallet access.

## Acceptance Criteria

- `npm run build` compiles without errors.
- Server starts over stdio and advertises tools + resources.
- `get_codebase_overview` returns the `contracts/` and `frontend/` tree.
- `read_file` returns exact contents of `contracts/marketplace.gno`.
- `search_code` finds "BuyToken" across the codebase with file:line references.
- Claude Desktop (or Cursor) can connect and invoke at least two tools successfully.

## Timeline

Estimated 4–8 hours for one developer familiar with TypeScript and MCP.
