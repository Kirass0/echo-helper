import {
  Echo,
  MAX_TUNE_STAGE,
  SUBSTAT_TYPES,
  echoScore,
  finishingEchoScores,
  possibleRolls,
  referenceRoll,
  seededRandom,
  type FinishingEchoScores,
  type SubstatType,
  type SubstatWeightTable,
  type UpgradeRule,
  type UpgradeStrategy,
} from '../index';
import { THRESHOLD_TOLERANCE, firstAbove } from '../search';

/**
 * The sampling the Upgrade Strategy used before it was calculated exactly, kept as an oracle so the forward pass and
 * Echo.tune can't silently disagree. Ported from the source's UpgradeStrategySimulator, with its own seeded generator.
 */
export function tuneFreshEchoes(
  strategy: UpgradeStrategy,
  table: SubstatWeightTable,
  iterations: number,
  seed: number,
): { successRate: number; discardRates: number[]; successfulEchoScores: number[] } {
  const random = seededRandom(seed);
  const finishingByTypes = new Map<string, { finishing: FinishingEchoScores; score: number }>();
  const discards = new Array<number>(MAX_TUNE_STAGE + 1).fill(0);
  const successfulEchoScores: number[] = [];

  // Read from the finishing tables rather than sampled, as the Echo Evaluation tests already check them against their
  // own oracle.
  const targetChance = (echo: Echo, targetScore: number) => {
    // Every Echo with the same Substat types adds the same Echo Scores, so one table per type set, shifted by the
    // Echo Score.
    const types = SUBSTAT_TYPES.filter((type) => echo.substats.has(type)).join(',');
    const score = echoScore(echo, table);
    let cached = finishingByTypes.get(types);
    if (!cached) {
      cached = { finishing: finishingEchoScores(echo, table), score };
      finishingByTypes.set(types, cached);
    }
    return cached.finishing.chanceAtOrAbove(targetScore - score + cached.score);
  };

  // Counted rather than sampled too: every way the Echo can finish, as the Substat types it adds, the values of those
  // the Goal's Substat Roll rules name, and the Echo Score it adds, kept per Echo as the Echo Score each needs.
  const goal = strategy.ruleGroups.filter((group) => group.tuneStage === MAX_TUNE_STAGE);
  const goalRollTypes = new Set(
    goal.flatMap((group) =>
      group.rules.flatMap((rule) => (rule.kind === 'substatRoll' ? [rule.substatType] : [])),
    ),
  );
  const goalNeeds = new Map<string, { always: number; needed: number[]; chancesBelow: number[] }>();
  const goalChance = (echo: Echo) => {
    if (goal.length === 0) return 1;
    const key = SUBSTAT_TYPES.filter((type) => echo.substats.has(type))
      .map((type) => (goalRollTypes.has(type) ? `${type}=${echo.substats.get(type)}` : type))
      .join(',');
    let cached = goalNeeds.get(key);
    if (!cached) {
      cached = waysToMeetGoal(echo);
      goalNeeds.set(key, cached);
    }
    const { always, needed, chancesBelow } = cached;
    return always + chancesBelow[firstAbove(needed, echoScore(echo, table) + THRESHOLD_TOLERANCE)]!;
  };
  const waysToMeetGoal = (echo: Echo) => {
    const missing = SUBSTAT_TYPES.filter((type) => !echo.substats.has(type));
    const toAdd = MAX_TUNE_STAGE - echo.tuneStage;
    const sets: SubstatType[][] = [];
    const pickSets = (from: number, picked: SubstatType[]) => {
      if (picked.length === toAdd) sets.push(picked);
      else for (let i = from; i < missing.length; i++) pickSets(i + 1, [...picked, missing[i]!]);
    };
    pickSets(0, []);
    let always = 0;
    const needs: [number, number][] = [];
    for (const set of sets) {
      // The values of the Goal's Substat Roll types added, in the set's order, and the Echo Score added.
      type Way = { rolled: number[]; added: number; chance: number };
      let ways: Way[] = [{ rolled: [], added: 0, chance: 1 / sets.length }];
      for (const type of set) {
        const rolls = new Map<string, { value: number; score: number; chance: number }>();
        for (const roll of possibleRolls(type)) {
          const score = table.weightOf(type) * (roll.value / referenceRoll(type));
          // A value no Goal rule reads only matters through its Echo Score.
          const value = goalRollTypes.has(type) ? roll.value : 0;
          const key = `${value},${score}`;
          const same = rolls.get(key);
          rolls.set(key, { value, score, chance: (same?.chance ?? 0) + roll.chance });
        }
        const next = new Map<string, Way>();
        for (const way of ways)
          for (const roll of rolls.values()) {
            const rolled = goalRollTypes.has(type) ? [...way.rolled, roll.value] : way.rolled;
            const added = way.added + roll.score;
            const key = `${rolled.join(',')}|${added}`;
            const chance = way.chance * roll.chance + (next.get(key)?.chance ?? 0);
            next.set(key, { rolled, added, chance });
          }
        ways = [...next.values()];
      }
      const rolledTypes = set.filter((type) => goalRollTypes.has(type));
      // The fully tuned Echo's Substats; values no Goal rule reads are left at 0.
      const values = new Map(echo.substats);
      for (const type of set) values.set(type, 0);
      for (const way of ways) {
        rolledTypes.forEach((type, i) => values.set(type, way.rolled[i]!));
        const needed = Math.min(
          ...goal.map((group) => echoScoreNeeded(group.rules, values, way.added)),
        );
        if (needed === -Infinity) always += way.chance;
        else if (needed !== Infinity) needs.push([needed, way.chance]);
      }
    }
    needs.sort(([a], [b]) => a - b);
    const chancesBelow = [0];
    for (const [, chance] of needs) chancesBelow.push(chancesBelow.at(-1)! + chance);
    return { always, needed: needs.map(([needed]) => needed), chancesBelow };
  };
  // The Echo Score a fully tuned Echo with these values needs before the Echo Score added, to pass the Rule Group.
  const echoScoreNeeded = (
    rules: readonly UpgradeRule[],
    values: ReadonlyMap<SubstatType, number>,
    added: number,
  ): number => {
    let needed = -Infinity;
    for (const rule of rules) {
      switch (rule.kind) {
        case 'substatCount':
          if (rule.substatTypes.filter((type) => values.has(type)).length < rule.count)
            return Infinity;
          break;
        case 'substatRoll': {
          const value = values.get(rule.substatType);
          if (value === undefined || value < rule.minValue - THRESHOLD_TOLERANCE) return Infinity;
          break;
        }
        case 'echoScore':
          needed = Math.max(needed, rule.minEchoScore - added);
          break;
        case 'targetChance':
        case 'goalChance':
          throw new Error(`The simulator doesn't read ${rule.kind} rules in a Goal.`);
      }
    }
    return needed;
  };

  const passes = (rule: UpgradeRule, echo: Echo): boolean => {
    switch (rule.kind) {
      case 'substatCount':
        return rule.substatTypes.filter((type) => echo.substats.has(type)).length >= rule.count;
      case 'substatRoll': {
        const value = echo.substats.get(rule.substatType);
        return value !== undefined && value >= rule.minValue - THRESHOLD_TOLERANCE;
      }
      case 'echoScore':
        return echoScore(echo, table) >= rule.minEchoScore - THRESHOLD_TOLERANCE;
      case 'targetChance':
        return (
          targetChance(echo, rule.targetScore) >= rule.minChancePercent / 100 - THRESHOLD_TOLERANCE
        );
      case 'goalChance':
        return goalChance(echo) >= rule.minChancePercent / 100 - THRESHOLD_TOLERANCE;
    }
  };

  for (let i = 0; i < iterations; i++) {
    const echo = new Echo();
    let discard = false;
    while (!discard && echo.tuneStage < MAX_TUNE_STAGE) {
      echo.tune(random);
      const ruleGroups = strategy.ruleGroups.filter((group) => group.tuneStage === echo.tuneStage);
      discard =
        ruleGroups.length > 0 &&
        !ruleGroups.some((group) => group.rules.every((rule) => passes(rule, echo)));
    }

    if (discard) discards[echo.tuneStage]!++;
    else successfulEchoScores.push(echoScore(echo, table));
  }

  return {
    successRate: successfulEchoScores.length / iterations,
    discardRates: discards.slice(1).map((count) => count / iterations),
    successfulEchoScores,
  };
}
