import { screen, within } from '@testing-library/react';
import type userEvent from '@testing-library/user-event';

type User = ReturnType<typeof userEvent.setup>;

/** Picks a Weight Table as a player does: types part of its name into the picker, then clicks its option. */
export async function pickTable(user: User, picker: HTMLElement, name: string) {
  await user.click(picker);
  await user.clear(picker);
  await user.keyboard(name);
  const list = screen.getByRole('listbox', { name: picker.getAttribute('aria-label') ?? '' });
  await user.click(within(list).getByRole('option', { name }));
}

/** What a picker's list offers when opened: each group's name, then its tables, in order. Closes it again. */
export async function groupsOffered(user: User, picker: HTMLElement) {
  await user.click(picker);
  const list = screen.getByRole('listbox', { name: picker.getAttribute('aria-label') ?? '' });
  const groups = within(list)
    .queryAllByRole('group')
    .map((group) => [
      group.getAttribute('aria-label'),
      ...within(group)
        .getAllByRole('option')
        .map((option) => option.textContent),
    ]);
  await user.keyboard('{Escape}');
  return groups;
}
