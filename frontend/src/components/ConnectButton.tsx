import { useWallet } from "@/hooks/useCompetitionState"
import { WalletErrorBanner } from "@/components/WalletErrorBanner"
import { PlusCircle, X, RefreshCw, CircleDot } from "lucide-react"
import { useCallback, useState } from "react"

interface ConnectButtonProps {
  className?: string
  compact?: boolean
  showErrorBanner?: boolean
  onConnected?: () => void
}

export function ConnectButton({
  className,
  compact = false,
  showErrorBanner = true,
  onConnected,
}: ConnectButtonProps) {
  const { isConnected, address, connect, disconnect, isInstalled } =
    useWallet()
  const [connecting, setConnecting] = useState(false)
  const [walletError, setWalletError] = useState<{
    code: string
    message: string
    retryable: boolean
  } | null>(null)

  const handleConnect = useCallback(async () => {
    setWalletError(null)
    setConnecting(true)
    try {
      await connect()
      if (onConnected) onConnected()
    } catch (e: unknown) {
      const error = e instanceof Error ? e : new Error("Failed to connect wallet. Please try again.")
      setWalletError({
        code: "WALLET_CONNECTION_REFUSED",
        message: error.message,
        retryable: true,
      })
    } finally {
      setConnecting(false)
    }
  }, [connect, onConnected])

  const handleDisconnect = useCallback(() => {
    setWalletError(null)
    disconnect()
  }, [disconnect])

  if (isConnected && address) {
    return (
      <div className="flex items-center gap-2">
        <span className="flex items-center gap-1 px-2 py-1 rounded-full text-xs font-medium border border-green-200 text-green-700 bg-green-50">
          <CircleDot className="w-2.5 h-2.5" />
          Connected: {address.slice(0, 6)}…{address.slice(-4)}
        </span>
        <button
          onClick={handleDisconnect}
          className="text-xs font-medium text-red-600 hover:text-red-800 underline-offset-4 hover:underline px-2 py-1"
        >
          <X className="w-3 h-3" /> Disconnect
        </button>
      </div>
    )
  }

  return (
    <div className={`flex flex-col gap-2 ${compact ? "items-end" : "w-full items-center"}`}>
      {showErrorBanner && walletError && (
        <WalletErrorBanner
          error={walletError}
          onDismiss={() => setWalletError(null)}
          onRetry={handleConnect}
        />
      )}
      {isInstalled ? (
        <>
          <button
            onClick={handleConnect}
            disabled={connecting}
            className={`inline-flex items-center justify-center rounded-xl bg-primary font-bold text-primary-foreground transition-colors hover:bg-primary/90 disabled:cursor-wait disabled:opacity-50 ${
              compact ? "w-auto px-4 py-2 text-sm" : "w-full px-6 py-3"
            } ${className || ""}`}
          >
            {connecting ? (
              <><RefreshCw className="mr-2 h-4 w-4 animate-spin" /> Approve in Adena...</>
            ) : (
              <><PlusCircle className="mr-2 h-5 w-5" /> Connect Adena Wallet</>
            )}
          </button>
          {connecting && (
            <p className="text-xs text-muted-foreground" role="status">
              Waiting for wallet approval. Complete the request in the Adena extension.
            </p>
          )}
        </>
      ) : (
        <a
          href="https://adena.app/"
          target="_blank"
          rel="noopener noreferrer"
          className={`inline-flex items-center justify-center rounded-xl bg-secondary font-bold text-secondary-foreground transition-colors hover:bg-secondary/80 ${
            compact ? "w-auto px-4 py-2 text-sm" : "w-full px-6 py-3"
          } ${className || ""}`}
        >
          Install Adena Wallet
        </a>
      )}
    </div>
  )
}
