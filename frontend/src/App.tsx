import { PoolBalances, Token, RaffleStatus } from "@/types"
import PrizeTicker from "@/components/PrizeTicker"
import MintCard from "@/components/MintCard"
import RarityTracker from "@/components/RarityTracker"
import RaffleVerifier from "@/components/RaffleVerifier"
import { SiteHeader } from "@/components/SiteHeader"
import { Link } from "react-router-dom"

export default function App() {
  return (
    <main className="min-h-screen bg-background">
      <SiteHeader />

      <div className="container mx-auto px-6 py-8">
        <section className="mb-12">
          <div className="grid md:grid-cols-2 gap-8 items-start">
            <div>
              <h1 className="text-3xl font-bold tracking-tight mb-4">3-in-1 NFT Lottary</h1>
              <p className="text-lg text-muted-foreground max-w-lg">
                Mint NFTs and compete across Instant Win, Rarity Race, and Grand Raffle
                mechanics. Every mint fee is split into prize pools paid out automatically on-chain.
              </p>
            </div>
            <div className="flex items-center justify-end">
              <div className="h-32 w-full md:w-64 bg-grid rounded-xl p-4 opacity-50 border border-border/30">
                <div className="text-xs font-mono text-muted-foreground">gno.land Realm Active</div>
              </div>
            </div>
          </div>
        </section>

        <section className="mb-12">
          <PrizeTicker />
        </section>

        <div className="grid lg:grid-cols-3 gap-8">
          <div className="lg:col-span-2">
            <section className="mb-8">
              <MintCard />
            </section>
            <section className="mb-8">
              <RarityTracker />
            </section>
          </div>
          <div className="lg:col-span-1">
            <section className="mb-8">
              <RaffleVerifier />
            </section>
          </div>
        </div>

        <footer className="mt-16 border-t border-border pt-8">
          <div className="container mx-auto px-6 py-6">
            <div className="flex flex-col md:flex-row justify-between items-center gap-4 text-sm text-muted-foreground">
              <p>
                Built on <a href="https://gno.land" className="hover:text-foreground" target="_blank" rel="noopener noreferrer">Gno.land</a>
              </p>
              <p className="text-center md:text-left">
                Trustless verification via{" "}
                <a href="#" className="hover:text-foreground">gnoweb Render()</a>
              </p>
              <div className="flex gap-4">
                <Link to="/rules" className="hover:text-foreground">Rules</Link>
                <Link to="/winners" className="hover:text-foreground">Winners</Link>
                <Link to="/pools" className="hover:text-foreground">Pools</Link>
                <Link to="/profile" className="hover:text-foreground">Profile</Link>
                <Link to="/marketplace" className="hover:text-foreground">Marketplace</Link>
              </div>
            </div>
          </div>
        </footer>
      </div>
    </main>
  )
}