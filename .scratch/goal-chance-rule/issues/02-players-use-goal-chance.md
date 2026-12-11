# 02: Players use Goal Chance instead of Target Chance

**What to build:** In the Upgrade Strategy tab, players pick Goal Chance where they used to pick Target Chance. Their saved strategies are migrated, the example is rebuilt, and the About page explains the rule. See the spec, `../spec.md`, sections "Stage editor", "Example", "Saved strategies" and "Texts".

**Blocked by:** 01 (Goal Chance in the Core)

**Status:** done

- [x] The kind picker offers Goal Chance at Tune Stages 1–4 and not at stage 5, and no longer offers Target Chance anywhere. The rule reads "at least [chance]% chance to meet the Goal", and its chance field keeps an accessible name.
- [x] Each Goal Chance rule shows "No goal set" beside it exactly when Tune Stage 5 has no Rule Groups, following edits to stage 5. The rule stays valid. It fits the phone layout and is read with the rule by screen readers.
- [x] "Chance to reach a Top 5% Echo" loads Goal Chance rules of 5, 8, 12 and 20% at stages 1–4, and the Top 5% Echo Score only in its stage 5 Echo Score rule.
- [x] The Upgrade Strategy entry is version 2. Its migration from version 1 turns, in Strategies A and B, a Target Chance rule at stage 5 into an Echo Score rule with the old Target Score, and one at stages 1–4 into a Goal Chance rule with the same chance. Nothing else changes.
- [x] A stored Goal Chance rule at stage 5 is salvaged as a new rule's default kind.
- [x] The About page lists Goal Chance among the four kinds of rules and defines the Goal. Its Echo Evaluation text about Target Chance is unchanged.
- [x] The phone end-to-end test uses Goal Chance. The Echo Evaluation tab's Target Chance is unchanged.
- [x] The stage editor is compared with a design prototype, if there is one, as `docs/agents/ui-review.md` says.

## Comments

- UI review: no design prototype for this screen (none in the ticket, the spec or `.scratch/goal-chance-rule/prototypes/`): skipped.
- The strategy draft's `targetScoreText` field and the examples' `targetScoreText` threshold field were removed here, as nothing reads them once Target Chance leaves the stage editor; only the version 1 → 2 migration reads a stored Target Score. Ticket 04's second box is therefore already met. `RuleKind` now excludes only the Core's `targetChance`, which ticket 04 removes.
