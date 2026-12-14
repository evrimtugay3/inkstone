const form = document.querySelector('form');
const key = document.querySelector('#key');
const reveal = document.querySelector('#reveal');
const message = document.querySelector('#message');
const openButton = document.querySelector('#open');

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

form.addEventListener('submit', async event => {
  event.preventDefault();
  if (openButton.disabled) return;
  if (!key.value.trim()) return showError('Enter your access key.');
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
    const session = await fetch('/api/session');
    if (!(await session.json()).authenticated) {
      return showError('Allow cookies for this site and try again.');
    }
    key.value = '';
    location.reload();
  } catch {
    showError('Could not open the notebook. Check your connection and try again.');
  } finally {
    openButton.disabled = false;
    openButton.querySelector('span').textContent = 'Open notebook';
  }
});
