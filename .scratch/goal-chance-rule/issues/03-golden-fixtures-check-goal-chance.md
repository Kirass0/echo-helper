# 03: Golden fixtures check Goal Chance

**What to build:** The golden fixtures exported from the old C# app keep checking the Upgrade Strategy, now with Goal Chance rules. A C# Chance rule means the same as a Goal Chance rule when its Target Value equals a Goal made of one Rule Group holding one Echo Score rule with that value. See the spec, `../spec.md`, section "Golden fixtures".

**Blocked by:** 01 (Goal Chance in the Core)

**Status:** ready-for-agent

- [ ] In the "Substat Roll on flat and Energy Regen values" case, the stage 3 rule is Chance(10, 10), and the fixtures are re-exported. If the C# toolchain can't run, that case is deleted instead, and the reason is noted under Comments.
- [ ] The fixture loader reads C# Chance rules as Goal Chance rules, and fails on a Chance rule whose Target Value doesn't equal a Goal of one Echo Score rule with that value.
- [ ] Every golden Upgrade Strategy case passes with Goal Chance rules.
- [ ] The golden-export README's mapping note describes the Chance → Goal Chance mapping.
