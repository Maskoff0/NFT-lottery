import { z } from "zod"

export const ReadFileInputSchema = z.object({
  path: z.string().describe("File path relative to the repository root"),
})

export const ReadMultipleFilesInputSchema = z.object({
  paths: z.array(z.string()).describe("File paths relative to the repository root"),
})

export const ListDirectoryInputSchema = z.object({
  path: z.string().describe("Directory path relative to the repository root"),
  recursive: z.boolean().optional().describe("List subdirectories recursively (default false)"),
  maxDepth: z.number().optional().describe("Maximum recursion depth (default unlimited)"),
})

export const SearchCodeInputSchema = z.object({
  pattern: z.string().describe("Regular expression pattern to search for"),
  include: z.string().optional().describe("Glob pattern to filter files (e.g. *.ts, *.gno)"),
  path: z.string().optional().describe("Directory to search within (default: repository root)"),
})

export const GetFileInfoInputSchema = z.object({
  path: z.string().describe("File path relative to the repository root"),
})

export const GetContractFunctionsInputSchema = z.object({
  file: z.string().describe("Path to a .gno contract file relative to the repository root"),
})

export const GetFrontendSymbolsInputSchema = z.object({
  file: z.string().optional().describe("Optional path to a .ts/.tsx file relative to the repository root"),
})

export const GetTypeDefinitionsInputSchema = z.object({
  typeName: z.string().describe("Name of a TypeScript interface or type (e.g. Listing, Token)"),
})

export const TraceDataFlowInputSchema = z.object({
  functionName: z
    .string()
    .optional()
    .describe("Contract function name to trace (e.g. BuyToken, ListToken)"),
  page: z.string().optional().describe("Frontend page to trace from (e.g. MarketplacePage)"),
})

export const GetDependenciesInputSchema = z.object({
  scope: z.enum(["frontend", "contracts"]).optional().describe("Which scope to list dependencies for"),
})

export const GetRealmConfigInputSchema = z.object({})

export const GetCodebaseOverviewInputSchema = z.object({})
