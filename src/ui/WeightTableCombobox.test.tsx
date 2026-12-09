import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { useState } from 'react';
import { describe, expect, it, vi } from 'vitest';
import { WeightTableCombobox } from './WeightTableCombobox';

const BUILT_IN = [{ name: 'Jinhsi' }, { name: 'Camellya' }, { name: 'Electro Rover (subDPS)' }];
const CUSTOM = [{ name: 'My Camellya' }, { name: 'Aero (subDPS)' }];

/** A picker that holds its own value, as a tab does. */
function Picker({
  initial = null,
  custom = CUSTOM,
  onPick = () => {},
}: {
  initial?: string | null;
  custom?: readonly { name: string }[];
  onPick?: (name: string) => void;
}) {
  const [value, setValue] = useState<string | null>(initial);
  return (
    <>
      <WeightTableCombobox
        custom={custom}
        builtIn={BUILT_IN}
        value={value}
        placeholder="Choose a Weight Table…"
        label="Substat Weight Table"
        title={value ?? undefined}
        onPick={(name) => {
          onPick(name);
          setValue(name);
        }}
      />
      <button type="button">Elsewhere</button>
    </>
  );
}

function renderPicker(props: Parameters<typeof Picker>[0] = {}) {
  const user = userEvent.setup();
  render(<Picker {...props} />);
  return user;
}

const picker = () => screen.getByRole('combobox', { name: 'Substat Weight Table' });
const list = () => screen.getByRole('listbox', { name: 'Substat Weight Table' });
const groups = () =>
  within(list())
    .getAllByRole('group')
    .map((group) => ({
      label: group.getAttribute('aria-label'),
      options: within(group)
        .getAllByRole('option')
        .map((option) => option.textContent),
    }));
const highlighted = () =>
  document.getElementById(picker().getAttribute('aria-activedescendant') ?? '');

describe('WeightTableCombobox', () => {
  it('opens on a click, showing every table in its groups, Custom first, each alphabetical', async () => {
    const user = renderPicker();
    expect(picker()).toHaveAttribute('aria-expanded', 'false');
    expect(picker()).not.toHaveAttribute('aria-activedescendant');
    expect(screen.queryByRole('listbox')).toBeNull();

    await user.click(picker());
    expect(picker()).toHaveAttribute('aria-expanded', 'true');
    expect(picker()).toHaveAttribute('aria-controls', list().id);
    expect(groups()).toEqual([
      { label: 'Custom', options: ['Aero (subDPS)', 'My Camellya'] },
      { label: 'Built-in', options: ['Camellya', 'Electro Rover (subDPS)', 'Jinhsi'] },
    ]);
  });

  it('hides the Custom group while there are no Custom tables', async () => {
    const user = renderPicker({ custom: [] });
    await user.click(picker());
    expect(groups().map((group) => group.label)).toEqual(['Built-in']);
  });

  it('shows the placeholder while no table is picked, and the picked name after', async () => {
    const user = renderPicker();
    expect(picker()).toHaveValue('');
    expect(picker()).toHaveAttribute('placeholder', 'Choose a Weight Table…');
    await user.click(picker());
    await user.click(screen.getByRole('option', { name: 'Jinhsi' }));
    expect(picker()).toHaveValue('Jinhsi');
    expect(picker()).toHaveAttribute('aria-expanded', 'false');
    expect(picker()).toHaveAttribute('title', 'Jinhsi');
  });

  it('opens on tabbing in with the current name selected and its option highlighted', async () => {
    const user = renderPicker({ initial: 'Jinhsi' });
    await user.tab();
    expect(picker()).toHaveFocus();
    expect(picker()).toHaveAttribute('aria-expanded', 'true');
    const input = picker() as HTMLInputElement;
    expect([input.selectionStart, input.selectionEnd]).toEqual([0, 'Jinhsi'.length]);
    expect(highlighted()).toHaveTextContent('Jinhsi');
    expect(highlighted()).toHaveAttribute('aria-selected', 'true');
  });

  it('opens with nothing highlighted while no table is picked, so Tab then Enter picks nothing', async () => {
    const onPick = vi.fn();
    const user = renderPicker({ onPick });
    await user.tab();
    expect(picker()).toHaveAttribute('aria-expanded', 'true');
    expect(picker()).not.toHaveAttribute('aria-activedescendant');
    expect(within(list()).queryAllByRole('option', { selected: true })).toEqual([]);
    await user.keyboard('{Enter}');
    expect(onPick).not.toHaveBeenCalled();
    expect(picker()).toHaveValue('');

    // Typing still highlights the first match.
    await user.keyboard('jin');
    expect(highlighted()).toHaveTextContent('Jinhsi');
  });

  it('opens again with its text selected on a click while it is focused but closed', async () => {
    const user = renderPicker({ initial: 'Jinhsi' });
    await user.click(picker());
    await user.keyboard('{Escape}');
    expect(picker()).toHaveFocus();
    expect(picker()).toHaveAttribute('aria-expanded', 'false');

    await user.click(picker());
    expect(picker()).toHaveAttribute('aria-expanded', 'true');
    const input = picker() as HTMLInputElement;
    expect([input.selectionStart, input.selectionEnd]).toEqual([0, 'Jinhsi'.length]);
  });

  it('points screen readers at a new option whenever the highlighted table changes while typing', async () => {
    const user = renderPicker();
    await user.click(picker());
    await user.keyboard('e');
    expect(highlighted()).toHaveTextContent('Aero (subDPS)');
    const before = picker().getAttribute('aria-activedescendant');
    await user.keyboard('l');
    // The first match is now another table, in the same place in the list.
    expect(highlighted()).toHaveTextContent('My Camellya');
    expect(picker().getAttribute('aria-activedescendant')).not.toBe(before);
  });

  it('stays open, in focus, when its list is clicked outside an option', async () => {
    const user = renderPicker();
    await user.click(picker());
    await user.click(within(list()).getByText('Built-in'));
    expect(picker()).toHaveFocus();
    expect(picker()).toHaveAttribute('aria-expanded', 'true');
    await user.click(list());
    expect(picker()).toHaveFocus();
    expect(picker()).toHaveAttribute('aria-expanded', 'true');
  });

  it('keeps only the tables whose name holds the typed text, ignoring capitals, highlighting the first', async () => {
    const user = renderPicker({ initial: 'Jinhsi' });
    await user.click(picker());
    await user.keyboard('cam');
    expect(groups()).toEqual([
      { label: 'Custom', options: ['My Camellya'] },
      { label: 'Built-in', options: ['Camellya'] },
    ]);
    expect(highlighted()).toHaveTextContent('My Camellya');
    // Screen readers hear the number of matches with each option.
    expect(highlighted()).toHaveAttribute('aria-posinset', '1');
    expect(highlighted()).toHaveAttribute('aria-setsize', '2');

    await user.clear(picker());
    await user.keyboard('SUBdps');
    expect(groups()).toEqual([
      { label: 'Custom', options: ['Aero (subDPS)'] },
      { label: 'Built-in', options: ['Electro Rover (subDPS)'] },
    ]);
  });

  it('hides a group with no matches', async () => {
    const user = renderPicker();
    await user.click(picker());
    await user.keyboard('jin');
    expect(groups()).toEqual([{ label: 'Built-in', options: ['Jinhsi'] }]);
    expect(highlighted()).toHaveAttribute('aria-setsize', '1');
  });

  it('says "No matching Weight Tables" when nothing matches, which cannot be picked', async () => {
    const onPick = vi.fn();
    const user = renderPicker({ onPick });
    await user.click(picker());
    await user.keyboard('zzz');
    expect(within(list()).queryAllByRole('group')).toEqual([]);
    const none = within(list()).getByRole('option', { name: 'No matching Weight Tables' });
    expect(none).toHaveAttribute('aria-disabled', 'true');
    // Highlighted, so screen readers say it.
    expect(highlighted()).toBe(none);

    await user.click(none);
    await user.keyboard('{Enter}');
    expect(onPick).not.toHaveBeenCalled();
    expect(picker()).toHaveAttribute('aria-expanded', 'true');
  });

  it('moves the highlight across groups with the arrow keys and picks with Enter', async () => {
    const onPick = vi.fn();
    const user = renderPicker({ onPick });
    await user.click(picker());
    await user.keyboard('{ArrowDown}');
    expect(highlighted()).toHaveTextContent('Aero (subDPS)');
    await user.keyboard('{ArrowDown}{ArrowDown}');
    expect(highlighted()).toHaveTextContent('Camellya');
    await user.keyboard('{ArrowUp}');
    expect(highlighted()).toHaveTextContent('My Camellya');
    await user.keyboard('{Enter}');
    expect(onPick).toHaveBeenCalledExactlyOnceWith('My Camellya');
    expect(picker()).toHaveValue('My Camellya');
    expect(picker()).toHaveAttribute('aria-expanded', 'false');
    expect(picker()).toHaveFocus();
  });

  it('opens with ArrowDown after a pick, and picks a filtered option with Enter', async () => {
    const onPick = vi.fn();
    const user = renderPicker({ initial: 'Jinhsi', onPick });
    await user.click(picker());
    await user.keyboard('{Escape}');
    expect(picker()).toHaveAttribute('aria-expanded', 'false');
    await user.keyboard('{ArrowDown}');
    expect(picker()).toHaveAttribute('aria-expanded', 'true');
    await user.keyboard('{Control>}a{/Control}rover{Enter}');
    expect(onPick).toHaveBeenCalledExactlyOnceWith('Electro Rover (subDPS)');
  });

  it('puts the current name back on Escape, without picking', async () => {
    const onPick = vi.fn();
    const user = renderPicker({ initial: 'Jinhsi', onPick });
    await user.click(picker());
    await user.keyboard('cam{Escape}');
    expect(picker()).toHaveValue('Jinhsi');
    expect(picker()).toHaveAttribute('aria-expanded', 'false');
    expect(onPick).not.toHaveBeenCalled();
  });

  it('puts the current name back on clicking or tabbing away', async () => {
    const onPick = vi.fn();
    const user = renderPicker({ initial: 'Jinhsi', onPick });
    await user.click(picker());
    await user.keyboard('cam');
    await user.click(screen.getByRole('button', { name: 'Elsewhere' }));
    expect(picker()).toHaveValue('Jinhsi');
    expect(screen.queryByRole('listbox')).toBeNull();

    await user.click(picker());
    await user.keyboard('cam');
    await user.tab();
    expect(picker()).toHaveValue('Jinhsi');
    expect(screen.queryByRole('listbox')).toBeNull();
    expect(onPick).not.toHaveBeenCalled();
  });

  it('puts the placeholder back when nothing was picked', async () => {
    const user = renderPicker();
    await user.click(picker());
    await user.keyboard('cam{Escape}');
    expect(picker()).toHaveValue('');
  });

  it('changes nothing when the current table is picked again', async () => {
    const onPick = vi.fn();
    const user = renderPicker({ initial: 'Jinhsi', onPick });
    await user.click(picker());
    await user.click(screen.getByRole('option', { name: 'Jinhsi' }));
    expect(onPick).not.toHaveBeenCalled();
    expect(picker()).toHaveValue('Jinhsi');
    expect(picker()).toHaveAttribute('aria-expanded', 'false');
  });
});
