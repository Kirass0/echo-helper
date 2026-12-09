# 03: Type to filter in Echo Evaluation's add picker

**What to build:** A player adding a Substat Weight Table to Echo Evaluation's list finds it by typing part of its name
into the add picker, using the combobox from ticket 02. The add picker behaves as it does today in everything else:
what it offers, its prompt text, and where focus goes. See `.scratch/weight-table-picker/spec.md`.

**Blocked by:** 02: Type to filter in Upgrade Strategy's table picker.

**Status:** ready-for-agent

- [ ] The add picker is the combobox, filtering as in ticket 02, and offers only tables not yet listed
- [ ] While empty it shows "Choose a Weight Table…" with no table listed, and "Add another Weight Table…" otherwise
- [ ] Picking a table adds it to the end of the list, as today, and the picker goes back to empty
- [ ] It is announced as a combobox named "Add a Weight Table"
- [ ] On desktop it is 16em wide, still followed by the "New Weight Table" button on the same line; on a phone it keeps
      today's full width
- [ ] A × removing the last row, and the weights dialog's fallback, still put focus on the add picker
- [ ] Unit and e2e tests that added tables through the add picker type or click an option instead; an e2e test checks
      typing filters the add picker on desktop and on a phone
