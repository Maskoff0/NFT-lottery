import * as fs from "node:fs"
import * as path from "node:path"
import * as child_process from "node:child_process"
import { dirname, resolve, sep } from "node:path"

const ENV_ROOT = "MCP_REPO_ROOT"
const DEFAULT_ROOT = "E:/NFTgambling"

function normalize(p: string): string {
  return p.split(sep).join("/")
}

export function getRepoRoot(): string {
  const env = process.env[ENV_ROOT]
  const root = env || DEFAULT_ROOT
  return normalize(resolve(root))
}

export function getSep(): string {
  return sep
}

export function resolveSafePath(userPath: string): { absPath: string; relPath: string } {
  const root = getRepoRoot()
  const raw = normalize(resolve(root, userPath))
  if (raw !== root && !raw.startsWith(root + "/")) {
    throw new Error(`Path escapes repository root: ${userPath}`)
  }
  const relPath = raw === root ? "" : raw.slice(root.length + 1)
  return { absPath: raw, relPath }
}

export function isPathInsideRoot(absPath: string): boolean {
  const root = getRepoRoot()
  return absPath === root || absPath.startsWith(root + "/")
}

export function dirnameOf(p: string): string {
  return dirname(p)
}

export function joinSegments(...parts: string[]): string {
  return parts.join("/")
}

// --- File extensions ---

const TEXT_EXTENSIONS = new Set([
  ".ts",
  ".tsx",
  ".js",
  ".jsx",
  ".json",
  ".gno",
  ".toml",
  ".env",
  ".example",
  ".md",
  ".txt",
  ".css",
  ".html",
  ".svg",
  ".yaml",
  ".yml",
  ".xml",
  ".gitignore",
])

const SECRET_PATTERNS = [".env.local", ".env.production", "secret", "credential", ".key", ".pem"]

function isSecretFile(filePath: string): boolean {
  const lower = filePath.toLowerCase()
  return SECRET_PATTERNS.some((p) => lower.includes(p))
}

function isTextFile(filePath: string): boolean {
  const ext = path.extname(filePath).toLowerCase()
  return TEXT_EXTENSIONS.has(ext) || ext === ""
}

// --- Read file ---

export function readFileSafe(userPath: string): {
  content: string | null
  size: number
  lineCount: number
  isBinary: boolean
} {
  const { absPath, relPath } = resolveSafePath(userPath)

  if (!fs.existsSync(absPath)) {
    throw new Error(`File not found: ${relPath || userPath}`)
  }

  const stat = fs.statSync(absPath)
  if (!stat.isFile()) {
    throw new Error(`Path is not a file: ${relPath || userPath}`)
  }

  if (isSecretFile(absPath)) {
    return { content: null, size: stat.size, lineCount: 0, isBinary: false }
  }

  if (!isTextFile(absPath)) {
    return { content: null, size: stat.size, lineCount: 0, isBinary: true }
  }

  const content = fs.readFileSync(absPath, "utf-8")
  const lineCount = content.split("\n").length

  return { content, size: stat.size, lineCount, isBinary: false }
}

// --- Read multiple files ---

export function readMultipleFilesSafe(userPaths: string[]): Array<{
  path: string
  content: string | null
  error: string | null
  size: number | null
  lineCount: number | null
  isBinary: boolean | null
}> {
  return userPaths.map((p) => {
    try {
      const result = readFileSafe(p)
      return {
        path: p,
        content: result.content,
        error: null,
        size: result.size,
        lineCount: result.lineCount,
        isBinary: result.isBinary,
      }
    } catch (err: unknown) {
      return {
        path: p,
        content: null,
        error: err instanceof Error ? err.message : String(err),
        size: null,
        lineCount: null,
        isBinary: null,
      }
    }
  })
}

// --- List directory ---

export function listDirectorySafe(
  userPath: string,
  options: { recursive?: boolean; maxDepth?: number } = {},
): Array<{ name: string; type: "file" | "directory"; path: string }> {
  const { absPath, relPath } = resolveSafePath(userPath)

  if (!fs.existsSync(absPath)) {
    throw new Error(`Directory not found: ${relPath || userPath}`)
  }

  const stat = fs.statSync(absPath)
  if (!stat.isDirectory()) {
    throw new Error(`Path is not a directory: ${relPath || userPath}`)
  }

  const { recursive = false, maxDepth } = options
  const results: Array<{ name: string; type: "file" | "directory"; path: string }> = []

  function walk(dir: string, depth: number): void {
    if (maxDepth !== undefined && depth > maxDepth) return
    const entries = fs.readdirSync(dir, { withFileTypes: true })
    for (const entry of entries) {
      const fullPath = path.join(dir, entry.name)
      const rel = path.relative(getRepoRoot(), fullPath)
      results.push({
        name: entry.name,
        type: entry.isDirectory() ? "directory" : "file",
        path: joinSegments(rel.split(path.sep).join("/")),
      })
      if (recursive && entry.isDirectory()) {
        walk(fullPath, depth + 1)
      }
    }
  }

  walk(absPath, 0)
  return results
}

// --- Get file info ---

export function getFileInfoSafe(userPath: string): {
  path: string
  size: number
  lines: number
  mtime: string
  extension: string
  isBinary: boolean
} {
  const { absPath, relPath } = resolveSafePath(userPath)

  if (!fs.existsSync(absPath)) {
    throw new Error(`File not found: ${relPath || userPath}`)
  }

  const stat = fs.statSync(absPath)
  const ext = path.extname(absPath).toLowerCase()
  const isBinary = !isTextFile(absPath)

  let lines = 0
  if (!isBinary) {
    try {
      const content = fs.readFileSync(absPath, "utf-8")
      lines = content.split("\n").length
    } catch {
      lines = 0
    }
  }

  return {
    path: relPath || userPath,
    size: stat.size,
    lines,
    mtime: stat.mtime.toISOString(),
    extension: ext,
    isBinary,
  }
}

export function isPathBlocked(userPath: string): boolean {
  return isSecretFile(userPath)
}

// --- Search code ---

function ripgrepAvailable(): boolean {
  try {
    child_process.execSync("rg --version", { stdio: "ignore" })
    return true
  } catch {
    return false
  }
}

function runRipgrep(
  pattern: string,
  options: { include?: string; path?: string },
): Array<{ file: string; line: string; lineNumber: number; match: string }> {
  const root = process.env.MCP_REPO_ROOT || "E:/NFTgambling"
  const searchDir = options.path ? resolve(root, options.path) : root
  const args: string[] = ["--no-heading", "--line-number", "--color", "never", pattern]
  if (options.include) args.push("-g", options.include)
  args.push(searchDir)

  let output: string
  try {
    output = child_process
      .execSync(`rg ${args.map((a) => `"${a}"`).join(" ")}`, {
        cwd: root,
        encoding: "utf-8",
        maxBuffer: 10 * 1024 * 1024,
      })
      .toString()
  } catch (err: unknown) {
    if (err instanceof Error && (err as any).stdout) {
      output = (err as any).stdout as string
    } else {
      return []
    }
  }

  const results: Array<{ file: string; line: string; lineNumber: number; match: string }> = []
  for (const line of output.split("\n")) {
    if (!line.trim()) continue
    const firstColon = line.indexOf(":")
    const secondColon = line.indexOf(":", firstColon + 1)
    if (firstColon === -1 || secondColon === -1) continue
    const file = line.slice(0, firstColon)
    const lineNumberStr = line.slice(firstColon + 1, secondColon)
    const match = line.slice(secondColon + 1)
    const lineNumber = Number.parseInt(lineNumberStr, 10)
    results.push({ file, line: match, lineNumber, match })
  }
  return results
}

function fallbackSearch(
  pattern: string,
  options: { include?: string; path?: string },
): Array<{ file: string; line: string; lineNumber: number; match: string }> {
  const root = process.env.MCP_REPO_ROOT || "E:/NFTgambling"
  const searchDir = options.path ? resolve(root, options.path) : root
  const regex = new RegExp(pattern)
  const results: Array<{ file: string; line: string; lineNumber: number; match: string }> = []

  function walk(dir: string): void {
    const entries = fs.readdirSync(dir, { withFileTypes: true })
    for (const entry of entries) {
      const full = path.join(dir, entry.name)
      if (entry.isDirectory()) {
        walk(full)
      } else if (entry.isFile()) {
        if (options.include) {
          const glob = new RegExp(options.include.replace(/\*/g, ".*").replace(/\?/g, "."))
          if (!glob.test(entry.name)) continue
        }
        try {
          const content = fs.readFileSync(full, "utf-8")
          const lines = content.split("\n")
          for (let i = 0; i < lines.length; i++) {
            if (regex.test(lines[i])) {
              results.push({ file: full, line: lines[i], lineNumber: i + 1, match: lines[i] })
            }
          }
        } catch {
          // skip unreadable files
        }
      }
    }
  }

  walk(searchDir)
  return results
}

export function searchCodeSafe(
  pattern: string,
  options: { include?: string; path?: string } = {},
): Array<{ file: string; line: string; lineNumber: number; match: string }> {
  if (ripgrepAvailable()) {
    return runRipgrep(pattern, options)
  }
  return fallbackSearch(pattern, options)
}

export {
  ReadFileInputSchema,
  ReadMultipleFilesInputSchema,
  ListDirectoryInputSchema,
  SearchCodeInputSchema,
  GetFileInfoInputSchema,
} from "./schemas.js"
