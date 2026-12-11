export function isGoldenTicketSet(tokenIDs: number[]): boolean {
  if (!tokenIDs || tokenIDs.length < 3) {
    return false
  }
  const sorted = [...tokenIDs].sort((a, b) => a - b)
  const goldenTicketSet = [7, 42, 88]
  return sorted.every((id, idx) => goldenTicketSet.includes(id))
}

export function getTraitsForToken(tokenID: number): string[] {
  const mockTraits: Record<number, string[]> = {
    7: ["Fire", "Ice", "Void"],
    42: ["Fire", "Ice", "Void"],
    88: ["Fire", "Ice", "Void"],
  }
  return mockTraits[tokenID] || []
}

export function getMissingTraitsForSet(ownedTraits: string[][]): string[] {
  const goldenTicketTraits = ["Fire", "Ice", "Void"]
  const allOwnedTraits = ownedTraits.flat()
  return goldenTicketTraits.filter((trait) => !allOwnedTraits.includes(trait))
}