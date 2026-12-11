import { useState } from "react"
import { Link } from "react-router-dom"
import { Plus, RefreshCw, CircleDot, ArrowRight } from "lucide-react"
import { useMint, useMaxSupply, useTotalSupply, useConnectedAddress, useWallet, useMintPrice } from "@/hooks/useCompetitionState"

export default function MintCard() {
  const { isConnected, error: walletStateError } = useWallet()
  const connectedAddress = useConnectedAddress()
  const { data: maxSupply } = useMaxSupply()
  const { data: totalSupply } = useTotalSupply()
  const { data: mintPriceUgnot } = useMintPrice()
  const mint = useMint()

  const [mintError, setMintError] = useState<string | null>(null)

  const remaining = Math.max((maxSupply ?? 10000) - (totalSupply ?? 0), 0)
  const isSoldOut = remaining === 0
  const mintPriceGNOT = mintPriceUgnot ? (mintPriceUgnot / 1000000).toFixed(2) : "--"

  const handleMint = async () => {
    setMintError(null)

    try {
      const result = await mint.mutateAsync()
      if (!result.success) {
        setMintError(result.error || "Mint failed")
        return
      }
      // The on-chain Mint() is void: tokenID and instantWin are not returned by the contract.
      // The UI re-fetches user tokens via React Query invalidation; check Profile/Winners pages.
    } catch (err) {
      setMintError(err instanceof Error ? err.message : "Mint failed")
    }
  }

  return (
    <section className="mb-8">
      <div className="bg-card border border-border rounded-xl p-6">
        <div className="flex flex-col items-center justify-between gap-4">
          <div>
            <h2 className="text-lg font-semibold">Mint & Instant Win</h2>
            <span className={`flex items-center gap-1 px-2 py-1 rounded-full text-xs font-medium border ${
              isConnected
                ? "border-green-200 text-green-700 bg-green-50"
                : "border-red-200 text-red-700 bg-red-50"
            }`}>
              <CircleDot className="w-2.5 h-2.5" />
              {isConnected ? "Wallet Connected" : "Wallet Disconnected"}
            </span>
          </div>
        </div>

        {walletStateError && (
          <div className="mt-4 p-3 bg-red-50 border border-red-200 rounded-lg text-red-800 text-sm">
            {walletStateError.message}
          </div>
        )}

        {/* Mint info */}
        <div className="mt-6 grid grid-cols-2 md:grid-cols-4 gap-4 text-sm">
          <div className="p-3 bg-secondary rounded-lg">
            <p className="text-xs text-muted-foreground">Mint Price</p>
            <p className="font-mono font-bold">{mintPriceGNOT} GNOT</p>
          </div>
          <div className="p-3 bg-secondary rounded-lg">
            <p className="text-xs text-muted-foreground">Remaining Supply</p>
            <p className="font-mono font-bold">{remaining}</p>
          </div>
          <div className="p-3 bg-secondary rounded-lg">
            <p className="text-xs text-muted-foreground">Instant Win Odds</p>
            <p className="font-mono font-bold">1 in 20</p>
          </div>
        </div>

        {mintError && (
          <div className="mt-4 p-3 bg-red-50 border border-red-200 rounded-lg text-red-800 text-sm">
            {mintError}
          </div>
        )}

        {mint.isSuccess && !mint.isPending && mint.data && (
          <div className="mt-6 p-4 bg-green-50 border border-green-100 rounded-lg">
            <div className="flex items-center gap-2 mb-3">
              <span className="text-sm font-medium text-green-800">Mint successful!</span>
            </div>
            <div className="flex gap-2">
              <Link
                to="/profile"
                className="flex-1 bg-primary text-primary-foreground text-center py-2 px-4 rounded-lg text-sm font-bold hover:bg-primary/90 transition-colors"
              >
                <ArrowRight className="w-4 h-4 mr-2" /> View Profile
              </Link>
            </div>
          </div>
        )}

        <div className="mt-6">
          <button
            onClick={handleMint}
            disabled={!isConnected || mint.isPending || isSoldOut}
            className={`w-full py-3 px-6 rounded-xl font-bold transition-all disabled:opacity-50 ${
              !isConnected || isSoldOut
                ? "bg-secondary text-secondary-foreground cursor-not-allowed"
                : mint.isPending
                ? "bg-primary/60 text-primary-foreground cursor-wait"
                : "bg-primary text-primary-foreground hover:bg-primary/90 shadow-lg shadow-primary/20"
            }`}
          >
            {mint.isPending ? (
              <>
                <RefreshCw className="w-4 h-4 mr-2 animate-spin" />
                Minting...
              </>
            ) : isSoldOut ? (
              "Sold Out"
            ) : (
              <>
                <Plus className="w-4 h-4 mr-2" />
                Mint NFT
              </>
            )}
          </button>
          {!isConnected && (
            <p className="mt-2 text-xs text-muted-foreground text-center">
              Connect your wallet to mint NFTs.
            </p>
          )}
        </div>
      </div>
    </section>
  )
}
