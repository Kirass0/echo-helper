import {
  useEffect,
  useId,
  useImperativeHandle,
  useLayoutEffect,
  useRef,
  useState,
  type KeyboardEvent,
  type MouseEvent as ReactMouseEvent,
  type Ref,
} from 'react';
import { SearchIcon } from './icons';
import styles from './WeightTableCombobox.module.css';

/** What a parent can do with the picker. */
export interface WeightTableComboboxHandle {
  /**
   * Moves focus to it without opening its list: for focus that lands here because something else went away, which
   * the player didn't aim at the picker. Tabbing or clicking in still opens it.
   */
  focus(): void;
}

/** A table as the picker needs it: only its name. */
export interface NamedTable {
  readonly name: string;
}

export interface WeightTableComboboxProps {
  /** The Custom tables it offers; their group hides while empty. */
  custom: readonly NamedTable[];
  /** The Built-in tables it offers. */
  builtIn: readonly NamedTable[];
  /** The current table's name, or null for none. */
  value: string | null;
  /** What it reads while no table is picked: "Search or pick…" unless given. */
  placeholder?: string;
  /** Its accessible name, and its list's. */
  label: string;
  /** Called with a picked table's name; never with the current one. */
  onPick: (name: string) => void;
  /** Shown on hover, as a long name may be cut off. */
  title?: string;
  /** Styles the box it sits in, such as its width. */
  className?: string;
  ref?: Ref<WeightTableComboboxHandle>;
}

const NO_MATCHES = 'No matching Weight Tables';
/** Short enough to fit beside the magnifier in the narrowest box. */
const SEARCH_OR_PICK = 'Search or pick…';

/** Pixels between the box and its list, and kept free at the window's edges. */
const LIST_GAP = 2;
const WINDOW_MARGIN = 8;
/** The height under the box that is room enough for the list, whatever the room over it. */
const LIST_ROOM = 160;

const alphabetical = (tables: readonly NamedTable[]) =>
  [...tables].sort((a, b) => a.name.localeCompare(b.name));

/** How well a name answers the typed text, lower being better; compared item by item. */
type MatchRank = readonly [number, number, number];

/**
 * How well `name` answers `text` (already lowercase), or null for no match. A name holding the text is a close match,
 * ranked by where the text starts. Failing that, the letters are taken one at a time, in order but anywhere in the
 * name, skipping those it hasn't got: two or more landing is a match ("sk" for Shorekeeper), ranked after every close
 * one, by how many letters were skipped and then how tightly the rest sit. Two is the floor because one letter alone
 * would match most names.
 */
function matchRank(name: string, text: string): MatchRank | null {
  const lower = name.toLowerCase();
  const at = lower.indexOf(text);
  if (at !== -1) return [0, 0, at];
  let landed = 0;
  let first = -1;
  let last = -1;
  for (const letter of text) {
    const found = lower.indexOf(letter, last + 1);
    if (found === -1) continue;
    if (first === -1) first = found;
    last = found;
    landed++;
  }
  return landed < 2 ? null : [1, text.length - landed, last - first];
}

/** Two ranks in the order they sort, the better first. */
const byRank = (a: MatchRank, b: MatchRank) => a[0] - b[0] || a[1] - b[1] || a[2] - b[2];

/**
 * The groups shown for this typed text, a group with no match hidden. Each holds its matches best first, equally good
 * ones alphabetical; the group with the better best match comes first, "Custom" on a tie. With no text that is every
 * table, "Custom" then "Built-in", each alphabetical.
 */
function groupsMatching(
  custom: readonly NamedTable[],
  builtIn: readonly NamedTable[],
  typed: string,
) {
  const text = typed.trim().toLowerCase();
  const matching = (label: string, tables: readonly NamedTable[]) => {
    const ranked = alphabetical(tables)
      .map((table) => ({ table, rank: matchRank(table.name, text) }))
      .filter((hit): hit is { table: NamedTable; rank: MatchRank } => hit.rank !== null)
      .sort((a, b) => byRank(a.rank, b.rank));
    const best = ranked[0]?.rank;
    return best === undefined ? [] : [{ label, tables: ranked.map(({ table }) => table), best }];
  };
  // Sorting is stable, so Custom stays first when both groups' best matches are equally good.
  return [...matching('Custom', custom), ...matching('Built-in', builtIn)]
    .sort((a, b) => byRank(a.best, b.best))
    .map(({ label, tables }) => ({ label, tables }));
}

const names = (groups: ReturnType<typeof groupsMatching>) =>
  groups.flatMap((group) => group.tables.map((table) => table.name));

/**
 * An option's id part for a table name: the same for that table whatever is shown, so it changes, and screen readers
 * speak, whenever the highlighted table does. Each character an id can't hold becomes `_<hex code>_`, so no two names
 * share one.
 */
const idPart = (name: string) =>
  name.replace(/[^A-Za-z0-9-]/gu, (char) => `_${char.codePointAt(0)?.toString(16)}_`);

/**
 * A Weight Table picker you can type in (the WAI-ARIA combobox pattern): focusing or clicking it opens the list of
 * every table it offers, in a "Custom" and a "Built-in" group, each alphabetical; typing keeps only the tables that
 * match the text, ignoring capitals, best match first (see `matchRank`). The arrow keys move the highlight, Enter or a
 * click picks; Escape or leaving it puts the current table's name back.
 */
export function WeightTableCombobox({
  custom,
  builtIn,
  value,
  placeholder = SEARCH_OR_PICK,
  label,
  onPick,
  title,
  className,
  ref,
}: WeightTableComboboxProps) {
  const id = useId();
  const listId = `${id}-list`;
  const [open, setOpen] = useState(false);
  // The typed text, or null while the list is unfiltered and the box shows the current name.
  const [query, setQuery] = useState<string | null>(null);
  const [highlight, setHighlight] = useState<string | null>(null);
  // The mouseup of a click that focuses the box would undo the selection made on focus.
  const keepSelection = useRef(false);
  const input = useRef<HTMLInputElement>(null);
  // Set while `focus()` moves focus in, so the list stays closed.
  const quietFocus = useRef(false);
  useImperativeHandle(ref, () => ({
    focus() {
      quietFocus.current = true;
      input.current?.focus();
      quietFocus.current = false;
    },
  }));

  /** The groups shown for this typed text. */
  const groupsFor = (typed: string) => groupsMatching(custom, builtIn, typed);
  const groups = groupsFor(query ?? '');
  const shown = names(groups);
  const optionId = (name: string) => `${id}-option-${idPart(name)}`;
  const active = open && highlight !== null && shown.includes(highlight) ? highlight : null;

  const noneId = `${id}-none`;
  // With no matches, "No matching Weight Tables" is highlighted, so screen readers say it.
  const activeId = !open
    ? undefined
    : shown.length === 0
      ? noneId
      : active === null
        ? undefined
        : optionId(active);

  // The list is placed in the window, under the box, or over it when there is little room under it and more over it:
  // so a box that scrolls sideways, as a Weight Table list's table may, never cuts it off. It follows the box as the
  // page scrolls, and stays inside the window as filtering changes its width.
  const boxRef = useRef<HTMLSpanElement>(null);
  const listRef = useRef<HTMLDivElement>(null);
  useLayoutEffect(() => {
    if (!open) return;
    function place() {
      const box = boxRef.current;
      const list = listRef.current;
      if (!box || !list) return;
      const at = box.getBoundingClientRect();
      const below = window.innerHeight - at.bottom - LIST_GAP - WINDOW_MARGIN;
      const above = at.top - LIST_GAP - WINDOW_MARGIN;
      const under = below >= LIST_ROOM || below >= above;
      list.style.minWidth = `${at.width}px`;
      list.style.setProperty('--room', `${Math.max(under ? below : above, 0)}px`);
      list.style.top = under ? `${at.bottom + LIST_GAP}px` : '';
      list.style.bottom = under ? '' : `${window.innerHeight - at.top + LIST_GAP}px`;
      const right = document.documentElement.clientWidth - WINDOW_MARGIN;
      list.style.left = `${Math.max(Math.min(at.left, right - list.offsetWidth), WINDOW_MARGIN)}px`;
    }
    place();
    window.addEventListener('scroll', place, true);
    window.addEventListener('resize', place);
    return () => {
      window.removeEventListener('scroll', place, true);
      window.removeEventListener('resize', place);
    };
  }, [open, query]);

  // The highlighted option scrolls into view.
  useEffect(() => {
    if (activeId) document.getElementById(activeId)?.scrollIntoView?.({ block: 'nearest' });
  }, [activeId]);

  /**
   * Opens the list unfiltered, the current table highlighted. With no current table nothing is, so Enter picks nothing
   * the player didn't choose.
   */
  function openList() {
    setOpen(true);
    setQuery(null);
    setHighlight(value !== null && names(groupsFor('')).includes(value) ? value : null);
  }

  /** Closes the list and puts the current table's name back. */
  function close() {
    setOpen(false);
    setQuery(null);
  }

  function pick(name: string) {
    close();
    if (name !== value) onPick(name);
  }

  function move(by: number) {
    if (shown.length === 0) return;
    const at = active === null ? -1 : shown.indexOf(active);
    const next =
      at === -1 ? (by > 0 ? 0 : shown.length - 1) : (at + by + shown.length) % shown.length;
    setHighlight(shown[next] ?? null);
  }

  function onKeyDown(event: KeyboardEvent<HTMLInputElement>) {
    switch (event.key) {
      case 'ArrowDown':
      case 'ArrowUp':
        event.preventDefault();
        if (!open) openList();
        else move(event.key === 'ArrowDown' ? 1 : -1);
        break;
      case 'Enter':
        if (!open) return;
        event.preventDefault();
        if (active !== null) pick(active);
        break;
      case 'Escape':
        if (!open) return;
        // The list closes, not a dialog around the picker.
        event.preventDefault();
        event.stopPropagation();
        close();
        break;
    }
  }

  /** Keeps focus in the box while anything in the list is clicked: an option, a group heading, its scrollbar. */
  const keepFocus = (event: ReactMouseEvent) => event.preventDefault();

  return (
    <span ref={boxRef} className={[styles.box, className].filter(Boolean).join(' ')}>
      {/* The magnifier says, before any click, that typing searches it. */}
      <span className={styles.magnifier} aria-hidden="true">
        <SearchIcon />
      </span>
      <input
        ref={input}
        type="text"
        role="combobox"
        className={styles.input}
        aria-label={label}
        aria-expanded={open}
        aria-controls={listId}
        aria-autocomplete="list"
        aria-activedescendant={activeId}
        autoComplete="off"
        spellCheck={false}
        placeholder={placeholder}
        title={title}
        value={query ?? value ?? ''}
        onFocus={(event) => {
          if (!quietFocus.current) openList();
          event.target.select();
        }}
        onMouseDown={(event) => {
          keepSelection.current = document.activeElement !== event.currentTarget;
        }}
        onMouseUp={(event) => {
          if (keepSelection.current) event.preventDefault();
          keepSelection.current = false;
        }}
        onClick={(event) => {
          // A click into the box while it is focused but closed opens it as focusing it does.
          if (open) return;
          openList();
          event.currentTarget.select();
        }}
        onBlur={close}
        onChange={(event) => {
          const typed = event.target.value;
          setOpen(true);
          setQuery(typed);
          setHighlight(names(groupsFor(typed))[0] ?? null);
        }}
        onKeyDown={onKeyDown}
      />
      <span className={styles.arrow} aria-hidden="true" />
      <div
        ref={listRef}
        id={listId}
        role="listbox"
        aria-label={label}
        className={styles.list}
        hidden={!open}
        onMouseDown={keepFocus}
      >
        {open &&
          (groups.length === 0 ? (
            <div
              id={noneId}
              role="option"
              aria-disabled="true"
              aria-selected="false"
              className={styles.none}
            >
              {NO_MATCHES}
            </div>
          ) : (
            groups.map((group) => (
              <div key={group.label} role="group" aria-label={group.label}>
                <div className={styles.groupLabel} aria-hidden="true">
                  {group.label}
                </div>
                {group.tables.map(({ name }) => (
                  <div
                    key={name}
                    id={optionId(name)}
                    role="option"
                    aria-selected={name === active}
                    // Screen readers say "n of N": the number of matches.
                    aria-setsize={shown.length}
                    aria-posinset={shown.indexOf(name) + 1}
                    className={styles.option}
                    onClick={() => pick(name)}
                  >
                    {name}
                  </div>
                ))}
              </div>
            ))
          ))}
      </div>
    </span>
  );
}
