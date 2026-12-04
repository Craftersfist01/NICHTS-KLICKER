import test from 'node:test';
import assert from 'node:assert/strict';
import {achievements, checkAchievements} from '../js/achievements.js';
import {
  BOSS_DURATION,
  advanceBossSession,
  bossProgress
} from '../js/boss-system.js';
import {
  createInitialGameState,
  mergeSavedGameState,
  normalizeGameState
} from '../js/game-state.js';
import {createPrestigeState} from '../js/prestige.js';
import {isItemUnlocked, itemCost, items} from '../js/shop.js';

test('legacy saves keep their progress and receive missing defaults', () => {
  const initial = createInitialGameState();
  const restored = mergeSavedGameState(initial, {
    points: 240,
    level: 4,
    owned: {crumb: 2},
    unlocked: {firstClicks: true}
  });

  assert.equal(restored.points, 240);
  assert.equal(restored.level, 4);
  assert.deepEqual(restored.owned, {crumb: 2});
  assert.deepEqual(restored.unlocked, {firstClicks: true});
  assert.deepEqual(restored.history, Array(28).fill(0));
  assert.deepEqual(restored.bugs, []);
});

test('invalid saved graphs are normalized without changing valid currency', () => {
  const state = createInitialGameState();
  state.points = '120';
  state.history = 'invalid';
  state.fraudHistory = null;

  normalizeGameState(state, state.todayDate);

  assert.equal(state.points, 120);
  assert.deepEqual(state.history, Array(28).fill(0));
  assert.deepEqual(state.fraudHistory, Array(28).fill(0));
});

test('shop unlock and price rules remain based on the saved progress', () => {
  const state = createInitialGameState();
  const crumb = items.find(item => item.id === 'crumb');
  const sock = items.find(item => item.id === 'sock');

  assert.equal(isItemUnlocked(crumb, state, achievements), false);
  state.clicks = 35;
  assert.equal(isItemUnlocked(crumb, state, achievements), true);
  assert.equal(itemCost(crumb, state), 120);
  state.owned.crumb = 2;
  assert.equal(itemCost(crumb, state), Math.floor(120 * 1.72 ** 2));
  state.level = 4;
  state.clicks = 260;
  assert.equal(isItemUnlocked(sock, state, achievements), true);
});

test('achievement unlocks are persisted and logged once', () => {
  const state = createInitialGameState();
  const messages = [];
  state.clicks = 35;

  checkAchievements(state, message => messages.push(message));
  checkAchievements(state, message => messages.push(message));

  assert.equal(state.unlocked.firstClicks, true);
  assert.equal(messages.filter(message => message.includes('Finger vorhanden')).length, 1);
});

test('prestige resets progress but retains the legacy warning count', () => {
  const next = createPrestigeState({
    prestige: 2,
    bossWarnings: 1,
    points: 900,
    level: 20
  });

  assert.equal(next.prestige, 3);
  assert.equal(next.power, 7);
  assert.equal(next.bossWarnings, 1);
  assert.equal(next.points, 0);
  assert.equal(next.level, 1);
});

test('boss warning threshold is consumed once and Excel protects the warning', () => {
  const session = {
    elapsedMs: 0,
    unprotectedMs: 0,
    warningThresholdPassed: false
  };

  assert.equal(advanceBossSession(session, 3999, false).warningDue, false);
  assert.equal(advanceBossSession(session, 1, true).warningDue, false);
  assert.equal(session.warningThresholdPassed, true);
  assert.equal(session.unprotectedMs, 0);
  assert.equal(advanceBossSession(session, 1, false).warningDue, false);
});

test('an unprotected boss crossing the 25% threshold issues one warning', () => {
  const session = {
    elapsedMs: 3999,
    unprotectedMs: 3999,
    warningThresholdPassed: false
  };

  assert.equal(advanceBossSession(session, 1, false).warningDue, true);
  assert.equal(advanceBossSession(session, 50, false).warningDue, false);
});

test('boss termination precedes warning or firing checks', () => {
  const session = {
    elapsedMs: BOSS_DURATION - 1,
    unprotectedMs: 10_000,
    warningThresholdPassed: false
  };

  const result = advanceBossSession(session, 1, false);

  assert.equal(bossProgress(session), 1);
  assert.deepEqual(result, {ended: true, warningDue: false, fireDue: false});
});

test('four continuous unprotected seconds after the 50% mark trigger firing', () => {
  const session = {
    elapsedMs: BOSS_DURATION / 2,
    unprotectedMs: 0,
    warningThresholdPassed: true
  };

  assert.equal(advanceBossSession(session, 3999, false).fireDue, false);
  assert.equal(advanceBossSession(session, 1, false).fireDue, true);
  assert.equal(advanceBossSession(session, 1, true).fireDue, false);
  assert.equal(session.unprotectedMs, 0);
});
