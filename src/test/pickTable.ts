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
