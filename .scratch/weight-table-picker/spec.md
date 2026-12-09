# Weight Table picker

Status: ready-for-agent

## Problem Statement

There are 61 Built-in Substat Weight Tables, plus a player's Custom ones. Every table picker is a plain dropdown, so to
find one table the player has to scroll through all of them. Making a new Custom table is also hidden at the bottom of
that same long dropdown, as "New Custom Weight Table…", where it is easy to miss. On Upgrade Strategy, the picker has a
"Substat Weight Table" label in front of it that takes up room in an already busy header row.

## Solution

Every table picker becomes a combobox you can type in. Typing filters the list down to the tables whose names match
the typed text, the best match first. There are three pickers: Echo Evaluation's add picker under the list, the swap
picker in each listed row or card, and Upgrade Strategy's picker.

"New Custom Weight Table…" is no longer an option in any picker. Instead, a "New Weight Table" text button sits next to
Echo Evaluation's add picker and next to Upgrade Strategy's picker. It opens the same dialog the option used to open.

The "Substat Weight Table" label in front of Upgrade Strategy's picker is removed, together with its tooltip.

## User Stories

1. As a player looking for one table among dozens, I want to type part of its name into the picker, so that the list
   only shows tables that match.
2. As a player, I want the match to ignore capitals and to work anywhere in the name, so that "cam" finds "Camellya" and
   "subdps" finds every "(subDPS)" table.
3. As a player, I want the filtered list to keep its "Custom" and "Built-in" groups, each with its best match first and
   the group with the better best match on top, with a group hidden when none of its tables match, so that a letter or
   two puts the table I want first ("en" finds Encore before Denia).
4. As a player whose typing matches nothing, I want the list to say "No matching Weight Tables", so that I know the
   picker is not broken.
5. As a player, I want clicking or tabbing into a picker to open its list, showing every table it offers, with the
   current table's name highlighted, so that typing replaces it at once.
6. As a player, I want to pick a table with a click, or with the arrow keys and Enter.
7. As a player, I want Escape, clicking away or tabbing away without picking to put the picker back to the table it
   showed before, so that half-typed text never sticks.
8. As a player, I want each picker to offer the same tables as today: the add picker only offers tables not yet listed,
   a row's swap picker offers its own table and those not yet listed, and Upgrade Strategy's picker offers every table.
9. As a player, I want the add picker and Upgrade Strategy's picker to read "Search or pick…" in a muted colour while
   empty, and every picker to show a magnifier on its left, so that I can tell at a glance that typing searches it.
10. As a player, I want a "New Weight Table" button just to the right of Echo Evaluation's add picker, on the same line,
    so that making a Custom table is easy to find.
11. As a phone player, I want that button to drop below the full-width add picker when there is no room beside it.
12. As a player on Upgrade Strategy, I want the header to read **[picker] [sliders] [New Weight Table]**, with no
    "Substat Weight Table" label in front of it.
13. As a player, I want the "New Weight Table" button to open the same "New Custom Weight Table" dialog the dropdown
    option used to open, and saving it to work as today: on Echo Evaluation the new table is added to the end of the
    list, in focus; on Upgrade Strategy it becomes the picked table.
14. As a keyboard player, I want focus to go back to the "New Weight Table" button when that dialog closes, whether I
    saved or cancelled.
15. As a desktop player, I want every picker to be the same fixed width, 14.5em, so that the pickers line up and there is
    always room to type.
16. As a player with a long Custom table name, I want it cut off with "…" in the picker, but shown in full in the open
    list and on hover.
17. As a phone player, I want the pickers to keep the full width they have today, and to use the same combobox as on
    desktop, so that I can type instead of scrolling through every table.
18. As a screen-reader user, I want every picker to be announced as a combobox with its accessible name ("Add a Weight
    Table", "Swap X for another Weight Table", "Substat Weight Table"), and the highlighted option and the number of
    matches to be announced as I type and move.
19. As a player, I want the Custom tag to keep showing beside a listed Custom table's swap picker, as today.

## Implementation Decisions

- **One combobox component**, built in-house in `src/ui/` following the WAI-ARIA combobox pattern (an input with
  `role="combobox"`, `aria-expanded`, `aria-controls` and `aria-activedescendant` pointing into a `role="listbox"` with
  grouped `role="option"`s). No new dependency. It replaces `FittedSelect` and the plain `<select>` in all three
  pickers.
- **Its inputs**: the Custom and Built-in tables it offers, the current value (a table name, or none), the placeholder
  text, the accessible name, an `onPick(name)` callback and an optional `title`. It knows nothing about creating tables.
- **Filtering**: a case-insensitive match on the table name, ranked as wuwa_calc's resonator search ranks its hits
  (ticket 05). A name holding the typed text ranks by where the text starts in it. Failing that, a name holding two or
  more of the typed letters in order matches after every such name, ranked by how many letters it misses, then how
  tightly the rest sit. Equal matches go alphabetically. Each group holds its matches best first, and the group with
  the better best match comes first, Custom on a tie. With no text, the groups and alphabetical order work as
  `TableOptions` does today. A group with no matches is hidden. With no matches at all, the list shows "No matching
  Weight Tables" as an option that can't be picked.
- **Opening and closing**: focus or click opens the list unfiltered and selects the input's text. Typing filters it and
  highlights the first match. ArrowUp/ArrowDown move the highlight across groups, and Enter or a click picks. Escape,
  blur or Tab without picking closes the list and puts back the current value's name. Picking the current table again
  changes nothing.
- **Width**: 14.5em on desktop for all three pickers, with text overflow ending in "…". The open list may be wider than
  the input so that long names fit. On a phone, the pickers keep today's full-width layout.
- **`NEW_TABLE`** and both "New Custom Weight Table…" options are removed. `TableOptions` is either folded into the
  combobox or reduced to the grouping and sorting it does.
- **"New Weight Table" button**: a text button in the existing button style. On Echo Evaluation it goes in a row with the
  add picker inside the Weight Table list section and calls `onNewTable`. On Upgrade Strategy it goes after the sliders
  button inside the head's field and opens the dialog with `{ kind: 'new' }`. The dialog's title stays "New Custom
  Weight Table".
- **Focus after the dialog**: it returns to the "New Weight Table" button, the dialog's opener. Echo Evaluation's
  existing fallback still applies: if focus would land nowhere after the dialog closes (its opener row is gone), it goes
  to the sliders of the next or previous row, or else to the add picker. A × removing the last row still sends focus to
  the add picker.
- **Upgrade Strategy's label**: the visible `<Term>` "Substat Weight Table" in front of the picker is removed. The
  picker keeps "Substat Weight Table" as its accessible name.
- **About page**: the "Custom tables" paragraph in `src/about/sections.tsx` says to use “New Custom Weight Table…” in a
  table picker. It changes to point at the "New Weight Table" button.

## Testing Decisions

- Tests check what the player sees and does: typing, the options shown, what gets picked, focus, and the accessible
  names. They don't look at internal state.
- **Combobox component tests**: opening shows every offered table in its groups; typing filters case-insensitively,
  ranking the best match first within and across groups; an empty group hides; no matches shows "No matching Weight
  Tables"; arrows and Enter pick, and so does a click; Escape and blur put the value back; the role, `aria-expanded`
  and `aria-activedescendant` are right.
- **Existing component and e2e tests** that use `selectOptions` / `selectOption` on the pickers, or pick "New Custom
  Weight Table…", are moved to typing or clicking an option and to clicking the "New Weight Table" button. This covers
  the WeightTableList, EchoEvaluation, UpgradeStrategy, WeightsDialog, announcement, calculating and remember* tests,
  and the evaluation, strategy, customTables, phone*, reducedMotion and tooltips e2e specs.
- **New tests**: focus returns to the "New Weight Table" button after the dialog is cancelled and after it is saved,
  on both tabs. Upgrade Strategy shows no "Substat Weight Table" label but its picker keeps that accessible name.
- **E2E**: on desktop and phone, typing into a picker filters it and picking from the filtered list works. On desktop,
  the pickers are 14.5em wide.

## Out of Scope

- Bold or highlighted matching text in the options.
- Fuzzy matching, or matching on anything other than the table name (Resonator, Substats).
- Changing which tables each picker offers.
- Changing the "New Custom Weight Table" dialog itself.
- Changing Echo Evaluation's "Substat Weight Tables" heading or its "Weight Table" column header.
- The example picker and the other dropdowns on Upgrade Strategy.

## Further Notes

- No design prototype exists for this change, so the UI review step reports "No design prototype for this screen:
  skipped."
- The longest Built-in table name, "Electro Rover (subDPS)", fits in 14.5em beside the magnifier, with about
  1px to spare.
- No glossary terms change: "Weight Table" is already the glossary's short form of Substat Weight Table, and the button
  makes a Custom Substat Weight Table.
