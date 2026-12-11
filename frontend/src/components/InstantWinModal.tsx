import { X, CheckCircle2, XCircle, RefreshCw, ArrowRight } from "lucide-react"
import { Link } from "react-router-dom"

interface InstantWinModalProps {
  isOpen: boolean
  onClose: () => void
  instantWinResult: { won: boolean; tokenID: number } | null
  tokenID?: number | null
  onRetry: () => void
}

export default function InstantWinModal({
  isOpen,
  onClose,
  instantWinResult,
  tokenID,
  onRetry,
}: InstantWinModalProps) {
  if (!isOpen) return null

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center">
      <div className="absolute inset-0 bg-black/60 backdrop-blur-sm" onClick={onClose} />

      <div className="bg-card border border-border rounded-2xl p-8 w-full max-w-md shadow-2xl animate-in fade-in slide-in-from-bottom-4 duration-300">
        <div className="flex items-center justify-between mb-6">
          <h2 className="text-xl font-bold">Instant Win Result</h2>
          <button onClick={onClose} className="hover:text-muted-foreground transition-colors">
            <X className="w-5 h-5" />
          </button>
        </div>

        {instantWinResult ? (
          instantWinResult.won ? (
            <div className="text-center space-y-4">
              <div className="w-20 h-20 rounded-full bg-green-100 flex items-center justify-center mx-auto mb-4 animate-bounce">
                <CheckCircle2 className="w-10 h-10 text-green-600" />
              </div>
              <h3 className="text-2xl font-bold text-green-700">Instant Win!</h3>
              <p className="text-muted-foreground">
                You won the instant prize. Token ID: <span className="font-mono">{instantWinResult.tokenID}</span>
              </p>
              <div className="flex flex-col gap-2">
                <button
                  onClick={onRetry}
                  className="w-full py-3 px-6 bg-green-600 text-white rounded-xl font-bold hover:bg-green-700 transition-colors"
                >
                  Mint Again
                </button>
                {tokenID && (
                  <Link
                    to="/marketplace"
                    className="w-full py-3 px-6 bg-blue-600 text-white rounded-xl font-bold hover:bg-blue-700 transition-colors text-center"
                  >
                    <ArrowRight className="w-4 h-4 mr-2" /> List on Marketplace
                  </Link>
                )}
              </div>
            </div>
          ) : (
            <div className="text-center space-y-4">
              <div className="w-20 h-20 rounded-full bg-red-100 flex items-center justify-center mx-auto mb-4 animate-pulse">
                <XCircle className="w-10 h-10 text-red-600" />
              </div>
              <h3 className="text-2xl font-bold text-red-700">Try Again</h3>
              <p className="text-muted-foreground">
                Better luck next time. The Instant Win roll didn't hit this time.
              </p>
              <div className="flex flex-col gap-2">
                <button
                  onClick={onRetry}
                  className="w-full py-3 px-6 bg-primary text-primary-foreground rounded-xl font-bold hover:bg-primary/90 transition-colors"
                >
                  Mint Again
                </button>
                {tokenID && (
                  <Link
                    to="/marketplace"
                    className="w-full py-3 px-6 bg-blue-600 text-white rounded-xl font-bold hover:bg-blue-700 transition-colors text-center"
                  >
                    <ArrowRight className="w-4 h-4 mr-2" /> List on Marketplace
                  </Link>
                )}
              </div>
            </div>
          )
        ) : (
          <div className="text-center space-y-6">
            <div className="w-16 h-16 rounded-full bg-primary/10 flex items-center justify-center mx-auto text-primary">
              <RefreshCw className="w-8 h-8 animate-spin" />
            </div>
            <p className="text-muted-foreground">Rolling...</p>
          </div>
        )}
      </div>
    </div>
  )
}
