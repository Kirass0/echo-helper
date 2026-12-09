import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it } from 'vitest';
import type { WeightTableData } from '../catalogue/catalogue';
import { inProcessCalculator } from '../test/inProcessCalculator';
import { EchoEvaluationTab } from '../test/EchoEvaluationTab';
import { atPhoneWidth } from '../test/phoneWidth';
import { pickTable } from '../test/pickTable';

// Small tables, so each calculation is instant. Crit Rate only weighs Crit Rate 6.0 per Reference Roll (7.5).
const TABLES: readonly WeightTableData[] = [
  { name: 'Crit Rate only', weights: { Critical_Rate: 6 } },
  { name: 'Atk only', weights: { Atk_Percent: 1 } },
  { name: 'Crit Damage only', weights: { Critical_Damage: 1 } },
];

type User = ReturnType<typeof userEvent.setup>;

function open() {
  const user = userEvent.setup();
  render(<EchoEvaluationTab calculator={inProcessCalculator()} builtInTables={TABLES} />);
  return user;
}

const button = (name: string | RegExp) => screen.getByRole('button', { name });
const box = (label: string) => screen.getByRole('group', { name: label });
const addPicker = () => screen.getByRole('combobox', { name: 'Add a Weight Table' });
/** What the add picker's open list offers: its options' names, group by group. */
async function addOptions(user: User) {
  await user.click(addPicker());
  const list = screen.getByRole('listbox', { name: 'Add a Weight Table' });
  const names = within(list)
    .getAllByRole('option')
    .map((option) => option.textContent);
  await user.keyboard('{Escape}');
  return names;
}

const listTable = () => screen.getByRole('table');
/** The list's rows below the header row. */
const rows = () => within(listTable()).getAllByRole('row').slice(1);
const row = (index: number) => rows()[index] as HTMLElement;
/** A cell of a row outside its controls: the Echo Score. */
const echoScoreCell = (index: number) => within(row(index)).getAllByRole('cell')[3] as HTMLElement;
const rowPicker = (name: string) =>
  screen.getByRole('combobox', { name: `Swap ${name} for another Weight Table` });
/** The list of a row's open picker. */
const swapList = (name: string) =>
  within(screen.getByRole('listbox', { name: `Swap ${name} for another Weight Table` }));
/** The options a row's open picker shows. */
const swapOptions = (name: string) =>
  swapList(name)
    .getAllByRole('option')
    .map((option) => option.textContent);
const swapOption = (name: string, option: string) =>
  swapList(name).getByRole('option', { name: option });
const targetBox = (name: string) =>
  screen.getByRole('textbox', { name: `Target Score for ${name}` });
const erTargetBox = (name: string) =>
  screen.getByRole('textbox', { name: `ER Target Score for ${name}` });
const focusedRowIndex = () => rows().findIndex((r) => r.getAttribute('aria-current') === 'true');
const resultsHeading = () =>
  within(screen.getByRole('region', { name: 'Results' })).getByRole('heading');

async function addSubstat(user: User, type: string, value: string) {
  await user.click(button(/^Add the Substat revealed at/));
  await user.click(button(type));
  await user.click(button(value));
}

async function listTables(user: User, ...names: string[]) {
  for (const name of names) await pickTable(user, addPicker(), name);
}

describe('Substat Weight Tables list', () => {
  it('carries the Substat Weight Table tooltip on the Weight Table header, not the heading', async () => {
    const user = open();
    const heading = screen.getByRole('heading', { name: 'Substat Weight Tables' });
    expect(within(heading).queryByRole('button')).not.toBeInTheDocument();

    await listTables(user, 'Crit Rate only');
    const header = within(listTable()).getAllByRole('columnheader')[0] as HTMLElement;
    expect(
      within(header).getByRole('button', { name: 'Weight Table' }),
    ).toHaveAccessibleDescription('Determines how much each Substat is worth.');
  });

  it('is one aligned table with a header row', async () => {
    const user = open();
    await listTables(user, 'Crit Rate only');
    expect(
      within(listTable())
        .getAllByRole('columnheader')
        .map((header) => header.textContent),
    ).toEqual([
      'Weight Table',
      'Target Score',
      'ER Target Score',
      'Echo Score',
      'Target Chance',
      'ER Target Chance',
      'Weights',
      'Remove',
    ]);
    expect(button('Weights of Crit Rate only')).toBeInTheDocument();
    expect(button('Remove Crit Rate only')).toBeInTheDocument();
  });

  it('offers only the tables not already listed, with no limit on how many', async () => {
    const user = open();
    await listTables(user, 'Crit Rate only');
    expect(await addOptions(user)).toEqual(['Atk only', 'Crit Damage only']);

    await listTables(user, 'Atk only', 'Crit Damage only');
    expect(rows()).toHaveLength(3);
  });

  it('filters the add picker as the player types, ignoring capitals', async () => {
    const user = open();
    await user.click(addPicker());
    await user.keyboard('CRIT');
    const list = screen.getByRole('listbox', { name: 'Add a Weight Table' });
    expect(
      within(list)
        .getAllByRole('option')
        .map((option) => option.textContent),
    ).toEqual(['Crit Damage only', 'Crit Rate only']);
  });

  it('reads "Choose a Weight Table…" while the list is empty, then "Add a Weight Table…"', async () => {
    const user = open();
    expect(addPicker()).toHaveAttribute('placeholder', 'Choose a Weight Table…');
    expect(addPicker()).toHaveValue('');

    await listTables(user, 'Crit Rate only');
    expect(addPicker()).toHaveAttribute('placeholder', 'Add a Weight Table…');
    expect(addPicker()).toHaveValue('');
  });

  it('adds a table picked with the arrow keys and Enter to the end of the list', async () => {
    const user = open();
    await listTables(user, 'Crit Rate only');
    await user.click(addPicker());
    await user.keyboard('{ArrowDown}{ArrowDown}{Enter}');
    expect(
      rows().map((r) => within(r).getAllByRole('combobox')[0]?.getAttribute('aria-label')),
    ).toEqual([
      'Swap Crit Rate only for another Weight Table',
      'Swap Crit Damage only for another Weight Table',
    ]);
    expect(addPicker()).toHaveValue('');
  });

  it('puts an added table in focus, and shows each table’s figures side by side', async () => {
    const user = open();
    await addSubstat(user, 'Crit Rate', '7.5%');
    await listTables(user, 'Crit Rate only', 'Atk only');
    expect(resultsHeading()).toHaveTextContent('Atk only');
    expect(focusedRowIndex()).toBe(1);

    await user.type(targetBox('Crit Rate only'), '6');
    await user.type(targetBox('Atk only'), '100');
    // Crit Rate 7.5 already scores 6 for the first table; the second can't reach 100.
    expect(await within(row(0)).findByText('100.00%')).toBeInTheDocument();
    expect(within(row(0)).getByText('6.00')).toBeInTheDocument();
    expect(await within(row(1)).findByText('0%')).toBeInTheDocument();
    expect(within(row(1)).getByText('0.00')).toBeInTheDocument();
  });

  it('puts a row in focus when clicked outside its controls, but never through them', async () => {
    const user = open();
    await listTables(user, 'Crit Rate only', 'Atk only');
    await user.type(targetBox('Crit Rate only'), '3');
    await user.click(button('Weights of Crit Rate only'));
    expect(focusedRowIndex()).toBe(1);

    await user.click(echoScoreCell(0));
    expect(focusedRowIndex()).toBe(0);
    expect(resultsHeading()).toHaveTextContent('Crit Rate only');
    expect(await within(box('Target Chance')).findByText(/%$/)).toBeInTheDocument();
  });

  it('swaps a row’s table in place, bringing that table’s remembered targets', async () => {
    const user = open();
    await listTables(user, 'Crit Rate only', 'Atk only');
    await user.type(targetBox('Crit Rate only'), '4');
    await user.type(erTargetBox('Crit Rate only'), '2');

    await pickTable(user, rowPicker('Crit Rate only'), 'Crit Damage only');
    expect(within(row(0)).getByRole('combobox')).toHaveValue('Crit Damage only');
    expect(targetBox('Crit Damage only')).toHaveValue('');
    expect(focusedRowIndex()).toBe(1);

    await pickTable(user, rowPicker('Crit Damage only'), 'Crit Rate only');
    expect(targetBox('Crit Rate only')).toHaveValue('4');
    expect(erTargetBox('Crit Rate only')).toHaveValue('2');
    expect(rows()).toHaveLength(2);
  });

  it('keeps the focused row in focus when its table is swapped', async () => {
    const user = open();
    await listTables(user, 'Crit Rate only', 'Atk only');
    await pickTable(user, rowPicker('Atk only'), 'Crit Damage only');
    expect(focusedRowIndex()).toBe(1);
    expect(resultsHeading()).toHaveTextContent('Crit Damage only');
  });

  it('offers in a row’s picker its own table and those not listed', async () => {
    const user = open();
    await listTables(user, 'Crit Rate only', 'Atk only');
    await user.click(rowPicker('Crit Rate only'));
    expect(swapOptions('Crit Rate only')).toEqual(['Crit Damage only', 'Crit Rate only']);
  });

  it('filters a row’s picker as the player types, ignoring capitals', async () => {
    const user = open();
    await listTables(user, 'Crit Rate only', 'Atk only');
    await user.click(rowPicker('Crit Rate only'));
    await user.keyboard('DAMAGE');
    // Crit Rate only holds a…e of the letters, so it is a weaker match, after the one holding the text.
    expect(swapOptions('Crit Rate only')).toEqual(['Crit Damage only', 'Crit Rate only']);
    await user.keyboard('{Enter}');
    expect(rowPicker('Crit Damage only')).toHaveValue('Crit Damage only');
  });

  it('changes nothing when a row’s picker picks its own table', async () => {
    const user = open();
    await listTables(user, 'Crit Rate only', 'Atk only');
    await user.type(targetBox('Crit Rate only'), '4');
    await pickTable(user, rowPicker('Crit Rate only'), 'Crit Rate only');
    expect(rowPicker('Crit Rate only')).toHaveValue('Crit Rate only');
    expect(targetBox('Crit Rate only')).toHaveValue('4');
    expect(focusedRowIndex()).toBe(1);
  });

  it('keeps the row in focus while the player clicks or types in another row’s picker', async () => {
    const user = open();
    await listTables(user, 'Crit Rate only', 'Atk only');
    await user.click(rowPicker('Crit Rate only'));
    await user.keyboard('a');
    await user.click(swapOption('Crit Rate only', 'Crit Damage only'));
    expect(focusedRowIndex()).toBe(1);
    expect(resultsHeading()).toHaveTextContent('Atk only');
  });

  it('remembers targets per table while it is unlisted', async () => {
    const user = open();
    await listTables(user, 'Crit Rate only');
    await user.type(targetBox('Crit Rate only'), '5');
    await user.click(button('Remove Crit Rate only'));
    expect(screen.queryByRole('table')).not.toBeInTheDocument();

    await listTables(user, 'Crit Rate only');
    expect(targetBox('Crit Rate only')).toHaveValue('5');
  });

  it('moves focus to the next row when the focused one is removed, or to the row above if it was last', async () => {
    const user = open();
    await listTables(user, 'Crit Rate only', 'Atk only', 'Crit Damage only');
    await user.click(echoScoreCell(1));
    await user.click(button('Remove Atk only'));
    expect(resultsHeading()).toHaveTextContent('Crit Damage only');
    expect(focusedRowIndex()).toBe(1);

    await user.click(button('Remove Crit Damage only'));
    expect(resultsHeading()).toHaveTextContent('Crit Rate only');
    expect(focusedRowIndex()).toBe(0);

    await user.click(button('Remove Crit Rate only'));
    expect(
      screen.getByText('Pick a Substat Weight Table for your Resonator below.'),
    ).toBeInTheDocument();
    expect(addPicker()).toHaveAttribute('placeholder', 'Choose a Weight Table…');
    expect(addPicker()).toHaveFocus();
  });

  it('reads Reached or Not reached in the chance columns at 5/5', async () => {
    const user = open();
    await addSubstat(user, 'Crit Rate', '7.5%');
    await addSubstat(user, 'HP%', '8.6%');
    await addSubstat(user, 'Flat DEF', '50');
    await addSubstat(user, 'Flat HP', '430');
    await addSubstat(user, 'Energy Regen', '9.2%');
    await listTables(user, 'Crit Rate only');
    await user.type(targetBox('Crit Rate only'), '6');
    await user.type(erTargetBox('Crit Rate only'), '7');
    const cells = within(row(0)).getAllByRole('cell');
    expect(await within(cells[4] as HTMLElement).findByText('Reached')).toBeInTheDocument();
    expect(await within(cells[5] as HTMLElement).findByText('Not reached')).toBeInTheDocument();
  });
});

describe('a row’s target error', () => {
  const errorLines = (index: number) =>
    within(row(index)).queryAllByText('Enter a number of 0 or more.');

  it('shows one line under the two target boxes, even when both are invalid', async () => {
    const user = open();
    await listTables(user, 'Crit Rate only', 'Atk only');
    expect(errorLines(0)).toHaveLength(0);

    await user.type(erTargetBox('Crit Rate only'), 'x');
    expect(errorLines(0)).toHaveLength(1);
    expect(erTargetBox('Crit Rate only')).toBeInvalid();
    expect(erTargetBox('Crit Rate only')).toHaveAccessibleDescription(
      'Enter a number of 0 or more.',
    );
    expect(targetBox('Crit Rate only')).toBeValid();
    expect(targetBox('Crit Rate only')).not.toHaveAccessibleDescription();

    await user.type(targetBox('Crit Rate only'), '-1');
    expect(errorLines(0)).toHaveLength(1);
    expect(targetBox('Crit Rate only')).toBeInvalid();
    expect(targetBox('Crit Rate only')).toHaveAccessibleDescription('Enter a number of 0 or more.');
    expect(errorLines(1)).toHaveLength(0);

    await user.clear(targetBox('Crit Rate only'));
    await user.clear(erTargetBox('Crit Rate only'));
    expect(errorLines(0)).toHaveLength(0);
  });

  it('rejects a target too large to be a finite number', async () => {
    const user = open();
    await listTables(user, 'Crit Rate only');
    await user.click(targetBox('Crit Rate only'));
    await user.paste('1' + '0'.repeat(400));
    expect(targetBox('Crit Rate only')).toBeInvalid();
    expect(errorLines(0)).toHaveLength(1);
  });
});

describe('Weight Table rows by keyboard', () => {
  it('makes each row a tab stop before its controls, in order', async () => {
    const user = open();
    await listTables(user, 'Crit Rate only', 'Atk only');
    row(0).focus();
    const order = [document.activeElement];
    for (let i = 0; i < 6; i++) {
      await user.tab();
      order.push(document.activeElement);
    }
    expect(order).toEqual([
      row(0),
      rowPicker('Crit Rate only'),
      targetBox('Crit Rate only'),
      erTargetBox('Crit Rate only'),
      button('Weights of Crit Rate only'),
      button('Remove Crit Rate only'),
      row(1),
    ]);
  });

  it('puts a row in focus with Enter or Space', async () => {
    const user = open();
    await listTables(user, 'Crit Rate only', 'Atk only');
    row(0).focus();
    await user.keyboard('{Enter}');
    expect(row(0)).toHaveAttribute('aria-current', 'true');
    expect(row(1)).not.toHaveAttribute('aria-current');

    row(1).focus();
    await user.keyboard(' ');
    expect(focusedRowIndex()).toBe(1);
  });

  it('moves focus from a row’s × to the next row’s ×, or to the add picker', async () => {
    const user = open();
    await listTables(user, 'Crit Rate only', 'Atk only');
    button('Remove Crit Rate only').focus();
    await user.keyboard('{Enter}');
    expect(document.activeElement).toBe(button('Remove Atk only'));

    await user.keyboard('{Enter}');
    expect(document.activeElement).toBe(addPicker());
    // Focus lands there without opening its list over the page.
    expect(addPicker()).toHaveAttribute('aria-expanded', 'false');
  });
});

describe('the "New Weight Table" button', () => {
  const newTable = () => button('New Weight Table');
  const dialog = () => screen.getByRole('dialog');

  it('sits right after the add picker, which offers no "New Custom Weight Table…"', async () => {
    const user = open();
    expect(addPicker().compareDocumentPosition(newTable())).toBe(Node.DOCUMENT_POSITION_FOLLOWING);
    expect(await addOptions(user)).not.toContain('New Custom Weight Table…');
  });

  it('opens the "New Custom Weight Table" dialog, and takes focus back when it is cancelled', async () => {
    const user = open();
    await user.click(newTable());
    expect(within(dialog()).getByRole('heading')).toHaveTextContent(/^New Custom Weight Table$/);
    await user.click(within(dialog()).getByRole('button', { name: 'Cancel' }));
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    expect(screen.queryByRole('table')).not.toBeInTheDocument();
    expect(newTable()).toHaveFocus();
  });

  it('adds a saved table to the end of the list, in focus, and takes focus back when it closes', async () => {
    const user = open();
    await listTables(user, 'Crit Rate only');
    await user.click(newTable());
    await user.click(within(dialog()).getByRole('button', { name: 'Save' }));
    await user.keyboard('{Escape}');
    expect(rowPicker('New Weight Table')).toBeInTheDocument();
    expect(focusedRowIndex()).toBe(1);
    expect(newTable()).toHaveFocus();
  });
});

describe('the list on a phone', () => {
  atPhoneWidth();
  const list = () => screen.getByRole('list', { name: 'Substat Weight Tables' });
  const cards = () => within(list()).getAllByRole('listitem');
  const card = (index: number) => cards()[index] as HTMLElement;
  /** The card's figure under a label, on its third line. */
  const figure = (index: number, label: string) =>
    within(card(index)).getByRole('group', { name: new RegExp(`^${label} for `) });
  const focusedCardIndex = () =>
    cards().findIndex((c) => c.getAttribute('aria-current') === 'true');

  it('carries the Substat Weight Table tooltip on the heading, as there is no header row', () => {
    open();
    const heading = screen.getByRole('heading', { name: 'Substat Weight Tables' });
    expect(
      within(heading).getByRole('button', { name: 'Substat Weight Tables' }),
    ).toHaveAccessibleDescription('Determines how much each Substat is worth.');
  });

  it('is one card per table, with no table', async () => {
    const user = open();
    await listTables(user, 'Crit Rate only', 'Atk only');
    expect(screen.queryByRole('table')).not.toBeInTheDocument();
    expect(cards()).toHaveLength(2);
    const first = within(card(0));
    expect(
      first.getByRole('combobox', { name: 'Swap Crit Rate only for another Weight Table' }),
    ).toBeInTheDocument();
    expect(first.getByRole('button', { name: 'Weights of Crit Rate only' })).toBeInTheDocument();
    expect(first.getByRole('button', { name: 'Remove Crit Rate only' })).toBeInTheDocument();
    expect(within(card(0)).getByText('Target Score')).toBeVisible();
    expect(within(card(0)).getByText('ER Target Score')).toBeVisible();
    expect(first.getByRole('textbox', { name: 'Target Score for Crit Rate only' })).toBeVisible();
    expect(
      first.getByRole('textbox', { name: 'ER Target Score for Crit Rate only' }),
    ).toBeVisible();
  });

  it('shows each card’s Echo Score and chances, reading Reached or Not reached at 5/5', async () => {
    const user = open();
    await addSubstat(user, 'Crit Rate', '7.5%');
    await listTables(user, 'Crit Rate only');
    await user.type(targetBox('Crit Rate only'), '6');
    expect(await within(figure(0, 'Echo Score')).findByText('6.00')).toBeInTheDocument();
    expect(await within(figure(0, 'Target Chance')).findByText('100.00%')).toBeInTheDocument();
    expect(within(figure(0, 'ER Target Chance')).getByText('—')).toBeInTheDocument();

    await addSubstat(user, 'HP%', '8.6%');
    await addSubstat(user, 'Flat DEF', '50');
    await addSubstat(user, 'Flat HP', '430');
    await addSubstat(user, 'Energy Regen', '9.2%');
    await user.type(erTargetBox('Crit Rate only'), '7');
    expect(await within(figure(0, 'Target Chance')).findByText('Reached')).toBeInTheDocument();
    expect(
      await within(figure(0, 'ER Target Chance')).findByText('Not reached'),
    ).toBeInTheDocument();
  });

  it('puts a card in focus when tapped outside its controls, but never through them', async () => {
    const user = open();
    await listTables(user, 'Crit Rate only', 'Atk only');
    expect(focusedCardIndex()).toBe(1);
    await user.click(targetBox('Crit Rate only'));
    expect(focusedCardIndex()).toBe(1);

    await user.click(figure(0, 'Echo Score'));
    expect(focusedCardIndex()).toBe(0);
    expect(resultsHeading()).toHaveTextContent('Crit Rate only');
  });

  it('swaps a card’s table by typing in its picker, keeping the card in focus', async () => {
    const user = open();
    await listTables(user, 'Crit Rate only', 'Atk only');
    await user.click(rowPicker('Crit Rate only'));
    await user.keyboard('dam');
    expect(swapOptions('Crit Rate only')).toEqual(['Crit Damage only']);
    await user.click(swapOption('Crit Rate only', 'Crit Damage only'));
    expect(within(card(0)).getByRole('combobox')).toHaveValue('Crit Damage only');
    expect(focusedCardIndex()).toBe(1);
  });

  it('keeps the add picker below the cards, and moves focus from a card’s × to the next card’s ×', async () => {
    const user = open();
    await listTables(user, 'Crit Rate only', 'Atk only');
    expect(list().compareDocumentPosition(addPicker())).toBe(Node.DOCUMENT_POSITION_FOLLOWING);
    await user.click(button('Remove Crit Rate only'));
    expect(button('Remove Atk only')).toHaveFocus();
    await user.click(button('Remove Atk only'));
    expect(addPicker()).toHaveFocus();
  });
});
