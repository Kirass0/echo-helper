# 02: Type to filter in Upgrade Strategy's table picker

**What to build:** A player on Upgrade Strategy finds a Substat Weight Table by typing part of its name into the
picker, instead of scrolling through every table. This ticket builds the shared, in-house combobox (WAI-ARIA combobox
pattern, no new dependency) that tickets 03 and 04 reuse, and puts it in Upgrade Strategy's picker. See
`.scratch/weight-table-picker/spec.md` for the full behaviour.

**Blocked by:** 01: "New Weight Table" button replaces the dropdown option.

**Status:** done

- [x] Clicking or tabbing into the picker opens the list unfiltered, showing every table in its "Custom" (hidden while
      empty) and "Built-in" groups, each alphabetical, with the current table's name highlighted so typing replaces it
- [x] Typing keeps only tables whose name contains the text, ignoring capitals and matching anywhere in the name; a group
      with no matches hides; with no matches at all the list shows "No matching Weight Tables", which can't be picked
- [x] ArrowUp/ArrowDown move through the options across groups, and Enter or a click picks one
- [x] Escape, clicking away or tabbing away without picking closes the list and puts back the current table's name;
      picking the current table again changes nothing
- [x] With no table picked, the picker shows its "choose" text as today
- [x] The picker is announced as a combobox named "Substat Weight Table", with `aria-expanded`, the highlighted option
      and the number of matches reaching screen readers
- [x] On desktop the picker is 16em wide; a longer name is cut off with "…" in the box but shown in full in the open list
      and on hover; the open list may be wider than the box
- [x] On a phone the picker keeps today's full width and uses the same combobox
- [x] Component tests for the combobox cover opening, filtering, empty groups, no matches, keys, clicks, putting the
      value back and its ARIA attributes
- [x] Upgrade Strategy's unit and e2e tests (desktop and phone) pick tables by typing or clicking an option, and an e2e
      test checks typing filters the list and the 16em desktop width
