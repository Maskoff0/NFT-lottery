import { Link } from "react-router-dom"
import { useEffect, useState } from "react"
import { useListings, useListToken, useBuyToken, useCancelListing, useListingPrice, useIsListed, useIsRevealed, useIsTokenRevealed, useRushReveal } from "@/hooks/useCompetitionState"
import { useWallet, useConnectedAddress, useUserTokens } from "@/hooks/useCompetitionState"
import { gnoClient } from "@/lib/gnoClient"
import { generateNFTSVG, getTokenMechanic, generateNFTTraits, MOCK_MINT_PRICE, calculateSuggestedPrice, getTokenPriceCategory, getTraitColor, getRarityTier } from "@/mockData"
import { NFTCardProps } from "@/lib/nft/AnimalCardGenerator"
import { ArrowRight, Plus, X, ShoppingCart, CreditCard, ArrowDown, ArrowUp, AlertCircle, CheckCircle2, Zap } from "lucide-react"
import { WalletErrorBanner } from "@/components/WalletErrorBanner"
import { ConnectButton } from "@/components/ConnectButton"

export default function MarketplacePage() {
  const { data: listings, isLoading, error: listingsError } = useListings()
  const { isConnected, address, error: walletError } = useWallet()
  const connectedAddress = useConnectedAddress()
  const { data: userTokens, isLoading: tokensLoading } = useUserTokens(connectedAddress)
  const { data: isRevealedData } = useIsRevealed()
  const isRevealed = isRevealedData ?? false
  const rushReveal = useRushReveal()
  const { mutate: listToken, isPending: listingPending } = useListToken()
  const { mutate: buyToken, isPending: buyingPending } = useBuyToken()
  const { mutate: cancelListing, isPending: cancellingPending } = useCancelListing()

  const ownedTokenIDs = userTokens?.tokenIDs || []
  const [listingSvgs, setListingSvgs] = useState<Record<number, string>>({})
  const [ownedSvgs, setOwnedSvgs] = useState<Record<number, string>>({})
  const [confirmSvg, setConfirmSvg] = useState<string>("")
  const [revealedMap, setRevealedMap] = useState<Record<number, boolean>>({})
  const [rushing, setRushing] = useState<Record<number, boolean>>({})

  // Purchase confirmation dialog state
  const [confirmOpen, setConfirmOpen] = useState(false)
  const [confirmTokenID, setConfirmTokenID] = useState<number | null>(null)
  const [confirmPrice, setConfirmPrice] = useState<number | null>(null)

  const handleListToken = (tokenID: number, suggestedPrice: number) => {
    if (!isConnected || !address) {
      return
    }
    if (!ownedTokenIDs.includes(tokenID)) {
      return
    }
    listToken({ tokenID, price: suggestedPrice })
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
      const svg = await generateNFTSVG(tokenID, traitArray, true, mechanic, false, [7, 42, 88].includes(tokenID))
      setOwnedSvgs((prev) => ({ ...prev, [tokenID]: svg }))
    } catch (err) {
      console.error("Rush reveal failed:", err)
    } finally {
      setRushing((prev) => { const { [tokenID]: _, ...rest } = prev; return rest })
    }
  }

  const openBuyConfirm = (tokenID: number, price: number) => {
    if (!isConnected || !address) {
      return
    }
    setConfirmTokenID(tokenID)
    setConfirmPrice(price)
    setConfirmOpen(true)
  }

  const handleConfirmBuy = () => {
    if (confirmTokenID === null || confirmPrice === null) {
      return
    }
    setConfirmOpen(false)
    setConfirmTokenID(null)
    setConfirmPrice(null)
    buyToken({ tokenID: confirmTokenID, price: confirmPrice })
  }

  const handleCancelBuy = () => {
    setConfirmOpen(false)
    setConfirmTokenID(null)
    setConfirmPrice(null)
  }

  const handleCancelListing = (tokenID: number) => {
    cancelListing(tokenID)
  }

  const isOwnerOfListing = (seller: string) => {
    return connectedAddress && seller === connectedAddress
  }

  if (isLoading) {
    return (
      <div className="min-h-screen bg-background py-8 animate-pulse">
        <div className="container mx-auto px-6">
          <h1 className="text-3xl font-bold mb-8">Marketplace</h1>
          <div className="h-8 bg-muted rounded mb-4 w-full" />
          <div className="h-6 bg-muted rounded mb-4 w-1/2" />
        </div>
      </div>
    )
  }

  if (listingsError) {
    return (
      <div className="min-h-screen bg-background py-8">
        <div className="container mx-auto px-6">
          <h1 className="text-3xl font-bold mb-8">Marketplace</h1>
          <div className="bg-card border border-border rounded-xl p-8 text-center">
            <div className="w-20 h-20 rounded-full bg-red-50 mx-auto mb-4">
              <X className="w-10 h-10 text-red-600" />
            </div>
            <h3 className="text-lg font-bold text-red-800">Marketplace Unavailable</h3>
            <p className="text-sm text-red-700">{listingsError.message}</p>
            <p className="text-xs text-muted-foreground mt-2">
              Ensure the realm is deployed and RPC is reachable.
            </p>
          </div>
        </div>
      </div>
    )
  }

  const displayedListings = listings || []

  // Price input state per token
  const [priceInputs, setPriceInputs] = useState<Record<number, string>>({})

  const handlePriceChange = (tokenID: number, value: string) => {
    setPriceInputs(prev => ({ ...prev, [tokenID]: value }))
  }

  // Compute user's own listings for personalization
  const myListings = displayedListings.filter(l => isOwnerOfListing(l.seller))
  const otherListings = displayedListings.filter(l => !isOwnerOfListing(l.seller))

  useEffect(() => {
    const loadListingSvgs = async () => {
      const next: Record<number, string> = {}
      for (const listing of otherListings) {
        let traits: string[] = []
        let rarity: "common" | "uncommon" | "rare" | "legendary" = "common"
        let mechanic: "instant" | "rarity" | "grandRaffle" = "instant"
        let instantWin = false

        try {
          const chainTraits = await gnoClient.getTokenTraits(listing.tokenID)
          if (chainTraits.length > 0) {
            traits = chainTraits
          } else {
            traits = generateNFTTraits(listing.tokenID)
          }
        } catch {
          traits = generateNFTTraits(listing.tokenID)
        }

        try {
          const r = await gnoClient.getTokenRarity(listing.tokenID)
          rarity = (r as "common" | "uncommon" | "rare" | "legendary") || "common"
        } catch {
          rarity = getRarityTier(traits)
        }

        try {
          const m = await gnoClient.getTokenMechanic(listing.tokenID)
          mechanic = (m as "instant" | "rarity" | "grandRaffle") || "instant"
        } catch {
          mechanic = getTokenMechanic(listing.tokenID)
        }

        try {
          instantWin = await gnoClient.getIsInstantWin(listing.tokenID)
        } catch {
          instantWin = false
        }

        const isGolden = [7, 42, 88].includes(listing.tokenID)

        const props: NFTCardProps = {
          tokenID: listing.tokenID,
          traits,
          rarity,
          mechanic,
          isRevealed: true,
          instantWin,
          isGoldenTicket: isGolden,
        }

        next[listing.tokenID] = await generateNFTSVG(listing.tokenID, traits, true, mechanic, instantWin, isGolden)
      }
      setListingSvgs(next)
    }

    loadListingSvgs()
  }, [otherListings])

  useEffect(() => {
    const loadOwnedSvgs = async () => {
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

        const isGolden = [7, 42, 88].includes(tokenID)

        // Per-token reveal: global reveal OR individually revealed
        const tokenRevealed = isRevealed || isGolden || (revealedMap[tokenID] ?? false)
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

        next[tokenID] = await generateNFTSVG(tokenID, traits, tokenRevealed, mechanic, instantWin, isGolden)
      }
      setOwnedSvgs(next)
      setRevealedMap((prev) => ({ ...prev, ...nextRevealed }))
    }

    loadOwnedSvgs()
  }, [ownedTokenIDs, isRevealed, revealedMap])

  useEffect(() => {
    const loadConfirmSvg = async () => {
      if (!confirmTokenID) {
        setConfirmSvg("")
        return
      }
      let traits: string[] = []
      let rarity: "common" | "uncommon" | "rare" | "legendary" = "common"
      let mechanic: "instant" | "rarity" | "grandRaffle" = "instant"
      let instantWin = false

      try {
        const chainTraits = await gnoClient.getTokenTraits(confirmTokenID)
        if (chainTraits.length > 0) {
          traits = chainTraits
        } else {
          traits = generateNFTTraits(confirmTokenID)
        }
      } catch {
        traits = generateNFTTraits(confirmTokenID)
      }

      try {
        const r = await gnoClient.getTokenRarity(confirmTokenID)
        rarity = (r as "common" | "uncommon" | "rare" | "legendary") || "common"
      } catch {
        rarity = getRarityTier(traits)
      }

      try {
        const m = await gnoClient.getTokenMechanic(confirmTokenID)
        mechanic = (m as "instant" | "rarity" | "grandRaffle") || "instant"
      } catch {
        mechanic = getTokenMechanic(confirmTokenID)
      }

      try {
        instantWin = await gnoClient.getIsInstantWin(confirmTokenID)
      } catch {
        instantWin = false
      }

      const isGolden = [7, 42, 88].includes(confirmTokenID)

      setConfirmSvg(await generateNFTSVG(confirmTokenID, traits, true, mechanic, instantWin, isGolden))
    }

    loadConfirmSvg()
  }, [confirmTokenID, isRevealed])

  // Pre-compute listings grid to avoid complex nested JSX
  const listingsGrid = otherListings.map((listing) => {
    const svg = listingSvgs[listing.tokenID] || ""
    const tokenTraits = generateNFTTraits(listing.tokenID)
    const priceCategory = getTokenPriceCategory(listing.tokenID)
    const priceCategoryColors: Record<string, string> = {
      premium: "text-purple-600 bg-purple-50 border-purple-100",
      discount: "text-green-600 bg-green-50 border-green-100",
      fair: "text-blue-600 bg-blue-50 border-blue-100",
    }

    const savings = listing.suggestedPrice - listing.price
    const savingsPct = listing.suggestedPrice > 0 ? ((savings / listing.suggestedPrice) * 100).toFixed(0) : "0"

    return (
      <div
        key={listing.tokenID}
        className="bg-card border border-border rounded-xl p-5 hover:shadow-lg transition-all group"
      >
        <div className="w-full h-48 rounded-lg bg-white/30 flex items-center justify-center mb-3 overflow-hidden relative">
          <div className="w-full h-full flex items-center justify-center">
            <div className="w-full h-full" dangerouslySetInnerHTML={{ __html: svg }} />
          </div>
        </div>

        <div className={`flex items-center gap-1 px-2 py-1 rounded text-xs font-bold mb-2 ${priceCategoryColors[priceCategory]}`}>
          {priceCategory === "premium" ? <ArrowUp className="w-3 h-3" /> : priceCategory === "discount" ? <ArrowDown className="w-3 h-3" /> : <CreditCard className="w-3 h-3" />}
          {priceCategory.charAt(0).toUpperCase() + priceCategory.slice(1)}
        </div>

        <div className="flex items-center justify-between mb-2">
          <span className="text-xs font-mono text-muted-foreground">Token #{listing.tokenID}</span>
          <span className={`text-xs font-bold ${listing.price < listing.suggestedPrice ? "text-green-600" : "text-purple-600"}`}>
            {(listing.price / 1000000).toFixed(2)} GNOT
          </span>
        </div>

        <div className="flex items-center gap-1 mb-3">
          <span className="text-xs text-muted-foreground">Suggested:</span>
          <span className={`text-xs font-mono ${savings > 0 ? "text-green-600 line-through" : "text-muted-foreground"}`}>
            {(listing.suggestedPrice / 1000000).toFixed(2)} GNOT
          </span>
          {savings > 0 && (
            <span className="text-xs text-green-600 bg-green-50 px-1.5 py-0.5 rounded">
              -{savingsPct}%
            </span>
          )}
        </div>

        <div className="flex flex-wrap gap-1 mb-3">
          {tokenTraits.map((trait, i) => (
            <span
              key={i}
              className={`px-2 py-0.5 rounded text-[10px] font-medium border ${getTraitColor(trait)}`}
              style={{ backgroundColor: getTraitColor(trait) + "20" }}
            >
              {trait}
            </span>
          ))}
        </div>

        <div className="flex items-center justify-between mb-3">
          <span className="text-xs text-muted-foreground truncate max-w-[120px]">
            {listing.seller.slice(0, 6)}…{listing.seller.slice(-4)}
          </span>
          {isOwnerOfListing(listing.seller) && (
            <span className="text-xs text-primary-600 bg-primary/10 px-2 py-0.5 rounded">
              Your listing
            </span>
          )}
        </div>

        <button
          onClick={() => isOwnerOfListing(listing.seller) ? handleCancelListing(listing.tokenID) : openBuyConfirm(listing.tokenID, listing.price)}
          disabled={listingPending || buyingPending || cancellingPending || confirmOpen}
          className={`w-full py-3 px-4 rounded-xl font-bold text-sm transition-all disabled:opacity-50 ${
            isOwnerOfListing(listing.seller)
              ? "bg-red-50 text-red-600 border border-red-100 hover:bg-red-100"
              : "bg-primary text-primary-foreground hover:bg-primary/90 shadow-lg shadow-primary/20"
          }`}
        >
          {isOwnerOfListing(listing.seller) ? (
            <><X className="w-4 h-4 mr-2" /> Cancel Listing</>
          ) : buyingPending ? (
            <><ShoppingCart className="w-4 h-4 mr-2 animate-spin" /> Buying...</>
          ) : (
            <><ShoppingCart className="w-4 h-4 mr-2" /> Buy for {(listing.price / 1000000).toFixed(2)} GNOT</>
          )}
        </button>
      </div>
    )
  })

  return (
    <div className="min-h-screen bg-background py-8">
      <div className="container mx-auto px-6">
        <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-6 mb-8">
          <div className="flex items-center gap-3">
            <Link to="/" className="text-sm text-muted-foreground hover:text-foreground transition-colors">
              ← Back to Home
            </Link>
            <h1 className="text-3xl font-bold tracking-tight mb-2">Marketplace</h1>
            <p className="text-muted-foreground">
              Buy, sell, and trade NFTs. Prices vary by trait rarity and prize potential.
            </p>
          </div>
          <div className="flex gap-2">
            <span className="text-xs font-mono text-muted-foreground">
              Mint price: {(MOCK_MINT_PRICE / 1000000).toFixed(2)} GNOT
            </span>
          </div>
        </div>

        {displayedListings.length === 0 && !isLoading && (
          <div className="text-center py-16 bg-card border border-border rounded-xl p-8">
            <div className="w-20 h-20 rounded-full bg-secondary mx-auto mb-4">
              <ShoppingCart className="w-10 h-10 opacity-50" />
            </div>
            <h3 className="text-lg font-bold mb-2">No listings yet</h3>
            <p className="text-muted-foreground mb-6">Be the first to list an NFT for sale.</p>
          </div>
        )}

        {displayedListings.length > 0 && (
          <>
            <div className="grid md:grid-cols-4 gap-6 mb-8">
              <div className="bg-card border border-border rounded-xl p-6">
                <p className="text-xs text-muted-foreground uppercase tracking-wider">Total Listings</p>
                <p className="text-2xl font-bold">{otherListings.length}</p>
              </div>
              <div className="bg-card border border-border rounded-xl p-6">
                <p className="text-xs text-muted-foreground uppercase tracking-wider">Your Listings</p>
                <p className="text-2xl font-bold text-blue-600">{myListings.length}</p>
              </div>
              <div className="bg-card border border-border rounded-xl p-6">
                <p className="text-xs text-muted-foreground uppercase tracking-wider">Lowest Price</p>
                <p className="text-2xl font-bold text-green-600">
                  {otherListings.length > 0 ? (Math.min(...otherListings.map(l => l.price)) / 1000000) : 0} GNOT
                </p>
              </div>
              <div className="bg-card border border-border rounded-xl p-6">
                <p className="text-xs text-muted-foreground uppercase tracking-wider">Avg Price</p>
                <p className="text-2xl font-bold text-blue-600">
                  {otherListings.length > 0
                    ? ((otherListings.reduce((sum, l) => sum + l.price, 0) / otherListings.length) / 1000000).toFixed(2)
                    : 0} GNOT
                </p>
              </div>
            </div>

            <div className="mb-8">
              <h2 className="text-xl font-bold mb-6">NFTs for Sale</h2>
              {otherListings.length > 0 ? (
                <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-6">
                  {listingsGrid}
                </div>
              ) : (
                <div className="text-center py-16 bg-card border border-border rounded-xl p-8">
                  <h3 className="text-lg font-bold mb-2">No Other Listings Available</h3>
                  <p className="text-muted-foreground mb-6">
                    All current listings are owned by your wallet. Connect a different wallet to browse other NFTs for sale.
                  </p>
                </div>
              )}
            </div>
          </>
        )}

        {isConnected && address && ownedTokenIDs.length > 0 && (
          <div className="bg-card border border-border rounded-xl p-6 mb-8">
            <h2 className="text-lg font-bold mb-4 flex items-center gap-2">
              <Plus className="w-4 h-4" /> List Your NFT
            </h2>
            <p className="text-muted-foreground mb-4">
              Select one of your owned NFTs to list for sale on the marketplace.
            </p>
            <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-4">
              {ownedTokenIDs.map((tokenID) => {
                const svg = ownedSvgs[tokenID] || ""
                const suggestedPrice = calculateSuggestedPrice(tokenID)
                const isAlreadyListed = displayedListings.some(l => l.tokenID === tokenID)
                const tokenRevealed = revealedMap[tokenID] ?? isRevealed
                const isGolden = [7, 42, 88].includes(tokenID)

                return (
                  <div
                    key={tokenID}
                    className={`flex flex-col items-center p-3 rounded-lg border transition-all group-hover:shadow-lg ${
                      isAlreadyListed ? "bg-amber-50 border-amber-200" : "bg-background border-transparent"
                    }`}
                  >
                    <div className="w-16 h-16 rounded-lg bg-white/30 flex items-center justify-center mb-2 overflow-hidden relative group">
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
                          <Zap className="w-3 h-3 mr-1" /> Rush (0.1)
                        </button>
                      )}
                      {rushing[tokenID] && (
                        <div className="absolute bottom-1 left-1/2 -translate-x-1/2 py-1 px-2 text-xs bg-secondary text-secondary-foreground rounded animate-pulse">
                          <Zap className="w-3 h-3 mr-1" /> Revealing...
                        </div>
                      )}
                    </div>
                    <span className="text-xs font-mono text-white/80 truncate max-w-[80px]">#{tokenID}</span>
                    <div className="mt-2 w-full">
                      <input
                        type="number"
                        value={priceInputs[tokenID] || ""}
                        onChange={(e) => handlePriceChange(tokenID, e.target.value)}
                        placeholder="Price (GNOT)"
                        className="w-full px-2 py-1 text-xs text-muted-foreground bg-muted border border-border rounded"
                        min="0.01"
                        step="0.01"
                      />
                    </div>
                    <button
                      onClick={() => {
                        const priceGNOT = parseFloat(priceInputs[tokenID] || "")
                        if (!priceGNOT || priceGNOT <= 0) {
                          alert("Please enter a valid price")
                          return
                        }
                        handleListToken(tokenID, priceGNOT * 1000000)
                      }}
                      disabled={listingPending || isAlreadyListed}
                      className={`w-full py-2 text-xs font-bold transition-all disabled:opacity-50 ${
                        isAlreadyListed
                          ? "bg-amber-50 text-amber-600 border border-amber-100"
                          : "bg-primary text-primary-foreground hover:bg-primary/90"
                      }`}
                    >
                      {isAlreadyListed ? "Listed" : "List"}
                    </button>
                    {isAlreadyListed && (
                      <button
                        onClick={() => handleCancelListing(tokenID)}
                        className="w-full py-1 text-xs text-red-600 bg-red-50 border border-red-100 mt-1 hover:bg-red-100"
                      >
                        Cancel
                      </button>
                    )}
                  </div>
                )
              })}
            </div>
          </div>
        )}

        {!isConnected && (
          <div className="bg-card border border-border rounded-xl p-6 text-center mb-8">
            <p className="text-muted-foreground mb-4">
              Connect your Adena Wallet to list NFTs for sale and make purchases.
            </p>
            <ConnectButton className="w-full" />
          </div>
        )}

        {/* Purchase confirmation dialog */}
        {confirmOpen && confirmTokenID !== null && confirmPrice !== null && (
          <div className="fixed inset-0 z-50 flex items-center justify-center">
            <div className="fixed inset-0 bg-black/40 backdrop-blur-sm" onClick={handleCancelBuy} />
            <div className="bg-card border border-border rounded-xl p-6 w-full max-w-sm shadow-2xl">
              <div className="flex items-start gap-3 mb-4">
                <div className="w-10 h-10 rounded-full bg-amber-50 flex items-center justify-center shrink-0">
                  <AlertCircle className="w-5 h-5 text-amber-600" />
                </div>
                <div>
                  <h3 className="text-lg font-bold">Confirm Purchase</h3>
                  <p className="text-sm text-muted-foreground">
                    Do you confirm this purchase?
                  </p>
                </div>
              </div>

              <div className="flex items-center gap-4 mb-6">
                <div className="w-16 h-16 rounded-lg bg-white/30 flex items-center justify-center overflow-hidden relative shrink-0">
                  <div className="w-full h-full flex items-center justify-center">
                    {confirmSvg ? (
                      <div className="w-full h-full" dangerouslySetInnerHTML={{ __html: confirmSvg }} />
                    ) : (
                      <div className="w-full h-full flex items-center justify-center">
                        <span className="text-xs">#{confirmTokenID}</span>
                      </div>
                    )}
                  </div>
                </div>
                <div className="flex-1">
                  <p className="text-xs font-mono text-muted-foreground">Token #{confirmTokenID}</p>
                  <p className="text-sm font-bold">
                    {(confirmPrice / 1000000).toFixed(2)} GNOT
                  </p>
                </div>
              </div>

              <div className="flex gap-3">
                <button
                  onClick={handleCancelBuy}
                  disabled={buyingPending}
                  className="flex-1 py-2 px-4 rounded-lg font-semibold text-muted-foreground bg-muted hover:bg-muted/80 transition-colors disabled:opacity-50"
                >
                  Cancel
                </button>
                <button
                  onClick={handleConfirmBuy}
                  disabled={buyingPending}
                  className="flex-1 py-2 px-4 rounded-lg font-semibold text-primary-foreground bg-primary hover:bg-primary/90 transition-colors disabled:opacity-50"
                >
                  {buyingPending ? <><ShoppingCart className="w-4 h-4 mr-2 animate-spin" /> Confirming...</> : <><CheckCircle2 className="w-4 h-4 mr-2" /> Confirm</>}
                </button>
              </div>
            </div>
          </div>
        )}

        <footer className="border-t border-border pt-6">
          <div className="flex flex-col md:flex-row justify-between items-center gap-4 text-sm text-muted-foreground">
            <p>Built on Gno.land</p>
            <div className="flex gap-4">
              <Link to="/" className="hover:text-foreground transition-colors">Dashboard</Link>
              <Link to="/rules" className="hover:text-foreground transition-colors">Rules</Link>
              <Link to="/winners" className="hover:text-foreground transition-colors">Winners</Link>
              <Link to="/pools" className="hover:text-foreground transition-colors">Pools</Link>
              <Link to="/profile" className="hover:text-foreground transition-colors">Profile</Link>
            </div>
          </div>
        </footer>
      </div>
    </div>
  )
}
