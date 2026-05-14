// Must load before Vditor to suppress its internal unhandled rejections
window.addEventListener('unhandledrejection', (e) => {
  if (e.reason instanceof Event || e.reason instanceof DOMException) {
    e.preventDefault();
  }
});

window.addEventListener('error', (e) => {
  if (e.message && e.message.includes('currentMode')) {
    e.preventDefault();
  }
});
