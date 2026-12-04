export function readHashSave() {
  try {
    const match = location.hash.match(/^#nkSave=(.*)$/);
    if (!match) return null;

    const value = JSON.parse(decodeURIComponent(match[1]));
    return value && typeof value === 'object' && !Array.isArray(value) ? value : null;
  } catch (error) {
    return null;
  }
}

export function writeHashSave(value) {
  try {
    const encoded = encodeURIComponent(JSON.stringify(value));
    if (encoded.length > 60000) return false;

    const url = `${location.pathname}${location.search}#nkSave=${encoded}`;
    try {
      history.replaceState(null, '', url);
    } catch (error) {
      location.replace(`#nkSave=${encoded}`);
    }

    return true;
  } catch (error) {
    return false;
  }
}

export function recoverNormalSaveBeforeBoot() {
  try {
    const active =
      localStorage.getItem('nkDevSessionActive') === '1' ||
      sessionStorage.getItem('nkRestorePreDevOnLoad') === '1';
    if (!active) return;

    const backup = localStorage.getItem('nkPreDevSave');
    if (backup !== null) {
      const parsed = JSON.parse(backup);
      if (parsed && typeof parsed === 'object') {
        localStorage.setItem('nichtsKlicker', backup);
      }
    }

    localStorage.removeItem('nkDevSessionActive');
    localStorage.removeItem('nkPreDevSave');
    sessionStorage.removeItem('nkRestorePreDevOnLoad');
  } catch (error) {
    // Bei beschädigtem Backup nicht den vorhandenen Hauptspielstand überschreiben.
  }
}

export function saveGameState(state, devSessionActive) {
  if (devSessionActive) return false;

  let saved = false;
  try {
    localStorage.setItem('nichtsKlicker', JSON.stringify(state));
    saved = true;
  } catch (error) {}

  if (writeHashSave(state)) saved = true;
  return saved;
}
