import { Link, useLocation } from "react-router-dom"
import { LogOut } from "lucide-react"
import { ConnectButton } from "@/components/ConnectButton"
import { useWallet } from "@/hooks/useCompetitionState"

const navLinks = [
  { to: "/", label: "Dashboard" },
  { to: "/marketplace", label: "Marketplace" },
  { to: "/rules", label: "Rules" },
  { to: "/winners", label: "Winners" },
  { to: "/pools", label: "Pools" },
  { to: "/profile", label: "Profile" },
]

export function SiteHeader() {
  const { pathname } = useLocation()
  const { isConnected, disconnect } = useWallet()
  const currentPath = pathname.replace(/\/+$/, "") || "/"

  return (
    <header className="sticky top-0 z-50 border-b border-border bg-background">
      <div className="container mx-auto flex flex-wrap items-center justify-between gap-4 px-6 py-4">
        <Link to="/" className="flex items-center gap-2 text-xl font-bold tracking-tight">
          <span className="flex h-6 w-6 items-center justify-center rounded-lg bg-primary text-[10px] font-black text-primary-foreground">
            G
          </span>
          Gno NFT Lottery
        </Link>
        <nav className="order-3 flex w-full flex-wrap items-center justify-center gap-x-5 gap-y-2 text-sm font-medium text-muted-foreground md:order-none md:w-auto md:flex-1">
          {navLinks
            .filter(({ to }) => to !== currentPath)
            .map(({ to, label }) => (
              <Link key={to} to={to} className="transition-colors hover:text-foreground">
                {label}
              </Link>
            ))}
        </nav>
        <div className="order-2 ml-auto md:order-none md:ml-0">
          {isConnected ? (
            <button
              onClick={() => disconnect()}
              className="inline-flex items-center gap-2 px-3 py-2 text-sm font-medium text-muted-foreground transition-colors hover:text-foreground"
            >
              <LogOut className="h-4 w-4" />
              Disconnect
            </button>
          ) : (
            <ConnectButton compact />
          )}
        </div>
      </div>
    </header>
  )
}
