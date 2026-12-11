import { Link } from "react-router-dom"
import { RaffleStatus, Token } from "@/types"
import { useRaffleStatus, useUserTokens, useClaimGrandRaffle } from "@/hooks/useCompetitionState"
import { useConnectedAddress } from "@/hooks/useCompetitionState"
import { Trophy, CheckCircle2, ArrowRight, Users } from "lucide-react"

export default function WinnersPage() {
  const { data: raffleStatus } = useRaffleStatus()
  const { data: userTokens, isLoading } = useUserTokens(null)
  const address = useConnectedAddress()
  const claimGrandRaffle = useClaimGrandRaffle()

  if (isLoading) {
    return (
      <div className="min-h-screen bg-background py-8">
        <div className="container mx-auto px-6 animate-pulse">
          <div className="h-8 bg-muted rounded mb-4 w-1/2" />
          <div className="h-6 bg-muted rounded mb-4 w-1/3" />
        </div>
      </div>
    )
  }

  const ownedTokenIDs = userTokens?.tokenIDs || []
  const winningTickets = raffleStatus?.winningTicketIDs || []
  const userWinningTicket = winningTickets.find(id => ownedTokenIDs.includes(id))

  return (
    <div className="min-h-screen bg-background py-8">
      <div className="container mx-auto px-6">
        <nav className="mb-8 flex items-center gap-1">
          <Link to="/" className="text-sm text-muted-foreground hover:text-foreground transition-colors">
            Home
          </Link>
          <span className="text-xs text-muted-foreground">/</span>
          <span className="text-sm font-medium text-foreground">Winners</span>
        </nav>

        <h1 className="text-3xl font-bold tracking-tight mb-6">Winners & Raffle Results</h1>

        {/* Raffle drawing status */}
        <div className="mb-8 bg-card border border-border rounded-xl p-6">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h2 className="text-lg font-semibold flex items-center gap-2">
                <Trophy className="w-4 h-4" /> Grand Raffle Status
              </h2>
              <p className="text-sm text-muted-foreground">
                Winning tickets drawn via commit-reveal randomness scheme
              </p>
            </div>
            <span className={`px-3 py-1 rounded-full text-xs font-bold border ${
              raffleStatus?.drawn ? "bg-green-100 text-green-700 border-green-200" : raffleStatus?.secretSeedRevealed ? "bg-blue-100 text-blue-700 border-blue-200" : raffleStatus?.committed ? "bg-amber-100 text-amber-700 border-amber-200" : "bg-slate-100 text-slate-700 border-slate-200"
            }`}>
              {raffleStatus?.drawn ? "Drawn" : raffleStatus?.secretSeedRevealed ? "Seed Revealed" : raffleStatus?.committed ? "Seed Committed" : "Awaiting Commit"}
            </span>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div className="space-y-3">
              <h3 className="text-sm font-semibold text-muted-foreground uppercase tracking-wider">Winning Ticket IDs</h3>
              <div className="flex flex-wrap gap-2">
                {winningTickets.length > 0 ? (
                  winningTickets.map((id) => (
                    <span key={id} className="px-3 py-1 rounded bg-primary/10 text-primary text-xs font-mono border border-primary/20">
                      #{id}
                    </span>
                  ))
                ) : (
                  <span className="text-sm text-muted-foreground">No winning tickets yet</span>
                )}
              </div>
            </div>
            <div className="space-y-3">
              <h3 className="text-sm font-semibold text-muted-foreground uppercase tracking-wider">Your Tickets</h3>
              <div className="flex flex-wrap gap-2">
                {ownedTokenIDs.length > 0 ? (
                  ownedTokenIDs.map((id) => {
                    const isWinner = winningTickets.includes(id)
                    return (
                      <span
                        key={id}
                        className={`px-3 py-1 rounded text-xs font-mono border ${
                          isWinner
                            ? "bg-green-50 text-green-700 border-green-200"
                            : "bg-secondary text-secondary-foreground border-border"
                        }`}
                      >
                        #{id}{isWinner ? " <|unk|>" : ""}
                      </span>
                    )
                  })
                ) : (
                  <span className="text-sm text-muted-foreground">No tickets owned</span>
                )}
              </div>
              {!address && (
                <p className="text-xs text-muted-foreground mt-2">Connect wallet to view your tickets</p>
              )}
            </div>
          </div>

          {raffleStatus?.drawn && (
            <div className="mt-6 p-4 bg-green-50 border border-green-100 rounded-lg">
              <div className="flex items-center gap-2 text-sm">
                <CheckCircle2 className="w-4 h-4 text-green-600" />
                <span className="text-green-700 font-medium">
                  Raffle has been drawn! Check if your ticket is a winner above.
                </span>
              </div>
            </div>
          )}
        </div>

        {/* Claim section */}
        <div className="bg-card border border-border rounded-xl p-6">
          <h2 className="text-lg font-semibold mb-4 flex items-center gap-2">
            <ArrowRight className="w-4 h-4" /> Claim Grand Raffle Prize
          </h2>
          <p className="text-muted-foreground mb-4">
            If you own a winning tokenID, claim the accumulated Grand Raffle Pool (30% of all mint fees).
          </p>
          {!address ? (
            <div className="p-4 bg-muted rounded-lg text-center text-sm text-muted-foreground">
              Connect Adena Wallet to claim your prize
            </div>
          ) : raffleStatus?.drawn ? (
            <div className="flex items-center gap-3">
              <span className="text-sm text-muted-foreground">
                Owning winning ticket: {winningTickets.length > 0 ? "Yes" : "No"}
              </span>
              <button
                className="px-4 py-2 bg-primary text-primary-foreground rounded-md text-sm font-medium hover:bg-primary/90 transition-colors disabled:opacity-50"
                disabled={!winningTickets.some((id) => ownedTokenIDs.includes(id))}
                onClick={() => {
                  if (userWinningTicket !== undefined) {
                    claimGrandRaffle.mutate(userWinningTicket)
                  }
                }}
              >
                Claim Prize
              </button>
            </div>
          ) : (
            <div className="p-4 bg-amber-50 border border-amber-100 rounded-lg text-center text-sm text-amber-700">
              Raffle not yet drawn. Check back after the seed is revealed.
            </div>
          )}
        </div>
      </div>
    </div>
  )
}