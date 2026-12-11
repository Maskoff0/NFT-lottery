# Marketplace NFT Listing & Profile Integration Plan

## 1. Marketplace "NFTs for Sale" — Exclude User's Own Listings

### Current Behavior
- The "NFTs for Sale" grid displays **all** listings from **all** sellers
- A user browsing the marketplace sees every listed NFT regardless of ownership

### Required Change
Filter the marketplace grid to **exclude listings owned by the connected wallet**.

### Implementation Steps (MarketplacePage.tsx)

| Step | Action |
|--------|--------|
| 1 | After `const displayedListings = listings || []`, add: `const myListings = displayedListings.filter(l => isOwnerOfListing(l.seller))` |
| 2 | Replace `displayedListings.length` in stats cards with `displayedListings.length - myListings.length` for "Total Listings" |
| 3 | Add new stats card: `"Your Listings"` showing `myListings.length` |
| 4 | Update "Lowest Price" to filter: `Math.min(...displayedListings.filter(l => !isOwnerOfListing(l.seller)).map(l => l.price))` |
| 5 | Update "Avg Price" to filter: `displayedListings.filter(l => !isOwnerOfListing(l.seller)).reduce(...)` |
| 6 | In the grid mapping: `displayedListings.map(...)` → `displayedListings.filter(l => !isOwnerOfListing(l.seller)).map(...)` |
| 7 | Update "List Your NFT" section — **unchanged** (already wallet-specific) |

**Files to modify:** `MarketplacePage.tsx` (1 file)

---

## 2. Profile Page NFT Click → List/Unlist Option

### Current Behavior
- NFT cards in profile grid are static display items
- Clicking does nothing

### Required Change
Make each NFT card clickable with a List/Unlist action depending on listing status.

### Implementation Steps (ProfilePage.tsx)

| Step | Action |
|--------|--------|
| **1** | Import listing hooks: `useListToken`, `useCancelListing`, `useIsListed` from `useCompetitionState` |
| **2** | Add state: `const [priceInputs, setPriceInputs] = useState({})` and `const [isClaiming, setIsClaiming] = useState(false)` |
| **3** | Add `handlePriceChange(tokenID, value)` to track price input per token |
| **4** | Add `isOwnerOfListing(seller)` check |
| **5** | Modify NFT card render: wrap in clickable container with overlay |
| **6** | Add `handleListNFT(tokenID)` that: |
|   - Gets price from input (`priceInputs[tokenID]`) |
|   | Validates `priceGNOT > 0` |
|   | Calls `handleListToken(tokenID, priceGNOT * 1000000)` |
|   | Shows success state briefly |
| **7** | Add `handleUnlistNFT(tokenID)` that calls `cancelListing(tokenID)` |
| **8** | Update NFT card render: |
|   - If `isAlreadyListed` → show "Unlist" button + price input |
|   - If `!isAlreadyListed` → show "List" button + price input |
| **9** | Add `isAlreadyListed` check using `displayedListings.some(l => l.tokenID === tokenID)` |
| **10** | After list/cancel, invalidate queries: `queryClient.invalidateQueries(["marketplace-listings"])` and `queryClient.invalidateQueries(["user-tokens"])` |

### ProfilePage Changes Summary

| File | Changes |
|------|---------|
| `ProfilePage.tsx` | Import listing hooks, add state, modify NFT card render, add list/unlist handlers |
| `MarketplacePage.tsx` | Filter out user listings from grid (Feature 1) |

### Data Flow

```
User clicks NFT in Profile → 
  → Check if token is listed (isListed) → 
    → If listed → Show "Unlist" button → cancelListing(tokenID) → refresh queries → NFT removed from grid
    │
    └─ If not listed → Show price input → handleListToken(tokenID, price) → refresh queries → NFT appears in "NFTs for Sale" grid
```

### Visual Changes

**Before:**
```
[NFT Card 1] [NFT Card 2] [NFT Card 3]
```
(no interaction)

**After:**
```
[NFT Card 1]   → Click → "Unlist" / "List" overlay
[NFT Card 2]   → Click → "Unlist" / "List" overlay
[NFT Card 3]   → Click → "Unlist" / "List" overlay
```

### Additional Considerations

- **Price input** uses `priceInputs` state — user types GNOT price, validates `> 0`
- **Already listed** → shows "Unlist" button + price display ("Currently listed at X GNOT")
- **Not listed** → shows "List" button with price input placeholder
- **Cancel button** appears only on already-listed items
- **Wallet must be connected** for all list/unlist actions

### Validation Steps

1. Connect wallet, navigate to Profile
2. Verify NFTs display with correct SVG/SVG traits
3. Click an NFT → overlay appears with List/Unlist options
4. Enter valid GNOT price → click List → NFT appears in "NFTs for Sale" on Marketplace
5. Click Unlist on a listed item → NFT removed from grid, returns to owned section
6. Verify "Your Listings" counter updates correctly on both Profile and Marketplace

### Files Modified (Final Count)

| File | Changes |
|------|---------|
| `MarketplacePage.tsx` | Filter user listings from grid, update stats |
| `ProfilePage.tsx` | Add list/unlist functionality per NFT |
| `useCompetitionState.ts` | Already has `useListToken`, `useCancelListing`, `useIsListed` — no changes needed |

### Risk Assessment

| Risk | Mitigation |
|--------|------------|
| User enters invalid price → Alert displayed, no action taken | UI validation |
| User lists at unreasonable price → Marketplace shows unusual pricing | Natural market pricing |
| Wallet disconnects during list → State reset, user re-connects | Standard wallet behavior |
| Double list → `listToken` fails with "already listed" error | UI prevents re-listing |

### Estimated Implementation Time

- **ProfilePage.tsx**: 2-3 hours (state management, event handlers, UI updates)
- **MarketplacePage.tsx**: 1-2 hours (filter logic, stats updates)
- **Total**: 3-5 hours for a developer familiar with React and this codebase

### Files Modified Summary (4 files)

1. `MarketplacePage.tsx` — Filter user listings, update stats
2. `ProfilePage.tsx` — Add list/unlist per NFT
3. `useCompetitionState.ts` — Already has required hooks (`useListToken`, `useCancelListing`, `useIsListed`)
4. `RarityTracker.tsx` — Minor `isRevealed` undefined handling (already partially addressed)

## 3. Marketplace Buy NFT Functionality

### Current Behavior
- The Buy button calls `handleBuyToken(listing.tokenID, listing.price)` which calls `buyToken(tokenID)` → `gnoClient.buyToken(tokenID)` → `callContract("BuyToken", { tokenID })`
- **No payment (origSend) is sent** with the BuyToken call
- The contract requires `std.GetOrigSend().Amount == price` exactly, so every buy attempt fails with `"payment must equal listing price"`

### Required Change
Wire the listing price through all three layers as `origSend` so the contract receives the purchase funds.

### Implementation Steps

| Step | File | Action |
|--------|------|--------|
| **1** | `lib/gnoClient.ts` | Change `buyToken(tokenID)` → `buyToken(tokenID, price)` and pass `String(price)` as `origSendAmount` to `callContract("BuyToken", { tokenID }, ...)` |
| **2** | `hooks/useCompetitionState.ts` | Change `mutationFn` to accept `{ tokenID, price }` and pass both to `gnoClient.buyToken(tokenID, price)` |
| **3** | `pages/MarketplacePage.tsx` | Change `handleBuyToken(tokenID, price)` to call `buyToken.mutate({ tokenID, price })` instead of `buyToken(tokenID)` |

### Contract Logic (`nft.gno` BuyToken)
1. Verifies caller is not the seller
2. Validates `std.GetOrigSend().Amount == price` exactly
3. Verifies seller still owns the token
4. Removes listing, transfers token to buyer, pays seller

### Files Modified
| File | Changes |
|------|---------|
| `lib/gnoClient.ts` | `buyToken` accepts `price` param, sends as origSend |
| `hooks/useCompetitionState.ts` | `useBuyToken` mutationFn takes `{ tokenID, price }` |
| `pages/MarketplacePage.tsx` | `handleBuyToken` passes price through |

### Risk Assessment
| Risk | Mitigation |
|--------|------------|
| Buyer sends wrong amount → contract panics "payment must equal listing price" | Price comes from live listing data, always exact |
| Buyer buys own listing → contract panics "cannot buy your own listing" | UI hides buy button for user's own listings |
| Seller transfers token off-chain after listing → contract panics "seller no longer owns this token" | Contract enforces on-chain ownership check |

---

# Critical Contract Fixes

The following defects in `contracts/nft.gno` will cause runtime failures and **must** be fixed before deployment:

## 1. `BuyToken` sends payment in the wrong direction (`nft.gno`)

**Bug:** `SendCoins(listingsSeller[tokenID], caller, price)` sends funds **from the seller to the buyer**, which is backwards. The buyer already paid via `origSend` into the realm's balance.

**Fix:** Reverse the direction so the realm pays the seller:
```go
std.GetBanker().SendCoins(std.GetRealmAddress(), listingsSeller[tokenID], price)
```

## 2. `deployer` address never initialized (`nft.gno:18`)

**Bug:** `deployer` starts as `std.Address{}` (zero address). `SetDeployer()` must be called once at deployment. Without it, mint treasury payouts, `ClaimSetPrize`, and `ClaimGrandRaffle` all send to/from the zero address → panic.

**Fix:** Call `SetDeployer(<actual-deployer-address>)` once at realm deployment, before any mint or claim operations.

## 3. `revealed` flag never flips to `true` (`nft.gno:16`)

**Bug:** `revealed` is hardcoded `false`. No function sets it to `true`, so all tokens remain in blind "Mystery Box" mode forever.

**Fix:** Added `Reveal()` function (deployer-only) that sets `revealed = true`. Call it after the reveal process is complete.

## 4. Missing `GetTokensByOwner` function

**Bug:** Frontend `gnoClient.getTokensByOwner()` calls `GetTokensByOwner("${address}")` which does not exist. `useUserTokens()` throws, so Profile page and Marketplace "List Your NFT" cannot enumerate owned tokens.

**Fix:** Added `GetTokensByOwner(addr std.Address) []uint64` backed by a new `walletTokens` map, updated on `Mint()` and `BuyToken()`.

## 5. Missing `GetTokenURI` function

**Bug:** Frontend `gnoClient.getTokenURI()` calls `GetTokenURI(${tokenID})` which does not exist.

**Fix:** Added `GetTokenURI(tokenID uint64) string`.

## 6. Instant-win payout bypasses `instantPool` (`nft.gno:101`)

**Bug:** `CreditInstantPool(instant)` credits the pool, but the payout sends from `deployerAddress()` directly, not from `instantPool`. Pool balance grows but is never drawn from.

**Fix:** Changed payout to send from `std.GetRealmAddress()` and decrement `instantPool`.

## 7. No marketplace contract tests

**Bug:** `competition_test.gno` has zero tests for `ListToken`, `CancelListing`, `BuyToken`, `GetAllListingsWithPrices`, `GetListingPrice`, or `GetTokensByOwner`.

**Fix:** Added tests covering list, cancel, price lookup, listing retrieval, owner token lookup, and isListed state transitions.

---

## 8. Commit-Reveal Mint Unpredictability + Ant/Eagle Rarity

### Problem
- Mint traits are currently assigned by the deployer via `SetTokenTraits()` after minting, making them predictable at mint time.
- No commit-reveal mechanism exists to seal traits until a reveal seed is disclosed.
- No `Ant` or `Eagle` animal assets exist in the SVG generation system.
- Rarity weighting is equal (1/8 per trait), so no animal is more common or rare than another.

### Design Goal
Make minting unpredictable: no one knows which animal token they will get until the reveal seed is disclosed. After reveal, traits are deterministically verifiable from `tokenID + seed`.

### Weighted Rarity Distribution

| Trait | Weight | Animal | Combined | Drop Rate |
|-------|--------|--------|----------|-----------|
| Earth | 35 | Ant | 60 | ~60% (most common) |
| Water | 25 | Ant | | |
| Fire | 12 | Lion | 12 | ~12% |
| Ice | 12 | Shark | 12 | ~12% |
| Void | 8 | Wolf | 8 | ~8% |
| Lightning | 4 | Elephant | 4 | ~4% |
| Shadow | 2 | Eagle | 3 | ~3% (most rare) |
| Wind | 1 | Eagle | | |

**Total weight = 94**

### Files to Modify

| File | Changes |
|------|---------|
| `contracts/nft.gno` | Add `CommitSeed`/`RevealSeed` state and getters; modify `Mint()` to assign weighted traits at mint time using commit-reveal; update `traitRarity` map weights |
| `frontend/src/lib/nft/AnimalCardGenerator.ts` | Add `Ant.png` and `Eagle.png` imports; update `PNG_BY_TRAIT` mapping |
| `frontend/src/mockData.ts` | Rewrite `generateNFTTraits()` to use weighted random; add `TRAIT_WEIGHTS` constant |

### Implementation Steps (in order)

1. **Contract: Add commit-reveal state** — `commitHash []byte`, `revealedSeed []byte`, `CommitSeed(hash)`, `RevealSeed(seed)`, `CommitHash()` getter, `RevealedSeed()` getter
2. **Contract: Modify `Mint()`** — After `grc721.Mint(caller)`, roll weighted trait using `pseudoRandomRoll(tokenID)` mixed with `revealedSeed` if available; store in `tokenTraits[tokenID]`
3. **Contract: Update `traitRarity`** — Set weights per table above
4. **Frontend: Add Ant/Eagle PNG imports** — `AnimalCardGenerator.ts`
5. **Frontend: Update PNG mapping** — Fire/Lightning→Lion, Wind/Shadow→Eagle, Earth/Water→Ant, Water→Shark, Void→Wolf
6. **Frontend: Weighted trait generation** — `mockData.ts` `TRAIT_WEIGHTS` + weighted `generateNFTTraits()`
7. **Open questions to tackle after implementation:** commit UX, reveal timing restrictions, fallback for pre-commit mints

---

## 9. Simple Commit-Reveal for Mint Trait Randomness (IMPLEMENTED)

### Design

A simple two-step commit-reveal mechanism provides unpredictable trait assignment without external dependencies:

| Phase | Action | Who | When |
|-------|--------|-----|------|
| **Commit** | `CommitSecret(sha256(secretSeed))` | Deployer | Before minting opens |
| **Mint** | `Mint()` assigns traits using `commitHash + tokenID` | Users | During minting |
| **Reveal** | `RevealSecret(secretSeed)` | Deployer | After minting closes or fixed time |

### Contract State (in `contracts/nft.gno`)

| Variable | Type | Purpose |
|----------|------|---------|
| `commitHash` | `[]byte` | SHA-256 hash of secret seed, committed before minting |
| `revealedSeed` | `[]byte` | The disclosed secret seed, set after reveal |
| `revealed` | `bool` | Whether traits are publicly displayed |

### Contract Functions Added

| Function | Visibility | Purpose |
|----------|-----------|---------|
| `CommitSecret(hash []byte)` | deployer-only | Commit `sha256(secretSeed)` before minting; can only be called once |
| `RevealSecret(seed []byte)` | deployer-only | Disclose secret seed, sets `revealedSeed` and `revealed = true` |
| `CommitHash()` | getter | Returns committed hash (or nil) |
| `RevealedSeed()` | getter | Returns revealed seed (or nil) |

### Mint() Flow with Commit-Reveal

1. Validate payment, caps, supply
2. Mint token via GRC721
3. Assign weighted trait using `assignWeightedTrait(tokenID)`:
   - If `revealedSeed` set: uses `revealedSeed` bytes mixed with `tokenID` (verifiable)
   - Else if `commitHash` set: uses `commitHash` bytes mixed with `tokenID` (unpredictable before reveal)
   - Else: falls back to `pseudoRandomRoll(tokenID)` (block height based)
4. Store trait in `tokenTraits[tokenID]`

### Weighted Rarity Distribution

| Trait | Weight | Animal | Combined | Drop Rate |
|-------|--------|--------|----------|-----------|
| Earth | 35 | Ant | 60 | ~60% (most common) |
| Water | 25 | Ant | | |
| Fire | 12 | Lion | 12 | ~12% |
| Ice | 12 | Shark | 12 | ~12% |
| Void | 8 | Wolf | 8 | ~8% |
| Lightning | 4 | Elephant | 4 | ~4% |
| Shadow | 2 | Eagle | 3 | ~3% (most rare) |
| Wind | 1 | Eagle | | |

**Total weight = 94**

### Why Simple Commit-Reveal Is Chosen

| Approach | Unpredictable? | Manipulation Risk | Cost | Complexity | External Deps |
|----------|---------------|-------------------|------|------------|---------------|
| Block data randomness | No | High (validator controlled) | None | Low | None |
| **Simple commit-reveal** | **High** | **Medium (deployer knows seed but can't change it)** | **None** | **Low** | **None** |
| Multi-party commit-reveal | High | Low | None | High (coordination) | None |
| Chainlink VRF | High | Very Low | LINK per request | Medium | Chainlink oracle |

**Simple commit-reveal advantages:**
- **No external dependencies** — no Chainlink, no LINK tokens, no oracle integration
- **No ongoing costs** — no per-request fees
- **Simple deployment** — just two deployer calls (CommitSecret, RevealSecret)
- **Verifiable after reveal** — anyone can check `deriveTrait(tokenID, revealedSeed)` matches on-chain `tokenTraits[tokenID]`
- **Deployer cannot manipulate** — once `CommitSecret` is called, the hash is locked and cannot be changed

### Trade-off

The deployer knows the `secretSeed` before reveal and could theoretically pre-compute which tokenIDs get Eagle traits. However, they cannot change the committed hash after `CommitSecret`, so they cannot selectively assign traits to specific wallets after seeing mint orders. For most gambling NFT use cases, this level of trust is acceptable.

### Deployment Steps

```
1. gnokey add mykey                    # Create wallet key (g1... address)
2. Fund wallet from faucet.gno.land    # Get testnet GNOT
3. gnokey maketx addpkg ...            # Deploy realm
4. Wait for pkg status → "live"
5. gnokey maketx call SetDeployer ...  # Set deployer
6. gnokey maketx call CommitSecret ... # Commit sha256(secretSeed) BEFORE minting
7. Mint NFTs via frontend              # Users mint, traits assigned deterministically
8. gnokey maketx call RevealSecret ... # Reveal seed (after minting or fixed time)
```

No LINK tokens, no Chainlink configuration, no oracle funding required.

### Frontend Changes

- `gnoClient.ts`: Added `getVRFInitialized()`, `getVRFFulfilled()`, `getVRFRequestID()`, `getPendingTraitCount()`
- `useCompetitionState.ts`: Added `useVRFInitialized()`, `useVRFFulfilled()`, `useVRFRequestID()`, `usePendingTraitCount()` hooks
- `RarityTracker.tsx`: Shows "VRF Pending" badge when traits not yet assigned; re-fetches SVGs when `vrfFulfilled` changes
- `ProfilePage.tsx`: Re-fetches SVGs when `vrfFulfilled` changes
- `MarketplacePage.tsx`: Re-fetches SVGs when `vrfFulfilled` changes; shows "VRF Pending" in header

### Deployment Steps

1. Deploy the realm and call `SetDeployer()`
2. Call `initializeVRF(coordinator, keyHash, fee)` with Chainlink VRF parameters for your network
3. Fund the contract with LINK tokens for VRF requests
4. Open minting — first mint triggers VRF request automatically
5. When VRF fulfills, all pending tokens get their traits assigned

