# Smart Contract Implementation Plan

## Overview

Build a gamified NFT mint & competition platform on Gno.land: a GRC721 Realm that splits every GNOT mint fee into three automated prize buckets — Instant Win, Rarity Hunt, and Grand Raffle — using blind metadata reveal and commit-reveal randomness.

Module: `gno.land/r/g1t2mur5wq232ynst7tn2dfvq3qvppp3s0rkk6xm/nftplatform`
GNO version: `0.9`

## Phase Order & Dependencies

```
nft.gno          (core GRC721, mint, fee splits, maxPerWallet)
      ↓
competition.gno  (prize pools, instant win roll, claim sets, commit-reveal raffle)
      ↓
render.gno       (on-chain Markdown dashboard)
      ↓
competition_test.gno (unit/integration tests)
```

---

## Phase 1: `nft.gno` — Core GRC721 Realm

### Responsibilities
- Wrap `gno.land/p/nt/grc721/v0` for token ownership, approvals, metadata URIs, safe transfers
- Manage `maxSupply` and `maxPerWallet` enforcement
- Execute `Mint()` — validate `ugnot` payment, enforce caps, mint token, split fee
- Split incoming `ugnot` atomically into four buckets: Treasury (20%), Instant Win (25%), Rarity Hunt (25%), Grand Raffle (30%)
- Blind mint + delayed reveal: placeholder URIs pre-reveal, base URI + offset shift post-reveal

### Exported Functions
- `Mint()` — payable entry point, mints token and routes fee splits
- `SetReveal(baseURI, offset)` — deployer-only, triggers metadata reveal
- `TokenURI(tokenID)` — returns blind URI pre-reveal, revealed URI post-reveal
- `BalanceOf(address)` / `OwnerOf(tokenID)` — standard GRC721 queries
- `MaxPerWallet()` / `MaxSupply()` — config getters

### State
- `maxSupply uint64`
- `maxPerWallet uint64`
- `mintPrice uint64` (ugnot)
- `baseURI string`
- `revealOffset uint64`
- `revealed bool`
- `revealHash []byte` (SHA-256 provenance hash)
- `walletMintCount map[address]uint64`
- `tokenTraits map[uint64]string` (trait hash per token, set at reveal)

---

## Phase 2: `competition.gno` — Competition Logic

### Responsibilities
- Prize pool balance accounting (Instant, Rarity, Grand Raffle)
- Instant-win pseudo-random roll during mint (e.g., 1 in 20 odds), immediate payout
- `ClaimSetPrize(tokenIDs)` — verify caller owns full Golden Ticket set, verify trait hashes, payout from Rarity Hunt Pool
- `CommitSeed(secretHash)` — deployer commits `sha256(secretSeed)` pre-launch
- `RevealAndDraw()` — post sell-out/endBlock: verify hash, derive 1–3 winning tokenIDs from seed + block height + total supply, payout Grand Raffle Pool
- Access control: deployer-only for seed commit/reveal; pool withdrawal restricted

### Exported Functions
- `ReceiveFeeSplit(bucket, amount)` — called by nft.gno to credit pools
- `InstantWinRoll(tokenID)` — bounded pseudo-random roll vs threshold
- `ClaimSetPrize(tokenIDs)` — rarity set claim + payout
- `CommitSeed(secretHash []byte)` — deployer commit
- `RevealAndDraw(secretSeed []byte)` — deployer reveal + draw

### State
- `instantPool uint64`
- `rarityPool uint64`
- `grandRafflePool uint64`
- `deployer address`
- `committedHash []byte`
- `revealedSeed bool`
- `claimedSets map[string]bool` (set ID → claimed)
- `winningTicketIDs []uint64` (Grand Raffle winners)
- `raffleDrawn bool`

---

## Phase 3: `render.gno` — On-Chain Dashboard

### Responsibilities
- Implement `Render(path string) string` serving Markdown from contract state
- Real-time pool sizes, recent instant winners, claimed sets, raffle countdown, mint progress

### Exported Functions
- `Render(path string) string`

---

## Phase 4: `competition_test.gno` — Tests

### Test Coverage
- Fee split correctness (20/25/25/30)
- `maxPerWallet` enforcement
- `maxSupply` sell-out prevents further mints
- Instant win roll payout from Instant Pool
- `ClaimSetPrize` ownership + trait hash verification
- `CommitSeed` / `RevealAndDraw` hash verification
- Grand Raffle draw determinism (same seed → same winners)
- Edge cases: insufficient payment, refunds, tie-breakers, double-claim prevention

---

## Implementation Notes

- File on disk is `competiton.gno` (misspelled); the architecture doc references `competition.gno`. Keep filename as-is on disk (`competiton.gno`) to match existing file, but internal package name can be `competition`.
- All `.gno` source files are currently empty stubs.
- `gnomod.toml`: module `gno.land/r/g1t2mur5wq232ynst7tn2dfvq3qvppp3s0rkk6xm/nftplatform`, `gno = "0.9"`.
