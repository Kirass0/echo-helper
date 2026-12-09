import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';

// Closing rule from docs/agents/issue-tracker.md: a ticket is `done` only once every
// acceptance-criterion box is ticked.
const scratch = new URL('../.scratch/', import.meta.url);

const isDone = (text: string) => /^\**Status:\**\s*done\s*$/m.test(text);
const untickedBoxes = (text: string) => text.split('\n').filter((line) => /^\s*- \[ \]/.test(line));

// Finished feature folders get deleted, so `.scratch/` may hold no done tickets, or may
// not exist at all (git doesn't track empty directories).
const tickets = existsSync(scratch)
  ? readdirSync(scratch, { withFileTypes: true })
      .filter((feature) => feature.isDirectory())
      .flatMap((feature) => {
        const issues = new URL(`${feature.name}/issues/`, scratch);
        try {
          return readdirSync(issues)
            .filter((file) => file.endsWith('.md'))
            .map((file) => ({
              path: `.scratch/${feature.name}/issues/${file}`,
              text: readFileSync(new URL(file, issues), 'utf8'),
            }));
        } catch {
          return [];
        }
      })
  : [];

const done = tickets.filter(({ text }) => isDone(text));

describe('done tickets', () => {
  // One test over them all, so the suite isn't empty while there are none.
  it('have every box ticked', () => {
    for (const { path, text } of done) expect(untickedBoxes(text), path).toEqual([]);
  });
});
