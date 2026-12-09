import type { Locator } from '@playwright/test';

/**
 * Whether `text` shows whole in a text box: puts it in as the value for a moment, and it fits if the box doesn't
 * overflow.
 */
export function fitsWhole(input: Locator, text: string) {
  return input.evaluate((element: HTMLInputElement, value) => {
    const before = element.value;
    element.value = value;
    const whole = element.scrollWidth <= element.clientWidth;
    element.value = before;
    return whole;
  }, text);
}
