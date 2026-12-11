Objective
- Rebuild the Gno.land NFT gambling platform so the full player journey (mint → reveal → claim → market → raffle) works end-to-end, following the locked remediation plan.
- Contract rewrite and test suite are now complete and green; currently assessing/rewriting the frontend.
Requirements
- User asked to "Review the whole codebase", then "Okay work on the plan of the whole remediation implementation", then "Work on the build".
- Contract must be source of truth; no mock data on production paths.
- Final gates: gno test passes, npm run typecheck, npm run lint, npm run test, npm run build pass.
- Changes remain uncommitted working-tree edits; no repo commits yet.
Decisions
- D1: post-mint commit-reveal; traits and wins derived from sha256(seed)+tokenID after sale closes.
- D2: realm escrow marketplace (ListToken moves NFT to realm; cancel returns; buy transfers to buyer).
- D3: Golden Ticket = exact IDs [7, 42, 88]; ClaimSetPrize() takes no args.
- D4: fixed instant prize (5 GNOT).
- D5: rush reveal removed for v1.
- D6: pools start at zero, funded by mint fees or explicit SeedPools().
- D7: pinned toolchain/WSL/one realm path; D8: local-only usernames; D9: 3s React Query polling; D10: max 5 mints/wallet.
- Plan locked at C:\Users\sam\.opencode\plan\nftgambling-remediation-plan.md.
- Contract seed args use hex strings: CommitSeed(cur, hashHex), RevealSeed(cur, seedHex).
- RevealSeed atomically reveals + derives + draws raffle; RevealAndDraw aliases it.
- Traits/instant wins/rarity/mechanic derived lazily from stored seed.
- Pools are uint64 accounting buckets; mint requires exact 7_000_000ugnot.
- Fee split: treasury 20%, instant 25%, rarity 25%, grand raffle 30%.
- Trait model: single weighted trait (weights total 99), rarity tier mapping, mechanic via hash mod 3, instant win via hash mod 20.
- drawRaffle now draws min(raffleWinnerCnt, len(allTokenIDs)) (panics only if 0 tokens) so early close cannot brick reveal; ClaimGrandRaffle shares pool over len(winningTicketIDs).
Work State
Completed
- Full codebase review, player-experience walkthrough, and locked 15-phase remediation plan.
- Confirmed Gno toolchain: gno version: master.1+2162ee2, GNOROOT=C:/Users/sam/.gno/src.
- Created contracts/gnowork.toml and vendored deps under contracts/vendor/gno.land/p/nt/{avl,cford32,grc721,seqid,ufmt}/v0.
- Rewrote contracts/state.gno (config, state, init, helpers) and modules: mint.gno, reveal.gno, instantwin.gno, rarity.gno, raffle.gno, marketplace.gno, queries.gno, render.gno.
- Deleted legacy nft.gno, competition.gno, compile_test.gno, competition_test.gno.
- Wrote tests: helpers_test.gno, mint_test.gno, reveal_test.gno, instantwin_test.gno, rarity_test.gno, raffle_test.gno, marketplace_test.gno, queries_test.gno, render_test.gno.
- gno test . is fully green: 27 tests pass, no failures, no skips (verified via gno test -v .).
- Fixed panic harness: mustPanic now uses Gno's revive() builtin (defer/recover cannot catch cross-realm aborts).
- Fixed drawRaffle + ClaimGrandRaffle robustness; strengthened revealRaffle test to mint 5 tokens so a non-winner always exists.
- Removed scratch artifacts: junction C:\Users\sam\.gno\src\examples\gno.land\r\test\scraper, ...\Temp\opencode\ws, ...\Temp\opencode\gnotest.
Active
- Frontend remediation (Phases 10–13). Have read/assessed: package.json, tsconfig.json, vite.config.ts, gnoClient.ts, adena.ts, types/index.ts, useCompetitionState.ts, usePoolBalancesWS.ts, poolSocket.ts, App.tsx, main.tsx, mockData.ts, .env, .env.example, MarketplacePage.tsx, ProfilePage.tsx, PoolsPage.tsx, WinnersPage.tsx, RulesPage.tsx.
- Still unread: components (ConnectButton, InstantWinModal, MintCard, PrizeTicker, RaffleVerifier, RarityTracker, SiteHeader, WalletErrorBanner), utils/rarityMatcher.ts, lib/nft/AnimalCardGenerator.ts, index.css, index.html.
Blocked
- (none)
Next Move
1. Finish reading remaining frontend components/utils to complete the audit.
2. Add src/config/chain.ts; create src/lib/gno/messages.ts (msgCall /vm.m_call, args string[], send ${amount}ugnot, caller ""), parser/serializer modules.
3. Rewrite gnoClient.ts: robust qeval envelope parsing (results[0].V.value), qrender, typed getters, callRealm; align getter names to contract (e.g. GetAllListingsWithPricesJSON, GetTokensByOwner comma-separated, GetTokenTraits single string, ClaimSetPrize() no args); remove mocks.
4. Fix adena.ts: remove mock tx methods, fix doContract (real networkInfo.rpcUrl, reject on status failure/code 4001, return tx hash, map error codes).
5. Clean hooks: remove mock imports, add useMyListings, useNftMetadata, replace usePoolBalancesWS/poolSocket with polling; pass connected address everywhere.
6. Refactor pages/components: hooks-first (ProfilePage currently has useEffect after early return), remove rush reveal, remove <|unk|> in WinnersPage, useUserTokens(null) in WinnersPage, fix copy "3-in-1 NFT Lottary", guard total === 0 in PoolsPage, add shared layout.
7. Add Vitest + RTL + jsdom + jest-dom, npm run test, and .eslintrc.cjs; then run typecheck/lint/test/build until green.
Relevant Files
- C:\Users\sam\.opencode\plan\nftgambling-remediation-plan.md: locked plan; Phases 10–13 define frontend work/acceptance.
- E:\NFTgambling\contracts\state.gno: config/state/helpers; source of truth for names and semantics.
- E:\NFTgambling\contracts\helpers_test.gno: revive() harness, testRealmPath, test-realm rules.
- E:\NFTgambling\contracts\raffle.gno: partial-draw logic and claim payout split.
- E:\NFTgambling\frontend\src\lib\gnoClient.ts: broken qeval envelope + tx-message shape; primary rewrite target.
- E:\NFTgambling\frontend\src\lib\adena.ts: mock tx methods, empty rpcUrl, wrong rejection handling.
- E:\NFTgambling\frontend\src\hooks\useCompetitionState.ts: query enablement, mock profile/claims, useUserTokens(null).
- E:\NFTgambling\frontend\src\mockData.ts: heavy mock surface used by pages; dev-only or delete.
- E:\NFTgambling\frontend\src\pages\ProfilePage.tsx: conditional hook (effect after early return), rush reveal.
- E:\NFTgambling\frontend\src\pages\MarketplacePage.tsx: mock imports, rush reveal, hooks/effects.
- E:\NFTgambling\frontend\src\pages\WinnersPage.tsx: useUserTokens(null), <|unk|>, ownership copy.
- E:\NFTgambling\frontend\src\pages\PoolsPage.tsx: division-by-zero when total === 0.
- E:\NFTgambling\frontend\src\App.tsx: "3-in-1 NFT Lottary" typo; shared layout.
- E:\NFTgambling\frontend\.env / .env.example: realm-path drift (g1t2... vs example).
Important Context
- gno test . runs from E:\NFTgambling\contracts; vendored deps make Windows local resolution work.
- Gno test caller rule: testing.SetRealm(testing.NewUserRealm(addr)) must be called directly in the test body (not a helper); it mutates the test's cur in place.
- Fund realm via chain.PackageAddress("gno.land/r/g1t2mur5wq232ynst7tn2dfvq3qvppp3s0rkk6xm/nftplatform"); use banker.NewReadonlyBanker() for reads; banker.NewBanker(banker.BankerTypeRealmSend, cur) for sends.
- revive(fn) is the working way to assert cross-realm panics/aborts in Gno tests.
- Contract getters: InstantPoolBalance, RarityPoolBalance, GrandRafflePoolBalance, MaxSupply, MintPrice, MaxPerWallet, TotalSupply, MintingClosed, IsRevealed, IsTokenRevealed(id), GetTokenTraits(id) (single trait string), GetTokenRarity(id), GetTokenMechanic(id), GetTokenURI(id), IsGoldenTicket(id), GetGoldenTicketStatusJSON(addr), GetIsInstantWin(id), IsInstantWinClaimed(id), GetUserWinsJSON(addr), RaffleDrawn, WinningTicketIDs (JSON array string), RaffleClaimedCount, GetRaffleStatusJSON, IsListed(id), GetListingPrice(id), GetListingSeller(id), GetAllListingsWithPricesJSON, GetMyListingsJSON(addr), CalculateSuggestedPrice(id), GetTokensByOwner(addr) (comma-separated), GetTokensByOwnerJSON(addr), GetTokenOwner(id), GetPlayerStateJSON(addr), GetCollectionStatsJSON, GetMintStatsJSON, RevealPhase, CommittedHash, RevealedSeed (bool).
- Contract mutations: Mint(cur) (exact 7 GNOT), CommitSeed(cur, hashHex), RevealSeed(cur, seedHex), RevealAndDraw, CloseMinting(cur), SeedPools(cur), ClaimInstantWin(cur, id), ClaimSetPrize(cur) (no args), ClaimGrandRaffle(cur, id), ListToken(cur, id, price), CancelListing(cur, id), BuyToken(cur, id) (exact price).
- package.json has no test script and no vitest/RTL deps; lint script exists but no ESLint config file present yet.
- Frontend usePoolBalancesWS/poolSocket uses a fake wss:// endpoint and mock fallback; must be replaced with 3s polling (D9).