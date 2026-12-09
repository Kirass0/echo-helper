# 04: Type to filter in each listed table's swap picker

**What to build:** A player swapping a listed Substat Weight Table for another on Echo Evaluation finds the new one by
typing part of its name into that row's (or, on a phone, that card's) picker, using the combobox from ticket 02. What
each swap picker offers, and the Custom tag beside it, stay as today. See `.scratch/weight-table-picker/spec.md`.

**Blocked by:** 02: Type to filter in Upgrade Strategy's table picker.

**Status:** ready-for-agent

- [ ] Each row's and card's swap picker is the combobox, filtering as in ticket 02, and offers its own table plus the
      tables not yet listed
- [ ] Picking a table swaps the row's table, as today; picking its own table changes nothing
- [ ] It is announced as a combobox named "Swap <table> for another Weight Table"
- [ ] Clicking or typing in the picker doesn't change which row is in focus, as with today's controls
- [ ] On desktop it is 16em wide inside the table's name column, with the Custom tag still beside a Custom table's
      picker; on a phone card it keeps today's width
- [ ] Unit and e2e tests that swapped tables through a row's picker type or click an option instead; an e2e test checks
      typing filters a swap picker on desktop and on a phone
