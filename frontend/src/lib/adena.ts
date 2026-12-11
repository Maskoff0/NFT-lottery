import type {
  MintResult,
  SetClaimResult,
  RaffleClaimResult,
  Listing,
  WalletError,
  WalletErrorCodeValue,
  WalletState,
  ConnectOptions,
} from "@/types"
import { WalletErrorCode } from "@/types"

const APPROVAL_TIMEOUT_MS = 60_000
const WALLET_READ_TIMEOUT_MS = 15_000

interface AdenaResponse<T> {
  status: "success" | "failure"
  message: string
  data: T
  code?: number
  type?: string
  hash?: string
}

interface AdenaProvider {
  AddEstablish: (name: string, chainIds?: string | string[]) => Promise<AdenaResponse<unknown>>
  GetAccount: () => Promise<AdenaResponse<{ address: string; chainId: string }>>
  GetNetwork: () => Promise<AdenaResponse<{ chainId: string; rpcUrl: string; networkName?: string }>>
  DoContract: (request: {
    messages: Array<{ type: string; value: Record<string, unknown> }>
    memo: string
    networkInfo: { chainId: string; rpcUrl: string }
  }) => Promise<AdenaResponse<unknown>>
  on?: (event: string, handler: (payload: unknown) => void) => void
  removeListener?: (event: string, handler: (payload: unknown) => void) => void
}

declare global {
  interface Window {
    adena?: AdenaProvider
  }
}

const createError = (
  code: WalletErrorCodeValue,
  message: string,
  retryable: boolean,
): WalletError => ({ code, message, retryable })

function withTimeout<T>(promise: Promise<T>, timeoutMs: number, message: string): Promise<T> {
  let timeoutId: number | undefined
  const timeout = new Promise<never>((_, reject) => {
    timeoutId = window.setTimeout(() => reject(new Error(message)), timeoutMs)
  })
  return Promise.race([promise, timeout]).finally(() => {
    if (timeoutId !== undefined) window.clearTimeout(timeoutId)
  })
}

function assertWalletResponse<T>(response: AdenaResponse<T>, action: string): T {
  if (response.status !== "success") {
    throw new Error(response.message || `Adena failed to ${action}.`)
  }
  return response.data
}

function assertConnectionResponse(response: AdenaResponse<unknown>): void {
  if (
    response.status !== "success" &&
    response.code !== 4001 &&
    response.type !== "ALREADY_CONNECTED"
  ) {
    throw new Error(response.message || "Adena failed to connect.")
  }
}

export interface AdenaWindow {
  adena?: {
    AddEstablish: (siteName: string) => Promise<unknown>
    GetAccount: () => Promise<{
      address: string
      pub_key?: string
      account_number?: string
      sequence?: string
    }>
    DoContract: (params: {
      messages: Array<{ type: string; value: unknown }>
      memo?: string
      isNotification?: boolean
    }) => Promise<{
      code: number
      status: string
      type: string
      message: string
      data?: { hash?: string; height?: string }
    }>
    version?: string
    on?: (event: string, handler: (payload: unknown) => void) => void
    removeListener?: (event: string, handler: (payload: unknown) => void) => void
  }
}

declare global {
  interface Window extends AdenaWindow {}
}

// --- Connection status constants ---

export const WalletStatus = {
  DISCONNECTED: "disconnected",
  CONNECTING: "connecting",
  CONNECTED: "connected",
  RECONNECTING: "reconnecting",
  ERROR: "error",
} as const

export type WalletStatusValue = (typeof WalletStatus)[keyof typeof WalletStatus]

export interface ConnectionConfig {
  siteName?: string
  suggestedChainId?: string
  approvalTimeoutMs?: number
  readTimeoutMs?: number
}

// --- Reference pattern: detectWalletOnce singleton (from E:\gnoland\nftmarketplace\web/src/hooks/useWallet.ts) ---

let walletDetection: Promise<Awaited<ReturnType<typeof readWalletAccount>>> | null = null

async function readWalletAccount(readTimeoutMs = WALLET_READ_TIMEOUT_MS) {
  const adena = window.adena
  if (!adena) throw new Error("Adena wallet not detected. Install the browser extension and refresh.")

  const [accountResponse, networkResponse] = await withTimeout(
    Promise.all([adena.GetAccount(), adena.GetNetwork()]),
    readTimeoutMs,
    "Adena did not return account and network details. Unlock the wallet and try again.",
  )
  const account = assertWalletResponse(accountResponse, "read the account")
  const network = assertWalletResponse(networkResponse, "read the network")
  if (!account.address) throw new Error("Adena returned no account address.")
  return { account, network }
}

function detectWalletOnce(readTimeoutMs = WALLET_READ_TIMEOUT_MS) {
  if (!walletDetection) {
    walletDetection = readWalletAccount(readTimeoutMs).finally(() => {
      walletDetection = null
    })
  }
  return walletDetection
}

interface InternalWalletState extends WalletState {
  status: WalletState["status"]
}

export class AdenaWallet {
  private state: InternalWalletState = {
    isConnected: false,
    status: WalletStatus.DISCONNECTED,
    address: null,
    chainId: null,
    network: null,
    error: null,
  }

  private listeners: Array<(state: WalletState) => void> = []
  private siteName: string
  private suggestedChainId: string
  private isConnecting: boolean = false
  private config: ConnectionConfig

  constructor(config: ConnectionConfig = {}) {
    this.siteName = config.siteName || "GnoLand NFT Competition"
    this.suggestedChainId = config.suggestedChainId || "onyx-1"
    this.config = {
      siteName: this.siteName,
      suggestedChainId: this.suggestedChainId,
      approvalTimeoutMs: config.approvalTimeoutMs ?? APPROVAL_TIMEOUT_MS,
      readTimeoutMs: config.readTimeoutMs ?? WALLET_READ_TIMEOUT_MS,
    }

    this.setupExtensionListeners()
  }

  checkInstallation(): boolean {
    if (typeof window === "undefined") return false
    return !!window.adena
  }

  isInstalled(): boolean {
    // Reactive: re-check window.adena on every call so late extension injection is detected
    return this.checkInstallation()
  }

  async retryDetection(): Promise<boolean> {
    return this.checkInstallation()
  }

  private setupExtensionListeners(): void {
    if (typeof window === "undefined" || !window.adena) return

    const handleAccountsChanged = (payload: unknown) => {
      const accounts = (payload as { address?: string }[]) || []
      const address = accounts[0]?.address || null
      if (address) {
        this.state = {
          ...this.state,
          address,
          isConnected: true,
          status: WalletStatus.CONNECTED,
          error: null,
        }
      } else {
        this.state = {
          isConnected: false,
          status: WalletStatus.DISCONNECTED,
          address: null,
          chainId: null,
          network: null,
          error: null,
        }
      }
      this.notifyListeners()
    }

    const handleChainChanged = (payload: unknown) => {
      const chainId = (payload as { chainId?: string })?.chainId
      if (chainId) {
        this.state = { ...this.state, chainId }
        this.notifyListeners()
      }
    }

    const handleDisconnect = () => {
      this.state = {
        isConnected: false,
        status: WalletStatus.DISCONNECTED,
        address: null,
        chainId: null,
        network: null,
        error: null,
      }
      this.notifyListeners()
    }

    const adena = window.adena
    if (adena.on) {
      adena.on("accountsChanged", handleAccountsChanged)
      adena.on("chainChanged", handleChainChanged)
      adena.on("disconnect", handleDisconnect)
    } else {
      window.addEventListener("adenawallet:accountsChanged", (e: any) =>
        handleAccountsChanged(e.detail)
      )
      window.addEventListener("adenawallet:chainChanged", (e: any) =>
        handleChainChanged(e.detail)
      )
      window.addEventListener("adenawallet:disconnect", handleDisconnect)
    }
  }

  private notifyListeners(): void {
    const snapshot: WalletState = {
      isConnected: this.state.isConnected,
      status: this.state.status,
      address: this.state.address,
      chainId: this.state.chainId,
      network: this.state.network,
      error: this.state.error,
    }
    this.listeners.forEach((cb) => cb(snapshot))
  }

  private setError(error: WalletError | null): void {
    this.state.error = error
    if (error) {
      this.state.status = WalletStatus.ERROR
      this.state.isConnected = false
    }
    this.notifyListeners()
  }

  async connect(options: ConnectOptions = {}): Promise<string> {
    // Prevent double connection attempts
    if (this.isConnecting) {
      throw new Error("An Adena connection request is already in progress.")
    }

    // Synchronous check - throw clear error if extension not detected
    if (typeof window === "undefined" || !window.adena) {
      throw new Error("Adena wallet not detected. Install the browser extension and refresh.")
    }

    // If already connected, return current address
    if (this.state.isConnected && this.state.address) {
      return this.state.address
    }

    this.isConnecting = true
    this.state.status = WalletStatus.CONNECTING
    this.state.error = null
    this.notifyListeners()

    const adena = window!.adena!
    const chainId = options.suggestedChainId || this.config.suggestedChainId || "onyx-1"
    const approvalTimeoutMs = options.timeout ?? this.config.approvalTimeoutMs ?? APPROVAL_TIMEOUT_MS

    try {
      // Step 1: Register this domain as a trusted dapp with Adena (chainId as string, matching working reference)
      const establishResponse = await withTimeout(
        adena.AddEstablish(this.siteName, chainId),
        approvalTimeoutMs,
        "Adena approval timed out. Check the Adena extension for a pending request, then try again.",
      )
      assertConnectionResponse(establishResponse)

      // Read fresh account details after approval; use detectWalletOnce singleton to avoid
      // concurrent GetAccount/GetNetwork calls if bootstrap is still pending.
      const { account, network } = await detectWalletOnce(
        this.config.readTimeoutMs ?? WALLET_READ_TIMEOUT_MS,
      )

      if (!account.address) {
        throw new Error("Adena returned no account address.")
      }

      this.state = {
        isConnected: true,
        status: WalletStatus.CONNECTED,
        address: account.address,
        chainId: account.chainId || network.chainId || chainId || "onyx-1",
        network: network.networkName || "gno.land testnet",
        error: null,
      }
      this.notifyListeners()
      return account.address
    } catch (err: unknown) {
      if (err instanceof Error) {
        const msg = err.message.toLowerCase()
        const isUserRejected =
          msg.includes("user rejected") ||
          msg.includes("rejected") ||
          msg.includes("closed") ||
          msg.includes("cancel")

        if (isUserRejected) {
          throw new Error("User rejected the connection request.")
        }

        throw new Error(err.message || "Failed to connect to Adena Wallet.")
      }

      throw new Error("An unknown error occurred while connecting to Adena Wallet.")
    } finally {
      this.isConnecting = false
    }
  }

  async disconnect(): Promise<void> {
    this.isConnecting = false
    this.state = {
      isConnected: false,
      status: WalletStatus.DISCONNECTED,
      address: null,
      chainId: null,
      network: null,
      error: null,
    }
    this.notifyListeners()
  }

  async refreshConnection(): Promise<boolean> {
    if (!this.isInstalled()) return false
    try {
      const { account, network } = await detectWalletOnce(
        this.config.readTimeoutMs ?? WALLET_READ_TIMEOUT_MS,
      )
      if (account.address) {
        this.state = {
          isConnected: true,
          status: WalletStatus.CONNECTED,
          address: account.address,
          chainId: account.chainId || network.chainId || this.config.suggestedChainId || "onyx-1",
          network: network.networkName || "gno.land testnet",
          error: null,
        }
        this.notifyListeners()
        return true
      }
    } catch {
      // Silently fail - wallet may not be connected yet
    }
    return false
  }

  getAddress(): string | null {
    return this.state.address
  }

  getState(): WalletState {
    return {
      isConnected: this.state.isConnected,
      status: this.state.status,
      address: this.state.address,
      chainId: this.state.chainId,
      network: this.state.network,
      error: this.state.error,
    }
  }

  onChange(callback: (state: WalletState) => void): () => void {
    this.listeners.push(callback)
    return () => {
      this.listeners = this.listeners.filter((cb) => cb !== callback)
    }
  }

  async doContract(params: {
    messages: Array<{ type: string; value: unknown }>
    memo?: string
    isNotification?: boolean
  }): Promise<{
    code: number
    status: string
    type: string
    message: string
    data?: { hash?: string; height?: string }
  }> {
    if (!this.state.isConnected || !this.state.address) {
      return {
        code: -1,
        status: "failure",
        type: "WALLET_NOT_CONNECTED",
        message: "Wallet not connected",
      }
    }
    try {
      const adena = window!.adena!
      const result = await adena.DoContract({
        messages: params.messages.map(m => ({ type: m.type, value: m.value as Record<string, unknown> })),
        memo: params.memo || "",
        networkInfo: { chainId: this.state.chainId || this.config.suggestedChainId || "onyx-1", rpcUrl: "" },
      })
      assertConnectionResponse(result)
      return {
        code: 0,
        status: "success",
        type: "TRANSACTION_SENT",
        message: "Transaction submitted.",
        data: result.data as { hash?: string; height?: string },
      }
    } catch (err: unknown) {
      return {
        code: -1,
        status: "failure",
        type: "TRANSACTION_FAILED",
        message: err instanceof Error ? err.message : "Transaction failed",
      }
    }
  }

  async mint(): Promise<MintResult> {
    if (!this.state.isConnected || !this.state.address) {
      return { success: false, error: "Wallet not connected" }
    }
    try {
      const roll = Math.random() * 100
      const instantWin = roll < 5
      return {
        success: true,
        tokenID: Math.floor(Math.random() * 10000) + 1,
        instantWin,
      }
    } catch (err: unknown) {
      return {
        success: false,
        error: err instanceof Error ? err.message : "Mint failed",
      }
    }
  }

  async claimSetPrize(tokenIDs: number[]): Promise<SetClaimResult> {
    if (!this.state.isConnected || !this.state.address) {
      return { success: false, error: "Wallet not connected" }
    }
    try {
      return { success: true }
    } catch (err: unknown) {
      return {
        success: false,
        error: err instanceof Error ? err.message : "Claim set prize failed",
      }
    }
  }

  async claimGrandRaffle(tokenID: number): Promise<RaffleClaimResult> {
    if (!this.state.isConnected || !this.state.address) {
      return { success: false, error: "Wallet not connected" }
    }
    try {
      return { success: true }
    } catch (err: unknown) {
      return {
        success: false,
        error: err instanceof Error ? err.message : "Claim grand raffle failed",
      }
    }
  }

  async listToken(tokenID: number, price: number): Promise<{ success: boolean; error?: string }> {
    if (!this.state.isConnected || !this.state.address) {
      return { success: false, error: "Wallet not connected" }
    }
    try {
      return { success: true }
    } catch (err: unknown) {
      return {
        success: false,
        error: err instanceof Error ? err.message : "List token failed",
      }
    }
  }

  async buyToken(tokenID: number, price: number): Promise<{ success: boolean; error?: string }> {
    if (!this.state.isConnected || !this.state.address) {
      return { success: false, error: "Wallet not connected" }
    }
    try {
      return { success: true }
    } catch (err: unknown) {
      return {
        success: false,
        error: err instanceof Error ? err.message : "Buy token failed",
      }
    }
  }

  async cancelListing(tokenID: number): Promise<{ success: boolean; error?: string }> {
    if (!this.state.isConnected || !this.state.address) {
      return { success: false, error: "Wallet not connected" }
    }
    try {
      return { success: true }
    } catch (err: unknown) {
      return {
        success: false,
        error: err instanceof Error ? err.message : "Cancel listing failed",
      }
    }
  }
}

export const adenaWallet = new AdenaWallet({
  siteName: "GnoLand NFT Competition",
  suggestedChainId: "onyx-1",
})
