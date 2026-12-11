# Gno.land NFT Gambling Platform

A gamified NFT marketplace and competition platform built on [Gno.land](https://gno.land). Users mint NFTs, list them for sale, buy from other sellers, and compete for instant-win, rarity-hunt, and grand-raffle prize pools.

## What it does

| Feature | Description |
|---|---|
| **Mint NFTs** | Pay 7 GNOT to mint a GRC721 token (max 5 per wallet, 10,000 max supply). Mint fees split into treasury / instant / rarity / grand raffle pools. |
| **Instant Win** | ~1 in 20 mint rolls an instant prize paid from the Instant Win Pool. |
| **Marketplace** | List NFTs for sale, buy listed NFTs (exact payment via origSend), cancel listings. Buyer's payment goes to the seller; the NFT transfers on-chain. |
| **Rarity Hunt** | Collect Golden Ticket sets (tokens 7, 42, 88) and claim the Rarity Hunt Pool. |
| **Grand Raffle** | Deployer commits a reveal seed; after minting closes, 3 winning tickets are drawn and winners split the Grand Raffle Pool. |
| **Profile** | View owned NFTs, list/unlist them for sale, save a username locally. |
| **Live Dashboard** | On-chain `Render()` Markdown showing pool sizes, raffle status, and mint progress. |

## Project structure

```
contracts/          # Gno smart contracts
  nft.gno           # GRC721 token, marketplace (list/buy/cancel), mint, instant win
  competition.gno   # Prize pools, rarity sets, commit-reveal grand raffle
  render.gno        # On-chain Markdown dashboard
  competition_test.gno # Unit tests
  gnomod.toml       # Module: gno.land/r/g1t2mur5wq232ynst7tn2dfvq3qvppp3s0rkk6xm/nftplatform, gno 0.9
frontend/           # React + TypeScript + Vite + Tailwind frontend
  src/lib/gnoClient.ts     # RPC client (qeval_json + Adena DoContract)
  src/hooks/useCompetitionState.ts # React Query hooks + wallet context
  src/pages/               # Marketplace, Profile, Pools, Rules, Winners
```

## Core technology

- **Blockchain:** Gno.land (Gno VM, Gnostr RPC)
- **Token standard:** GRC721 (`gno.land/p/nt/grc721/v0`)
- **Wallet:** Adena Wallet (`window.adena`)
- **Frontend:** React 18, TypeScript, Vite, Tailwind CSS, TanStack Query, lucide-react
- **RPC:** `abci_query` for reads, `MsgCallContract` via Adena for writes

## Getting started

### 1. Deploy the contracts

```bash
# From the contracts directory
cd contracts

# Build / publish the realm to Gno.land (deployer address becomes the realm owner)
gno publish ./  # or equivalent gno.land deploy command
```

Realm module path: `gno.land/r/g1t2mur5wq232ynst7tn2dfvq3qvppp3s0rkk6xm/nftplatform`

### 2. Initialize the deployer (required before minting or claims)

The `deployer` address starts as zero. Call `SetDeployer` exactly once — it panics on a second call.

```bash
gno call gno.land/r/g1t2mur5wq232ynst7tn2dfvq3qvppp3s0rkk6xm/nftplatform SetDeployer <YOUR_WALLET_ADDRESS>
```

Replace `<YOUR_WALLET_ADDRESS>` with your Gno address.

### 3. Commit the raffle seed (before minting closes)

```bash
gno call gno.land/r/g1t2mur5wq232ynst7tn2dfvq3qvppp3s0rkk6xm/nftplatform CommitSeed <SHA256_OF_SECRET_SEED>
```

### 4. Reveal and draw (after max supply reached or end of sale)

```bash
gno call gno.land/r/g1t2mur5wq232ynst7tn2dfvq3qvppp3s0rkk6xm/nftplatform RevealAndDraw <SECRET_SEED>
```

### 5. Reveal NFT traits (flip blind mode off)

```bash
gno call gno.land/r/g1t2mur5wq232ynst7tn2dfvq3qvppp3s0rkk6xm/nftplatform Reveal
```

### 6. Run the frontend

```bash
cd frontend
npm install

# Configure environment variables (realm path + RPC URL)
cp .env.example .env.local
# Edit .env.local to match your deployed realm path and RPC URL

npm run dev
# Open http://localhost:5173
```

Available scripts:
- `npm run dev` — start dev server
- `npm run build` — production build
- `npx tsc --noEmit` — typecheck

### 7. Connect wallet

Install the [Adena Wallet](https://adena.app) browser extension, connect it, and switch to the `onyx-1` chain (or your configured chain). Minting, listing, buying, and claiming require a connected wallet with GNOT.

## System flowchart

```
USER ACTIONS                    REALM CONTRACT (nft.gno + competition.gno)
─────────────                   ─────────────────────────────────────────
Mint (7 GNOT origSend) ───────► Mint() ──┬──→ GRC721.Mint(caller)
                                         ├──→ CreditInstantPool(25%)
                                         ├──→ CreditRarityPool(25%)
                                         ├─┬→ Treasury 20% → deployer
                                         └──→ Instant win roll (1/20)
                                               └──→ Pay from instantPool → winner

List (tokenID, price) ─────────► ListToken() ──→ listings[tokenID] = price
                                               ──→ listingsSeller[tokenID] = caller

Buy (tokenID, price origSend) ──► BuyToken() ──→ Validate origSend == price
                                             ──→ SafeTransferFrom(seller → buyer)
                                             ──→ SendCoins(realm → seller, price)
                                             ──→ Delete listing

Cancel (tokenID) ─────────────► CancelListing() ──→ Verify seller == caller
                                              ──→ Delete listing

Commit Seed ──────────────────► CommitSeed(hash)
Reveal + Draw ────────────────► RevealAndDraw(seed) ──→ 3 winning tickets
Claim Set (7,42,88) ──────────► ClaimSetPrize() ──→ Pay rarityPool → caller
Claim Raffle (ticketID) ──────► ClaimGrandRaffle() ──→ Pay grandPool ÷ count

Frontend (React + TanStack Query)
─────────────────────────────────
qeval_json (reads)  ◄─────────►  abci_query (chain state)
DoContract (writes) ──────────►  Adena DoContract (signed tx)
```

## Important notes

- **SetDeployer must be called once** after deployment, before any mint or claim. It cannot be called twice.
- **BuyToken requires exact origSend.** The buyer must send exactly the listing price in ugnot via `origSend`, or the contract panics with `"payment must equal listing price"`.
- **Reveal is required** for NFT traits to display. Without calling `Reveal()`, all tokens stay in blind "Mystery Box" mode.
- **Max 5 NFTs per wallet**, max supply 10,000.
- **Golden Ticket tokens:** 7, 42, 88 — collect all three to claim the Rarity Hunt Pool.
- **Grand Raffle:** 3 winning tickets drawn after reveal; each winner claims an equal share of the Grand Raffle Pool.
- The frontend reads via `gno.land` RPC (`https://rpc.gno.land` by default) and writes via the connected Adena wallet.

## License

Internal project.