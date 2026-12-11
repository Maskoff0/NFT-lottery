import { useCallback, useEffect, useRef, useState } from "react"
import { gnoClient } from "@/lib/gnoClient"
import { poolSocket, PoolBalanceUpdate } from "@/lib/poolSocket"
import type { PoolBalances } from "@/types"
import { MOCK_POOL_BALANCES } from "@/mockData"

// WebSocket-first hook for live prize pool balances.
// Falls back to HTTP polling (via gnoClient.getPoolBalances) if WebSocket
// is unavailable or the connection drops.

interface UsePoolBalancesWSResult {
  data: PoolBalances | null
  isLoading: boolean
  error: string | null
  isConnected: boolean  // true if WebSocket is open, false if polling fallback
}

const POLLING_INTERVAL_MS = 3000

export function usePoolBalancesWS(): UsePoolBalancesWSResult {
  const [data, setData] = useState<PoolBalances | null>(null)
  const [isLoading, setIsLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [isConnected, setIsConnected] = useState(false)

  const pollingTimerRef = useRef<number | null>(null)
  const unsubRef = useRef<(() => void) | null>(null)

  // Initial load via HTTP RPC
  useEffect(() => {
    let cancelled = false
    const loadInitial = async () => {
      try {
        const balances = await gnoClient.getPoolBalances()
        if (!cancelled) {
          setData(balances)
          setIsLoading(false)
        }
      } catch (err: unknown) {
        if (!cancelled) {
          setError(err instanceof Error ? err.message : "Failed to load pool balances")
          setIsLoading(false)
          // Fall back to mock data on hard failure
          setData({ ...MOCK_POOL_BALANCES })
        }
      }
    }
    void loadInitial()
    return () => {
      cancelled = true
    }
  }, [])

  // WebSocket connection + live updates
  useEffect(() => {
    poolSocket.connect()
    setIsConnected(poolSocket.isConnected)

    const unsub = poolSocket.onUpdate((update: PoolBalanceUpdate) => {
      setData({
        instant: update.instant,
        rarity: update.rarity,
        grandRaffle: update.grandRaffle,
      })
      setIsLoading(false)
      setError(null)
    })
    unsubRef.current = unsub

    // Polling fallback: if WebSocket not connected after 2s, start HTTP polling
    const fallbackTimer = window.setTimeout(() => {
      if (!poolSocket.isConnected) {
        startPolling()
      }
    }, 2000)

    return () => {
      window.clearTimeout(fallbackTimer)
      if (unsubRef.current) unsubRef.current()
      stopPolling()
      // Don't disconnect the shared socket here — other components may use it
    }
  }, [])

  const startPolling = useCallback(() => {
    if (pollingTimerRef.current !== null) return
    pollingTimerRef.current = window.setInterval(async () => {
      try {
        const balances = await gnoClient.getPoolBalances()
        setData(balances)
        setIsLoading(false)
        setError(null)
      } catch (err: unknown) {
        setError(err instanceof Error ? err.message : "Failed to refresh pool balances")
      }
    }, POLLING_INTERVAL_MS)
  }, [])

  const stopPolling = useCallback(() => {
    if (pollingTimerRef.current !== null) {
      window.clearInterval(pollingTimerRef.current)
      pollingTimerRef.current = null
    }
  }, [])

  // Sync isConnected with WebSocket state periodically
  useEffect(() => {
    const interval = window.setInterval(() => {
      setIsConnected(poolSocket.isConnected)
    }, 1000)
    return () => window.clearInterval(interval)
  }, [])

  return {
    data,
    isLoading,
    error,
    isConnected,
  }
}
