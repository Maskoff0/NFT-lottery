import { McpServer } from "@modelcontextprotocol/sdk/server/mcp"
import * as fs from "node:fs"
import * as path from "node:path"
import { getRepoRoot, resolveSafePath, joinSegments } from "../tools/base.js"
import { z } from "zod"

const SECRET_PATTERNS = [".env.local", ".env.production", "secret", "credential", ".key", ".pem"]

function isSecret(filePath: string): boolean {
  const lower = filePath.toLowerCase()
  return SECRET_PATTERNS.some((p) => lower.includes(p))
}

export function registerResources(server: McpServer): void {
  // file://{path} — raw file contents
  server.resource(
    "file",
    "file://{path}",
    async (uri: URL) => {
      const rawPath = uri.pathname
      const { absPath, relPath } = resolveSafePath(rawPath)
      if (!fs.existsSync(absPath) || !fs.statSync(absPath).isFile()) {
        throw new Error(`File not found: ${relPath || rawPath}`)
      }
      if (isSecret(absPath)) {
        return {
          contents: [
            {
              uri: `file://${rawPath}`,
              mimeType: "text/plain",
              text: "FILE REDACTED: contains secrets or credentials",
            },
          ],
        }
      }
      const content = fs.readFileSync(absPath, "utf-8")
      const ext = path.extname(absPath).toLowerCase()
      let mimeType = "text/plain"
      if (ext === ".ts" || ext === ".tsx") mimeType = "text/typescript"
      else if (ext === ".js") mimeType = "text/javascript"
      else if (ext === ".json") mimeType = "application/json"
      else if (ext === ".gno") mimeType = "text/x-gno"
      else if (ext === ".toml") mimeType = "text/toml"
      else if (ext === ".md") mimeType = "text/markdown"
      else if (ext === ".css") mimeType = "text/css"
      else if (ext === ".html") mimeType = "text/html"
      else if (ext === ".svg") mimeType = "image/svg+xml"

      return {
        contents: [{ uri: `file://${rawPath}`, mimeType, text: content }],
      }
    },
  )

  // directory://{path} — JSON directory listing
  server.resource(
    "directory",
    "directory://{path}",
    async (uri: URL) => {
      const rawPath = uri.pathname
      const { absPath, relPath } = resolveSafePath(rawPath)
      if (!fs.existsSync(absPath) || !fs.statSync(absPath).isDirectory()) {
        throw new Error(`Directory not found: ${relPath || rawPath}`)
      }
      const entries = fs.readdirSync(absPath, { withFileTypes: true })
      const listing = entries.map((e) => ({
        name: e.name,
        type: e.isDirectory() ? "directory" : "file",
        path: joinSegments(`${relPath ? relPath + "/" : ""}${e.name}`),
      }))
      return {
        contents: [
          {
            uri: `directory://${rawPath}`,
            mimeType: "application/json",
            text: JSON.stringify({ path: rawPath, entries: listing }, null, 2),
          },
        ],
      }
    },
  )

  // codebase://overview — generated project overview
  server.resource(
    "codebase",
    "codebase://overview",
    async () => {
      const root = getRepoRoot()
      const topEntries = fs.readdirSync(root, { withFileTypes: true })
      const dirs: string[] = []
      const files: string[] = []
      for (const entry of topEntries) {
        if (entry.name.startsWith(".") || entry.name === "node_modules") continue
        if (entry.isDirectory()) dirs.push(entry.name)
        else files.push(entry.name)
      }
      const overview = {
        root,
        topLevelDirectories: dirs.sort(),
        topLevelFiles: files.sort(),
        techStack: {
          contracts: "Gno (Gno.land VM, Gnostr RPC, GRC721)",
          frontend: "React 18 + TypeScript + Vite + Tailwind CSS",
          state: "TanStack Query + Adena Wallet",
        },
      }
      return {
        contents: [
          {
            uri: "codebase://overview",
            mimeType: "application/json",
            text: JSON.stringify(overview, null, 2),
          },
        ],
      }
    },
  )
}
