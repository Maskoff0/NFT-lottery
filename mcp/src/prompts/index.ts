import { McpServer } from "@modelcontextprotocol/sdk/server/mcp"
import { z } from "zod"

export function registerPrompts(server: McpServer): void {
  server.prompt(
    "explain_contract",
    "Explain how a contract function works in detail.",
    {
      functionName: z
        .string()
        .describe("Name of the contract function (e.g. BuyToken, Mint, ListToken)"),
      contractFile: z
        .string()
        .describe("Path to the .gno contract file (e.g. contracts/marketplace.gno)"),
    },
    ({ functionName, contractFile }) => ({
      messages: [
        {
          role: "user",
          content: {
            type: "text",
            text: `Explain how the \`${functionName}\` function works in \`${contractFile}\`. Use the read_file tool to read the contract source, then describe: (1) what the function does, (2) its parameters and visibility, (3) any state it reads or modifies, (4) error conditions, and (5) how the frontend calls it (check frontend/src/lib/gnoClient.ts and frontend/src/hooks/useCompetitionState.ts). Cite exact file:line references.`,
          },
        },
      ],
    }),
  )

  server.prompt(
    "trace_listing_flow",
    "Trace the List/Buy/Cancel listing flow from contract to UI.",
    {},
    () => ({
      messages: [
        {
          role: "user",
          content: {
            type: "text",
            text: `Trace the complete marketplace listing flow for this NFT gambling codebase:

1. Read contracts/marketplace.gno to find ListToken, BuyToken, and CancelListing functions.
2. Read frontend/src/lib/gnoClient.ts to find the corresponding gnoClient methods.
3. Read frontend/src/hooks/useCompetitionState.ts to find the React Query hooks.
4. Read frontend/src/pages/MarketplacePage.tsx to find the UI handlers.

For each step, cite exact file:line references and explain the data flow end-to-end: from UI button click → hook mutation → gnoClient RPC call → contract function → state change. Also note any known issues (e.g. BuyToken payment direction, origSend handling).`,
          },
        },
      ],
    }),
  )

  server.prompt(
    "find_usage",
    "Find all usages of a symbol across the codebase.",
    {
      symbol: z.string().describe("Symbol name to search for (e.g. BuyToken, Listing, useBuyToken)"),
    },
    ({ symbol }) => ({
      messages: [
        {
          role: "user",
          content: {
            type: "text",
            text: `Find all usages of the symbol \`${symbol}\` across the codebase. Use search_code to search for it in contracts/ (*.gno), frontend/src/ (*.ts, *.tsx), and config files. For each match, report the file path, line number, and surrounding context. Group results by file type (contract vs frontend).`,
          },
        },
      ],
    }),
  )

  server.prompt(
    "review_file",
    "Review a file for bugs, inconsistencies, or missing exports.",
    {
      file: z.string().describe("Path to the file to review (relative to repository root)"),
    },
    ({ file }) => ({
      messages: [
        {
          role: "user",
          content: {
            type: "text",
            text: `Review the file \`${file}\` for bugs, inconsistencies, missing exports, or issues. First read the file with read_file, then check:
1. Are all imported symbols actually used?
2. Are all exported functions/types used elsewhere?
3. Any obvious logic errors or typos?
4. For contracts: are state variables initialized? Are access controls correct?
5. For frontend: are types correct? Are async errors handled?

Cite file:line references for each finding.`,
          },
        },
      ],
    }),
  )

  server.prompt(
    "onboard_developer",
    "Give a new developer a tour of this codebase.",
    {},
    () => ({
      messages: [
        {
          role: "user",
          content: {
            type: "text",
            text: `Give a new developer a comprehensive tour of the NFT Gambling codebase. Use get_codebase_overview to understand the structure, then explain:

1. Project structure (contracts/, frontend/)
2. Tech stack (Gno, React, TanStack Query, Adena Wallet)
3. Core contracts: nft.gno, marketplace.gno, mint.gno, raffle.gno, rarity.gno, instantwin.gno, render.gno, state.gno, competition.gno
4. Core frontend: gnoClient.ts, useCompetitionState.ts, pages/, components/, types/
5. Key data flows: mint → list → buy → claim prizes
6. Deployment steps (SetDeployer, commit/reveal seed)
7. Known issues from plan.md (BuyToken payment direction, deployer init, revealed flag, missing getters)

Cite file:line references throughout.`,
          },
        },
      ],
    }),
  )
}
