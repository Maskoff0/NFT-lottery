import { useRaffleStatus, useMaxSupply, useTotalSupply, useClaimGrandRaffle, useConnectedAddress, useUserTokens } from "@/hooks/useCompetitionState"
import { Clock, ShieldCheck, Ticket, ArrowRight } from "lucide-react"

export default function RaffleVerifier() {
  const { data: raffleStatus } = useRaffleStatus()
  const { data: maxSupply } = useMaxSupply()
  const { data: totalSupply } = useTotalSupply()
  const { data: userTokens } = useUserTokens(undefined)
  const address = useConnectedAddress()
  const claimGrandRaffle = useClaimGrandRaffle()

  if (!raffleStatus) {
    return (
      <div className="bg-card border border-border rounded-xl p-6 animate-pulse">
        <div className="h-8 bg-muted rounded mb-4 w-full" />
        <div className="h-6 bg-muted rounded mb-4 w-2/3" />
      </div>
    )
  }

  const max = maxSupply ?? 10000
  const current = totalSupply ?? 0
  const remaining = Math.max(max - current, 0)

  const ownedTokenIDs = userTokens?.tokenIDs || []
  const winningTickets = raffleStatus.winningTicketIDs || []
  const userWinningTicket = winningTickets.find(id => ownedTokenIDs.includes(id))
  const canClaim = raffleStatus.drawn && userWinningTicket !== undefined && !!address

  // Dynamic phase derivation from contract booleans
  const phase = raffleStatus.drawn
    ? "Drawn"
    : raffleStatus.secretSeedRevealed
      ? "Seed Revealed"
      : raffleStatus.committed
        ? "Seed Committed"
        : "Awaiting Commit"

  const phaseConfig: Record<string, { label: string; color: string }> = {
    "Awaiting Commit": { label: "Awaiting Commit", color: "text-slate-600" },
    "Seed Committed": { label: "Seed Committed", color: "text-amber-600" },
    "Seed Revealed": { label: "Seed Revealed", color: "text-blue-600" },
    Drawn: { label: "Drawn", color: "text-green-600" },
  }
  const currentPhase = phaseConfig[phase] ?? phaseConfig["Awaiting Commit"]

  return (
    <section className="mb-8">
      <div className="bg-card border border-border rounded-xl p-6">
        <div className="flex items-center justify-between mb-6">
          <div>
            <h2 className="text-lg font-semibold">Grand Raffle</h2>
            <p className="text-sm text-muted-foreground">
              Every minted tokenID is a raffle ticket
            </p>
          </div>
        </div>

        <div className="space-y-5">
          {/* Remaining Supply — dynamic from maxSupply - totalSupply */}
          <div className="flex items-center justify-between p-3 bg-secondary rounded-lg">
            <div className="flex items-center gap-3">
              <Ticket className="w-5 h-5 text-muted-foreground" />
              <span className="text-sm font-medium">Remaining Supply</span>
            </div>
            <span className="text-lg font-mono font-bold">{remaining}</span>
          </div>

          {/* Raffle Status — 4 dynamic phases */}
          <div className="flex items-center justify-between p-3 bg-secondary rounded-lg">
            <div className="flex items-center gap-3">
              <Clock className="w-5 h-5 text-muted-foreground" />
              <span className="text-sm font-medium">Raffle Status</span>
            </div>
            <span className={`text-sm font-medium ${currentPhase.color}`}>
              {currentPhase.label}
            </span>
          </div>

          {/* Winning Tickets — live from WinningTicketIDs() contract getter */}
          <div className="flex items-center justify-between p-3 bg-secondary rounded-lg">
            <div className="flex items-center gap-3">
              <ShieldCheck className="w-5 h-5 text-muted-foreground" />
              <span className="text-sm font-medium">Winning Tickets</span>
            </div>
            <div className="flex gap-1">
              {winningTickets.length > 0 ? (
                winningTickets.map((id) => (
                  <span key={id} className="px-2 py-1 rounded bg-primary/10 text-primary text-xs font-mono">
                    #{id}
                  </span>
                ))
              ) : (
                <span className="text-xs text-muted-foreground">No winning tickets yet</span>
              )}
            </div>
          </div>

          {!raffleStatus.secretSeedRevealed && raffleStatus.committed && (
            <div className="p-4 bg-amber-50 border border-amber-200 rounded-lg">
              <p className="text-sm text-amber-800">
                The secret seed has been committed on-chain. It will be revealed after the mint closes.
              </p>
            </div>
          )}

          {raffleStatus.secretSeedRevealed && !raffleStatus.drawn && (
            <div className="p-4 bg-blue-50 border border-blue-200 rounded-lg">
              <p className="text-sm text-blue-800">
                The secret seed has been revealed. Waiting for the draw to finalize.
              </p>
            </div>
          )}

          {/* Claim button — wired to useClaimGrandRaffle */}
          <button
            disabled={!canClaim}
            onClick={() => {
              if (userWinningTicket !== undefined) {
                claimGrandRaffle.mutate(userWinningTicket)
              }
            }}
            className={`w-full py-3 px-6 rounded-xl font-bold transition-all ${
              canClaim
                ? "bg-primary text-primary-foreground hover:bg-primary/90"
                : "bg-secondary text-secondary-foreground cursor-not-allowed opacity-50"
            }`}
          >
            {raffleStatus.drawn ? (
              <span className="flex items-center justify-center gap-2">
                <ArrowRight className="w-4 h-4" />
                Claim Grand Raffle
              </span>
            ) : (
              <span>Awaiting Draw</span>
            )}
          </button>

          {!raffleStatus.drawn && (
            <div className="mt-6 p-4 bg-blue-50 border border-blue-100 rounded-lg">
              <p className="text-sm text-blue-800">
                Commit-Reveal scheme: The deployer commits a SHA-256 hash of the secret seed before the mint
                closes. After sell-out, the seed is revealed and winning tickets are derived deterministically.
              </p>
            </div>
          )}
        </div>
      </div>
    </section>
  )
}
