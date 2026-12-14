// The v1 setting was written on every visit, including the default light mode.
try {
  if (localStorage.getItem('inkstone.theme') === 'light') {
    document.documentElement.dataset.theme = 'light'
    document.querySelector('meta[name=theme-color]').content = '#f9f9f5'
  }
} catch {
  // Keep the default when the browser does not allow persistent settings.
}
