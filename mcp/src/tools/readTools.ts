import { McpServer } from "@modelcontextprotocol/sdk/server/mcp"
import {
  readFileSafe,
  readMultipleFilesSafe,
  listDirectorySafe,
  getFileInfoSafe,
  searchCodeSafe,
} from "./base.js"
import {
  ReadFileInputSchema,
  ReadMultipleFilesInputSchema,
  ListDirectoryInputSchema,
  SearchCodeInputSchema,
  GetFileInfoInputSchema,
} from "./schemas.js"

export function registerReadTools(server: McpServer): void {
  server.tool(
    "read_file",
    "Read the full contents of a single file from the repository.",
    ReadFileInputSchema.shape,
    async ({ path }) => {
      const result = readFileSafe(path)
      return {
        content: [
          {
            type: "text",
            text: JSON.stringify(
              {
                path,
                content: result.content,
                size: result.size,
                lineCount: result.lineCount,
                isBinary: result.isBinary,
                blocked: result.content === null && result.size > 0,
              },
              null,
              2,
            ),
          },
        ],
      }
    },
  )

  server.tool(
    "read_multiple_files",
    "Read the contents of multiple files in a single call.",
    ReadMultipleFilesInputSchema.shape,
    async ({ paths }) => {
      const results = readMultipleFilesSafe(paths)
      return {
        content: [
          {
            type: "text",
            text: JSON.stringify({ results }, null, 2),
          },
        ],
      }
    },
  )

  server.tool(
    "list_directory",
    "List the entries of a directory, optionally recursively.",
    ListDirectoryInputSchema.shape,
    async ({ path, recursive, maxDepth }) => {
      const entries = listDirectorySafe(path, { recursive, maxDepth })
      return {
        content: [
          {
            type: "text",
            text: JSON.stringify({ path, entries, count: entries.length }, null, 2),
          },
        ],
      }
    },
  )

  server.tool(
    "get_file_info",
    "Get metadata for a file (size, lines, mtime, extension, isBinary).",
    GetFileInfoInputSchema.shape,
    async ({ path }) => {
      const info = getFileInfoSafe(path)
      return {
        content: [
          {
            type: "text",
            text: JSON.stringify(info, null, 2),
          },
        ],
      }
    },
  )

  server.tool(
    "search_code",
    "Search the codebase using a regular expression pattern.",
    SearchCodeInputSchema.shape,
    async ({ pattern, include, path: searchPath }) => {
      const results = searchCodeSafe(pattern, { include, path: searchPath })
      return {
        content: [
          {
            type: "text",
            text: JSON.stringify(
              {
                pattern,
                include,
                path: searchPath,
                count: results.length,
                results: results.map((r: { file: string; line: string; lineNumber: number; match: string }) => ({
                  file: r.file,
                  lineNumber: r.lineNumber,
                  match: r.match,
                })),
              },
              null,
              2,
            ),
          },
        ],
      }
    },
  )
}
