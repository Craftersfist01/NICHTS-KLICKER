export function installPauseAwareTimers(isPaused, windowRef = window) {
  const nativeSetInterval = windowRef.setInterval.bind(windowRef);
  windowRef.setInterval = (fn, delay, ...args) =>
    nativeSetInterval((...callbackArgs) => {
      if (!isPaused()) fn(...callbackArgs);
    }, delay, ...args);

  const nativeSetTimeout = windowRef.setTimeout.bind(windowRef);
  const nativeClearTimeout = windowRef.clearTimeout.bind(windowRef);
  let timeoutSequence = 0;
  const pausedTimeouts = new Map();

  function schedulePausedTimeout(entry) {
    if (entry.cancelled || isPaused()) return;

    entry.started = Date.now();
    entry.timer = nativeSetTimeout(() => {
      if (entry.cancelled) return;
      if (isPaused()) {
        entry.remaining = Math.max(0, entry.remaining - (Date.now() - entry.started));
        entry.started = 0;
        return;
      }

      pausedTimeouts.delete(entry.id);
      entry.fn(...entry.args);
    }, entry.remaining);
  }

  windowRef.setTimeout = (fn, delay = 0, ...args) => {
    const entry = {
      id: ++timeoutSequence,
      fn,
      args,
      remaining: Math.max(0, Number(delay) || 0),
      started: 0,
      timer: null,
      cancelled: false
    };
    pausedTimeouts.set(entry.id, entry);
    schedulePausedTimeout(entry);
    return entry.id;
  };

  windowRef.clearTimeout = id => {
    const entry = pausedTimeouts.get(id);
    if (!entry) return;

    entry.cancelled = true;
    if (entry.timer !== null) nativeClearTimeout(entry.timer);
    pausedTimeouts.delete(id);
  };

  function pauseTimeouts() {
    for (const entry of pausedTimeouts.values()) {
      if (entry.timer !== null) nativeClearTimeout(entry.timer);
      if (entry.started) {
        entry.remaining = Math.max(0, entry.remaining - (Date.now() - entry.started));
      }
      entry.started = 0;
      entry.timer = null;
    }
  }

  function resumeTimeouts() {
    for (const entry of pausedTimeouts.values()) schedulePausedTimeout(entry);
  }

  return {pauseTimeouts, resumeTimeouts};
}
