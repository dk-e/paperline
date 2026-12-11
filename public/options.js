const defaults = { autoOpenLinks: true, autoOpenDownloads: true, keepDrafts: true };
const ruleSettings = new Set(['autoOpenLinks', 'autoOpenDownloads']);
const status = document.getElementById('save-status');
function report(message, error = false) { status.className = error ? 'error' : ''; status.textContent = message; }

async function refreshFileAccess() {
  const allowed = await chrome.extension.isAllowedFileSchemeAccess();
  document.getElementById('file-status').textContent = allowed ? 'Local file access is enabled' : 'One Chrome setting for downloaded PDFs';
  document.getElementById('file-status-dot').classList.toggle('allowed', allowed);
}
async function checkSetup() {
  const version = chrome.runtime.getManifest().version;
  const allowed = await chrome.permissions.contains({ origins: ['http://*/*', 'https://*/*'] });
  const { autoOpenLinks = true, autoOpenError } = await chrome.storage.local.get(['autoOpenLinks', 'autoOpenError']);
  const rules = await chrome.declarativeNetRequest.getDynamicRules();
  const ready = allowed && autoOpenLinks && rules.length >= 5 && !autoOpenError;
  document.getElementById('setup-dot').classList.toggle('allowed', ready);
  document.getElementById('setup-state').textContent = ready ? 'Automatic opening is ready' : !allowed ? 'Chrome is withholding site access' : !autoOpenLinks ? 'Automatic PDF links are off' : 'Automatic opening needs repair';
  document.getElementById('setup-detail').textContent = `paperline ${version}. ` + (ready ? 'Direct PDF links, authenticated site links and downloads are supported.' : autoOpenError || 'Use the button below to enable access and restore PDF handling.');
}

async function initialize() {
  document.getElementById('version').textContent = `Version ${chrome.runtime.getManifest().version}`;
  const settings = await chrome.storage.local.get(defaults);
  for (const id of Object.keys(defaults)) {
    const input = document.getElementById(id);
    input.checked = settings[id];
    input.addEventListener('change', async () => {
      input.disabled = true;
      try {
        await chrome.storage.local.set({ [id]: input.checked });
        if (ruleSettings.has(id)) {
          const result = await chrome.runtime.sendMessage({ type: 'paperline:sync-rules' });
          if (!result?.ok) throw Error(result?.error || 'Could not update PDF handling.');
          report('Saved. Your choice applies to the next PDF.');
          await checkSetup();
        } else {
          if (!input.checked) await eraseLocalDocuments();
          report(input.checked ? 'Saved. Your next edits will be kept as a recovery draft.' : 'Saved. Recovery drafts are off and the current draft was deleted.');
        }
      } catch (error) { report(error.message, true); }
      finally { input.disabled = false; }
    });
  }
  await refreshFileAccess(); await checkSetup();
}

// Clear stores rather than deleting databases: an open editor tab holds a
// connection that would otherwise block deletion until it closes.
function clearStore(name, store) {
  return new Promise((resolve, reject) => {
    const request = indexedDB.open(name);
    request.onupgradeneeded = () => { if (!request.result.objectStoreNames.contains(store)) request.result.createObjectStore(store, store === 'documents' ? { keyPath: 'id' } : undefined); };
    request.onerror = () => reject(request.error);
    request.onsuccess = () => {
      const db = request.result;
      if (!db.objectStoreNames.contains(store)) { db.close(); resolve(); return; }
      const tx = db.transaction(store, 'readwrite');
      tx.objectStore(store).clear();
      tx.oncomplete = () => { db.close(); resolve(); };
      tx.onerror = () => { db.close(); reject(tx.error); };
    };
  });
}
async function eraseLocalDocuments() {
  await Promise.all([clearStore('keyval-store', 'keyval'), clearStore('paperline-handoffs-v1', 'documents')]);
  // Open editor tabs listen for this and drop their copy of the draft card.
  await chrome.storage.local.set({ dataErasedAt: Date.now() });
}

const erase = document.getElementById('erase-data');
let confirmTimer;
erase.addEventListener('click', async () => {
  if (!erase.classList.contains('confirm')) {
    erase.classList.add('confirm'); erase.textContent = 'Erase everything?';
    confirmTimer = setTimeout(() => { erase.classList.remove('confirm'); erase.textContent = 'Erase now'; }, 4000);
    return;
  }
  clearTimeout(confirmTimer);
  erase.disabled = true;
  try { await eraseLocalDocuments(); report('Erased. Nothing from your documents remains in paperline.'); }
  catch (error) { report(`Could not erase data: ${error.message}`, true); }
  finally { erase.disabled = false; erase.classList.remove('confirm'); erase.textContent = 'Erase now'; }
});

if (location.hash === '#welcome') { document.getElementById('welcome').hidden = false; document.body.classList.add('welcoming'); }
document.getElementById('extension-details').addEventListener('click', () => chrome.tabs.create({ url: `chrome://extensions/?id=${chrome.runtime.id}` }));
window.addEventListener('focus', () => { void refreshFileAccess(); });
void initialize().catch(error => report(error.message, true));

document.getElementById('repair-auto-open').addEventListener('click', async () => {
  try {
    const allowed = await chrome.permissions.request({ origins: ['http://*/*', 'https://*/*'] });
    if (!allowed) throw Error('Chrome did not grant site access. You can also enable it on the extension details page.');
    await chrome.storage.local.set({ autoOpenLinks: true, autoOpenDownloads: true });
    const response = await chrome.runtime.sendMessage({ type: 'paperline:sync-rules' });
    if (!response?.ok) throw Error(response?.error || 'Could not restore automatic opening.');
    for (const id of ruleSettings) document.getElementById(id).checked = true;
    await checkSetup(); report('Ready. Refresh the page with your PDF link, then click it again.');
  } catch (error) { report(error.message, true); }
});
