import { expect, test, type Locator } from '@playwright/test';
import { pickTable } from './pickTable';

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

    // The picker keeps its full 14.5em with its tag beside it, and the name fits in it whole.
    const fontSize = await picker.evaluate((input) => parseFloat(getComputedStyle(input).fontSize));
    expect((await picker.boundingBox())?.width).toBeCloseTo(14.5 * fontSize, 0);
    await expect(picker).toHaveValue(name);
    expect(await picker.evaluate((input) => input.scrollWidth <= input.clientWidth)).toBe(true);

    // The tag sits whole inside the cell.
    const tagBox = await tag.boundingBox();
    const cellBox = await cell.boundingBox();
    if (!tagBox || !cellBox) throw new Error('Nothing to measure');
    expect(tagBox.x + tagBox.width).toBeLessThanOrEqual(cellBox.x + cellBox.width);
  });
});

test.describe('Substat Weight Tables list pickers', () => {
  test('filter a swap picker as the player types, and swap from what is left', async ({
    page,
  }, testInfo) => {
    const phone = testInfo.project.name === 'phone';
    await page.goto('#evaluation');
    const add = page.getByRole('combobox', { name: 'Add a Weight Table' });
    await pickTable(add, 'Mornye');
    await pickTable(add, 'Changli');

    const picker = page.getByRole('combobox', { name: 'Swap Mornye for another Weight Table' });
    await picker.click();
    const list = page.getByRole('listbox', { name: 'Swap Mornye for another Weight Table' });
    // It offers its own table, but not the other one listed.
    await expect(list.getByRole('option', { name: 'Mornye', exact: true })).toBeVisible();
    await expect(list.getByRole('option', { name: 'Changli', exact: true })).toHaveCount(0);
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

    await expect(list).toBeHidden();
    const swapped = page.getByRole('combobox', {
      name: 'Swap Electro Rover (subDPS) for another Weight Table',
    });
    await expect(swapped).toHaveValue('Electro Rover (subDPS)');
    // Changli, added last, stays in focus.
    const rows = phone
      ? page.getByRole('list', { name: 'Substat Weight Tables' }).getByRole('listitem')
      : page.getByRole('table').getByRole('row');
    await expect(rows.last()).toHaveAttribute('aria-current', 'true');
  });

  test('are 14.5em wide on desktop, and fill a card’s line on a phone', async ({
    page,
  }, testInfo) => {
    const phone = testInfo.project.name === 'phone';
    await page.goto('#evaluation');
    await pickTable(page.getByRole('combobox', { name: 'Add a Weight Table' }), 'Mornye');
    const picker = page.getByRole('combobox', { name: 'Swap Mornye for another Weight Table' });
    const box = await picker.boundingBox();
    if (!box) throw new Error('Nothing to measure');
    if (phone) {
      // As wide as the card's first line, up to the room kept for the sliders and ×.
      const line = picker.locator('xpath=../..');
      const lineBox = await line.boundingBox();
      const paddingRight = await line.evaluate((element) =>
        parseFloat(getComputedStyle(element).paddingRight),
      );
      if (!lineBox) throw new Error('Nothing to measure');
      expect(box.x + box.width).toBeCloseTo(lineBox.x + lineBox.width - paddingRight, 0);
    } else {
      const fontSize = await picker.evaluate((input) =>
        parseFloat(getComputedStyle(input).fontSize),
      );
      expect(box.width).toBeCloseTo(14.5 * fontSize, 0);
    }
  });

  test('open a last row’s list whole, even where the table scrolls sideways', async ({
    page,
  }, testInfo) => {
    test.skip(testInfo.project.name === 'phone', 'A phone shows cards, not the table.');
    // A tablet width at which the table is too wide for its panel.
    await page.setViewportSize({ width: 640, height: 900 });
    await page.goto('#evaluation');
    const add = page.getByRole('combobox', { name: 'Add a Weight Table' });
    await pickTable(add, 'Mornye');
    await pickTable(add, 'Jinhsi');
    const picker = page.getByRole('combobox', { name: 'Swap Jinhsi for another Weight Table' });
    await picker.click();
    const list = page.getByRole('listbox', { name: 'Swap Jinhsi for another Weight Table' });
    await expect(list).toBeVisible();

    // The picker stays in view, and the list, just under or over it, shows past the table's edge, not cut off by it.
    const pickerBox = await picker.boundingBox();
    const listBox = await list.boundingBox();
    const tableBox = await page.getByRole('table').boundingBox();
    if (!pickerBox || !listBox || !tableBox) throw new Error('Nothing to measure');
    const under = listBox.y >= pickerBox.y + pickerBox.height;
    if (under) expect(listBox.y - (pickerBox.y + pickerBox.height)).toBeLessThanOrEqual(4);
    else expect(pickerBox.y - (listBox.y + listBox.height)).toBeLessThanOrEqual(4);
    expect(listBox.height).toBeGreaterThan(100);
    expect(
      listBox.y < tableBox.y || listBox.y + listBox.height > tableBox.y + tableBox.height,
    ).toBe(true);
    const shown = (x: number, y: number, selector: string) =>
      page.evaluate(
        ({ x, y, selector }) => document.elementFromPoint(x, y)?.closest(selector) !== null,
        { x, y, selector },
      );
    expect(
      await shown(pickerBox.x + 20, pickerBox.y + pickerBox.height / 2, '[role="combobox"]'),
    ).toBe(true);
    for (const y of [listBox.y + 8, listBox.y + listBox.height - 8])
      expect(await shown(listBox.x + 20, y, '[role="listbox"]')).toBe(true);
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
