# 04: Type to filter in each listed table's swap picker

**What to build:** A player swapping a listed Substat Weight Table for another on Echo Evaluation finds the new one by
typing part of its name into that row's (or, on a phone, that card's) picker, using the combobox from ticket 02. What
each swap picker offers, and the Custom tag beside it, stay as today. See `.scratch/weight-table-picker/spec.md`.

**Blocked by:** 02: Type to filter in Upgrade Strategy's table picker.

**Status:** done

- [x] Each row's and card's swap picker is the combobox, filtering as in ticket 02, and offers its own table plus the
      tables not yet listed
- [x] Picking a table swaps the row's table, as today; picking its own table changes nothing
- [x] It is announced as a combobox named "Swap <table> for another Weight Table"
- [x] Clicking or typing in the picker doesn't change which row is in focus, as with today's controls
- [x] On desktop it is 14em wide inside the table's name column, with the Custom tag still beside a Custom table's
      picker; on a phone card it keeps today's width
- [x] Unit and e2e tests that swapped tables through a row's picker type or click an option instead; an e2e test checks
      typing filters a swap picker on desktop and on a phone

## Comments

- The 16em box stays open. At full desktop width the table's name column holds about 286px, and 16em (240px) plus the
  Custom tag (about 61px with its margin) needs about 301px. So a Custom table's picker shrinks to about 224px (15em)
  to keep its tag beside it, while every other row's picker is 16em. Making it fit needs a layout decision: a narrower
  tag, less cell padding, narrower figure columns, or accepting the shrink. The e2e test checks the Custom picker is
  at most 16em with its name and tag whole.
- The combobox's list is now placed in the window (`position: fixed`), opening over the box when there is little room
  under it, so the table's sideways scroller (601 to about 700px wide) no longer cuts it off. This changes ticket 02's
  component, and so Upgrade Strategy's picker, too.
- The user changed the width of all three pickers (add, swap and Upgrade Strategy's) from 16em to 14em on desktop.
  A Custom table's swap picker plus its Custom tag didn't fit 16em in the name column (about 286px, against about
  301px), whereas 14em (210px) plus the tag does. A Custom row's swap picker is now a full 14em with its tag beside it,
  and the e2e tests check 14em for every picker.
