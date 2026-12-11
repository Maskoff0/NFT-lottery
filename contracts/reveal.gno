package nftplatform

import (
	"chain"
	"crypto/sha256"
	"encoding/hex"
)

// CommitSeed stores the hash of the secret that will later derive all traits,
// instant wins, and raffle winners. Deployer-only, once.
func CommitSeed(cur realm, hashHex string) {
	assertDeployer(cur)

	if len(commitHash) > 0 {
		panic("seed has already been committed")
	}

	hash, err := hex.DecodeString(hashHex)
	if err != nil {
		panic("invalid hex seed hash")
	}
	if len(hash) != sha256.Size {
		panic("seed hash must be 32 bytes")
	}

	commitHash = hash

	chain.Emit("CommitSeed", "hash", hashHex)
}

// RevealSeed verifies the secret against the committed hash, marks the
// collection revealed, derives all per-token outcomes, and draws the raffle.
// Deployer-only, once, and only after minting is closed.
func RevealSeed(cur realm, seedHex string) {
	assertDeployer(cur)

	if len(commitHash) != sha256.Size {
		panic("seed has not been committed")
	}
	if revealed {
		panic("seed has already been revealed")
	}
	if !mintingIsClosed() {
		panic("minting must be closed before reveal")
	}

	seed, err := hex.DecodeString(seedHex)
	if err != nil {
		panic("invalid hex seed")
	}

	sum := sha256.Sum256(seed)
	if !bytesEqual(sum[:], commitHash) {
		panic("seed does not match committed hash")
	}
	if len(seed) == 0 {
		panic("seed must not be empty")
	}

	revealedSeed = seed
	revealed = true

	drawRaffle()

	chain.Emit(
		"RevealSeed",
		"seed", seedHex,
		"phase", revealPhase(),
	)
}

// RevealAndDraw is kept as an explicit alias for the combined reveal+draw step.
func RevealAndDraw(cur realm, seedHex string) {
	RevealSeed(cur, seedHex)
}

// CommitSecret is an alias for CommitSeed. Deployer-only, once.
func CommitSecret(cur realm, hashHex string) {
	CommitSeed(cur, hashHex)
}

// RevealSecret is an alias for RevealSeed. Deploys the secret seed, sets
// revealedSeed and revealed = true, and draws the raffle. Deployer-only, once.
func RevealSecret(cur realm, seedHex string) {
	RevealSeed(cur, seedHex)
}

// Reveal flips the revealed flag to true so tokens display their traits.
// Deployer-only.
func Reveal(cur realm) {
	assertDeployer(cur)
	revealed = true

	chain.Emit("Reveal", "")
}

// RushReveal marks a single token as individually revealed, bypassing the
// global reveal flag so its traits display immediately. Caller must own the token.
func RushReveal(cur realm, tokenID uint64) {
	caller := cur.Previous().Address()

	requireTokenOwner(tokenID, caller)

	rushRevealed[tokenID] = true

	chain.Emit(
		"RushReveal",
		"caller", caller.String(),
		"tokenID", tokenIDString(tokenID),
	)
}

// --- Getters ---

func IsRevealed() bool { return revealed }

func IsRushRevealed(tokenID uint64) bool { return rushRevealed[tokenID] }

func IsTokenRevealed(tokenID uint64) bool {
	return revealed && tokenExists(tokenID)
}

func RevealedSeed() bool { return revealed }

// CommittedHash returns the committed hash as hex, or an empty string.
func CommittedHash() string {
	if len(commitHash) == 0 {
		return ""
	}
	return hex.EncodeToString(commitHash)
}

func RevealPhase() string { return revealPhase() }

func GetRevealStatusJSON() string {
	return "{" +
		"\"phase\":\"" + revealPhase() + "\"," +
		"\"committed\":" + boolString(len(commitHash) == sha256.Size) + "," +
		"\"revealed\":" + boolString(revealed) +
		"}"
}
