import { expect, test, type Locator } from '@playwright/test';
import { pickTable } from './pickTable';

/**
 * How much wider a select is than its chosen option needs: Chromium sizes a select to its content, freed from any
 * width or cap, as the measure of what it needs.
 */
const widthPastItsName = (picker: Locator) =>
  picker.evaluate((select: HTMLSelectElement) => {
    const width = select.getBoundingClientRect().width;
    const before = select.style.cssText;
    const free = {
      position: 'static',
      'field-sizing': 'content',
      width: 'auto',
      'min-width': '0',
      'max-width': 'none',
      flex: 'none',
    };
    for (const [property, value] of Object.entries(free))
      select.style.setProperty(property, value, 'important');
    const needed = select.getBoundingClientRect().width;
    select.style.cssText = before;
    return width - needed;
  });

test.describe('Custom Weight Tables', () => {
  test('duplicates a built-in, edits a weight and sees the row update', async ({
    page,
  }, testInfo) => {
    // On a phone the rows are cards, with no header row before them.
    const phone = testInfo.project.name === 'phone';
    await page.goto('#evaluation');
    await page.getByRole('button', { name: 'Add the Substat revealed at +5' }).click();
    await page.getByRole('button', { name: 'Crit Rate', exact: true }).click();
    await page.getByRole('button', { name: '8.1%' }).click();
    await pickTable(page.getByRole('combobox', { name: 'Add a Weight Table' }), 'Mornye');

    await page.getByRole('button', { name: 'Weights of Mornye' }).click();
    const dialog = page.getByRole('dialog');
    // Opening puts focus on the first real control.
    await expect(dialog.getByRole('button', { name: 'Duplicate' })).toBeFocused();
    await expect(
      dialog.getByText("Built-in tables can't be changed. Duplicate it to make your own."),
    ).toBeVisible();
    await dialog.getByRole('button', { name: 'Duplicate' }).click();
    await expect(dialog.getByRole('textbox', { name: 'Name' })).toBeFocused();
    await expect(dialog.getByRole('textbox', { name: 'Name' })).toHaveValue('Mornye (copy)');
    await dialog.getByRole('textbox', { name: 'Crit Rate', exact: true }).fill('10');
    await dialog.getByRole('button', { name: 'Save' }).click();
    await page.keyboard.press('Escape');
    await expect(dialog).toBeHidden();

    const rows = phone
      ? page.getByRole('list', { name: 'Substat Weight Tables' }).getByRole('listitem')
      : page.getByRole('table').getByRole('row');
    const echoScoreOf = (row: Locator) =>
      phone ? row.getByRole('group', { name: /^Echo Score for / }) : row.getByRole('cell').nth(3);
    await expect(rows).toHaveCount(phone ? 2 : 3);
    const copy = rows.last();
    await expect(copy).toHaveAttribute('aria-current', 'true');
    await expect(copy.getByText('Custom', { exact: true })).toBeVisible();
    // 8.1% Crit Rate is 8.1 / 7.5 Reference Rolls, at a weight of 10.
    await expect(echoScoreOf(copy)).toContainText('10.80');

    await page.getByRole('button', { name: 'Weights of Mornye (copy)' }).click();
    await dialog.getByRole('button', { name: 'Edit' }).click();
    await dialog.getByRole('textbox', { name: 'Crit Rate', exact: true }).fill('5');
    await dialog.getByRole('button', { name: 'Save' }).click();
    await expect(echoScoreOf(copy)).toContainText('5.40');
    // Reload only once the edit is remembered.
    await expect
      .poll(() =>
        page.evaluate(() => {
          const raw = localStorage.getItem('echo-helper.custom-tables');
          const tables = raw
            ? (JSON.parse(raw) as { data?: { name: string; weights: Record<string, number> }[] })
                .data
            : undefined;
          return tables?.find((table) => table.name === 'Mornye (copy)')?.weights.Critical_Rate;
        }),
      )
      .toBe(5);

    await page.reload();
    await expect(page.getByRole('button', { name: 'Weights of Mornye (copy)' })).toBeVisible();
    await expect(echoScoreOf(rows.last())).toContainText('5.40');
  });
});

test.describe('Substat Weight Tables list', () => {
  test('shows a long Custom table name in full beside its tag at full desktop width', async ({
    page,
  }, testInfo) => {
    test.skip(testInfo.project.name === 'phone', 'Full desktop width only.');
    await page.setViewportSize({ width: 1280, height: 800 });
    const name = 'Changli (my rotation)';
    await page.goto('#evaluation');
    await page.getByRole('button', { name: 'New Weight Table' }).click();
    const dialog = page.getByRole('dialog');
    await dialog.getByRole('textbox', { name: 'Name' }).fill(name);
    await dialog.getByRole('button', { name: 'Save' }).click();
    await dialog.getByRole('button', { name: 'Close' }).click();
    await expect(dialog).toBeHidden();

    const picker = page.getByRole('combobox', { name: `Swap ${name} for another Weight Table` });
    const cell = page.getByRole('table').getByRole('row').nth(1).getByRole('cell').first();
    const tag = cell.getByText('Custom', { exact: true });
    await expect(tag).toBeVisible();
    // The main column is 1220px wide.
    expect((await page.locator('main').boundingBox())?.width).toBe(1220);

    // The picker is as wide as its name needs.
    expect(await widthPastItsName(picker)).toBeGreaterThanOrEqual(-0.5);

    // The tag sits whole inside the cell.
    const tagBox = await tag.boundingBox();
    const cellBox = await cell.boundingBox();
    if (!tagBox || !cellBox) throw new Error('Nothing to measure');
    expect(tagBox.x + tagBox.width).toBeLessThanOrEqual(cellBox.x + cellBox.width);
  });
});

test.describe('Substat Weight Tables list pickers', () => {
  test('fit their table, even where a browser cannot size a select to its content', async ({
    page,
  }, testInfo) => {
    test.skip(testInfo.project.name === 'phone', "On a phone a card's picker fills its line.");
    await page.setViewportSize({ width: 1280, height: 800 });
    await page.goto('#evaluation');
    // As Firefox and Safari, which have no `field-sizing: content`.
    await page.addStyleTag({ content: 'select { field-sizing: fixed !important; }' });
    const add = page.getByRole('combobox', { name: 'Add a Weight Table' });
    await pickTable(add, 'Mornye');
    await pickTable(add, 'Changli');

    for (const name of ['Mornye', 'Changli']) {
      const picker = page.getByRole('combobox', { name: `Swap ${name} for another Weight Table` });
      const past = await widthPastItsName(picker);
      // Never narrower than its name, and at most a little wider: not as wide as the longest table's name.
      expect(past, name).toBeGreaterThanOrEqual(-0.5);
      expect(past, name).toBeLessThanOrEqual(8);
    }
  });
});

test.describe('the "New Weight Table" button', () => {
  test('sits just right of the add picker on desktop, and drops below it on a narrow phone', async ({
    page,
    isMobile,
  }) => {
    await page.goto('#evaluation');
    if (isMobile) await page.setViewportSize({ width: 320, height: 800 });
    const add = await page.getByRole('combobox', { name: 'Add a Weight Table' }).boundingBox();
    const button = await page.getByRole('button', { name: 'New Weight Table' }).boundingBox();
    if (!add || !button) throw new Error('Nothing to measure');
    if (isMobile) {
      // Below the add picker, which fills its line.
      expect(button.y).toBeGreaterThanOrEqual(add.y + add.height);
      expect(add.width).toBeGreaterThan(button.width + 8);
    } else {
      // On the same line, a little to the right.
      expect(button.x).toBeGreaterThan(add.x + add.width);
      expect(button.x - (add.x + add.width)).toBeLessThanOrEqual(16);
      expect(Math.abs(button.y + button.height / 2 - (add.y + add.height / 2))).toBeLessThan(2);
    }
  });

  test('opens the "New Custom Weight Table" dialog, and has focus back when it closes', async ({
    page,
  }) => {
    for (const hash of ['#evaluation', '#strategy']) {
      await page.goto(hash);
      const button = page.getByRole('button', { name: 'New Weight Table' });
      await button.click();
      const dialog = page.getByRole('dialog');
      await expect(dialog.getByRole('heading')).toHaveText('New Custom Weight Table');
      await dialog.getByRole('button', { name: 'Cancel' }).click();
      await expect(dialog).toBeHidden();
      await expect(button, hash).toBeFocused();
    }
  });
});

test.describe('the weights dialog', () => {
  test('closes on Escape or a click on the dimmed area, but not on its own edge', async ({
    page,
  }, testInfo) => {
    test.skip(
      testInfo.project.name === 'phone',
      'A full-width sheet has no dimmed area at its side: see phoneEvaluation.spec.ts.',
    );
    await page.goto('#evaluation');
    await pickTable(page.getByRole('combobox', { name: 'Add a Weight Table' }), 'Mornye');
    await page.getByRole('button', { name: 'Weights of Mornye' }).click();
    const dialog = page.getByRole('dialog');
    await page.keyboard.press('Escape');
    await expect(dialog).toBeHidden();
    await expect(page.getByRole('button', { name: 'Weights of Mornye' })).toBeFocused();

    await page.getByRole('button', { name: 'Weights of Mornye' }).click();
    const box = await dialog.boundingBox();
    if (!box) throw new Error('Nothing to measure');

    // The dialog's border, at its very edge, is inside it.
    await page.mouse.click(box.x + 1, box.y + box.height / 2);
    await expect(dialog).toBeVisible();

    await page.mouse.click(Math.max(2, box.x - 6), box.y + box.height / 2);
    await expect(dialog).toBeHidden();
    await expect(page.getByRole('button', { name: 'Weights of Mornye' })).toBeFocused();
  });
});
