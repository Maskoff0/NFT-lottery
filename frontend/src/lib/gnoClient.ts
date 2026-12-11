import type { PoolBalances, RaffleStatus, MintResult, SetClaimResult, RaffleClaimResult, Listing } from "@/types"
import { adenaWallet } from "@/lib/adena"

const MOCK_DELAY = 800

const delay = (ms: number = MOCK_DELAY) => new Promise((resolve) => setTimeout(resolve, ms))

// Realm path for the Gno.land NFT competition contract.
// Configure via VITE_REALM_PATH env var to match your deployed realm address.
const REALM_PATH =
  (import.meta as { env?: { VITE_REALM_PATH?: string } }).env?.VITE_REALM_PATH ||
  "gno.land/r/example/nftplatform"

export class GnoClient {
  private rpcUrl: string

  constructor(
    rpcUrl =
      (import.meta as { env?: { VITE_RPC_URL?: string } }).env?.VITE_RPC_URL ||
      "https://rpc.latest.testnets.gno.land:443",
  ) {
    this.rpcUrl = rpcUrl
  }

  // --- Chain Query Helpers ---

  /**
   * Query a realm getter function via vm/qeval_json RPC.
   * Returns the decoded string result, or null on failure.
   */
  private async qeval(expr: string): Promise<string | null> {
    try {
      const res = await fetch(this.rpcUrl, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          jsonrpc: "2.0",
          id: 1,
          method: "abci_query",
          params: {
            path: "vm/qeval_json",
            data: btoa(`${REALM_PATH}.${expr}`),
            prove: false,
          },
        }),
      })
      const json = await res.json()
      const b64Data = json.result?.response?.ResponseBase?.Data
      if (!b64Data) return null
      return atob(b64Data)
    } catch {
      return null
    }
  }

  private requireConnected(): void {
    const state = adenaWallet.getState()
    if (!state.isConnected || !state.address) {
      throw new Error("Wallet not connected. Please connect your Adena Wallet.")
    }
  }

  private async callContract(
    func: string,
    args: Record<string, unknown>,
    origSendAmount?: string,
  ): Promise<{ success: boolean; error?: string; rawResult?: any }> {
    this.requireConnected()

    const state = adenaWallet.getState()
    const messages: Array<{ type: string; value: Record<string, unknown> }> = [
      {
        type: "/gno.land/std.MsgCallContract",
        value: {
          realm: REALM_PATH,
          func,
          args,
          origSend: origSendAmount
            ? { amount: origSendAmount, denom: "ugnot" }
            : undefined,
          caller: state.address,
        },
      },
    ]

    const result = await adenaWallet.doContract({
      messages,
      memo: `NFT Competition: ${func}`,
    })

    if (result.code === 0 && result.status === "success") {
      return { success: true, rawResult: result }
    }
    return { success: false, error: result.message || "Contract call failed" }
  }

  async getPoolBalances(): Promise<PoolBalances> {
    // Query live chain data for pool balances
    const [instant, rarity, grandRaffle] = await Promise.all([
      this.qeval("InstantPoolBalance()"),
      this.qeval("RarityPoolBalance()"),
      this.qeval("GrandRafflePoolBalance()"),
    ])

    const parseBalance = (val: string | null): number => {
      if (!val) return 0
      const n = Number(val)
      return isNaN(n) ? 0 : n
    }

    // If all queries returned null, the realm is undeployed or RPC unreachable.
    if (instant === null && rarity === null && grandRaffle === null) {
      throw new Error("Realm not deployed or RPC unreachable — cannot fetch pool balances")
    }

    return {
      instant: parseBalance(instant),
      rarity: parseBalance(rarity),
      grandRaffle: parseBalance(grandRaffle),
    }
  }

  async getTokensByOwner(address: string): Promise<{ tokenIDs: number[] }> {
    const val = await this.qeval(`GetTokensByOwner("${address}")`)
    if (val === null) {
      throw new Error("Realm not deployed or RPC unreachable — cannot fetch user tokens")
    }
    try {
      const parsed = JSON.parse(val)
      if (Array.isArray(parsed)) {
        return { tokenIDs: parsed.map(Number).filter(n => !isNaN(n)) }
      }
    } catch {
      // Fall through to comma-separated
    }
    return { tokenIDs: val.split(",").map(s => Number(s.trim())).filter(n => !isNaN(n)) }
  }

  async getTokenTraits(tokenID: number): Promise<string[]> {
    const val = await this.qeval(`GetTokenTraits(${tokenID})`)
    if (val === null) {
      throw new Error("Realm not deployed or RPC unreachable — cannot fetch token traits")
    }
    if (!val) return []
    return val.split(",").filter(Boolean)
  }

  async getTokenRarity(tokenID: number): Promise<string> {
    const val = await this.qeval(`GetTokenRarity(${tokenID})`)
    if (val === null) {
      throw new Error("Realm not deployed or RPC unreachable — cannot fetch token rarity")
    }
    return val
  }

  async getTokenMechanic(tokenID: number): Promise<string> {
    const val = await this.qeval(`GetTokenMechanic(${tokenID})`)
    if (val === null) {
      throw new Error("Realm not deployed or RPC unreachable — cannot fetch token mechanic")
    }
    return val
  }

  async getTokenURI(tokenID: number): Promise<string> {
    const val = await this.qeval(`GetTokenURI(${tokenID})`)
    if (val === null) {
      throw new Error("Realm not deployed or RPC unreachable — cannot fetch token URI")
    }
    return val
  }

  async getMaxSupply(): Promise<number> {
    const val = await this.qeval("MaxSupply()")
    if (val === null) {
      throw new Error("Realm not deployed or RPC unreachable — cannot fetch max supply")
    }
    const n = Number(val)
    return isNaN(n) ? 0 : n
  }

  async getTotalSupply(): Promise<number> {
    const val = await this.qeval("TotalSupply()")
    if (val === null) {
      throw new Error("Realm not deployed or RPC unreachable — cannot fetch total supply")
    }
    const n = Number(val)
    return isNaN(n) ? 0 : n
  }

  async getMintPrice(): Promise<number> {
    const val = await this.qeval("MintPrice()")
    if (val === null) {
      throw new Error("Realm not deployed or RPC unreachable — cannot fetch mint price")
    }
    const n = Number(val)
    return isNaN(n) ? 0 : n
  }

  async isRevealed(): Promise<boolean> {
    const val = await this.qeval("IsRevealed()")
    if (val === null) {
      throw new Error("Realm not deployed or RPC unreachable — cannot fetch reveal status")
    }
    return val.trim().toLowerCase() === "true"
  }

  async isTokenRevealed(tokenID: number): Promise<boolean> {
    const val = await this.qeval(`IsTokenRevealed(${tokenID})`)
    if (val === null) {
      throw new Error("Realm not deployed or RPC unreachable — cannot fetch token reveal status")
    }
    return val.trim().toLowerCase() === "true"
  }

  async rushReveal(tokenID: number): Promise<void> {
    const result = await this.callContract("RushReveal", { tokenID })
    if (!result.success) {
      throw new Error(result.error || "Rush reveal contract call failed")
    }
  }

  async getWalletMintCount(address: string): Promise<number> {
    const val = await this.qeval(`WalletMintCount("${address}")`)
    if (val === null) {
      throw new Error("Realm not deployed or RPC unreachable — cannot fetch wallet mint count")
    }
    const n = Number(val)
    return isNaN(n) ? 0 : n
  }

  async getRaffleStatus(): Promise<RaffleStatus> {
    // Query live chain data for raffle status
    const [committedHash, raffleDrawn, winningTicketIDs, revealedSeed] =
      await Promise.all([
        this.qeval("CommittedHash()"),
        this.qeval("RaffleDrawn()"),
        this.qeval("WinningTicketIDs()"),
        this.qeval("RevealedSeed()"),
      ])

    // If all queries returned null, the realm is undeployed or RPC unreachable.
    if (committedHash === null && raffleDrawn === null && winningTicketIDs === null && revealedSeed === null) {
      throw new Error("Realm not deployed or RPC unreachable — cannot fetch raffle status")
    }

    // Parse committed hash: non-empty base64 string means committed
    const committed = committedHash !== null && committedHash.length > 0

    // Parse boolean: "true" / "false"
    const parseBool = (val: string | null): boolean => {
      if (val === null) return false
      return val.trim().toLowerCase() === "true"
    }

    // Parse winning ticket IDs: JSON array or comma-separated numbers
    const parseTicketIDs = (val: string | null): number[] => {
      if (!val) return []
      try {
        // Try JSON array first
        const parsed = JSON.parse(val)
        if (Array.isArray(parsed)) {
          return parsed.map(Number).filter(n => !isNaN(n))
        }
      } catch {
        // Fall through to comma-separated
      }
      // Try comma-separated
      return val.split(",").map(s => Number(s.trim())).filter(n => !isNaN(n))
    }

    return {
      committed: committed,
      drawn: parseBool(raffleDrawn),
      winningTicketIDs: parseTicketIDs(winningTicketIDs),
      secretSeedRevealed: parseBool(revealedSeed),
    }
  }

  async mint(): Promise<MintResult> {
    try {
      // Fetch live mint price from the contract (in ugnot)
      const livePrice = await this.getMintPrice()
      const priceStr = String(livePrice)

      const result = await this.callContract("Mint", {}, priceStr)
      if (!result.success) {
        return { success: false, error: result.error || "Mint contract call failed" }
      }

      // Adena does not return contract ABI bytes, so tokenID/instantWin are not
      // decoded from the tx response. The user can check their Profile for the
      // newly minted token.
      return { success: true }
    } catch (err: unknown) {
      return {
        success: false,
        error: err instanceof Error ? err.message : "Mint failed",
      }
    }
  }

  async getIsInstantWin(tokenID: number): Promise<boolean> {
    const val = await this.qeval(`IsInstantWin(${tokenID})`)
    if (val === null) {
      throw new Error("Realm not deployed or RPC unreachable — cannot check instant win status")
    }
    return val.trim().toLowerCase() === "true"
  }

  async claimSetPrize(tokenIDs: number[]): Promise<SetClaimResult> {
    try {
      return await this.callContract("ClaimSetPrize", { tokenIDs })
    } catch (err: unknown) {
      return {
        success: false,
        error: err instanceof Error ? err.message : "Claim set prize failed",
      }
    }
  }

  async claimGrandRaffle(tokenID: number): Promise<RaffleClaimResult> {
    try {
      return await this.callContract("ClaimGrandRaffle", { tokenID })
    } catch (err: unknown) {
      return {
        success: false,
        error: err instanceof Error ? err.message : "Claim grand raffle failed",
      }
    }
  }

  // --- Marketplace RPC Methods ---

  async getAllListings(): Promise<Listing[]> {
    const val = await this.qeval("GetAllListingsWithPrices()")
    if (val === null) {
      throw new Error("Realm not deployed or RPC unreachable — cannot fetch listings")
    }
    try {
      const parsed = JSON.parse(val)
      if (Array.isArray(parsed)) {
        return parsed.map((item: any) => ({
          tokenID: Number(item.TokenID || item.tokenID),
          seller: item.Seller || item.seller || "",
          price: Number(item.Price || item.price || 0),
          suggestedPrice: Number(item.Price || item.price || 0),
        }))
      }
    } catch {
      // Fall through
    }
    throw new Error("Failed to parse listings from realm")
  }

  async getListingPrice(tokenID: number): Promise<number | null> {
    const val = await this.qeval(`GetListingPrice(${tokenID})`)
    if (val === null) return null
    const n = Number(val)
    return isNaN(n) ? null : n
  }

  async isListed(tokenID: number): Promise<boolean> {
    const val = await this.qeval(`IsListed(${tokenID})`)
    if (val === null) return false
    return val.trim().toLowerCase() === "true"
  }

  async getSuggestedPrice(tokenID: number): Promise<number> {
    const val = await this.qeval(`CalculateSuggestedPrice(${tokenID})`)
    if (val === null) {
      throw new Error("Realm not deployed or RPC unreachable — cannot fetch suggested price")
    }
    const n = Number(val)
    return isNaN(n) ? 0 : n
  }

  async listToken(tokenID: number, price: number): Promise<{ success: boolean; error?: string }> {
    try {
      return await this.callContract("ListToken", { tokenID, price: String(price) })
    } catch (err: unknown) {
      return {
        success: false,
        error: err instanceof Error ? err.message : "List token failed",
      }
    }
  }

  async buyToken(tokenID: number, price: number): Promise<{ success: boolean; error?: string }> {
    try {
      return await this.callContract("BuyToken", { tokenID }, String(price))
    } catch (err: unknown) {
      return {
        success: false,
        error: err instanceof Error ? err.message : "Buy token failed",
      }
    }
  }

  async cancelListing(tokenID: number): Promise<{ success: boolean; error?: string }> {
    try {
      return await this.callContract("CancelListing", { tokenID })
    } catch (err: unknown) {
      return {
        success: false,
        error: err instanceof Error ? err.message : "Cancel listing failed",
      }
    }
  }
}

export const gnoClient = new GnoClient()
