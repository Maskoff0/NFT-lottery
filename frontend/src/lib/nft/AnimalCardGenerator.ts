// frontend/src/lib/nft/AnimalCardGenerator.ts
// Generates NFT SVG cards by wrapping the six wild-animal PNG assets
// (Lion, Wolf, Elephant, Shark, Ant, Eagle) in a rarity-themed card frame.
// All visual properties (rarity, mechanic, instant-win, golden ticket)
// are supplied by the caller; this class only composites the artwork.

import LionPNG from "@/assets/Lion.png"
import WolfPNG from "@/assets/Wolf.png"
import ElephantPNG from "@/assets/Elephant.png"
import SharkPNG from "@/assets/Shark.png"
import AntPNG from "@/assets/Ant.png"
import EaglePNG from "@/assets/Eagle.png"

export interface NFTCardProps {
  tokenID: number
  traits: string[]
  rarity: "common" | "uncommon" | "rare" | "legendary"
  mechanic: "instant" | "rarity" | "grandRaffle"
  isRevealed: boolean
  instantWin: boolean
  isGoldenTicket: boolean
}

const PNG_BY_TRAIT: Record<string, string> = {
  Fire: LionPNG,
  Lightning: ElephantPNG,
  Wind: EaglePNG,
  Shadow: EaglePNG,
  Earth: AntPNG,
  Water: AntPNG,
  Ice: SharkPNG,
  Void: WolfPNG,
}

const RARITY_COLOR: Record<string, string> = {
  common: "#22c55e",
  uncommon: "#3b82f6",
  rare: "#a78bfa",
  legendary: "#f97316",
}

const TRAIT_COLOR: Record<string, string> = {
  Fire: "#f97316",
  Ice: "#3b82f6",
  Void: "#a78bfa",
  Lightning: "#fbbf24",
  Shadow: "#64748b",
  Wind: "#22c55e",
  Earth: "#84cc16",
  Water: "#06b6d4",
}

export class AnimalCardGenerator {
  generate(props: NFTCardProps): string {
    const {
      tokenID,
      traits,
      rarity,
      mechanic,
      isRevealed,
      instantWin,
      isGoldenTicket,
    } = props

    const hexID = `0x${tokenID.toString(16).padStart(4, "0").toUpperCase()}`
    const neon = RARITY_COLOR[rarity]
    const primaryTrait = traits[0] || "Earth"
    const animalSrc = PNG_BY_TRAIT[primaryTrait] || ElephantPNG

    const mechanicIcons: Record<string, string> = {
      instant: `<path d="M200 110 l-12 28 h22 l-18 46 h-22 l12-28 h-22 l18-46 z" fill="${neon}"/>`,
      rarity: `<path d="M200 108 l22 32 l-38 0 l22-32 z" fill="${neon}"/>`,
      grandRaffle: `<circle cx="200" cy="124" r="20" fill="none" stroke="${neon}" stroke-width="3"/><path d="M200 104 l0 20 M188 124 l24 0" stroke="${neon}" stroke-width="3" stroke-linecap="round"/>`,
    }

    // Trait badges for every trait except the primary animal trait
    let traitBadges = ""
    if (isRevealed && traits.length > 1) {
      const extras = traits.slice(1)
      const badgeW = 52
      const badgeH = 24
      const spacing = 62
      const startX = 200 - ((extras.length - 1) * spacing) / 2
      const badgeY = 400

      traitBadges = extras
        .map((trait, i) => {
          const x = startX + i * spacing
          const color = TRAIT_COLOR[trait] || "#6b7280"
          return `
            <g transform="translate(${x}, ${badgeY})">
              <rect x="0" y="0" width="${badgeW}" height="${badgeH}" rx="8" fill="#171a2e" stroke="${color}" stroke-width="1.5" opacity="0.95"/>
              <text x="${badgeW / 2}" y="${badgeH / 2 + 4}" text-anchor="middle" font-family="monospace" font-size="10" font-weight="700" fill="${color}">${trait}</text>
            </g>
          `
        })
        .join("")
    }

    // Blind overlay when the collection is not yet revealed
    const blindOverlay = !isRevealed
      ? `
        <rect x="20" y="20" width="360" height="460" rx="24" fill="#0f121e" opacity="0.97" stroke="${neon}" stroke-width="2" stroke-dasharray="14,10"/>
        <circle cx="200" cy="190" r="52" fill="none" stroke="${neon}" stroke-width="2" opacity="0.6"/>
        <text x="200" y="195" text-anchor="middle" font-family="monospace" font-size="44" fill="${neon}" opacity="0.9">?</text>
        <text x="200" y="310" text-anchor="middle" font-family="monospace" font-size="13" fill="#64748b" letter-spacing="3">MYSTERY BOX</text>
        <text x="200" y="332" text-anchor="middle" font-family="monospace" font-size="10" fill="#475569">REVEAL PENDING</text>
      `
      : ""

    // Status seals (instant win, golden ticket)
    let seals = ""
    if (isRevealed) {
      const parts: string[] = []
      if (instantWin) {
        parts.push(
          `<g transform="translate(300, 475)"><circle cx="0" cy="0" r="18" fill="#fbbf24"/><text x="0" y="6" text-anchor="middle" fill="#0b0d17" font-family="monospace" font-size="12" font-weight="800">&#9889;</text></g>`
        )
      }
      if (isGoldenTicket) {
        parts.push(
          `<g transform="translate(280, 475)"><circle cx="0" cy="0" r="18" fill="none" stroke="#fbbf24" stroke-width="2.5"/><path d="M-6 2 L0 -6 L6 2 Z" fill="#fbbf24"/><text x="0" y="6" text-anchor="middle" fill="#0b0d17" font-family="monospace" font-size="10" font-weight="800">GT</text></g>`
        )
      }
      seals = parts.join("")
    }

    return `
      <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 400 500" preserveAspectRatio="xMidYMid meet" role="img" aria-label="Wild Animal NFT #${tokenID} - ${rarity}">
        <defs>
          <linearGradient id="bgGrad-${tokenID}" x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stop-color="#0b0d17" stop-opacity="1"/>
            <stop offset="100%" stop-color="#171a2e" stop-opacity="1"/>
          </linearGradient>
          <linearGradient id="cardGrad-${tokenID}" x1="0%" y1="0%" x2="0%" y2="100%">
            <stop offset="0%" stop-color="#1c1f2e" stop-opacity="1"/>
            <stop offset="100%" stop-color="#12141e" stop-opacity="1"/>
          </linearGradient>
          <filter id="neonGlow-${tokenID}" x="-20%" y="-20%" width="140%" height="140%">
            <feGaussianBlur stdDeviation="4" result="blur"/>
            <feComposite in="SourceGraphic" in2="blur" operator="over"/>
          </filter>
          <pattern id="circuitGrid-${tokenID}" width="24" height="24" patternUnits="userSpaceOnUse">
            <path d="M 24 0 L 0 0 0 24" fill="none" stroke="rgba(255,255,255,0.03)" stroke-width="1"/>
          </pattern>
        </defs>

        <rect width="400" height="500" fill="url(#bgGrad-${tokenID})"/>
        <rect width="400" height="500" fill="url(#circuitGrid-${tokenID})" opacity="0.35"/>

        <rect x="20" y="20" width="360" height="460" rx="24" fill="url(#cardGrad-${tokenID})" stroke="#334155" stroke-width="2"/>

        <!-- Top accent bar -->
        <rect x="60" y="30" width="280" height="3" fill="${neon}" opacity="0.9"/>

        <!-- Rarity ring behind animal -->
        <circle cx="200" cy="190" r="102" fill="none" stroke="${neon}" stroke-width="1.5" opacity="${rarity === "legendary" ? "0.45" : "0.22"}" filter="url(#neonGlow-${tokenID})"/>

        <!-- Animal PNG centerpiece -->
        <image href="${animalSrc}" x="120" y="110" width="160" height="160" preserveAspectRatio="xMidYMid meet" opacity="${isRevealed ? "1" : "0"}"/>

        <!-- Token ID -->
        <text x="200" y="315" text-anchor="middle" font-family="monospace" font-size="17" font-weight="800" fill="${neon}" letter-spacing="2.5">${hexID}</text>

        <!-- Mechanic glyph -->
        <g transform="translate(0, 20)">${mechanicIcons[mechanic]}</g>

        <!-- Collection mark -->
        <text x="200" y="240" text-anchor="middle" font-family="monospace" font-size="9" fill="#475569" letter-spacing="1">GNO NFT • GAMBLING</text>

        <!-- Trait badges -->
        ${traitBadges}

        <!-- Rarity label -->
        <line x1="145" y1="425" x2="255" y2="425" stroke="${neon}" stroke-width="1" opacity="0.5"/>
        <text x="200" y="448" text-anchor="middle" font-family="monospace" font-size="12" font-weight="700" fill="${neon}" opacity="0.85" letter-spacing="2">${rarity.toUpperCase()}</text>

        <!-- Seals -->
        ${seals}

        <!-- Blind overlay -->
        ${blindOverlay}
      </svg>
    `.trim()
  }
}
