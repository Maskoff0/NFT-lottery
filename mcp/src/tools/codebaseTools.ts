import { McpServer } from "@modelcontextprotocol/sdk/server/mcp"
import * as fs from "node:fs"
import * as path from "node:path"
import {
  getRepoRoot,
  resolveSafePath,
  joinSegments,
} from "./base.js"
import {
  GetContractFunctionsInputSchema,
  GetFrontendSymbolsInputSchema,
  GetTypeDefinitionsInputSchema,
  TraceDataFlowInputSchema,
  GetDependenciesInputSchema,
  GetRealmConfigInputSchema,
  GetCodebaseOverviewInputSchema,
} from "./schemas.js"
import { gnoParser } from "../indexer/gnoParser.js"
import { tsParser } from "../indexer/tsParser.js"

function readTextFileSafe(userPath: string): string | null {
  try {
    const { absPath } = resolveSafePath(userPath)
    return fs.readFileSync(absPath, "utf-8")
  } catch {
    return null
  }
}

function getCodebaseOverview(): string {
  const root = getRepoRoot()
  const topEntries = fs.readdirSync(root, { withFileTypes: true })
  const dirs: string[] = []
  const files: string[] = []
  for (const entry of topEntries) {
    if (entry.name.startsWith(".") || entry.name === "node_modules") continue
    if (entry.isDirectory()) dirs.push(entry.name)
    else files.push(entry.name)
  }
  return JSON.stringify(
    {
      root,
      topLevelDirectories: dirs.sort(),
      topLevelFiles: files.sort(),
      techStack: {
        contracts: "Gno (Gno.land VM, Gnostr RPC, GRC721)",
        frontend: "React 18 + TypeScript + Vite + Tailwind CSS",
        state: "TanStack Query + Adena Wallet",
      },
      keyFiles: [
        "contracts/gnomod.toml",
        "contracts/nft.gno",
        "contracts/marketplace.gno",
        "contracts/mint.gno",
        "contracts/raffle.gno",
        "contracts/rarity.gno",
        "contracts/instantwin.gno",
        "contracts/render.gno",
        "contracts/state.gno",
        "contracts/competition.gno",
        "frontend/package.json",
        "frontend/src/lib/gnoClient.ts",
        "frontend/src/hooks/useCompetitionState.ts",
        "frontend/src/pages/MarketplacePage.tsx",
        "frontend/src/pages/ProfilePage.tsx",
        "frontend/src/pages/PoolsPage.tsx",
        "frontend/src/pages/RulesPage.tsx",
        "frontend/src/pages/WinnersPage.tsx",
        "frontend/src/types/index.ts",
        "plan.md",
        "README.md",
      ],
    },
    null,
    2,
  )
}

function getContractFunctions(file: string): string {
  const content = readTextFileSafe(file)
  if (content === null) {
    return JSON.stringify({ error: `File not found or unreadable: ${file}` }, null, 2)
  }
  const functions = gnoParser.extractFunctions(content)
  return JSON.stringify({ file, functions, count: functions.length }, null, 2)
}

function getFrontendSymbols(file?: string): string {
  const root = getRepoRoot()
  const results: Array<{ file: string; symbols: any[] }> = []

  const collect = (filePath: string) => {
    const content = readTextFileSafe(filePath)
    if (content === null) return
    const symbols = tsParser.extractSymbols(content)
    results.push({ file: filePath, symbols })
  }

  if (file) {
    collect(file)
  } else {
    const srcDir = path.join(root, "frontend/src")
    if (fs.existsSync(srcDir)) {
      function walk(dir: string): void {
        const entries = fs.readdirSync(dir, { withFileTypes: true })
        for (const entry of entries) {
          const full = path.join(dir, entry.name)
          if (entry.isDirectory()) {
            walk(full)
          } else if (entry.isFile() && (entry.name.endsWith(".ts") || entry.name.endsWith(".tsx"))) {
            const rel = path.relative(root, full)
            collect(joinSegments(rel.split(path.sep).join("/")))
          }
        }
      }
      walk(srcDir)
    }
  }

  return JSON.stringify({ files: results }, null, 2)
}

function getTypeDefinitions(typeName: string): string {
  const content = readTextFileSafe(joinSegments("frontend/src/types/index.ts"))
  if (content === null) {
    return JSON.stringify({ error: "types/index.ts not found" }, null, 2)
  }
  const def = tsParser.extractTypeDefinition(content, typeName)
  if (!def) {
    return JSON.stringify({ error: `Type not found: ${typeName}` }, null, 2)
  }
  return JSON.stringify({ typeName, definition: def, file: "frontend/src/types/index.ts" }, null, 2)
}

function traceDataFlow(functionName?: string, page?: string): string {
  const root = getRepoRoot()
  const steps: Array<{ step: number; file: string; description: string }> = []
  let step = 1

  if (functionName) {
    const contractsDir = path.join(root, "contracts")
    const gnoFiles = fs.readdirSync(contractsDir).filter((f) => f.endsWith(".gno"))
    let contractFile = ""
    for (const f of gnoFiles) {
      const full = path.join(contractsDir, f)
      const c = fs.readFileSync(full, "utf-8")
      if (c.includes(`func ${functionName}`) || c.includes(`func ${functionName}(`)) {
        contractFile = f
        break
      }
    }
    if (contractFile) {
      steps.push({
        step: step++,
        file: `contracts/${contractFile}`,
        description: `Contract function \`${functionName}\` defined here`,
      })
    }

    const clientFile = joinSegments("frontend/src/lib/gnoClient.ts")
    const clientContent = readTextFileSafe(clientFile)
    if (clientContent && clientContent.includes(functionName)) {
      steps.push({
        step: step++,
        file: clientFile,
        description: `gnoClient method \`${functionName}\` calls the contract via abci_query / callContract`,
      })
    }

    const hookFile = joinSegments("frontend/src/hooks/useCompetitionState.ts")
    const hookContent = readTextFileSafe(hookFile)
    if (hookContent && hookContent.includes(functionName)) {
      steps.push({
        step: step++,
        file: hookFile,
        description: `React Query hook wraps \`${functionName}\` as a mutation`,
      })
    }

    const pagesDir = path.join(root, "frontend/src/pages")
    if (fs.existsSync(pagesDir)) {
      for (const f of fs.readdirSync(pagesDir)) {
        if (!f.endsWith(".tsx")) continue
        const full = path.join(pagesDir, f)
        const c = fs.readFileSync(full, "utf-8")
        if (c.includes(functionName)) {
          steps.push({
            step: step++,
            file: `frontend/src/pages/${f}`,
            description: `Page \`${f}\` invokes \`${functionName}\` via hook mutation`,
          })
        }
      }
    }
  }

  if (page) {
    const pageFile = joinSegments(`frontend/src/pages/${page}.tsx`)
    const pageContent = readTextFileSafe(pageFile)
    if (pageContent) {
      steps.push({
        step: step++,
        file: pageFile,
        description: `Page \`${page}\` is the UI entry point`,
      })
    }
  }

  if (steps.length === 0) {
    return JSON.stringify({ error: "No matches found for the given function or page" }, null, 2)
  }

  return JSON.stringify({ trace: steps }, null, 2)
}

function getDependencies(scope?: string): string {
  const root = getRepoRoot()
  const result: any = {}

  if (!scope || scope === "frontend") {
    const pkg = path.join(root, "frontend/package.json")
    try {
      const data = JSON.parse(fs.readFileSync(pkg, "utf-8"))
      result.frontend = {
        dependencies: data.dependencies || {},
        devDependencies: data.devDependencies || {},
      }
    } catch {
      result.frontend = { error: "package.json not found" }
    }
  }

  if (!scope || scope === "contracts") {
    const mod = path.join(root, "contracts/gnomod.toml")
    try {
      const data = fs.readFileSync(mod, "utf-8")
      result.contracts = { gnomodToml: data.trim() }
    } catch {
      result.contracts = { error: "gnomod.toml not found" }
    }
  }

  return JSON.stringify(result, null, 2)
}

function getRealmConfig(): string {
  const root = getRepoRoot()
  const result: any = {}

  try {
    result.gnomodToml = fs.readFileSync(path.join(root, "contracts/gnomod.toml"), "utf-8").trim()
  } catch {
    result.gnomodToml = null
  }

  try {
    result.gnoworkToml = fs.readFileSync(path.join(root, "contracts/gnowork.toml"), "utf-8").trim()
  } catch {
    result.gnoworkToml = null
  }

  try {
    result.frontendEnv = fs.readFileSync(path.join(root, "frontend/.env.example"), "utf-8").trim()
  } catch {
    result.frontendEnv = null
  }

  try {
    const env = fs.readFileSync(path.join(root, "frontend/.env"), "utf-8")
    result.frontendEnvActual = env
      .split("\n")
      .map((line) => {
        if (/^(VITE_RPC_URL|VITE_REALM_PATH)=/.test(line)) {
          const [key] = line.split("=", 1)
          return `${key}=***REDACTED***`
        }
        return line
      })
      .join("\n")
  } catch {
    result.frontendEnvActual = null
  }

  return JSON.stringify(result, null, 2)
}

export function registerCodebaseTools(server: McpServer): void {
  server.tool(
    "get_codebase_overview",
    "Get a high-level overview of the repository structure and tech stack.",
    GetCodebaseOverviewInputSchema.shape,
    async () => {
      return {
        content: [{ type: "text", text: getCodebaseOverview() }],
      }
    },
  )

  server.tool(
    "get_contract_functions",
    "List all exported/public functions in a Gno contract file.",
    GetContractFunctionsInputSchema.shape,
    async ({ file }) => {
      return {
        content: [{ type: "text", text: getContractFunctions(file) }],
      }
    },
  )

  server.tool(
    "get_frontend_symbols",
    "List React components, hooks, pages, and their exports from TypeScript files.",
    GetFrontendSymbolsInputSchema.shape,
    async ({ file }) => {
      return {
        content: [{ type: "text", text: getFrontendSymbols(file) }],
      }
    },
  )

  server.tool(
    "get_type_definitions",
    "Show a TypeScript interface or type definition by name.",
    GetTypeDefinitionsInputSchema.shape,
    async ({ typeName }) => {
      return {
        content: [{ type: "text", text: getTypeDefinitions(typeName) }],
      }
    },
  )

  server.tool(
    "trace_data_flow",
    "Trace how a contract function flows through gnoClient, hooks, and UI pages.",
    TraceDataFlowInputSchema.shape,
    async ({ functionName, page }) => {
      return {
        content: [{ type: "text", text: traceDataFlow(functionName, page) }],
      }
    },
  )

  server.tool(
    "get_dependencies",
    "List npm dependencies (frontend) or Gno module config (contracts).",
    GetDependenciesInputSchema.shape,
    async ({ scope }) => {
      return {
        content: [{ type: "text", text: getDependencies(scope) }],
      }
    },
  )

  server.tool(
    "get_realm_config",
    "Get realm configuration: gnomod.toml, gnowork.toml, and frontend env vars.",
    GetRealmConfigInputSchema.shape,
    async () => {
      return {
        content: [{ type: "text", text: getRealmConfig() }],
      }
    },
  )
}
