# Goal Chance rule

Status: ready-for-agent

## Problem Statement

A player builds an Upgrade Strategy to decide, Tune Stage by Tune Stage, whether an Echo is still worth tuning. What
they actually want from a fully tuned Echo is already written down in the strategy: the Rule Groups at Tune Stage 5.
But the Target Chance rule ignores those. Each Target Chance rule asks for its own Target Score, so the player has to
retype at stages 1–4 a number that only roughly describes their stage 5 rules, and keep it in sync by hand. And a
Target Score can't express a stage 5 Rule Group made of Substat Count or Substat Roll rules (for example "both crits"),
or several Rule Groups joined by "or", at all.

## Solution

The Target Chance rule is replaced by a **Goal Chance** rule. The **Goal** is the Rule Groups at Tune Stage 5 of the
strategy. The **Goal Chance** is the chance that an Echo, once fully tuned, meets the Goal: passes at least one Rule
Group at Tune Stage 5. A Goal Chance rule has a single input, a minimum chance in percent, and passes when the Echo's
Goal Chance at its Tune Stage is at least that.

Only Tune Stage 5 counts: Rule Groups at Tune Stages between the rule and stage 5 are ignored, so the Goal Chance is not
the chance of becoming a Successful Echo. The Goal Chance rule isn't offered at Tune Stage 5. When the strategy has no
Goal, a Goal Chance rule always passes, and the stage editor says "No goal set" beside it.

The Echo Evaluation tab is unchanged: its Target Chance and ER Target Chance still use the Target Scores entered there.
See `GLOSSARY.md` for Goal, Goal Chance, Target Chance and Upgrade Rule.

## User Stories

1. As a player, I want a Goal Chance rule at Tune Stages 1–4, so that I can discard Echoes that are unlikely to end up as what my stage 5 rules describe.
2. As a player, I want the Goal Chance rule to take only a minimum chance, so that I don't have to retype my stage 5 threshold in every earlier rule.
3. As a player, I want the Goal Chance to follow my stage 5 rules automatically, so that changing my Goal updates every earlier Goal Chance rule without editing them.
4. As a player, I want a Goal made of Substat Count rules (e.g. "2 of Crit Rate, Crit DMG") to count, so that I can aim for a stat layout rather than an Echo Score.
5. As a player, I want a Goal made of Substat Roll rules to count, so that I can aim for a specific high roll.
6. As a player, I want a Goal made of Echo Score rules to count, so that I can aim for an Echo Score as before.
7. As a player, I want a Goal Rule Group mixing kinds of rules to count, with all of its rules needing to pass, so that a Goal like "Energy Regen and Echo Score at least 5" works.
8. As a player, I want a Goal with several Rule Groups to count as met when any one of them passes, so that the Goal Chance matches how Tune Stage 5 actually decides.
9. As a player, I want the Goal Chance to take into account the Substats and rolls my Echo already has, so that a good start raises it and a bad one lowers it.
10. As a player, I want Rule Groups at Tune Stages between the rule and stage 5 to be ignored by the Goal Chance, so that it answers "how likely is this Echo to be what I want", separately from my intermediate filters.
11. As a player, I want the Goal Chance rule to be missing from the kind picker at Tune Stage 5, so that I can't make a rule that refers to itself.
12. As a player without rules at Tune Stage 5, I want my Goal Chance rules to pass every Echo, so that a strategy without a Goal behaves predictably.
13. As a player without rules at Tune Stage 5, I want to see "No goal set" beside each Goal Chance rule, so that I understand why it doesn't filter anything.
14. As a player who adds a rule at Tune Stage 5, I want the "No goal set" hint to disappear, so that the hint is only shown when it is true.
15. As a player who removes every rule at Tune Stage 5, I want the "No goal set" hint to appear on my Goal Chance rules, so that I notice they stopped filtering.
16. As a player, I want the Success Rate, Discard Rates, Cost per Successful Echo and Successful Echo Scores to be calculated exactly with Goal Chance rules, as they are for the other kinds, so that results are repeatable (ADR 0002).
17. As a player, I want an unfinished Goal Chance rule (empty or invalid chance) to be treated like any other unfinished rule, so that the strategy's behaviour while editing doesn't change.
18. As a player, I want a chance over 100% or below 0% to be invalid as before, so that the field behaves like the old chance field.
19. As a player comparing two strategies, I want each strategy's Goal Chance rules to use that strategy's own Goal, so that comparisons are fair.
20. As a player, I want the "Chance to reach a Top 5% Echo" example to keep its name and its 5 / 8 / 12 / 20% chances at stages 1–4, so that it still works as a starting point.
21. As a player loading that example, I want its stage 1–4 rules to be Goal Chance rules without Target Scores, with the Top 5% Echo Score only in the stage 5 Echo Score rule, so that the results are the same as before.
22. As a player with a saved strategy, I want a Target Chance rule at Tune Stage 5 to become an Echo Score rule with its Target Score, so that its meaning doesn't change.
23. As a player with a saved strategy, I want a Target Chance rule at Tune Stages 1–4 to become a Goal Chance rule with the same chance, so that I keep my thresholds.
24. As a player with a saved strategy, I want nothing else added to or removed from my strategy by the migration, so that it stays the strategy I wrote.
25. As a player with a saved comparison, I want both Strategy A and Strategy B migrated the same way, so that compare mode survives the update.
26. As a player, I want the About page to describe the Goal Chance rule instead of the Target Chance rule, so that the help matches the app.
27. As a player using a phone, I want the Goal Chance rule's phrase and the "No goal set" hint to fit the phone layout, so that the stage editor stays usable.
28. As a player using a screen reader, I want the Goal Chance rule's chance field to keep an accessible name and the hint to be read with the rule, so that the rule is understandable without seeing it.
29. As a player, I want the Echo Evaluation tab's Target Chance to stay as it is, so that evaluating a single Echo against my Target Score still works.

## Implementation Decisions

- **Rule kind.** The `targetChance` Upgrade Rule kind is replaced by a `goalChance` kind holding only `minChancePercent` (0–100). The rule's own Target Score is gone everywhere: Core rule type and builder, the strategy draft (its Target Score field and the `targetScoreText` threshold field of examples), the stage editor, the worker protocol. The kind's display name is "Goal Chance".
- **Core semantics.** At Tune Stage k (1–4), the Goal Chance of an Echo is the chance, over every way it can still be tuned to 5/5, that the fully tuned Echo passes at least one Rule Group at Tune Stage 5. The rule passes when that chance is at least `minChancePercent / 100`, with the existing threshold tolerance. Rule Groups at Tune Stages k+1 to 4 play no part. Without Rule Groups at Tune Stage 5 the Goal Chance is 1.
- **Stage 5 is rejected in the Core.** Building an Upgrade Strategy with a Goal Chance rule at Tune Stage 5 is an error, like a Rule Group outside 1–5 is today. The UI never produces one.
- **Exact calculation (ADR 0002).** The Goal Chance is calculated exactly, not sampled. Today a Target Chance check reads one finishing table (Echo Score → chance) per Substat type set. A Goal can also read Substat types, and the values of Substat types its Substat Roll rules name, so the check needs the chance of passing the Goal over the Echo's missing Substat types and their rolls, given its current types, current Echo Score and current values of the named types. How to build that (e.g. per type set, extending the finishing tables with the roll digits the Goal reads, cached like the finishing tables) is the implementer's choice, as long as results are exact within the existing 1e-9 comparisons and a Weight Table change keeps rebuilding only what it must. Whether a Goal Chance rule reads the Echo Score and which roll slots it reads follow from the Goal's rules, which matters to the existing "what rules from this stage on read" bookkeeping.
- **Plain reference and simulator.** The plain (slow, readable) Upgrade Strategy pass and the sampling simulator both get the new rule, so the fast-versus-plain comparison and the simulator oracle keep covering it.
- **Stage editor.** The kind picker at Tune Stage 5 doesn't list Goal Chance. A Goal Chance rule reads as "at least [chance]% chance to meet the Goal". When Tune Stage 5 has no Rule Groups, each Goal Chance rule shows "No goal set" beside it, and the rule stays valid. The hint updates as stage 5's rules are added or removed.
- **Example.** "Chance to reach a Top 5% Echo" keeps its name. Stages 1–4 hold Goal Chance rules of 5, 8, 12 and 20%. Stage 5 holds the Echo Score rule at the Top 5% Echo Score, the only threshold it waits for. Its results equal the old example's.
- **Saved strategies.** The Upgrade Strategy localStorage entry goes from version 1 to version 2 with a migration step, applied to Strategy A and Strategy B:
  - a `targetChance` rule at Tune Stage 5 becomes an `echoScore` rule whose Echo Score text is the old Target Score text;
  - a `targetChance` rule at Tune Stages 1–4 becomes a `goalChance` rule with the same chance text;
  - nothing else changes, and nothing is added.
  The version 2 validator salvages rules as before, with `goalChance` instead of `targetChance` among the known kinds. A stored `goalChance` rule at Tune Stage 5 (only possible from hand-edited storage) is salvaged as a new rule's default kind.
- **Texts.** The About page's Upgrade Strategy section names the four kinds with Goal Chance in place of Target Chance ("The Echo has at least a given chance to meet the Goal: to pass the rules at Tune Stage 5 once fully tuned.") and defines the Goal. The About page's Echo Evaluation text about Target Chance stays.
- **Golden fixtures.** The golden export still comes from the old C# app, which only has the old Chance rule. A C# Chance rule whose Target Value equals the Goal's single Echo Score rule means the same as a Goal Chance rule. In the "Substat Roll on flat and Energy Regen values" case, the stage 3 rule becomes Chance(10, **10**) to match its stage 5 MinEchoValue(10), and the fixtures are re-exported. If the C# toolchain can't run, that case is deleted instead. The fixture loader maps C# Chance rules to Goal Chance rules and fails when a Chance rule's Target Value doesn't equal a Goal made of one Rule Group holding one Echo Score rule with that value. The golden-export README's mapping note is updated.
- **Glossary.** `GLOSSARY.md` already defines Goal and Goal Chance and lists Goal Chance as the fourth Upgrade Rule kind.

## Testing Decisions

- Tests check behaviour seen from outside a seam: the Core's results for a strategy, and what the app shows and stores. They don't test the internal tables or caches.
- **Seam 1: the Core's Upgrade Strategy calculation**, through its public entry.
  - Against the sampling simulator (prior art: the simulator-backed Upgrade Strategy tests), with Goals made of Substat Count, Substat Roll, Echo Score, mixed rules in one Rule Group, and several Rule Groups. Also cover a Goal Chance rule with stages between it and stage 5 that have their own rules (they must not affect the Goal Chance), and a strategy without a Goal.
  - Golden fixtures re-exported as above (prior art: the golden fixture suites).
  - Fast versus plain (prior art: the existing random-strategy comparison), with `goalChance` replacing `targetChance` among the random rule kinds and random Goals at stage 5.
  - A Goal Chance rule at Tune Stage 5 is rejected.
  - The finishing-table reuse and cache budget tests, which build Target Chance strategies today, move to Goal Chance strategies.
- **Seam 2: the app rendered whole** with the in-process calculator (prior art: the Upgrade Strategy component tests and the remembered-strategy tests).
  - The kind picker at Tune Stage 5 has no Goal Chance; at 1–4 it does.
  - "No goal set" shows beside a Goal Chance rule exactly when stage 5 has no rules, and follows edits.
  - Loading "Chance to reach a Top 5% Echo" gives Goal Chance rules with the expected chances and the Top 5% Echo Score at stage 5 only.
  - Seeding a version 1 entry with Target Chance rules at stages 1–4 and 5, in Strategies A and B, loads them migrated as described.
- The phone end-to-end test that picks "Target Chance" switches to "Goal Chance" with its new phrase. The Echo Evaluation end-to-end tests stay.
- Per `docs/agents/ui-review.md`, the stage editor change is compared with a design prototype if one exists.

## Out of Scope

- A Goal Chance figure in the strategy results (the chance that a fresh Echo meets the Goal).
- Any chance of becoming a Successful Echo, i.e. counting Tune Stages between the rule and stage 5.
- Changes to the Echo Evaluation tab's Target Chance, ER Target Chance or Target Scores.
- Keeping the old Target Chance rule as a fifth kind.
- Preserving an old Target Chance rule's meaning when its Target Score differed from the Goal, e.g. by adding a stage 5 rule during migration.

## Further Notes

- Changing stage 5's rules now changes what every earlier Goal Chance rule means. That is intended: the Goal is the one place a player describes what they aim for.
- Migrated Target Chance rules at stages 1–4 keep their meaning only when their Target Score equalled a Goal of one Echo Score rule, as in the example and in the owner's old saved C# strategy. Otherwise their meaning changes, by design.
