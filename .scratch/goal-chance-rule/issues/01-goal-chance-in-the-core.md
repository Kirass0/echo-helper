# 01: Goal Chance in the Core

**What to build:** The Core's Upgrade Strategy calculation understands a Goal Chance rule, next to the existing Target Chance rule (which stays for now). A Goal Chance rule at Tune Stages 1–4 passes when the Echo's Goal Chance is at least its minimum chance: the chance that the Echo, once fully tuned, passes at least one Rule Group at Tune Stage 5. Rule Groups between the rule's Tune Stage and stage 5 play no part. Without a Goal the Goal Chance is 100%. The result is exact (ADR 0002) for any Goal. See the spec, `../spec.md`, sections "Core semantics", "Stage 5 is rejected in the Core", "Exact calculation" and "Plain reference and simulator".

**Blocked by:** None (can start immediately)

**Status:** ready-for-agent

- [ ] The Core has a `goalChance` Upgrade Rule kind holding only a minimum chance in percent, with a builder, beside `targetChance`.
- [ ] Building an Upgrade Strategy with a Goal Chance rule at Tune Stage 5 is an error.
- [ ] With no Rule Groups at Tune Stage 5, a Goal Chance rule passes every Echo.
- [ ] The fast pass gives results matching the sampling simulator (extended with the new rule) for Goals of Substat Count rules, Substat Roll rules, Echo Score rules, mixed rules in one Rule Group, and several Rule Groups.
- [ ] A test shows Rule Groups at Tune Stages between a Goal Chance rule and stage 5 don't change what it decides.
- [ ] The plain pass supports the rule, and the fast-versus-plain comparison includes `goalChance` among its random rule kinds, with random Goals at stage 5.
- [ ] Threshold and rule edits on an unchanged Weight Table still rebuild no finishing tables (or their Goal Chance equivalent).
