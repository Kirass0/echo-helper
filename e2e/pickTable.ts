import type { Locator } from '@playwright/test';

/** Picks a Weight Table as a player does: types its name into the picker, then clicks its option. */
export async function pickTable(picker: Locator, name: string) {
  await picker.fill(name);
  const label = (await picker.getAttribute('aria-label')) ?? '';
  await picker
    .page()
    .getByRole('listbox', { name: label })
    .getByRole('option', { name, exact: true })
    .click();
}
