# 01: "New Weight Table" button replaces the dropdown option

**What to build:** A player makes a new Custom Substat Weight Table with a "New Weight Table" text button, not with a
"New Custom Weight Table…" option hidden at the bottom of a table picker. The button sits just right of Echo
Evaluation's add picker, on the same line, and drops below it on a phone when there is no room. On Upgrade Strategy the
header reads [picker] [sliders] [New Weight Table], and the visible "Substat Weight Table" label in front of the picker,
with its tooltip, is gone. The button opens the same "New Custom Weight Table" dialog as before, and saving works as
today. When the dialog closes, keyboard focus goes back to the button. The pickers stay plain dropdowns in this ticket.
See `.scratch/weight-table-picker/spec.md`.

**Blocked by:** None (can start immediately).

**Status:** ready-for-agent

- [ ] No table picker offers "New Custom Weight Table…" any more, on either tab
- [ ] Echo Evaluation shows a "New Weight Table" text button just right of the add picker, on the same line on desktop
- [ ] On a phone, the button drops below the full-width add picker when there is no room beside it
- [ ] Upgrade Strategy's header reads [picker] [sliders] [New Weight Table], with the sliders shown only while a table is
      picked, as today
- [ ] Upgrade Strategy shows no visible "Substat Weight Table" label or its tooltip; the picker's accessible name is
      still "Substat Weight Table"
- [ ] The button opens the "New Custom Weight Table" dialog; saving adds the new table to the end of Echo Evaluation's
      list, in focus, or makes it Upgrade Strategy's picked table, as the old option did
- [ ] When the dialog closes, saved or cancelled, focus returns to the "New Weight Table" button, on both tabs
- [ ] Echo Evaluation's existing focus fallbacks still work: a deleted table's row hands focus to the next or previous
      row's sliders, else the add picker; a × removing the last row focuses the add picker
- [ ] The About page's "Custom tables" paragraph points to the "New Weight Table" button
- [ ] Unit and e2e tests that picked "New Custom Weight Table…" click the button instead; new tests cover focus returning
      to the button after cancel and after save on both tabs, and the label's absence on Upgrade Strategy
