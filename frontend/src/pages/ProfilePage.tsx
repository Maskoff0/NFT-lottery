import { useEffect, useState, type FormEvent } from "react"
import { Link } from "react-router-dom"
import { CheckCircle2, Sparkles, X, ShoppingCart, Zap } from "lucide-react"
import { SiteHeader } from "@/components/SiteHeader"
import { useConnectedAddress, useUserTokens, useWallet, useListToken, useCancelListing, useListings, useIsRevealed, useIsTokenRevealed, useRushReveal } from "@/hooks/useCompetitionState"
import { gnoClient } from "@/lib/gnoClient"
import { generateNFTSVG, generateNFTTraits, getTokenMechanic, getRarityTier } from "@/mockData"
import { NFTCardProps } from "@/lib/nft/AnimalCardGenerator"
import MintCard from "@/components/MintCard"

export default function ProfilePage() {
  const { isConnected } = useWallet()
  const connectedAddress = useConnectedAddress()
  const { data: userTokens, isLoading: tokensLoading } = useUserTokens(connectedAddress)
  const { data: allListings, isLoading: listingsLoading } = useListings()
  const { data: isRevealedData } = useIsRevealed()
  const isRevealed = isRevealedData ?? false
  const { mutate: listToken, isPending: listingPending } = useListToken()
  const { mutate: cancelListing, isPending: cancellingPending } = useCancelListing()
  const rushReveal = useRushReveal()
  const [username, setUsername] = useState("")
  const [usernameInput, setUsernameInput] = useState("")
  const [priceInputs, setPriceInputs] = useState<Record<number, string>>({})
  const [svgs, setSvgs] = useState<Record<number, string>>({})
  const [revealedMap, setRevealedMap] = useState<Record<number, boolean>>({})
  const [rushing, setRushing] = useState<Record<number, boolean>>({})
  const ownedTokenIDs = userTokens?.tokenIDs ?? []
  const goldenTicketTokens = [7, 42, 88]

  useEffect(() => {
    if (!connectedAddress) return

    const savedUsername = window.localStorage.getItem(`profile-username:${connectedAddress}`) ?? ""
    setUsername(savedUsername)
    setUsernameInput(savedUsername)
  }, [connectedAddress])

  const saveUsername = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    if (!connectedAddress) return

    const nextUsername = usernameInput.trim()
    if (!nextUsername) return

    window.localStorage.setItem(`profile-username:${connectedAddress}`, nextUsername)
    setUsername(nextUsername)
    setUsernameInput(nextUsername)
  }

  const handlePriceChange = (tokenID: number, value: string) => {
    setPriceInputs(prev => ({ ...prev, [tokenID]: value }))
  }

  const handleListNFT = (tokenID: number) => {
    const priceGNOT = parseFloat(priceInputs[tokenID] || "")
    if (!priceGNOT || priceGNOT <= 0) {
      alert("Please enter a valid price")
      return
    }
    listToken({ tokenID, price: priceGNOT * 1000000 })
  }

  const handleUnlistNFT = (tokenID: number) => {
    cancelListing(tokenID)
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

  const isAlreadyListed = (tokenID: number) => {
    return allListings?.some(l => l.tokenID === tokenID) ?? false
  }

  if (!isConnected || !connectedAddress) {
    return (
      <div className="min-h-screen bg-background">
        <SiteHeader />
        <main className="flex min-h-[calc(100vh-73px)] items-center justify-center px-6">
          <section className="w-full max-w-md rounded-xl border border-border bg-card p-8 text-center">
            <div className="mx-auto mb-5 flex h-12 w-12 items-center justify-center rounded-full bg-secondary text-primary">
              <Sparkles className="h-6 w-6" />
            </div>
            <h1 className="mb-2 text-2xl font-bold">Your profile</h1>
            <p className="text-sm text-muted-foreground">
              Connect Adena Wallet to see your username and NFT collection. Use the button in the header.
            </p>
          </section>
        </main>
      </div>
    )
  }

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

        // Per-token reveal: global reveal OR individually revealed OR golden ticket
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

        next[tokenID] = await generateNFTSVG(tokenID, traits, tokenRevealed, mechanic, instantWin, isGolden)
      }
      setSvgs(next)
      setRevealedMap(nextRevealed)
    }

    loadSvgs()
  }, [ownedTokenIDs, isRevealed])

  return (
    <div className="min-h-screen bg-background">
      <SiteHeader />

      <main className="container mx-auto max-w-5xl px-6 py-10">
        <h1 className="mb-6 text-3xl font-bold tracking-tight">Your Profile</h1>

        <section className="mb-10 grid gap-6 rounded-xl border border-border bg-card p-6 md:grid-cols-2">
          <div>
            <p className="mb-2 text-sm font-medium text-muted-foreground">Wallet address</p>
            <p className="break-all font-mono text-sm text-foreground">{connectedAddress}</p>
          </div>
          <form onSubmit={saveUsername}>
            <label htmlFor="profile-username" className="mb-2 block text-sm font-medium">
              Username
            </label>
            <div className="flex gap-2">
              <input
                id="profile-username"
                value={usernameInput}
                onChange={(event) => setUsernameInput(event.target.value)}
                placeholder="Choose a username"
                maxLength={24}
                required
                className="min-w-0 flex-1 rounded-lg border border-border bg-background px-3 py-2 text-sm outline-none focus:ring-2 focus:ring-primary"
              />
              <button
                type="submit"
                disabled={!usernameInput.trim() || usernameInput.trim() === username}
                className="rounded-lg bg-primary px-4 py-2 text-sm font-semibold text-primary-foreground transition-colors hover:bg-primary/90 disabled:cursor-not-allowed disabled:opacity-50"
              >
                Save
              </button>
            </div>
            <p className="mt-2 text-xs text-muted-foreground">Saved on this device for this wallet.</p>
          </form>
        </section>

        <section className="mb-8">
          <MintCard />
        </section>

        <section>
          <h2 className="mb-4 text-xl font-semibold">Your NFTs ({ownedTokenIDs.length})</h2>

          {tokensLoading || listingsLoading ? (
            <div className="animate-pulse rounded-xl border border-border bg-card p-10 text-center">
              <div className="mx-auto mb-3 h-6 w-40 rounded bg-muted" />
              <div className="mx-auto h-4 w-24 rounded bg-muted" />
            </div>
          ) : null}

          {!tokensLoading && !listingsLoading && ownedTokenIDs.length === 0 && (
            <div className="rounded-xl border border-border bg-card px-6 py-12 text-center">
              <h3 className="mb-2 text-lg font-semibold">No NFTs yet</h3>
              <p className="mb-5 text-sm text-muted-foreground">
                Mint your first NFT to start your collection.
              </p>
              <Link
                to="/"
                className="inline-flex items-center gap-2 rounded-lg bg-primary px-5 py-3 font-semibold text-primary-foreground transition-colors hover:bg-primary/90"
              >
                <Sparkles className="h-4 w-4" />
                Mint NFT
              </Link>
            </div>
          )}

          {!tokensLoading && !listingsLoading && ownedTokenIDs.length > 0 && (
            <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5">
              {ownedTokenIDs.map((tokenID) => {
                const traits = generateNFTTraits(tokenID)
                const tokenRevealed = revealedMap[tokenID] ?? isRevealed
                const svg = svgs[tokenID] || ""
                const isGolden = goldenTicketTokens.includes(tokenID)
                const listed = isAlreadyListed(tokenID)
                const price = priceInputs[tokenID] || ""

                return (
                  <article key={tokenID} className="rounded-xl border border-border bg-card p-3 text-center">
                    <div className="mb-3 aspect-square overflow-hidden rounded-lg bg-background relative group">
                      <div dangerouslySetInnerHTML={{ __html: svg }} />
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
                    <p className="font-mono text-sm font-medium">#{tokenID}</p>
                    {isGolden && (
                      <p className="mt-2 inline-flex items-center gap-1 text-xs text-amber-600">
                        <CheckCircle2 className="h-3.5 w-3.5" />
                        Golden Ticket
                      </p>
                    )}
                    {!tokenRevealed && (
                      <p className="mt-2 text-xs text-purple-600">Mystery Box</p>
                    )}
                    {listed ? (
                      <>
                        <p className="mt-2 text-xs text-green-600 bg-green-50 px-2 py-0.5 rounded-inline">
                          Listed for sale
                        </p>
                        <button
                          onClick={() => handleUnlistNFT(tokenID)}
                          disabled={cancellingPending}
                          className="w-full py-2 text-xs text-red-600 bg-red-50 border border-red-100 rounded mt-1 hover:bg-red-100 transition-colors disabled:opacity-50"
                        >
                          {cancellingPending ? <X className="w-3 h-3 mr-1" /> : <X className="w-3 h-3 mr-1" />} Unlist
                        </button>
                      </>
                    ) : (
                      <>
                        <div className="mt-2 w-full">
                          <input
                            type="number"
                            value={price}
                            onChange={(e) => handlePriceChange(tokenID, e.target.value)}
                            placeholder="Price (GNOT)"
                            className="w-full px-2 py-1 text-xs text-muted-foreground bg-muted border border-border rounded"
                            min="0.01"
                            step="0.01"
                          />
                        </div>
                        <button
                          onClick={() => handleListNFT(tokenID)}
                          disabled={listingPending}
                          className="w-full py-2 text-xs font-bold bg-primary text-primary-foreground rounded mt-1 hover:bg-primary/90 transition-colors disabled:opacity-50"
                        >
                          {listingPending ? <ShoppingCart className="w-3 h-3 mr-1" /> : <ShoppingCart className="w-3 h-3 mr-1" />} List
                        </button>
                      </>
                    )}
                  </article>
                )
              })}
            </div>
          )}
        </section>
      </main>
    </div>
  )
}
