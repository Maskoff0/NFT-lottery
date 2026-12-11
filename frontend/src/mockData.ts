import { AnimalCardGenerator } from "@/lib/nft/AnimalCardGenerator"

const animalCard = new AnimalCardGenerator()

export interface PoolBalances {
  instant: number
  rarity: number
  grandRaffle: number
}

export interface Token {
  tokenID: number
  owner: string
  revealed: boolean
  traits: string[]
  uri: string
}

export interface RaffleStatus {
  committed: boolean
  drawn: boolean
  winningTicketIDs: number[]
  secretSeedRevealed: boolean
}

export interface ProfileState {
  totalMints: number
  goldenTickets: number
  totalGNOTWon: number
  lastMintTimestamp: number
}

export interface NFTMechanic {
  key: "instant" | "rarity" | "grandRaffle"
  color: string
  bgColor: string
  icon: string
}

export interface Listing {
  tokenID: number
  seller: string
  price: number
  suggestedPrice: number
}

export interface MarketplaceStats {
  totalListings: number
  averagePrice: number
  lowestPrice: number
  highestPrice: number
}

export const MOCK_POOL_BALANCES: PoolBalances = {
  instant: 5000000,
  rarity: 5000000,
  grandRaffle: 12000000,
}

export const MOCK_TOKENS: Token[] = Array.from({ length: 100 }, (_, i) => {
  const id = i + 1
  const isGoldenTicket = [7, 42, 88].includes(id)
  return {
    tokenID: id,
    owner: `0x${Math.random().toString(16).slice(2, 42)}`,
    revealed: id <= 20,
    traits: isGoldenTicket ? ["Fire", "Ice", "Void"] : [],
    uri: id <= 20 ? `ipfs://QmReveal/${id}` : `https://gno.land/r/example/nftplatform/blind/${id}`,
  }
})

export const MOCK_RAFFLE_STATUS: RaffleStatus = {
  committed: true,
  drawn: false,
  winningTicketIDs: [13, 42, 77],
  secretSeedRevealed: false,
}

export const MOCK_MINT_PRICE = 7000000
export const MOCK_MAX_PER_WALLET = 5
export const MOCK_MAX_SUPPLY = 10000

export const MOCK_USER_WALLET_MINT_COUNT = 0
export const MOCK_USER_OWNED_TOKENS: number[] = [7, 42, 88]

export const MOCK_CONNECTED_ADDRESS = "0x742d35Cc6634C0532925a3b844Bc454e4438f44e"

export const MOCK_PROFILE: ProfileState = {
  totalMints: 0,
  goldenTickets: 0,
  totalGNOTWon: 0,
  lastMintTimestamp: Date.now(),
}

export const NFT_MECHANICS: Record<string, NFTMechanic> = {
  instant: {
    key: "instant",
    color: "#a78bfa",
    bgColor: "#eef2ff",
    icon: "⚡",
  },
  rarity: {
    key: "rarity",
    color: "#3b82f6",
    bgColor: "#eff6ff",
    icon: "💎",
  },
  grandRaffle: {
    key: "grandRaffle",
    color: "#f97316",
    bgColor: "#fff7ed",
    icon: "🎫",
  },
}

export const MOCK_LISTINGS: Listing[] = [
  {
    tokenID: 42,
    seller: "0xabc123def456",
    price: 21000000,
    suggestedPrice: 21000000,
  },
  {
    tokenID: 77,
    seller: "0x789xyz123abc",
    price: 35000000,
    suggestedPrice: 35000000,
  },
  {
    tokenID: 150,
    seller: "0xdef456abc789",
    price: 4900000,
    suggestedPrice: 7000000,
  },
  {
    tokenID: 200,
    seller: "0xabc789def123",
    price: 14000000,
    suggestedPrice: 14000000,
  },
  {
    tokenID: 300,
    seller: "0x123xyz456abc",
    price: 7000000,
    suggestedPrice: 7000000,
  },
]

export const MOCK_MARKETPLACE_STATS: MarketplaceStats = {
  totalListings: 5,
  averagePrice: 16380000,
  lowestPrice: 4900000,
  highestPrice: 35000000,
}

export const MOCK_TOKEN_OWNERS: Record<number, string> = {
  42: "0xabc123def456",
  77: "0x789xyz123abc",
  150: "0xdef456abc789",
  200: "0xabc789def123",
  300: "0x123xyz456abc",
}

export async function generateNFTSVG(
  tokenID: number,
  traits: string[],
  isRevealed: boolean,
  mechanic: "instant" | "rarity" | "grandRaffle",
  instantWin = false,
  isGoldenTicket = false,
): Promise<string> {
  const rarity = getRarityTier(traits)
  return animalCard.generate({
    tokenID,
    traits,
    rarity,
    mechanic,
    isRevealed,
    instantWin,
    isGoldenTicket,
  })
}

export function getRarityTier(traits: string[]): "common" | "uncommon" | "rare" | "legendary" {
  if (!traits || traits.length === 0) return "common"
  const legendaryTraits = ["Shadow", "Wind"]
  const rareTraits = ["Void", "Lightning"]
  const uncommonTraits = ["Fire", "Ice"]

  if (traits.some(t => legendaryTraits.includes(t))) return "legendary"
  if (traits.some(t => rareTraits.includes(t))) return "rare"
  if (traits.some(t => uncommonTraits.includes(t))) return "uncommon"
  return "common"
}

export function getRarityColor(tier: string): string {
  const colors: Record<string, string> = {
    common: "#22c55e",
    uncommon: "#3b82f6",
    rare: "#a78bfa",
    legendary: "#f97316",
  }
  return colors[tier] || "#64748b"
}

export function getTokenMechanic(tokenID: number): "instant" | "rarity" | "grandRaffle" {
  if (tokenID % 3 === 0) return "grandRaffle"
  if (tokenID % 2 === 0) return "rarity"
  return "instant"
}

export const TRAIT_WEIGHTS: Record<string, number> = {
  Earth:     35,   // Ant - most common
  Water:     25,   // Ant
  Fire:      12,   // Lion
  Ice:       12,   // Shark
  Void:      8,    // Wolf
  Lightning: 4,    // Elephant
  Shadow:    2,    // Eagle
  Wind:      1,    // Eagle - most rare
}

export function generateNFTTraits(tokenID: number): string[] {
  const goldenTicketTraits = ["Fire", "Ice", "Void"]
  if ([7, 42, 88].includes(tokenID)) return [...goldenTicketTraits]

  // Weighted random using tokenID as deterministic seed
  const totalWeight = Object.values(TRAIT_WEIGHTS).reduce((a, b) => a + b, 0)
  let roll = (tokenID * 17 + 13) % totalWeight

  for (const [trait, weight] of Object.entries(TRAIT_WEIGHTS)) {
    roll -= weight
    if (roll < 0) return [trait]
  }
  return ["Earth"] // fallback
}

export function getTraitColor(trait: string): string {
  const traitColors: Record<string, string> = {
    Fire: "#f97316",
    Ice: "#3b82f6",
    Void: "#a78bfa",
    Lightning: "#fbbf24",
    Shadow: "#4b5563",
    Wind: "#22c55e",
    Earth: "#84cc16",
    Water: "#06b6d4",
  }
  return traitColors[trait] || "#6b7280"
}

export function calculateSuggestedPrice(tokenID: number): number {
  const base = MOCK_MINT_PRICE
  const traits = generateNFTTraits(tokenID)
  const isGoldenTicket = [7, 42, 88].includes(tokenID)

  const rarityWeights: Record<string, number> = {
    Fire: 150, Ice: 150, Void: 250, Lightning: 250, Shadow: 500, Wind: 500, Earth: 100, Water: 100,
  }
  const maxRarity = Math.max(...traits.map(t => rarityWeights[t] || 100))

  let prizeMult = 100
  if (isGoldenTicket) prizeMult = 200

  let ageMult = 100
  if (tokenID <= 100) ageMult = 120

  return base * maxRarity * prizeMult * ageMult / 10000
}

export function getTokenPriceCategory(tokenID: number): "premium" | "discount" | "fair" {
  const suggested = calculateSuggestedPrice(tokenID)
  const listing = MOCK_LISTINGS.find(l => l.tokenID === tokenID)
  const currentPrice = listing ? listing.price : suggested

  if (currentPrice < suggested * 0.8) return "discount"
  if (currentPrice > suggested * 1.2) return "premium"
  return "fair"
}