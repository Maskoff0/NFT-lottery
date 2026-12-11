// WebSocket client for live prize pool balance streams.
// Falls back gracefully if WebSocket is unavailable (e.g., Gno.land RPC node
// does not expose native WebSocket subscriptions).
// A custom relay/proxy can be configured via POOL_WS_URL env var to bridge
// HTTP RPC polling → WebSocket push for real-time updates.

export interface PoolBalanceUpdate {
  instant: number
  rarity: number
  grandRaffle: number
  blockHeight?: number
  timestamp?: string
}

type PoolBalanceListener = (update: PoolBalanceUpdate) => void

const DEFAULT_WS_URL = (import.meta as { env?: { VITE_POOL_WS_URL?: string } }).env?.VITE_POOL_WS_URL || "wss://rpc.latest.testnets.gno.land/websocket"
const RECONNECT_BASE_MS = 1000
const MAX_RECONNECT_MS = 30000
const HEARTBEAT_INTERVAL_MS = 30000

export class PoolSocket {
  private ws: WebSocket | null = null
  private url: string
  private listeners: Set<PoolBalanceListener> = new Set()
  private reconnectAttempts = 0
  private reconnectTimer: number | null = null
  private heartbeatTimer: number | null = null
  private shouldReconnect = true
  private isConnecting = false

  constructor(url: string = DEFAULT_WS_URL) {
    this.url = url
  }

  // --- Public API ---

  onUpdate(listener: PoolBalanceListener): () => void {
    this.listeners.add(listener)
    return () => {
      this.listeners.delete(listener)
    }
  }

  connect(): void {
    if (this.isConnecting || this.ws?.readyState === WebSocket.OPEN) return
    this.isConnecting = true
    this.shouldReconnect = true

    try {
      this.ws = new WebSocket(this.url)
    } catch {
      this.isConnecting = false
      this.scheduleReconnect()
      return
    }

    this.ws.onopen = () => {
      this.isConnecting = false
      this.reconnectAttempts = 0
      this.startHeartbeat()
      this.subscribe()
    }

    this.ws.onmessage = (event: MessageEvent) => {
      try {
        const msg = JSON.parse(event.data) as { type: string; [key: string]: unknown }
        if (msg.type === "pool_balance_update") {
          const update: PoolBalanceUpdate = {
            instant: Number(msg.instant ?? 0),
            rarity: Number(msg.rarity ?? 0),
            grandRaffle: Number(msg.grandRaffle ?? 0),
            blockHeight: msg.blockHeight as number | undefined,
            timestamp: msg.timestamp as string | undefined,
          }
          this.listeners.forEach((cb) => cb(update))
        } else if (msg.type === "pong") {
          // Heartbeat response — connection alive
        }
      } catch {
        // Malformed message — ignore
      }
    }

    this.ws.onerror = () => {
      // Connection error — will trigger onclose
    }

    this.ws.onclose = () => {
      this.isConnecting = false
      this.stopHeartbeat()
      this.ws = null
      if (this.shouldReconnect) {
        this.scheduleReconnect()
      }
    }
  }

  disconnect(): void {
    this.shouldReconnect = false
    this.stopHeartbeat()
    if (this.reconnectTimer !== null) {
      clearTimeout(this.reconnectTimer)
      this.reconnectTimer = null
    }
    if (this.ws) {
      this.ws.close()
      this.ws = null
    }
    this.isConnecting = false
  }

  get isConnected(): boolean {
    return this.ws?.readyState === WebSocket.OPEN
  }

  // --- Private ---

  private subscribe(): void {
    if (!this.ws || this.ws.readyState !== WebSocket.OPEN) return
    this.ws.send(
      JSON.stringify({
        type: "subscribe",
        channel: "pool_balances",
        realm: "gno.land/r/example/nftplatform",
      }),
    )
  }

  private startHeartbeat(): void {
    this.stopHeartbeat()
    this.heartbeatTimer = window.setInterval(() => {
      if (this.ws && this.ws.readyState === WebSocket.OPEN) {
        this.ws.send(JSON.stringify({ type: "ping" }))
      }
    }, HEARTBEAT_INTERVAL_MS)
  }

  private stopHeartbeat(): void {
    if (this.heartbeatTimer !== null) {
      clearInterval(this.heartbeatTimer)
      this.heartbeatTimer = null
    }
  }

  private scheduleReconnect(): void {
    if (!this.shouldReconnect) return
    if (this.reconnectTimer !== null) {
      clearTimeout(this.reconnectTimer)
    }
    const delayMs = Math.min(
      RECONNECT_BASE_MS * 2 ** this.reconnectAttempts,
      MAX_RECONNECT_MS,
    )
    this.reconnectAttempts++
    this.reconnectTimer = window.setTimeout(() => {
      this.connect()
    }, delayMs)
  }
}

// Singleton instance
export const poolSocket = new PoolSocket()
