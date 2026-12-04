export const BOSS_DURATION = 16000;
export const BOSS_UNPROTECTED_FIRE_MS = 4000;
export const BOSS_TICK_MS = 50;

export function bossProgress(session) {
  return Math.max(0, Math.min(1, session.elapsedMs / BOSS_DURATION));
}

export function advanceBossSession(session, delta, isWorking) {
  session.elapsedMs += delta;
  const progress = bossProgress(session);

  if (session.elapsedMs >= BOSS_DURATION) {
    return {ended: true, warningDue: false, fireDue: false};
  }

  let warningDue = false;
  if (progress >= 0.25 && !session.warningThresholdPassed) {
    session.warningThresholdPassed = true;
    warningDue = !isWorking;
  }

  if (isWorking) {
    session.unprotectedMs = 0;
  } else {
    session.unprotectedMs += delta;
  }

  return {
    ended: false,
    warningDue,
    fireDue:
      progress >= 0.5 &&
      !isWorking &&
      session.unprotectedMs >= BOSS_UNPROTECTED_FIRE_MS
  };
}
