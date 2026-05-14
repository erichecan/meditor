// ===== Popup Logic =====

document.addEventListener('DOMContentLoaded', async () => {
  // --- Clipboard detection ---
  try {
    const text = await navigator.clipboard.readText();
    if (text && isMarkdown(text)) {
      showClipboardBanner(text);
    }
  } catch (e) {
    // Clipboard permission denied — that's okay
    console.log('Clipboard access denied:', e.message);
  }

  // --- Recent documents ---
  loadRecentDocs();

  // --- Button handlers ---
  document.getElementById('btn-paste-edit').addEventListener('click', async () => {
    try {
      const text = await navigator.clipboard.readText();
      await chrome.storage.local.set({
        pendingPaste: text,
        pendingAction: 'paste'
      });
      openEditor();
    } catch (e) {
      console.error('Failed to read clipboard:', e);
    }
  });

  document.getElementById('btn-new-doc').addEventListener('click', () => {
    chrome.storage.local.set({ pendingAction: 'new' });
    openEditor();
  });

  document.getElementById('btn-open-file').addEventListener('click', () => {
    document.getElementById('file-input').click();
  });

  document.getElementById('file-input').addEventListener('change', async (e) => {
    const file = e.target.files[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = async (ev) => {
      const content = ev.target.result;
      const title = file.name.replace(/\.(md|markdown|txt)$/i, '');
      await chrome.storage.local.set({
        pendingPaste: content,
        pendingTitle: title,
        pendingAction: 'open-file'
      });
      openEditor();
    };
    reader.readAsText(file, 'UTF-8');
  });

  document.getElementById('btn-open-editor').addEventListener('click', () => {
    openEditor();
  });
});

/**
 * Detect if text looks like Markdown
 */
function isMarkdown(text) {
  if (!text || text.length < 10) return false;
  const mdPatterns = [
    /^#{1,6}\s/m,           // Headings
    /\*\*.+?\*\*/,           // Bold
    /```[\s\S]*?```/,        // Code blocks
    /^\s*[-*+]\s/m,          // List items
    /^\s*\d+\.\s/m,          // Ordered list
    /\[.+?\]\(.+?\)/,        // Links
    /^\s*>\s/m,              // Blockquotes
    /\|.+\|.+\|/,            // Tables
  ];
  let matches = 0;
  for (const p of mdPatterns) {
    if (p.test(text)) matches++;
  }
  return matches >= 2;
}

/**
 * Show the clipboard banner with preview
 */
function showClipboardBanner(text) {
  const banner = document.getElementById('clipboard-banner');
  const preview = document.getElementById('clipboard-preview');
  const noClipboard = document.getElementById('no-clipboard');

  // Extract first meaningful line as preview
  const lines = text.split('\n').filter(l => l.trim());
  const firstLine = lines[0] || '';
  preview.textContent = firstLine.substring(0, 60) + (firstLine.length > 60 ? '…' : '');

  banner.classList.remove('hidden');
  noClipboard.classList.add('hidden');
}

/**
 * Load recent documents from storage
 */
async function loadRecentDocs() {
  const result = await chrome.storage.local.get('documents');
  const docs = result.documents || [];
  const list = document.getElementById('recent-list');

  if (docs.length === 0) {
    list.innerHTML = '<p class="empty-hint">暂无文档</p>';
    return;
  }

  // Show most recent 5
  const recent = docs
    .sort((a, b) => b.updatedAt - a.updatedAt)
    .slice(0, 5);

  list.innerHTML = recent.map(doc => `
    <div class="recent-item" data-id="${doc.id}">
      <span class="recent-item-icon">📄</span>
      <div class="recent-item-info">
        <div class="recent-item-title">${escapeHtml(doc.title || '未命名文档')}</div>
        <div class="recent-item-time">${timeAgo(doc.updatedAt)}</div>
      </div>
      <button class="recent-delete-btn" data-id="${doc.id}" title="删除">×</button>
    </div>
  `).join('');

  // Click to open
  list.querySelectorAll('.recent-item').forEach(item => {
    item.addEventListener('click', (e) => {
      if (e.target.closest('.recent-delete-btn')) return;
      const id = item.dataset.id;
      chrome.storage.local.set({ pendingAction: 'open', pendingDocId: id });
      openEditor();
    });
  });

  // Click delete
  list.querySelectorAll('.recent-delete-btn').forEach(btn => {
    btn.addEventListener('click', async (e) => {
      e.stopPropagation();
      e.preventDefault();
      const id = btn.dataset.id;
      // Remove from DOM immediately for instant feedback
      const item = btn.closest('.recent-item');
      if (item) item.remove();
      if (list.querySelectorAll('.recent-item').length === 0) {
        list.innerHTML = '<p class="empty-hint">暂无文档</p>';
      }
      // Update storage
      const result = await chrome.storage.local.get('documents');
      const docs = (result.documents || []).filter(d => d.id !== id);
      await chrome.storage.local.set({ documents: docs });
    });
  });
}

/**
 * Open the editor in the side panel
 */
function openEditor() {
  chrome.tabs.query({ active: true, currentWindow: true }, (tabs) => {
    if (tabs[0]) {
      chrome.sidePanel.open({ windowId: tabs[0].windowId });
    }
    window.close();
  });
}

/**
 * Format timestamp as relative time
 */
function timeAgo(ts) {
  const diff = Date.now() - ts;
  const mins = Math.floor(diff / 60000);
  if (mins < 1) return '刚刚';
  if (mins < 60) return `${mins} 分钟前`;
  const hours = Math.floor(mins / 60);
  if (hours < 24) return `${hours} 小时前`;
  const days = Math.floor(hours / 24);
  if (days < 30) return `${days} 天前`;
  return new Date(ts).toLocaleDateString('zh-CN');
}

/**
 * Escape HTML entities
 */
function escapeHtml(str) {
  const div = document.createElement('div');
  div.textContent = str;
  return div.innerHTML;
}
