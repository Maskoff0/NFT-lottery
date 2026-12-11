export interface Token {
  tokenID: number
  owner: string
  revealed: boolean
  traits: string[]
  uri: string
}

export interface PoolBalances {
  instant: number
  rarity: number
  grandRaffle: number
}

export interface RaffleStatus {
  committed: boolean
  drawn: boolean
  winningTicketIDs: number[]
  secretSeedRevealed: boolean
}

export interface MintResult {
  success: boolean
  tokenID?: number
  instantWin?: boolean
  error?: string
}

export interface SetClaimResult {
  success: boolean
  error?: string
}

export interface RaffleClaimResult {
  success: boolean
  error?: string
}

export interface Listing {
  tokenID: number
  seller: string
  price: number
  suggestedPrice: number
}

// --- Wallet Types ---

export type WalletConnectionStatus =
  | "disconnected"
  | "connecting"
  | "connected"
  | "reconnecting"
  | "error"

export interface WalletAccount {
  address: string
  chainId: string
  balance?: string
}

export interface WalletState {
  isConnected: boolean
  status: WalletConnectionStatus
  address: string | null
  chainId: string | null
  network: string | null
  error: WalletError | null
}

export interface WalletError {
  code: string
  message: string
  retryable: boolean
}

export interface ConnectOptions {
  suggestedChainId?: string
  timeout?: number
}

export interface SignTransactionRequest {
  to: string
  data: string
  value?: string
  gas?: string
  gasPrice?: string
}

export interface SignTransactionResult {
  success: boolean
  txHash?: string
  error?: string
}

export interface SignMessageRequest {
  message: string
}

export interface SignMessageResult {
  success: boolean
  signature?: string
  error?: string
}

// --- Wallet Error Codes ---

export const WalletErrorCode = {
  NOT_INSTALLED: "WALLET_NOT_INSTALLED",
  CONNECTION_REFUSED: "WALLET_CONNECTION_REFUSED",
  USER_REJECTED: "WALLET_USER_REJECTED",
  TIMEOUT: "WALLET_TIMEOUT",
  NETWORK_MISMATCH: "WALLET_NETWORK_MISMATCH",
  SIGNING_FAILED: "WALLET_SIGNING_FAILED",
  RPC_ERROR: "WALLET_RPC_ERROR",
  UNKNOWN: "WALLET_UNKNOWN_ERROR",
} as const

export type WalletErrorCodeValue = (typeof WalletErrorCode)[keyof typeof WalletErrorCode]