# 04: Remove the Target Chance rule

**What to build:** The Target Chance Upgrade Rule, with its own Target Score, is gone from the codebase. Goal Chance is the only chance rule. The Echo Evaluation's Target Chance and ER Target Chance are a separate thing and stay. See the spec, `../spec.md`, section "Rule kind".

**Blocked by:** 02 (Players use Goal Chance instead of Target Chance), 03 (Golden fixtures check Goal Chance)

**Status:** ready-for-agent

- [ ] The Core's `targetChance` rule kind and builder are removed, along with their handling in the fast pass, the plain pass and the sampling simulator.
- [ ] The strategy draft has no Target Score field, and examples have no Target Score threshold field.
- [ ] The fast-versus-plain comparison, the finishing-table reuse tests, the cache budget tests and the Upgrade Strategy job tests use Goal Chance strategies.
- [ ] No Upgrade Rule code or test mentions Target Chance. The Echo Evaluation's Target Chance is unchanged.
