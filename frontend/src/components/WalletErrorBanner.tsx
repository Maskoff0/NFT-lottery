import { AlertCircle, AlertTriangle, RefreshCw, X } from "lucide-react"

interface WalletErrorBannerProps {
  error: { code: string; message: string; retryable: boolean } | null
  onDismiss?: () => void
  onRetry?: () => void
}

export function WalletErrorBanner({
  error,
  onDismiss,
  onRetry,
}: WalletErrorBannerProps) {
  if (!error) return null

  const isRetryable = error.retryable && !!onRetry

  return (
    <div
      className={`rounded-lg border p-4 mb-6 flex items-start gap-3 ${
        error.code === "WALLET_NOT_INSTALLED"
          ? "bg-amber-50 border-amber-200 text-amber-800"
          : error.code === "WALLET_USER_REJECTED"
            ? "bg-orange-50 border-orange-200 text-orange-800"
            : error.code === "WALLET_NETWORK_MISMATCH"
              ? "bg-blue-50 border-blue-200 text-blue-800"
              : error.code === "WALLET_TIMEOUT"
                ? "bg-purple-50 border-purple-200 text-purple-800"
                : "bg-red-50 border-red-200 text-red-800"
      }`}
    >
      <div className="flex-shrink-0 mt-0.5">
        {error.code === "WALLET_NOT_INSTALLED" ? (
          <AlertTriangle className="w-5 h-5" />
        ) : (
          <AlertCircle className="w-5 h-5" />
        )}
      </div>
      <div className="min-w-0 flex-1">
        <h3 className="text-sm font-semibold">{error.code
          .replace("WALLET_", "")
          .replace(/_/g, " ")
          .toLowerCase()}</h3>
        <p className="text-sm mt-0.5">{error.message}</p>
      </div>
      <div className="ml-2 flex flex-col gap-1.5">
        {isRetryable && (
          <button
            onClick={onRetry}
            className="inline-flex items-center gap-1.5 text-xs font-medium px-2 py-1.5 rounded hover:opacity-80 transition-opacity"
          >
            <RefreshCw className="w-3 h-3" /> Retry
          </button>
        )}
        {onDismiss ? (
          <button
            onClick={onDismiss}
            className="inline-flex items-center gap-1 text-xs font-medium px-2 py-1.5 rounded hover:opacity-80 transition-opacity"
          >
            <X className="w-3 h-3" /> Dismiss
          </button>
        ) : null}
      </div>
    </div>
  )
}
