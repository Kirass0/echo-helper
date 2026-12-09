# 06: Show at a glance that a picker takes typing

**What to build:** A player looking at any Substat Weight Table picker can tell, before clicking it, that typing
searches it. Today the picker looks like a plain dropdown: a ▾ on the right and a placeholder in full text colour, like
a chosen value. This changes the shared `WeightTableCombobox`, so all three pickers get it: Echo Evaluation's add
picker, each listed table's swap picker, and Upgrade Strategy's picker.

1. **Magnifier**: a small magnifying-glass icon inside the box on the left, in the muted text colour, shown whatever
   the picker holds. The ▾ stays on the right, since a list still drops down. The text starts after the icon.
2. **Muted placeholder**: the placeholder is shown in the muted text colour, so it reads as a hint, not a chosen table.
3. **One placeholder**: the add picker and Upgrade Strategy's picker both read "Search or pick…" while empty. The add
   picker no longer switches between "Choose a Weight Table…" and "Add a Weight Table…".
4. **Width**: every picker grows from 14em to 14.5em on desktop, so the longest Built-in name still fits beside the
   icon.

**Unchanged:** the accessible names, the behaviour, and the swap pickers' text (the listed table's
name).

**Blocked by:** none. Tickets 01–05 are done.

**Status:** done

- [x] Every picker shows a magnifier on the left and the ▾ on the right; the icon is hidden from screen readers
- [x] The placeholder is in the muted text colour, in both themes
- [x] The add picker and Upgrade Strategy's picker read "Search or pick…" while empty, whether or not tables are listed
- [x] "Search or pick…" and the longest Built-in name, "Electro Rover (subDPS)", show uncut in the 14.5em box beside the
      icon on desktop, and a Custom row's swap picker keeps its Custom tag beside it
- [x] Tests that checked "Choose a Weight Table…" or "Add a Weight Table…" check "Search or pick…" instead
- [x] spec.md's user story 9 describes the single placeholder, and its width lines say 14.5em

## Comments

- Picked from a prototype of six looks (today's, magnifier left with ▾, magnifier replacing ▾, muted placeholder, and
  two mixes), on the throwaway branch `prototype/picker-type-hint` (commit `5090ad6`, never merged). Verdict: magnifier
  left, ▾ kept, muted placeholder. The magnifier says "type to search" even on a picker showing a table name, which
  wording alone can't; the ▾ still says a list drops down. "Choose a Weight Table…" got cut off beside the icon at
  14em, so the placeholder became "Search or pick…".
- With the magnifier, "Electro Rover (subDPS)" needed 163px against 156px of text room at 14em, so it was cut off in
  a swap picker. The user chose to widen all three pickers to 14.5em over tightening the padding or accepting the cut:
  it now has 164px, about 1px to spare at the default 15px font. A Custom row's swap picker (about 218px) plus its tag
  (about 61px) still fits the name column (about 286px). The e2e width tests check 14.5em, and the add picker's fit
  test checks both the placeholder and that name.
