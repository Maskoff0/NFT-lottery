import { McpServer } from "@modelcontextprotocol/sdk/server/mcp"
import { StdioServerTransport } from "@modelcontextprotocol/sdk/server/stdio"
import {
  readFileSafe,
  readMultipleFilesSafe,
  listDirectorySafe,
  getFileInfoSafe,
  searchCodeSafe,
} from "./tools/base.js"
import {
  ReadFileInputSchema,
  ReadMultipleFilesInputSchema,
  ListDirectoryInputSchema,
  SearchCodeInputSchema,
  GetFileInfoInputSchema,
  GetContractFunctionsInputSchema,
  GetFrontendSymbolsInputSchema,
  GetTypeDefinitionsInputSchema,
  TraceDataFlowInputSchema,
  GetDependenciesInputSchema,
  GetRealmConfigInputSchema,
  GetCodebaseOverviewInputSchema,
} from "./tools/schemas.js"
import { registerReadTools } from "./tools/readTools.js"
import { registerCodebaseTools } from "./tools/codebaseTools.js"
import { registerResources } from "./resources/index.js"
import { registerPrompts } from "./prompts/index.js"

async function main() {
  const server = new McpServer({
    name: "nft-gambling-codebase",
    version: "0.1.0",
    description:
      "Read-only MCP server for introspecting the NFT Gambling codebase (Gno contracts + React frontend)",
  })

  registerReadTools(server)
  registerCodebaseTools(server)
  registerResources(server)
  registerPrompts(server)

  const transport = new StdioServerTransport()
  await server.connect(transport)
}

main().catch((err: unknown) => {
  console.error("MCP server failed to start:", err)
  throw err
})
