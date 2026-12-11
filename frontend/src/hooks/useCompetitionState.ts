import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query"
import { useCallback, useEffect, useState, createContext, useContext } from "react"
import React from "react"
import { gnoClient } from "@/lib/gnoClient"
import { adenaWallet } from "@/lib/adena"
import type { PoolBalances, RaffleStatus, MintResult, SetClaimResult, RaffleClaimResult, Listing, ConnectOptions, WalletState } from "@/types"
import { MOCK_CONNECTED_ADDRESS, MOCK_PROFILE, MOCK_USER_OWNED_TOKENS } from "@/mockData"
export { usePoolBalancesWS } from "./usePoolBalancesWS"

// --- Wallet Context ---

interface WalletContextType {
  isConnected: boolean
  status: WalletState["status"]
  address: string | null
  chainId: string | null
  network: string | null
  error: WalletState["error"] | null
  connect: (options?: ConnectOptions) => Promise<string>
  disconnect: () => void
  isInstalled: boolean
}

const WalletContext = createContext<WalletContextType | null>(null)

export function WalletProvider({ children }: { children: React.ReactNode }) {
  const [state, setState] = useState<WalletState>(adenaWallet.getState())
  const [isInstalled, setIsInstalled] = useState(adenaWallet.isInstalled())

  useEffect(() => {
    const unsubscribe = adenaWallet.onChange((nextState) => {
      setState(nextState)
    })
    return unsubscribe
  }, [])

  // Reactive isInstalled: re-check window.adena periodically so late extension
  // injection is detected and the connect button becomes clickable.
  useEffect(() => {
    const check = () => {
      const installed = adenaWallet.isInstalled()
      setIsInstalled((prev) => (prev === installed ? prev : installed))
    }
    check()
    const interval = setInterval(check, 2000)
    const onFocus = () => check()
    window.addEventListener("focus", onFocus)
    return () => {
      clearInterval(interval)
      window.removeEventListener("focus", onFocus)
    }
  }, [])

  // WalletBootstrap pattern: auto-detect existing wallet connection on mount.
  // If window.adena is present, restore connection via refreshConnection().
  // If not present, ensure disconnected state.
  useEffect(() => {
    let cancelled = false
    const checkWallet = async () => {
      if (typeof window === "undefined" || !window.adena) {
        if (!cancelled) adenaWallet.disconnect()
        return
      }
      try {
        await adenaWallet.refreshConnection()
      } catch {
        if (!cancelled) adenaWallet.disconnect()
      }
    }
    void checkWallet()
    return () => {
      cancelled = true
    }
  }, [])

  const connect = useCallback(
    (options?: ConnectOptions) => adenaWallet.connect(options),
    [],
  )

  const disconnect = useCallback(() => {
    adenaWallet.disconnect()
  }, [])

  return React.createElement(
    WalletContext.Provider,
    {
      value: {
        isConnected: state.isConnected,
        status: state.status,
        address: state.address,
        chainId: state.chainId,
        network: state.network,
        error: state.error,
        connect,
        disconnect,
        isInstalled,
      },
    },
    children,
  )
}

export function useWallet() {
  const ctx = useContext(WalletContext)
  if (!ctx) {
    throw new Error("useWallet must be used within a WalletProvider")
  }
  return ctx
}

// Backward-compatible alias
export function useWalletState() {
  return useWallet()
}

export function usePoolBalances() {
  return useQuery({
    queryKey: ["pool-balances"],
    queryFn: async () => await gnoClient.getPoolBalances(),
    refetchInterval: 3000,
    refetchOnWindowFocus: false,
  })
}

export function useRaffleStatus() {
  return useQuery({
    queryKey: ["raffle-status"],
    queryFn: async () => await gnoClient.getRaffleStatus(),
    refetchInterval: 3000,
    refetchOnWindowFocus: false,
  })
}

export function useMaxSupply() {
  return useQuery({
    queryKey: ["max-supply"],
    queryFn: async () => await gnoClient.getMaxSupply(),
  })
}

export function useTotalSupply() {
  return useQuery({
    queryKey: ["total-supply"],
    queryFn: async () => await gnoClient.getTotalSupply(),
  })
}

export function useMintPrice() {
  return useQuery({
    queryKey: ["mint-price"],
    queryFn: async () => await gnoClient.getMintPrice(),
  })
}

export function useIsRevealed() {
  return useQuery({
    queryKey: ["is-revealed"],
    queryFn: async () => await gnoClient.isRevealed(),
  })
}

export function useIsTokenRevealed(tokenID: number) {
  return useQuery({
    queryKey: ["is-token-revealed", tokenID],
    queryFn: async () => await gnoClient.isTokenRevealed(tokenID),
    enabled: tokenID > 0,
  })
}

export function useRushReveal() {
  return useMutation({
    mutationFn: async (tokenID: number) => {
      await gnoClient.rushReveal(tokenID)
    },
  })
}

export function useWalletMintCount(address: string | null) {
  return useQuery({
    queryKey: ["wallet-mint-count", address],
    queryFn: async () => await gnoClient.getWalletMintCount(address!),
    enabled: !!address,
  })
}

export function useUserTokens(address: string | null | undefined) {
  return useQuery({
    queryKey: ["user-tokens", address],
    queryFn: async () => await gnoClient.getTokensByOwner(address!),
    enabled: !!address,
  })
}

export function useTokenTraits(tokenID: number) {
  return useQuery({
    queryKey: ["token-traits", tokenID],
    queryFn: async () => await gnoClient.getTokenTraits(tokenID),
  })
}

export function useIsInstantWin(tokenID: number) {
  return useQuery({
    queryKey: ["instant-win", tokenID],
    queryFn: async () => await gnoClient.getIsInstantWin(tokenID),
    enabled: tokenID > 0,
  })
}

export function useTokenRarity(tokenID: number) {
  return useQuery({
    queryKey: ["token-rarity", tokenID],
    queryFn: async () => await gnoClient.getTokenRarity(tokenID),
    enabled: tokenID > 0,
  })
}

export function useTokenMechanic(tokenID: number) {
  return useQuery({
    queryKey: ["token-mechanic", tokenID],
    queryFn: async () => await gnoClient.getTokenMechanic(tokenID),
    enabled: tokenID > 0,
  })
}

export function useMint() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: () => gnoClient.mint(),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["pool-balances"] })
      queryClient.invalidateQueries({ queryKey: ["wallet-mint-count"] })
      queryClient.invalidateQueries({ queryKey: ["profile"] })
      queryClient.invalidateQueries({ queryKey: ["user-tokens"] })
    },
  })
}

export function useClaimSetPrize() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: (tokenIDs: number[]) => adenaWallet.claimSetPrize(tokenIDs),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["pool-balances"] })
    },
  })
}

export function useClaimGrandRaffle() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: (tokenID: number) => gnoClient.claimGrandRaffle(tokenID),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["pool-balances"] })
      queryClient.invalidateQueries({ queryKey: ["raffle-status"] })
    },
  })
}

export function useConnectedAddress() {
  const { address } = useWallet()
  return address
}

export function useProfile() {
  return useQuery({
    queryKey: ["profile"],
    queryFn: async () => MOCK_PROFILE,
    enabled: !!MOCK_CONNECTED_ADDRESS,
  })
}

// --- Marketplace Hooks ---

export function useListings() {
  return useQuery({
    queryKey: ["marketplace-listings"],
    queryFn: async () => await gnoClient.getAllListings(),
    refetchInterval: 5000,
    refetchOnWindowFocus: false,
  })
}

export function useListingPrice(tokenID: number) {
  return useQuery({
    queryKey: ["listing-price", tokenID],
    queryFn: async () => await gnoClient.getListingPrice(tokenID),
    enabled: tokenID > 0,
  })
}

export function useIsListed(tokenID: number) {
  return useQuery({
    queryKey: ["is-listed", tokenID],
    queryFn: async () => await gnoClient.isListed(tokenID),
    enabled: tokenID > 0,
  })
}

export function useSuggestedPrice(tokenID: number) {
  return useQuery({
    queryKey: ["suggested-price", tokenID],
    queryFn: async () => await gnoClient.getSuggestedPrice(tokenID),
    enabled: tokenID > 0,
  })
}

export function useListToken() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: ({ tokenID, price }: { tokenID: number; price: number }) =>
      gnoClient.listToken(tokenID, price),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["marketplace-listings"] })
      queryClient.invalidateQueries({ queryKey: ["is-listed"] })
    },
  })
}

export function useBuyToken() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: ({ tokenID, price }: { tokenID: number; price: number }) =>
      gnoClient.buyToken(tokenID, price),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["marketplace-listings"] })
      queryClient.invalidateQueries({ queryKey: ["user-tokens"] })
      queryClient.invalidateQueries({ queryKey: ["profile"] })
    },
  })
}

export function useCancelListing() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: (tokenID: number) => gnoClient.cancelListing(tokenID),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["marketplace-listings"] })
      queryClient.invalidateQueries({ queryKey: ["is-listed"] })
    },
  })
}

export const MOCK_USER_TOKEN_IDS = MOCK_USER_OWNED_TOKENS