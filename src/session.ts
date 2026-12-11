// Chrome's "Continue where you left off" reloads every editor tab after a
// restart. Editor URLs never keep their document, so those tabs would reopen as
// a stack of identical start screens. A restored tab is a history navigation
// whose page was last shown in an earlier browser session.
const MARKER = 'paperline:browser-session';

function navigationType() {
  return (performance.getEntriesByType('navigation')[0] as PerformanceNavigationTiming | undefined)?.type;
}

/** Resolves false when the background worker closed this restored tab. */
export async function keepThisTab(): Promise<boolean> {
  if (!globalThis.chrome?.runtime?.id) return true;
  try {
    const session = await chrome.runtime.sendMessage({ type: 'paperline:browser-session' });
    if (!session?.ok) return true;
    let previous: string | null = null;
    try { previous = sessionStorage.getItem(MARKER); } catch { /* Storage can be unavailable. */ }
    const restored = navigationType() === 'back_forward' && previous !== session.id;
    try { sessionStorage.setItem(MARKER, session.id); } catch { /* Not essential. */ }
    if (!restored) return true;
    const result = await chrome.runtime.sendMessage({ type: 'paperline:restored-tab' });
    return !result?.closed;
  } catch {
    return true;
  }
}
