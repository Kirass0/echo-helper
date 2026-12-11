# 04: Remove the Target Chance rule

**What to build:** The Target Chance Upgrade Rule, with its own Target Score, is gone from the codebase. Goal Chance is the only chance rule. The Echo Evaluation's Target Chance and ER Target Chance are a separate thing and stay. See the spec, `../spec.md`, section "Rule kind".

**Blocked by:** 02 (Players use Goal Chance instead of Target Chance), 03 (Golden fixtures check Goal Chance)

**Status:** done

- [x] The Core's `targetChance` rule kind and builder are removed, along with their handling in the fast pass, the plain pass and the sampling simulator.
- [x] The strategy draft has no Target Score field, and examples have no Target Score threshold field.
- [x] The fast-versus-plain comparison, the finishing-table reuse tests, the cache budget tests and the Upgrade Strategy job tests use Goal Chance strategies.
- [x] No Upgrade Rule code or test mentions Target Chance. The Echo Evaluation's Target Chance is unchanged.

## Comments

- The strategy draft's Target Score field and the examples' Target Score threshold field were already removed by ticket 02; checked, nothing reads them.
- With Target Chance gone, nothing read a finishing table from an Echo Score of 0 any more: the fast pass's `FinishingTableCache.finishingTable` (and its weight-0 type sharing) and the plain reference's whole `FinishingTableCache` were removed. The fast cache keeps only the added Echo Score tables Goal Chance rules read.
- The many-types fast-versus-plain case now has a Goal Chance rule at Tune Stage 3 and a Goal (Substat Count) at Tune Stage 5. To keep it affordable, the plain reference caches a Goal Chance per Substat types and rolls alone when the Goal doesn't read the Echo Score.
- The only remaining mentions are the version 1 → 2 localStorage migration in `src/strategy/upgradeStrategyEntry.ts` and its test in `src/strategy/rememberUpgradeStrategy.test.tsx`, which read the old stored `targetChance` shape. That is stored data, not an Upgrade Rule kind, and must stay to migrate saved strategies. The Echo Evaluation's Target Chance and ER Target Chance are unchanged.
