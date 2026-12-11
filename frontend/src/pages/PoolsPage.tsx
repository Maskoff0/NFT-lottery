import { Link } from "react-router-dom"
import { PoolBalances } from "@/types"
import { usePoolBalances } from "@/hooks/useCompetitionState"
import { TrendingUp, BarChart2, Percent, Clock } from "lucide-react"

export default function PoolsPage() {
  const { data: balances } = usePoolBalances()

  if (!balances) {
    return (
      <div className="min-h-screen bg-background py-8">
        <div className="container mx-auto px-6 animate-pulse">
          <div className="h-8 bg-muted rounded mb-4 w-1/2" />
          <div className="h-6 bg-muted rounded mb-4 w-1/3" />
        </div>
      </div>
    )
  }

  const total = balances.instant + balances.rarity + balances.grandRaffle

  return (
    <div className="min-h-screen bg-background py-8">
      <div className="container mx-auto px-6">
        <nav className="mb-8 flex items-center gap-1">
          <Link to="/" className="text-sm text-muted-foreground hover:text-foreground transition-colors">
            Home
          </Link>
          <span className="text-xs text-muted-foreground">/</span>
          <span className="text-sm font-medium text-foreground">Pools</span>
        </nav>

        <h1 className="text-3xl font-bold tracking-tight mb-6">Prize Pools</h1>

        {/* Summary cards */}
        <div className="grid md:grid-cols-4 gap-6 mb-8">
          <div className="bg-card border border-border rounded-xl p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-muted-foreground">Instant Win</p>
                <p className="text-2xl font-bold">
                  {(balances.instant / 1000000).toFixed(2)} GNOT
                </p>
              </div>
              <div className="w-10 h-10 rounded-lg bg-purple-100 flex items-center justify-center text-purple-600">
                <TrendingUp className="w-5 h-5" />
              </div>
            </div>
            <p className="text-xs text-muted-foreground mt-3">25% of every mint</p>
          </div>
          <div className="bg-card border border-border rounded-xl p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-muted-foreground">Rarity Race</p>
                <p className="text-2xl font-bold">
                  {(balances.rarity / 1000000).toFixed(2)} GNOT
                </p>
              </div>
              <div className="w-10 h-10 rounded-lg bg-blue-100 flex items-center justify-center text-blue-600">
                <Percent className="w-5 h-5" />
              </div>
            </div>
            <p className="text-xs text-muted-foreground mt-3">25% of every mint</p>
          </div>
          <div className="bg-card border border-border rounded-xl p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-muted-foreground">Grand Raffle</p>
                <p className="text-2xl font-bold">
                  {(balances.grandRaffle / 1000000).toFixed(2)} GNOT
                </p>
              </div>
              <div className="w-10 h-10 rounded-lg bg-orange-100 flex items-center justify-center text-orange-600">
                <BarChart2 className="w-5 h-5" />
              </div>
            </div>
            <p className="text-xs text-muted-foreground mt-3">30% of every mint</p>
          </div>
          <div className="bg-card border border-border rounded-xl p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-muted-foreground">Total Escrow</p>
                <p className="text-2xl font-bold">
                  {(total / 1000000).toFixed(2)} GNOT
                </p>
              </div>
              <div className="w-10 h-10 rounded-lg bg-secondary flex items-center justify-center text-secondary-foreground">
                <Clock className="w-5 h-5" />
              </div>
            </div>
            <p className="text-xs text-muted-foreground mt-3">20% to Treasury</p>
          </div>
        </div>

        {/* Allocation chart */}
        <div className="bg-card border border-border rounded-xl p-6 mb-8">
          <div className="flex items-center justify-between mb-6">
            <h2 className="text-lg font-semibold">Pool Allocation</h2>
            <span className="text-xs font-mono text-muted-foreground">
              Updates every 3s
            </span>
          </div>
          <div className="space-y-4">
            {[1, 2, 3].map((i) => (
              <div key={i} className="animate-pulse" />
            ))}
            <div className="space-y-3 mt-4">
              <div className="flex items-center justify-between text-sm">
                <span className="text-muted-foreground">Instant Win Pool</span>
                <span className="font-mono font-medium">
                  {((balances.instant / total) * 100).toFixed(1)}%
                </span>
              </div>
              <div className="h-2 w-full bg-secondary rounded-full overflow-hidden">
                <div
                  className="h-full bg-gradient-to-r from-purple-500 to-blue-500 transition-all duration-1000"
                  style={{ width: `${(balances.instant / total) * 100}%` }}
                />
              </div>
              <div className="flex items-center justify-between text-sm">
                <span className="text-muted-foreground">Rarity Race Pool</span>
                <span className="font-mono font-medium">
                  {((balances.rarity / total) * 100).toFixed(1)}%
                </span>
              </div>
              <div className="h-2 w-full bg-secondary rounded-full overflow-hidden">
                <div
                  className="h-full bg-gradient-to-r from-blue-500 to-purple-600 transition-all duration-1000"
                  style={{ width: `${(balances.rarity / total) * 100}%` }}
                />
              </div>
              <div className="flex items-center justify-between text-sm">
                <span className="text-muted-foreground">Grand Raffle Pool</span>
                <span className="font-mono font-medium">
                  {((balances.grandRaffle / total) * 100).toFixed(1)}%
                </span>
              </div>
              <div className="h-2 w-full bg-secondary rounded-full overflow-hidden">
                <div
                  className="h-full bg-gradient-to-r from-orange-500 to-red-500 transition-all duration-1000"
                  style={{ width: `${(balances.grandRaffle / total) * 100}%` }}
                />
              </div>
            </div>
          </div>
        </div>

        {/* Pool details */}
        <div className="grid md:grid-cols-3 gap-6">
          {[1, 2, 3].map((i) => (
            <div key={i} className="animate-pulse" />
          ))}
          <div className="bg-card border border-border rounded-xl p-6">
            <h3 className="text-sm font-semibold text-muted-foreground uppercase tracking-wider mb-4 flex items-center gap-2">
              <TrendingUp className="w-3 h-3" /> Instant Win Pool
            </h3>
            <div className="space-y-4">
              <div className="flex items-center justify-between p-3 bg-purple-50 rounded-lg border border-purple-100">
                <span className="text-xs text-muted-foreground">Current balance</span>
                <span className="font-mono font-bold text-purple-600">
                  {(balances.instant / 1000000).toFixed(4)} GNOT
                </span>
              </div>
              <div className="flex items-center justify-between p-3 bg-purple-50 rounded-lg border border-purple-100">
                <span className="text-xs text-muted-foreground">Share of total</span>
                <span className="font-mono font-bold text-purple-600">
                  {((balances.instant / total) * 100).toFixed(1)}%
                </span>
              </div>
              <div className="flex items-center justify-between p-3 bg-purple-50 rounded-lg border border-purple-100">
                <span className="text-xs text-muted-foreground">Payout trigger</span>
                <span className="font-mono font-bold text-purple-600">During mint (1 in 20 odds)</span>
              </div>
            </div>
          </div>
          <div className="bg-card border border-border rounded-xl p-6">
            <h3 className="text-sm font-semibold text-muted-foreground uppercase tracking-wider mb-4 flex items-center gap-2">
              <Percent className="w-3 h-3" /> Rarity Race Pool
            </h3>
            <div className="space-y-4">
              <div className="flex items-center justify-between p-3 bg-blue-50 rounded-lg border border-blue-100">
                <span className="text-xs text-muted-foreground">Current balance</span>
                <span className="font-mono font-bold text-blue-600">
                  {(balances.rarity / 1000000).toFixed(4)} GNOT
                </span>
              </div>
              <div className="flex items-center justify-between p-3 bg-blue-50 rounded-lg border border-blue-100">
                <span className="text-xs text-muted-foreground">Share of total</span>
                <span className="font-mono font-bold text-blue-600">
                  {((balances.rarity / total) * 100).toFixed(1)}%
                </span>
              </div>
              <div className="flex items-center justify-between p-3 bg-blue-50 rounded-lg border border-blue-100">
                <span className="text-xs text-muted-foreground">Payout trigger</span>
                <span className="font-mono font-bold text-blue-600">ClaimSetPrize() after set complete</span>
              </div>
            </div>
          </div>
          <div className="bg-card border border-border rounded-xl p-6">
            <h3 className="text-sm font-semibold text-muted-foreground uppercase tracking-wider mb-4 flex items-center gap-2">
              <BarChart2 className="w-3 h-3" /> Grand Raffle Pool
            </h3>
            <div className="space-y-4">
              <div className="flex items-center justify-between p-3 bg-orange-50 rounded-lg border border-orange-100">
                <span className="text-xs text-muted-foreground">Current balance</span>
                <span className="font-mono font-bold text-orange-600">
                  {(balances.grandRaffle / 1000000).toFixed(4)} GNOT
                </span>
              </div>
              <div className="flex items-center justify-between p-3 bg-orange-50 rounded-lg border border-orange-100">
                <span className="text-xs text-muted-foreground">Share of total</span>
                <span className="font-mono font-bold text-orange-600">
                  {((balances.grandRaffle / total) * 100).toFixed(1)}%
                </span>
              </div>
              <div className="flex items-center justify-between p-3 bg-orange-50 rounded-lg border border-orange-100">
                <span className="text-xs text-muted-foreground">Payout trigger</span>
                <span className="font-mono font-bold text-orange-600">ClaimGrandRaffle() after draw</span>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}