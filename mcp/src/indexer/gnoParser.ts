export interface GnoFunction {
  name: string
  visibility: "public" | "deployer-only" | "internal" | "unknown"
  params: Array<{ name: string; type: string }>
  returns?: string
  line: number
}

export interface GnoStateVar {
  name: string
  type: string
  line: number
}

const FUNC_REGEX = /^\s*(?:func\s+)?(\w+)\s*\(([^)]*)\)\s*(?:\{\s*(?:std\.)?(\w+)\s*\))?/gm
// Simpler: match "func Name(params)" at line start, possibly with visibility comment above
const FUNC_LINE_REGEX = /^\s*func\s+(\w+)\s*\(([^)]*)\)/gm
const PARAM_REGEX = /(\w+)\s+(\w+)/g

export const gnoParser = {
  extractFunctions(content: string): GnoFunction[] {
    const functions: GnoFunction[] = []
    const lines = content.split("\n")
    let visibility: "public" | "deployer-only" | "internal" | "unknown" = "unknown"

    for (let i = 0; i < lines.length; i++) {
      const line = lines[i]
      const trimmed = line.trim()

      // Detect deployer-only markers
      if (trimmed.includes("deployer-only") || trimmed.includes("onlyDeployer") || trimmed.includes("requireDeployer")) {
        visibility = "deployer-only"
      } else if (trimmed.startsWith("//") || trimmed.startsWith("/*")) {
        // keep current visibility
      }

      const match = FUNC_LINE_REGEX.exec(line)
      if (match) {
        const name = match[1]
        const paramsStr = match[2]
        const params: Array<{ name: string; type: string }> = []
        if (paramsStr.trim()) {
          for (const param of paramsStr.split(",")) {
            const p = param.trim()
            const pm = PARAM_REGEX.exec(p)
            if (pm) {
              params.push({ name: pm[1], type: pm[2] })
            } else {
              params.push({ name: p, type: "unknown" })
            }
          }
        }

        // Determine return type from next line or same line
        let returns: string | undefined
        const rest = line.slice(match[0].length).trim()
        const retMatch = rest.match(/^\s*(\w+)\s*\)/)
        if (retMatch) returns = retMatch[1]

        functions.push({
          name,
          visibility,
          params,
          returns,
          line: i + 1,
        })
        visibility = "unknown" // reset for next function
      }
    }

    return functions
  },

  extractStateVars(content: string): GnoStateVar[] {
    const vars: GnoStateVar[] = []
    const lines = content.split("\n")
    const VAR_REGEX = /^\s*(?:var|let)\s+(\w+)\s+([\w\[\]\.]+)/

    for (let i = 0; i < lines.length; i++) {
      const m = VAR_REGEX.exec(lines[i])
      if (m) {
        vars.push({ name: m[1], type: m[2], line: i + 1 })
      }
    }

    return vars
  },
}
