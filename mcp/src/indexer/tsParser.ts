export interface TSSymbol {
  name: string
  kind: "component" | "hook" | "function" | "type" | "interface" | "const" | "class" | "export"
  file?: string
  line: number
}

const COMPONENT_REGEX = /^\s*(?:export\s+)?(?:default\s+)?(?:async\s+)?function\s+([A-Z]\w*)\s*\(/gm
const ARROW_COMPONENT_REGEX = /^\s*(?:export\s+)?(?:default\s+)?(const\s+)([A-Z]\w*)\s*[:=]/gm
const HOOK_REGEX = /^\s*(?:export\s+)?function\s+(use\w+)\s*\(/gm
const ARROW_HOOK_REGEX = /^\s*(?:export\s+)?(const\s+)(use\w+)\s*[:=]/gm
const FUNCTION_REGEX = /^\s*(?:export\s+)?(?:async\s+)?function\s+(\w+)\s*\(/gm
const INTERFACE_REGEX = /^\s*(?:export\s+)?interface\s+(\w+)\s*/gm
const TYPE_REGEX = /^\s*(?:export\s+)?type\s+(\w+)\s*/gm
const EXPORT_CONST_REGEX = /^\s*export\s+const\s+(\w+)\s*/gm
const EXPORT_DEFAULT_REGEX = /^\s*export\s+default\s+(?:function\s+(\w+)|class\s+(\w+)|const\s+(\w+))/gm

export const tsParser = {
  extractSymbols(content: string): TSSymbol[] {
    const symbols: TSSymbol[] = []
    const lines = content.split("\n")

    for (let i = 0; i < lines.length; i++) {
      const line = lines[i]

      // Component: function Name(...) where Name starts with uppercase
      let m = COMPONENT_REGEX.exec(line)
      if (m) {
        symbols.push({ name: m[1], kind: "component", line: i + 1 })
        continue
      }

      // Arrow component: const Name = ...
      m = ARROW_COMPONENT_REGEX.exec(line)
      if (m) {
        symbols.push({ name: m[2], kind: "component", line: i + 1 })
        continue
      }

      // Hook: function useName(...)
      m = HOOK_REGEX.exec(line)
      if (m) {
        symbols.push({ name: m[1], kind: "hook", line: i + 1 })
        continue
      }

      // Arrow hook: const useName = ...
      m = ARROW_HOOK_REGEX.exec(line)
      if (m) {
        symbols.push({ name: m[2], kind: "hook", line: i + 1 })
        continue
      }

      // Regular function
      m = FUNCTION_REGEX.exec(line)
      if (m) {
        symbols.push({ name: m[1], kind: "function", line: i + 1 })
        continue
      }

      // Interface
      m = INTERFACE_REGEX.exec(line)
      if (m) {
        symbols.push({ name: m[1], kind: "interface", line: i + 1 })
        continue
      }

      // Type alias
      m = TYPE_REGEX.exec(line)
      if (m) {
        symbols.push({ name: m[1], kind: "type", line: i + 1 })
        continue
      }

      // Exported const
      m = EXPORT_CONST_REGEX.exec(line)
      if (m) {
        symbols.push({ name: m[1], kind: "const", line: i + 1 })
        continue
      }

      // Export default
      m = EXPORT_DEFAULT_REGEX.exec(line)
      if (m) {
        const name = m[1] || m[2] || m[3]
        if (name) symbols.push({ name, kind: "export", line: i + 1 })
      }
    }

    return symbols
  },

  extractTypeDefinition(content: string, typeName: string): string | null {
    const lines = content.split("\n")
    // Match `export interface TypeName {` or `export type TypeName =`
    const ifaceRegex = new RegExp(`export\\s+interface\\s+${typeName}\\s*\\{`)
    const typeRegex = new RegExp(`export\\s+type\\s+${typeName}\\s*=`)

    let start = -1
    let braceDepth = 0
    let inType = false

    for (let i = 0; i < lines.length; i++) {
      if (start === -1) {
        if (ifaceRegex.test(lines[i]) || typeRegex.test(lines[i])) {
          start = i
          inType = typeRegex.test(lines[i])
          braceDepth = (lines[i].match(/\{/g) || []).length - (lines[i].match(/\}/g) || []).length
          continue
        }
      } else {
        braceDepth += (lines[i].match(/\{/g) || []).length - (lines[i].match(/\}/g) || []).length
        if (braceDepth <= 0) {
          return lines.slice(start, i + 1).join("\n")
        }
      }
    }

    if (start !== -1) {
      return lines.slice(start).join("\n")
    }

    return null
  },
}
