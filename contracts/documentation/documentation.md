## This file contains urls to gno.land documentation that will help understand how gno.land
## works and how gno language is written .

https://docs.gno.land/builders/tutorial-minisocial/  - How gno language is written
https://docs.gno.land/users/discover-gnoland  - Find how gno.land works
https://docs.gno.land/users/explore-with-gnoweb
https://docs.gno.land/users/interact-with-gnokey
https://docs.gno.land/builders/rpc-clients
https://docs.gno.land/builders/query-state-api
https://docs.gno.land/resources/gno-packages

---

# Deployment Manual — Gno.land NFT Platform

Realm module path: `gno.land/r/g1t2mur5wq232ynst7tn2dfvq3qvppp3s0rkk6xm/nftplatform`  
GNO version: `0.9` (see `gnomod.toml`)

## Prerequisites

1. **Install gnokey** — the official Gno.land CLI wallet and deployment tool.
   ```powershell
   gnokey version
   ```
2. **Create a key pair** — gives you a `g1...` address.
   ```powershell
   gnokey add mykey
   ```
   Safeguard the 12-word mnemonic phrase shown after creation.
3. **Fund the wallet with GNOT** — visit https://faucet.gno.land for testnet coins.
4. **Check current network config** — chain ID and RPC endpoint at https://docs.gno.land/resources/gnoland-networks.
   - Testnet RPC: `https://rpc.latest.testnets.gno.land:443`
   - Chain ID: changes per testnet; use the value listed in Networks docs.

---

## Step 1: Deploy the realm (upload code to chain)

Run from `E:\NFTgambling\contracts`:

```powershell
gnokey maketx addpkg `
  -pkgpath "gno.land/r/g1t2mur5wq232ynst7tn2dfvq3qvppp3s0rkk6xm/nftplatform" `
  -pkgdir "." `
  -gas-fee 20000ugnot `
  -gas-wanted 20000000 `
  -chainid <chain-id> `
  -remote "https://rpc.latest.testnets.gno.land:443" `
  mykey
```

Replace `<chain-id>` with the current testnet chain ID.

### Flags explained

| Flag | Purpose |
|------|---------|
| `-pkgpath` | On-chain path where the code is uploaded (must match `gnomod.toml` module) |
| `-pkgdir` | Local directory containing the `.gno` source files (`.` = contracts folder) |
| `-gas-fee` | Flat transaction fee in ugnot |
| `-gas-wanted` | Upper limit of gas units for execution |
| `-chainid` | Target chain ID |
| `-remote` | RPC endpoint of the target network |
| `mykey` | Name of the key pair created with `gnokey add` |

### After broadcasting

The package starts as `"inert"` and must be approved to become `"live"`. Check status:

```powershell
gnokey query vm/qpkgmeta_json `
  -data "gno.land/r/g1t2mur5wq232ynst7tn2dfvq3qvppp3s0rkk6xm/nftplatform" `
  -remote "https://rpc.latest.testnets.gno.land:443"
```

It reads `"status":"live"` once enabled. If still `"inert"` after ~1 minute, ask on the Gno.land Discord.

---

## Step 2: Set the deployer (required — call exactly once)

The `deployer` address starts as zero. `SetDeployer` panics on a second call (`panic("deployer already set")`). Call this immediately after deployment, before any mint or claim operations.

```powershell
gnokey maketx call `
  -pkgpath "gno.land/r/g1t2mur5wq232ynst7tn2dfvq3qvppp3s0rkk6xm/nftplatform" `
  -func "SetDeployer" `
  -args "<your-g1-address>" `
  -gas-fee 8000ugnot `
  -gas-wanted 8000000 `
  -chainid <chain-id> `
  -remote "https://rpc.latest.testnets.gno.land:443" `
  mykey
```

Replace `<your-g1-address>` with your Gno address (bech32, starts with `g1`).

---

## Step 3: Commit the reveal seed (before minting opens)

Deployer commits `sha256(secretSeed)` before minting begins. This locks the randomness source so neither the deployer nor validators can influence trait assignment.

```powershell
gnokey maketx call `
  -pkgpath "gno.land/r/g1t2mur5wq232ynst7tn2dfvq3qvppp3s0rkk6xm/nftplatform" `
  -func "CommitSecret" `
  -args "<base64-encoded-sha256-hash>" `
  -gas-fee 8000ugnot `
  -gas-wanted 8000000 `
  -chainid <chain-id> `
  -remote "https://rpc.latest.testnets.gno.land:443" `
  mykey
```

---

## Step 4: Reveal the seed (after minting closes or at a fixed time)

Deployer discloses the secret seed. Once revealed, all token traits are verifiable from `tokenID + seed` and the frontend displays animal images instead of "Mystery Box" mode.

```powershell
gnokey maketx call `
  -pkgpath "gno.land/r/g1t2mur5wq232ynst7tn2dfvq3qvppp3s0rkk6xm/nftplatform" `
  -func "RevealSecret" `
  -args "<secret-seed-bytes>" `
  -gas-fee 8000ugnot `
  -gas-wanted 8000000 `
  -chainid <chain-id> `
  -remote "https://rpc.latest.testnets.gno.land:443" `
  mykey
```

---

## Step 5: (Optional) Flip revealed flag

If you called `RevealSecret`, `revealed` is already set to `true`. If you prefer to control reveal timing separately:

```powershell
gnokey maketx call `
  -pkgpath "gno.land/r/g1t2mur5wq232ynst7tn2dfvq3qvppp3s0rkk6xm/nftplatform" `
  -func "Reveal" `
  -gas-fee 8000ugnot `
  -gas-wanted 8000000 `
  -chainid <chain-id> `
  -remote "https://rpc.latest.testnets.gno.land:443" `
  mykey
```

Sets `revealed = true` so tokens display their traits instead of blind "Mystery Box" mode. Deployer-only.

---

## Full initialization order

```
1. gnokey add mykey                    # Create wallet key (g1... address)
2. Fund wallet from faucet.gno.land    # Get testnet GNOT
3. gnokey maketx addpkg ...            # Deploy realm (AddPackage)
4. Wait for pkg status → "live"        # Package approval (vm/qpkgmeta_json)
5. gnokey maketx call SetDeployer ...  # Set deployer (ONCE — panics if repeated)
6. gnokey maketx call CommitSecret ... # Commit reveal seed hash (BEFORE minting)
7. Mint NFTs via frontend              # Users call Mint() with origSend (7 GNOT each)
8. gnokey maketx call RevealSecret ... # Reveal seed (after minting closes or at fixed time)
```

---

## Verifying deployment

```powershell
# Check package is live
gnokey query vm/qpkgmeta_json -data "gno.land/r/g1t2mur5wq232ynst7tn2dfvq3qvppp3s0rkk6xm/nftplatform" -remote "https://rpc.latest.testnets.gno.land:443"

# Query contract state (read-only, no gas)
gnokey query vm/qeval -data "gno.land/r/g1t2mur5wq232ynst7tn2dfvq3qvppp3s0rkk6xm/nftplatform.MaxSupply()" -remote "https://rpc.latest.testnets.gno.land:443"
gnokey query vm/qeval -data "gno.land/r/g1t2mur5wq232ynst7tn2dfvq3qvppp3s0rkk6xm/nftplatform.TotalSupply()" -remote "https://rpc.latest.testnets.gno.land:443"
gnokey query vm/qeval -data "gno.land/r/g1t2mur5wq232ynst7tn2dfvq3qvppp3s0rkk6xm/nftplatform.IsRevealed()" -remote "https://rpc.latest.testnets.gno.land:443"
gnokey query vm/qeval -data "gno.land/r/g1t2mur5wq232ynst7tn2dfvq3qvppp3s0rkk6xm/nftplatform.CommitHash()" -remote "https://rpc.latest.testnets.gno.land:443"
gnokey query vm/qeval -data "gno.land/r/g1t2mur5wq232ynst7tn2dfvq3qvppp3s0rkk6xm/nftplatform.RevealedSeed()" -remote "https://rpc.latest.testnets.gno.land:443"

# Query deployed functions
gnokey query vm/qfuncs -data "gno.land/r/g1t2mur5wq232ynst7tn2dfvq3qvppp3s0rkk6xm/nftplatform" -remote "https://rpc.latest.testnets.gno.land:443"
```

---

## Important notes

- **`SetDeployer` must be called exactly once** after deployment. It panics on a second call. Without it, mint treasury payouts, `ClaimSetPrize`, and `ClaimGrandRaffle` all fail on the zero address.
- **`CommitSecret` must be called before minting opens** to lock the randomness source. It panics if called twice.
- **`RevealSecret` sets both `revealedSeed` and `revealed = true`** in one call. Use `Reveal()` only if you want to separate seed reveal from trait display.
- **Gno addresses are bech32** (`g1...`), not `0x...` hex.
- **`origSend` payments** — `Mint()` and `BuyToken()` require the buyer's wallet to send ugnot via `origSend`. The Adena wallet extension will prompt the user to approve this on-chain payment.
- **No `gno publish` command** — Gno.land uses `gnokey maketx addpkg` to upload realm code to the chain (per official documentation).
- **Storage deposit** — deploying and state-changing calls lock a storage deposit in ugnot, returned when state is freed.
- **No LINK tokens needed** — This implementation uses simple commit-reveal, not Chainlink VRF. No external oracle or LINK funding is required.