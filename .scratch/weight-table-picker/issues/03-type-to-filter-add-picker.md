# 03: Type to filter in Echo Evaluation's add picker

**What to build:** A player adding a Substat Weight Table to Echo Evaluation's list finds it by typing part of its name
into the add picker, using the combobox from ticket 02. The add picker behaves as it does today in everything else:
what it offers, its prompt text, and where focus goes. See `.scratch/weight-table-picker/spec.md`.

**Blocked by:** 02: Type to filter in Upgrade Strategy's table picker.

**Status:** done

- [x] The add picker is the combobox, filtering as in ticket 02, and offers only tables not yet listed
- [x] While empty it shows "Choose a Weight Table…" with no table listed, and "Add another Weight Table…" otherwise
- [x] Picking a table adds it to the end of the list, as today, and the picker goes back to empty
- [x] It is announced as a combobox named "Add a Weight Table"
- [x] On desktop it is 16em wide, still followed by the "New Weight Table" button on the same line; on a phone it keeps
      today's full width
- [x] A × removing the last row, and the weights dialog's fallback, still put focus on the add picker
- [x] Unit and e2e tests that added tables through the add picker type or click an option instead; an e2e test checks
      typing filters the add picker on desktop and on a phone

## Comments

- The combobox opens its list on focus, as the spec says for clicking or tabbing in. Focus that the fallback moves to
  the add picker (a × removing the last row, the weights dialog's fallback) lands without opening the list, so no list
  pops open over the page the player didn't ask for: `WeightTableCombobox` takes a `ref` whose `focus()` does that.
  Upgrade Strategy's picker is unchanged.
