import { usePoolBalancesWS } from "@/hooks/useCompetitionState"
import { TrendingUp, Coins, Sparkles, Wifi, WifiOff } from "lucide-react"

const pools = [
  { key: "instant", label: "Instant Win", icon: <Sparkles size={20} />, color: "text-purple-600", pct: 25 },
  { key: "rarity", label: "Rarity Race", icon: <Coins size={20} />, color: "text-blue-600", pct: 25 },
  { key: "grandRaffle", label: "Grand Raffle", icon: <TrendingUp size={20} />, color: "text-orange-600", pct: 30 },
]

export default function PrizeTicker() {
  const { data: balances, isLoading, error, isConnected } = usePoolBalancesWS()

  if (isLoading || !balances) {
    return (
      <div className="bg-card border border-border rounded-xl p-6 animate-pulse">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Wifi className="w-4 h-4 animate-pulse" />
            <span className="text-xs font-medium text-muted-foreground">Connecting to prize stream…</span>
          </div>
          <div className="flex gap-4">
            {[1, 2, 3].map((i) => (
              <div key={i} className="flex-1 h-12 bg-muted rounded-lg" />
            ))}
          </div>
        </div>
      </div>
    )
  }

  const total = balances.instant + balances.rarity + balances.grandRaffle

  return (
    <section className="mb-8">
      <div className="flex items-center justify-between mb-4">
        <h2 className="text-lg font-semibold">Live Prize Ticker</h2>
        <div className="flex items-center gap-2 text-xs font-mono">
          {isConnected ? (
            <>
              <Wifi className="w-3 h-3 text-green-600" />
              <span className="text-green-600">live stream</span>
            </>
          ) : error ? (
            <>
              <WifiOff className="w-3 h-3 text-red-600" />
              <span className="text-red-600">polling fallback</span>
            </>
          ) : (
            <>
              <Wifi className="w-3 h-3 text-yellow-600 animate-pulse" />
              <span className="text-yellow-600">connecting…</span>
            </>
          )}
        </div>
      </div>

      {error && (
        <div className="mb-4 p-3 bg-amber-50 border border-amber-200 rounded-lg text-amber-800 text-sm">
          {error}
        </div>
      )}

      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        {pools.map((pool) => {
          const amount = pool.key === "instant" ? balances.instant : pool.key === "rarity" ? balances.rarity : balances.grandRaffle
          const pctOfTotal = total > 0 ? (amount / total) * 100 : 0
          return (
            <div key={pool.key} className="bg-card border border-border rounded-xl p-5 flex flex-col">
              <div className="flex items-center justify-between mb-3">
                <div className="flex items-center gap-2">
                  {pool.icon}
                  <span className="text-sm font-medium">{pool.label}</span>
                </div>
                <span className={`${pool.color} text-sm font-semibold`}>
                  {pool.pct}%
                </span>
              </div>
              <div className="text-2xl font-bold mb-1">
                {(amount / 1000000).toFixed(2)} GNOT
              </div>
              <div className="text-xs text-muted-foreground">
                {pctOfTotal.toFixed(1)}% of total pool
              </div>
              <div className="mt-2 h-1.5 w-full bg-secondary rounded-full overflow-hidden">
                <div
                  className="h-full bg-gradient-to-r from-purple-500 to-blue-500 transition-all duration-1000"
                  style={{ width: `${pctOfTotal}%` }}
                />
              </div>
            </div>
          )
        })}
      </div>

      <div className="mt-4 pt-4 border-t border-border">
        <div className="flex items-center justify-between text-sm">
          <span className="text-muted-foreground">Total Escrow</span>
          <span className="font-semibold">
            {(total / 1000000).toFixed(2)} GNOT
          </span>
        </div>
      </div>
    </section>
  )
}