const form = document.querySelector('form');
const key = document.querySelector('#key');
const reveal = document.querySelector('#reveal');
const message = document.querySelector('#message');
const openButton = document.querySelector('#open');
const profileKey = 'inkstone.notebook.v3';
const notebookHeader = 'X-Inkstone-Notebook';
const validId = (value) => typeof value === 'string' && /^[0-9a-f]{32}$/.test(value);

// The sign-in page has no active notebook. Lock other tabs before a login can
// change the shared cookie, including when a second copy of this form is open.
function lockNotebook() {
  try {
    const owner = localStorage.getItem(profileKey);
    if (validId(owner)) localStorage.setItem(profileKey, 'locked:' + owner);
    if (!owner) {
      localStorage.setItem(profileKey, 'locked:');
      // Tell open v2 tabs to discard their unlabelled in-memory copy once.
      localStorage.setItem('inkstone.logout', String(Date.now()));
      localStorage.removeItem('inkstone.logout');
    }
  } catch {}
}

function activateNotebook(id) {
  try {
    const prior = (localStorage.getItem(profileKey) || '').replace(/^locked:/, '');
    if (prior !== id) {
      localStorage.removeItem('inkstone.offline.v3');
      try {
        sessionStorage.removeItem('inkstone.pending.v3');
      } catch {}
      if (validId(prior)) {
        try {
          indexedDB.deleteDatabase('inkstone-device-v3-' + prior);
        } catch {}
      }
    }
    localStorage.setItem(profileKey, id);
  } catch {}
}

lockNotebook();
try {
  sessionStorage.removeItem('inkstone.pending');
} catch {}
try {
  localStorage.removeItem('inkstone.offline.v2');
  localStorage.removeItem('inkstone.v1');
  indexedDB.deleteDatabase('inkstone-device');
} catch {}

function showError(text) {
  message.textContent = text;
  key.setAttribute('aria-invalid', 'true');
  key.focus();
}

reveal.addEventListener('click', () => {
  key.type = key.type === 'password' ? 'text' : 'password';
  reveal.textContent = key.type === 'password' ? 'Show' : 'Hide';
  reveal.setAttribute('aria-label', reveal.textContent + ' access key');
});

key.addEventListener('input', () => {
  message.textContent = '';
  key.removeAttribute('aria-invalid');
});

form.addEventListener('submit', async (event) => {
  event.preventDefault();
  if (openButton.disabled) return;
  if (!key.value.trim()) return showError('Enter your access key.');
  lockNotebook();
  openButton.disabled = true;
  openButton.querySelector('span').textContent = 'Opening…';
  try {
    const response = await fetch('/api/login', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ key: key.value.trim() }),
    });
    if (response.status === 401 || response.status === 400) {
      return showError('That key did not work. Check it and try again.');
    }
    if (!response.ok) throw new Error();
    key.value = '';
    const id = response.headers.get(notebookHeader);
    if (!validId(id)) throw new Error();
    const session = await fetch('/api/session', { cache: 'no-store' });
    if (!session.ok || !(await session.json()).authenticated) {
      return showError('Allow cookies for this site and try again.');
    }
    if (session.headers.get(notebookHeader) !== id) {
      return showError('The notebook changed in another tab. Try again.');
    }
    activateNotebook(id);
    location.reload();
  } catch {
    showError('Could not open the notebook. Check your connection and try again.');
  } finally {
    openButton.disabled = false;
    openButton.querySelector('span').textContent = 'Open Inkstone';
  }
});
