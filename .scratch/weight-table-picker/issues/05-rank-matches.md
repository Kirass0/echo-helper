# 05: Rank the picker's matches so the best one comes first

**What to build:** A player typing in a Substat Weight Table picker gets the table they're after at the top, and
highlighted, after a letter or two. Today, matches are only filtered: they stay alphabetical, so "e" puts Aemeath (TB)
first and "en" puts Denia (FB) first, not Encore. This changes the shared `WeightTableCombobox`, so all three pickers
get it: Echo Evaluation's add picker, each listed table's swap picker, and Upgrade Strategy's picker. The ranking
follows wuwa_calc's resonator search (`wuwa_calc/src/page/filterbar.ts`, `searchRank`). It leaves out that search's
release-date and team-count tie-breakers, because this app has no such data, and its 10-result limit.

While the player types:

1. **Direct matches** are names that contain the typed text, ignoring capitals. They're ranked by where the text starts
   in the name, earliest first, then alphabetically. Every position counts the same way: a match at the start of a
   later word ("rov" in "Aero Rover") ranks no higher than its position says.
2. **Fuzzy matches** are only used for names with no direct match. The typed letters match in order with gaps allowed,
   letters the name doesn't have are skipped, and at least 2 must match ("sk" finds Shorekeeper, "xly" finds Xiangli
   Yao). They come after every direct match in their group, ranked by fewest letters missed, then how close together
   the matched letters are, then alphabetically. Letters are taken greedily, each at its first place after the last
   one, as wuwa_calc does.
3. **Groups**: the "Custom" and "Built-in" headings stay. Each group is ranked as above, and the group with the better
   top match comes first. Custom comes first on a tie.
4. Every match is shown, with no result limit, and the first shown match is highlighted, as today.

**Unchanged:** the unfiltered list (Custom then Built-in, each alphabetical), "No matching Weight Tables", and the
keyboard and mouse behaviour.

**Blocked by:** none. Tickets 02–04 are done.

**Status:** done

- [x] Typing "e" with only the Built-in tables shows Electro Rover (mDPS) first, and "en" shows Encore first and
      highlighted, so Enter picks it
- [x] A name where the text starts earlier ranks above one where it starts later; equal positions are alphabetical
- [x] With no direct match, a fuzzy match of 2 or more letters is shown ("sk" shows Shorekeeper), always after every
      direct match in its group; a single letter never fuzzy-matches
- [x] With a Custom table "My Encore", typing "en" shows the Built-in group first with Encore highlighted; on an equally
      good top match, the Custom group comes first
- [x] All three pickers rank this way (one unit test on the shared combobox, plus the existing picker tests still
      passing)
- [x] The combobox's doc comment and spec.md's filtering lines (Solution, user story 3, and **Filtering** under
      Implementation Decisions) describe the ranking instead of a plain alphabetical filter

## Comments

- Fuzzy matching also shows weaker matches after the direct ones where tests expected only the direct ones: "DAMAGE"
  now also offers Crit Rate only (a…e), "ATK" Crit Rate only (a…t), and "subdps" names such as Suoming (mDPS). The
  unit tests and the three e2e "subdps" tests now check that the names holding the text come first.
