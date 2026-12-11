import { useEffect, useState } from "react"
import { useIsRevealed, useUserTokens, useClaimSetPrize, useConnectedAddress, useIsTokenRevealed, useRushReveal } from "@/hooks/useCompetitionState"
import { Image as ImageIcon, Award, CheckCircle, ArrowRight, Zap } from "lucide-react"
import { gnoClient } from "@/lib/gnoClient"
import { generateNFTSVG, generateNFTTraits, getTokenMechanic, getRarityTier } from "@/mockData"
import { NFTCardProps } from "@/lib/nft/AnimalCardGenerator"

export default function RarityTracker() {
  const { data: isRevealedData } = useIsRevealed()
  const isRevealed = isRevealedData ?? false
  const { data: userTokens, isLoading } = useUserTokens(null)
  const address = useConnectedAddress()
  const claimSetPrize = useClaimSetPrize()
  const rushReveal = useRushReveal()
  const [claimError, setClaimError] = useState<string | null>(null)
  const [isClaiming, setIsClaiming] = useState(false)
  const [svgs, setSvgs] = useState<Record<number, string>>({})
  const [revealedMap, setRevealedMap] = useState<Record<number, boolean>>({})
  const [rushing, setRushing] = useState<Record<number, boolean>>({})

  if (isLoading) {
    return (
      <div className="bg-card border border-border rounded-xl p-6 animate-pulse">
        <div className="h-8 bg-muted rounded mb-4 w-3/4" />
        <div className="h-6 bg-muted rounded mb-4 w-1/2" />
        <div className="h-6 bg-muted rounded w-1/3" />
      </div>
    )
  }

  const ownedTokenIDs = userTokens?.tokenIDs || []
  const goldenTicketTokens = [7, 42, 88]
  const ownedGoldenTokens = ownedTokenIDs.filter((id) => goldenTicketTokens.includes(id))
  const isCompleteSet = ownedGoldenTokens.length >= 3

  // Fetch chain properties and render SVGs for all owned tokens
  useEffect(() => {
    const loadSvgs = async () => {
      const next: Record<number, string> = {}
      const nextRevealed: Record<number, boolean> = {}
      for (const tokenID of ownedTokenIDs) {
        let traits: string[] = []
        let rarity: "common" | "uncommon" | "rare" | "legendary" = "common"
        let mechanic: "instant" | "rarity" | "grandRaffle" = "instant"
        let instantWin = false

        try {
          const chainTraits = await gnoClient.getTokenTraits(tokenID)
          if (chainTraits.length > 0) {
            traits = chainTraits
          } else {
            traits = generateNFTTraits(tokenID)
          }
        } catch {
          traits = generateNFTTraits(tokenID)
        }

        try {
          const r = await gnoClient.getTokenRarity(tokenID)
          rarity = (r as "common" | "uncommon" | "rare" | "legendary") || "common"
        } catch {
          rarity = getRarityTier(traits)
        }

        try {
          const m = await gnoClient.getTokenMechanic(tokenID)
          mechanic = (m as "instant" | "rarity" | "grandRaffle") || "instant"
        } catch {
          mechanic = getTokenMechanic(tokenID)
        }

        try {
          instantWin = await gnoClient.getIsInstantWin(tokenID)
        } catch {
          instantWin = false
        }

        const isGolden = goldenTicketTokens.includes(tokenID)

        // Per-token reveal: global reveal OR individually revealed
        const tokenRevealed = isRevealed || isGolden
        nextRevealed[tokenID] = tokenRevealed

        const props: NFTCardProps = {
          tokenID,
          traits,
          rarity,
          mechanic,
          isRevealed: tokenRevealed,
          instantWin,
          isGoldenTicket: isGolden,
        }

        next[tokenID] = await generateNFTSVG(
          tokenID,
          traits,
          tokenRevealed,
          mechanic,
          instantWin,
          isGolden,
        )
      }
      setSvgs(next)
      setRevealedMap(nextRevealed)
    }

    loadSvgs()
  }, [ownedTokenIDs, isRevealed])

  const handleClaimSetPrize = async () => {
    setClaimError(null)
    setIsClaiming(true)
    try {
      const result = await claimSetPrize.mutateAsync(ownedGoldenTokens)
      if (!result.success) {
        setClaimError(result.error || "Claim set prize failed")
      }
    } catch (err) {
      setClaimError(err instanceof Error ? err.message : "Claim set prize failed")
    } finally {
      setIsClaiming(false)
    }
  }

  const handleRushReveal = async (tokenID: number) => {
    setRushing((prev) => ({ ...prev, [tokenID]: true }))
    try {
      await rushReveal.mutateAsync(tokenID)
      setRevealedMap((prev) => ({ ...prev, [tokenID]: true }))
      // Re-fetch SVG with revealed=true
      const traits = await gnoClient.getTokenTraits(tokenID)
      const traitArray = traits.length > 0 ? traits.filter(Boolean) : generateNFTTraits(tokenID)
      const rarity = (await gnoClient.getTokenRarity(tokenID)) as "common" | "uncommon" | "rare" | "legendary"
      const mechanic = (await gnoClient.getTokenMechanic(tokenID)) as "instant" | "rarity" | "grandRaffle"
      const svg = await generateNFTSVG(tokenID, traitArray, true, mechanic, false, goldenTicketTokens.includes(tokenID))
      setSvgs((prev) => ({ ...prev, [tokenID]: svg }))
    } catch (err) {
      console.error("Rush reveal failed:", err)
    } finally {
      setRushing((prev) => { const { [tokenID]: _, ...rest } = prev; return rest })
    }
  }

  return (
    <section className="mb-8">
      <div className="bg-card border border-border rounded-xl p-6">
        <div className="flex items-center justify-between mb-6">
          <div>
            <h2 className="text-lg font-semibold">My NFTs & Rarity</h2>
            <p className="text-sm text-muted-foreground">
              {ownedTokenIDs.length} owned &bull; {isRevealed ? "Revealed" : "Mystery Mode"}
            </p>
          </div>
          <span className={`px-2 py-1 rounded text-xs font-medium ${
            isRevealed ? "bg-green-100 text-green-700" : "bg-amber-100 text-amber-700"
          }`}>
            {isRevealed ? "Revealed" : "Mystery"}
          </span>
        </div>

        {claimError && (
          <div className="mb-4 p-3 bg-red-50 border border-red-200 rounded-lg text-red-800 text-sm">
            {claimError}
          </div>
        )}

        <div className="space-y-4">
              {ownedTokenIDs.length > 0 ? (
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-4">
              {ownedTokenIDs.map((tokenID) => {
                const isGolden = goldenTicketTokens.includes(tokenID)
                const svg = svgs[tokenID] || ""
                const tokenRevealed = revealedMap[tokenID] ?? (isRevealed || isGolden)
                return (
                  <div
                    key={tokenID}
                    className={`flex flex-col items-center p-3 rounded-lg border border-border ${
                      isGolden ? "bg-amber-50 border-amber-200" : "bg-background border-transparent"
                    }`}
                  >
                    <div className="w-16 h-16 rounded-lg bg-white/20 flex items-center justify-center mb-2 overflow-hidden relative group">
                      <div className="w-full h-full flex items-center justify-center">
                        <div className="w-full h-full" dangerouslySetInnerHTML={{ __html: svg }} />
                      </div>
                      {!tokenRevealed && (
                        <div className="absolute inset-0 bg-black/30 flex items-center justify-center">
                          <span className="text-[10px] font-bold text-white/60">?</span>
                        </div>
                      )}
                      {!tokenRevealed && !rushing[tokenID] && (
                        <button
                          onClick={() => handleRushReveal(tokenID)}
                          className="absolute bottom-1 left-1/2 -translate-x-1/2 py-1 px-2 text-xs bg-primary text-primary-foreground rounded hover:bg-primary/90 transition-colors"
                        >
                          <Zap className="w-3 h-3 mr-1" /> Rush (0.1 GNOT)
                        </button>
                      )}
                      {rushing[tokenID] && (
                        <div className="absolute bottom-1 left-1/2 -translate-x-1/2 py-1 px-2 text-xs bg-secondary text-secondary-foreground rounded animate-pulse">
                          <Zap className="w-3 h-3 mr-1" /> Revealing...
                        </div>
                      )}
                    </div>
                    <span className="text-xs font-medium truncate max-w-[100px]">
                      Token #{tokenID}
                    </span>
                    {isGolden && (
                      <div className="mt-1 flex items-center gap-1 text-[10px] text-amber-600 bg-amber-50 px-2 py-0.5 rounded">
                        <Award className="w-3 h-3" />
                        Golden Ticket
                      </div>
                    )}
                  </div>
                )
              })}
            </div>
          ) : (
            <div className="text-center py-8 text-muted-foreground">
              <p>No NFTs owned yet.</p>
              <p className="text-xs mt-2">Mint your first NFT to start collecting.</p>
            </div>
          )}
        </div>

        <div className="mt-8 pt-6 border-t border-border">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h3 className="text-sm font-semibold">Rarity Race Set</h3>
              <p className="text-xs text-muted-foreground">Collect Fire + Ice + Void traits</p>
            </div>
            <span className={`px-3 py-1 rounded-full text-xs font-bold border ${
              isCompleteSet ? "bg-green-100 text-green-700 border-green-200" : "bg-amber-100 text-amber-700 border-amber-200"
            }`}>
              {ownedGoldenTokens.length}/3
            </span>
          </div>
          <div className="grid grid-cols-3 gap-2">
            {["Fire", "Ice", "Void"].map((trait, i) => (
              <div
                key={trait}
                className={`flex items-center justify-center p-2 rounded-lg text-xs font-medium ${
                  ownedGoldenTokens.includes(goldenTicketTokens[i])
                    ? "bg-green-100 text-green-700 border border-green-200" : "bg-secondary text-secondary-foreground border border-border"
                }`}
              >
                <CheckCircle className={`w-3 h-3 mr-1.5 ${
                  ownedGoldenTokens.includes(goldenTicketTokens[i]) ? "text-green-600" : "text-muted-foreground"
                }`} />
                {trait}
              </div>
            ))}
          </div>
          {isCompleteSet && address ? (
            <button
              onClick={handleClaimSetPrize}
              disabled={isClaiming}
              className={`mt-4 w-full py-3 rounded-xl font-bold transition-all disabled:opacity-50 flex items-center justify-center gap-2 ${
                isClaiming
                  ? "bg-primary/60 cursor-wait"
                  : "bg-primary text-primary-foreground hover:bg-primary/90"
              }`}
            >
              {isClaiming ? (
                <>
                  <ArrowRight className="w-4 h-4 mr-2 animate-spin" />
                  Claiming...
                </>
              ) : (
                <>
                  <ArrowRight className="w-4 h-4" />
                  Claim Set Prize
                </>
              )}
            </button>
          ) : !address && (
            <button
              disabled
              className="mt-4 w-full py-3 bg-secondary text-secondary-foreground rounded-xl font-bold cursor-not-allowed opacity-50 flex items-center justify-center gap-2"
            >
              <ArrowRight className="w-4 h-4" />
              Connect Wallet to Claim
            </button>
          )}
        </div>

        {!address && (
          <div className="mt-4 p-4 bg-muted rounded-lg text-center text-sm text-muted-foreground">
            Connect wallet to view your NFTs
          </div>
        )}
      </div>
    </section>
  )
}
