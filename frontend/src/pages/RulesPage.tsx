import { Link } from "react-router-dom"
import { PoolBalances, RaffleStatus } from "@/types"
import { usePoolBalances, useRaffleStatus } from "@/hooks/useCompetitionState"
import { List, Ticket, Clock, ShieldCheck, Sparkles } from "lucide-react"

export default function RulesPage() {
  const { data: balances } = usePoolBalances()
  const { data: raffleStatus } = useRaffleStatus()
  const total = balances ? balances.instant + balances.rarity + balances.grandRaffle : 0

  return (
    <div className="min-h-screen bg-background py-8">
      <div className="container mx-auto px-6">
        <nav className="mb-8 flex items-center gap-1">
          <Link to="/" className="text-sm text-muted-foreground hover:text-foreground transition-colors">
            Home
          </Link>
          <span className="text-xs text-muted-foreground">/</span>
          <span className="text-sm font-medium text-foreground">Rules</span>
        </nav>

        <h1 className="text-3xl font-bold tracking-tight mb-6">Competition Rules</h1>

        <div className="grid md:grid-cols-2 gap-6">
          {/* Overview */}
          <div className="bg-card border border-border rounded-xl p-6">
            <h2 className="text-lg font-semibold mb-4 flex items-center gap-2">
              <ShieldCheck className="w-4 h-4" /> Overview
            </h2>
            <p className="text-muted-foreground mb-4">
              The Gno.land 3-in-1 NFT Competition combines three distinct competition mechanics into a single
              pre-made NFT drop. Every mint fee (1 GNOT = 1,000,000 ugnot) is split atomically into four
              accounting buckets inside the Realm's Mint() function.
            </p>
            <h3 className="text-sm font-semibold mb-2">Fee Split</h3>
            <ul className="space-y-2 text-sm text-muted-foreground">
              <li className="flex justify-between">Treasury/Creator: <span>20%</span></li>
              <li className="flex justify-between">Instant Win Pool: <span>25%</span></li>
              <li className="flex justify-between">Rarity Race Pool: <span>25%</span></li>
              <li className="flex justify-between">Grand Raffle Pool: <span>30%</span></li>
            </ul>
          </div>

          {/* Current pools */}
          <div className="bg-card border border-border rounded-xl p-6">
            <h2 className="text-lg font-semibold mb-4 flex items-center gap-2">
              <List className="w-4 h-4" /> Live Prize Pools
            </h2>
            <div className="space-y-4">
              <div className="flex items-center justify-between p-3 bg-secondary rounded-lg">
                <span className="text-sm">Instant Win Pool</span>
                <span className="font-mono text-sm">
                  {balances ? ((balances.instant / 1000000).toFixed(2)) : "--"} GNOT
                </span>
              </div>
              <div className="flex items-center justify-between p-3 bg-secondary rounded-lg">
                <span className="text-sm">Rarity Race Pool</span>
                <span className="font-mono text-sm">
                  {balances ? ((balances.rarity / 1000000).toFixed(2)) : "--"} GNOT
                </span>
              </div>
              <div className="flex items-center justify-between p-3 bg-secondary rounded-lg">
                <span className="text-sm">Grand Raffle Pool</span>
                <span className="font-mono text-sm">
                  {balances ? ((balances.grandRaffle / 1000000).toFixed(2)) : "--"} GNOT
                </span>
              </div>
              <div className="pt-2 border-t border-border">
                <span className="text-xs text-muted-foreground block mb-1">Total Escrow</span>
                <span className="font-semibold font-mono text-sm">
                  {(total / 1000000).toFixed(2)} GNOT
                </span>
              </div>
            </div>
          </div>
        </div>

        {/* Mechanics */}
        <div className="mt-12">
          <h2 className="text-2xl font-bold mb-6">Competition Mechanics</h2>
          <div className="grid md:grid-cols-3 gap-6">
            <div className="bg-card border border-border rounded-xl p-6">
              <h3 className="text-lg font-semibold mb-2 text-purple-600 flex items-center gap-2">
                <Sparkles className="w-4 h-4" /> Instant Win (25% of Pool)
              </h3>
              <p className="text-sm text-muted-foreground mb-4">
                Every mint triggers a bounded pseudo-random roll. If the roll hits the target threshold
                (approximately 1 in 20 odds), the minter wins an immediate microprize from the Instant Win Pool.
              </p>
              <div className="pt-2 border-t border-border/50">
                <p className="text-xs text-muted-foreground font-semibold mb-1">Payout timing</p>
                <p className="text-xs text-muted-foreground">Immediate — within seconds of block confirmation</p>
              </div>
            </div>
            <div className="bg-card border border-border rounded-xl p-6">
              <h3 className="text-lg font-semibold mb-2 text-blue-600 flex items-center gap-2">
                <Ticket className="w-4 h-4" /> Rarity Race (25% of Pool)
              </h3>
              <p className="text-sm text-muted-foreground mb-4">
                Pre-made artwork contains hidden "Golden Ticket" traits. The first wallet to collect a complete
                set (e.g., Fire + Ice + Void) wins by invoking ClaimSetPrize(). The Realm verifies ownership and
                on-chain trait hashes before payout.
              </p>
              <div className="pt-2 border-t border-border/50">
                <p className="text-xs text-muted-foreground font-semibold mb-1">Payout timing</p>
                <p className="text-xs text-muted-foreground">After reveal — claim once set is complete</p>
              </div>
            </div>
            <div className="bg-card border border-border rounded-xl p-6">
              <h3 className="text-lg font-semibold mb-2 text-orange-600 flex items-center gap-2">
                <Clock className="w-4 h-4" /> Grand Raffle (30% of Pool)
              </h3>
              <p className="text-sm text-muted-foreground mb-4">
                Every minted tokenID acts as a raffle ticket. Once TotalSupply == MaxSupply or block height
                passes endBlock, 1–3 winning IDs are drawn using a commit-reveal randomness scheme. The verified
                owner claims the accumulated Grand Raffle Pool.
              </p>
              <div className="pt-2 border-t border-border/50">
                <p className="text-xs text-muted-foreground font-semibold mb-1">Payout timing</p>
                <p className="text-xs text-muted-foreground">After sell-out / seed reveal</p>
              </div>
            </div>
          </div>
        </div>

        {/* Reveal */}
        <div className="mt-12 bg-card border border-border rounded-xl p-8">
          <h2 className="text-xl font-semibold mb-4">Blind Mint & Delayed Reveal</h2>
          <p className="text-muted-foreground mb-4">
            To prevent metadata sniping during the Rarity Race, the frontend inspects the Realm's boolean
            <code className="text-primary">isRevealed</code> flag on load. While <span className="text-primary">false</span>,
            unrevealed placeholder cards are displayed in "Mystery Mode." Once <span className="text-primary">true</span>,
            the on-chain reveal offset maps each tokenID to its true IPFS metadata file.
          </p>
        </div>
      </div>
    </div>
  )
}