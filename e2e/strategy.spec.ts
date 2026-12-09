import { expect, test } from '@playwright/test';
import { pickTable } from './pickTable';

test.describe('Upgrade Strategy', () => {
  test('builds a one-rule strategy and sees its Success Rate', async ({ page, isMobile }) => {
    await page.goto('#strategy');
    await expect(
      page.getByText('Pick a Substat Weight Table above to build an Upgrade Strategy.'),
    ).toBeVisible();
    await pickTable(page.getByRole('combobox', { name: 'Substat Weight Table' }), 'Mornye');
    // The first visit's "Crit first" makes way for an empty strategy.
    await page
      .getByRole('combobox', { name: 'Start from an example' })
      .selectOption('Keep every Echo');
    await page.getByRole('dialog').getByRole('button', { name: 'Replace' }).click();

    const firstStage = page.getByRole('region', { name: 'Tune Stage 1/5 (+5)' });
    await firstStage.getByRole('button', { name: '+ add a rule' }).click();
    await expect(firstStage.getByRole('combobox', { name: 'Kind of rule' })).toBeFocused();
    await firstStage.getByRole('button', { name: 'pick Substats' }).click();
    // A popover on desktop, a bottom sheet on a phone.
    await page
      .getByRole(isMobile ? 'dialog' : 'group', { name: 'Substats' })
      .getByLabel('Crit Rate')
      .check();
    await page.keyboard.press('Escape');

    // The first Substat is Crit Rate 1 time in 13, whatever the table.
    const results = page.getByRole('region', { name: 'Results' });
    await expect(results.getByText('7.7%', { exact: true })).toBeVisible();
    await expect(firstStage).toContainText('92.3% discarded here');
    await expect(results.getByRole('row', { name: /^Echoes started/ })).toContainText('13.00');
  });

  test('compares an example in Strategy B with Strategy A', async ({ page, isMobile }) => {
    await page.goto('#strategy');
    await pickTable(page.getByRole('combobox', { name: 'Substat Weight Table' }), 'Mornye');
    await page.getByRole('button', { name: 'Compare with another strategy' }).click();
    await page
      .getByRole('region', { name: 'Strategy B' })
      .getByRole('combobox', { name: 'Start from an example' })
      .selectOption('Double crit, or one great crit roll');

    // "Crit first" against "Double crit…": every row has a pill with a relative change. On a phone the rows are stacked.
    const comparison = page.getByRole('region', { name: 'B compared with A' });
    await expect(
      comparison
        .getByRole(isMobile ? 'listitem' : 'row')
        .filter({ hasText: /^Echoes started per Successful Echo/ }),
    ).toContainText(/[+−]\d+\.\d% (better|worse)$/);
    await expect(comparison.getByText(/^[+−]\d+\.\d%$/)).toHaveCount(6);
  });

  test('loads an example with its Top x% thresholds worked out', async ({ page }) => {
    await page.goto('#strategy');
    await pickTable(page.getByRole('combobox', { name: 'Substat Weight Table' }), 'Mornye');
    await page
      .getByRole('combobox', { name: 'Start from an example' })
      .selectOption('Chance to reach a Top 5% Echo');
    await page.getByRole('dialog').getByRole('button', { name: 'Replace' }).click();

    const lastStage = page.getByRole('region', { name: 'Tune Stage 5/5 (+25)' });
    await expect(lastStage.getByRole('textbox', { name: 'Echo Score' })).toHaveValue(
      /^\d+(\.\d)?$/,
    );
    const results = page.getByRole('region', { name: 'Results' });
    await expect(results.getByText(/^\d+\.\d%$/).first()).toBeVisible();
  });

  test('filters the Weight Table picker as the player types, and picks from what is left', async ({
    page,
  }) => {
    await page.goto('#strategy');
    const picker = page.getByRole('combobox', { name: 'Substat Weight Table' });
    await picker.click();
    const list = page.getByRole('listbox', { name: 'Substat Weight Table' });
    await expect(list.getByRole('option', { name: 'Mornye', exact: true })).toBeVisible();
    await page.keyboard.type('subdps');
    await expect(list.getByRole('option', { name: 'Mornye', exact: true })).toHaveCount(0);
    const options = list.getByRole('option');
    await expect(options.first()).toBeVisible();
    // The tables holding "subdps" come first; names holding only some of its letters in order may follow.
    const shown = await options.allTextContents();
    const holding = shown.filter((name) => /\(subDPS\)/.test(name));
    expect(holding.length).toBeGreaterThan(1);
    expect(shown.slice(0, holding.length)).toEqual(holding);
    await list.getByRole('option', { name: 'Electro Rover (subDPS)' }).click();
    await expect(picker).toHaveValue('Electro Rover (subDPS)');
    await expect(list).toBeHidden();
    await expect(page.getByRole('region', { name: 'Tune Stage 1/5 (+5)' })).toBeVisible();
  });

  test('gives the Weight Table picker 14.5em on desktop', async ({ page, isMobile }) => {
    test.skip(isMobile, 'On a phone the picker takes the full width.');
    await page.goto('#strategy');
    const picker = page.getByRole('combobox', { name: 'Substat Weight Table' });
    const fontSize = await picker.evaluate((input) => parseFloat(getComputedStyle(input).fontSize));
    const box = await picker.boundingBox();
    expect(box?.width).toBeCloseTo(14.5 * fontSize, 0);
  });
});
