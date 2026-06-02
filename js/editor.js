// ===== Editor — Main Orchestrator =====

(function () {
  'use strict';

  // --- State ---
  let vditor = null;
  let aiCleaner = null;
  let storage = null;
  let isDark = false;
  let sidebarOpen = false;
  let lastScanResults = null;
  let statusObserver = null;
  let currentFileHandle = null; // FileSystemFileHandle for local file save-back

  // --- Init ---
  document.addEventListener('DOMContentLoaded', () => {
    aiCleaner = new AICleaner();
    storage = new DocStorage();

    I18n.applyToDOM();
    initTheme();
    initVditor();
    initTopbar();
    initSidebar();
    initResizeHandle();
    initResponsive();
    initExport();
    initStatusBar();
    initDropZone();
    initSelectionCopy();
    handlePendingAction();
  });

  // ===================================================
  // Vditor Editor Init
  // ===================================================
  function initVditor() {
    const cdnRoot = getExtensionURL('lib/vditor');
    const cdnBase = cdnRoot + '/dist';

    vditor = new Vditor('vditor', {
      height: window.innerHeight - 52 - 28,
      mode: 'ir',
      lang: I18n.t('vditorLang'),
      icon: 'ant',
      cdn: cdnRoot,
      toolbar: [
        'emoji', 'headings', 'bold', 'italic', 'strike',
        'line', 'quote', 'list', 'ordered-list', 'check',
        'code', 'inline-code', 'table', 'link',
        'upload',
        '|',
        'undo', 'redo',
        '|',
        'edit-mode',
        'outline',
        'fullscreen',
        {
          name: 'ai-scan',
          tip: I18n.t('aiScanTip'),
          icon: '<svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2"><circle cx="11" cy="11" r="8"/><path d="m21 21-4.35-4.35"/></svg>',
          click: () => toggleSidebar()
        }
      ],
      toolbarConfig: {
        pin: true
      },
      cache: {
        enable: false
      },
      preview: {
        theme: {
          current: isDark ? 'dark' : 'light',
          path: cdnBase + '/css/content-theme'
        },
        hljs: {
          lineNumber: true,
          style: isDark ? 'github-dark' : 'github'
        }
      },
      counter: {
        enable: true,
        type: 'text'
      },
      placeholder: I18n.t('placeholder'),
      input: (value) => {
        onContentChange(value);
      },
      after: () => {
        updateWordCount();
        console.log('MarkdownPro Studio: Editor ready');
      }
    });
  }

  // ===================================================
  // Language Switch
  // ===================================================
  function switchLang() {
    const content = vditor ? vditor.getValue() : '';
    const newLang = I18n.getLang() === 'zh' ? 'en' : 'zh';
    I18n.setLang(newLang);

    if (statusObserver) {
      statusObserver.disconnect();
      statusObserver = null;
    }
    if (vditor) {
      vditor.destroy();
      vditor = null;
    }

    setTimeout(() => {
      initVditor();
      initStatusBar();
      document.getElementById('status-mode').textContent = I18n.t('modeIR');
      if (content) {
        waitForVditor(() => {
          vditor.setValue(content);
          updateWordCount();
        });
      }
    }, 120);
  }

  // ===================================================
  // Content Change Handler
  // ===================================================
  let scanDebounce = null;

  function extractTitleFromContent(content) {
    if (!content) return null;
    const lines = content.split('\n');
    for (const line of lines) {
      const m = line.match(/^#{1,6}\s+(.+)/);
      if (m) return m[1].trim().substring(0, 60);
    }
    for (const line of lines) {
      const t = line.trim();
      if (t && !t.startsWith('```') && !t.startsWith('---')) {
        return t.substring(0, 60);
      }
    }
    return null;
  }

  function onContentChange(value) {
    updateWordCount();

    // Auto-name: only update if title is still the default placeholder
    const titleInput = document.getElementById('doc-title');
    const defaultTitle = I18n.t('defaultDocTitle');
    if (titleInput && titleInput.value === defaultTitle) {
      const extracted = extractTitleFromContent(value);
      if (extracted) {
        titleInput.value = extracted;
      }
    }

    clearTimeout(scanDebounce);
    scanDebounce = setTimeout(() => {
      runAIScan();
    }, 800);

    showSaveIndicator('saving');
    clearTimeout(window._saveTimeout);
    window._saveTimeout = setTimeout(() => {
      saveCurrentDoc();
      showSaveIndicator('saved');
    }, 2000);
  }

  // ===================================================
  // AI Scanner
  // ===================================================
  function runAIScan() {
    if (!vditor) return;
    const text = vditor.getValue();
    lastScanResults = aiCleaner.scan(text);
    updateAIBadge(lastScanResults.total);
    if (sidebarOpen) {
      renderSidebarResults(lastScanResults);
    }
  }

  function updateAIBadge(count) {
    const badge = document.getElementById('ai-count');
    const btn = document.getElementById('btn-ai-toggle');
    badge.textContent = count;
    if (count > 0) {
      btn.classList.add('has-issues');
    } else {
      btn.classList.remove('has-issues');
    }
  }

  function renderSidebarResults(results) {
    const container = document.getElementById('sidebar-results');
    const countEl = document.getElementById('sidebar-count');
    countEl.textContent = results.total;

    if (results.total === 0) {
      container.innerHTML = `
        <div style="text-align:center; padding:40px 20px; color:var(--text-hint);">
          <div style="font-size:32px; margin-bottom:8px;">✨</div>
          <div>${I18n.t('noIssues')}</div>
          <div style="font-size:11px; margin-top:4px;">${I18n.t('noIssuesHint')}</div>
        </div>`;
      return;
    }

    let html = '';

    const groups = [
      { key: 'high', label: I18n.t('highRisk'), items: results.high },
      { key: 'medium', label: I18n.t('mediumRisk'), items: results.medium },
      { key: 'low', label: I18n.t('lowRisk'), items: results.low }
    ];

    for (const group of groups) {
      if (group.items.length === 0) continue;

      const unique = [];
      const seen = new Set();
      for (const item of group.items) {
        const key = item.phrase.toLowerCase();
        if (!seen.has(key)) {
          seen.add(key);
          const count = group.items.filter(i => i.phrase.toLowerCase() === key).length;
          unique.push({ ...item, count });
        }
      }

      html += `<div class="result-group">
        <div class="result-group-header">
          <span>${group.label}</span>
          <span style="color:var(--text-hint);font-size:10px;">(${group.items.length})</span>
        </div>`;

      for (const item of unique) {
        const countBadge = item.count > 1 ? `<span style="font-size:10px;color:var(--text-hint);">×${item.count}</span>` : '';
        const suggestionTag = item.suggestion
          ? `<span style="font-size:10px;color:var(--accent);margin-left:4px;">→ ${item.suggestion}</span>`
          : '';

        html += `<div class="result-item" data-phrase="${escapeAttr(item.phrase)}" data-suggestion="${escapeAttr(item.suggestion || '')}">
          <div>
            <span class="severity-dot severity-${item.severity}"></span>
            <span class="result-phrase">"${escapeHtml(item.phrase)}"</span>
            ${countBadge}
            ${suggestionTag}
          </div>
          <div class="result-actions">
            <button class="result-action-btn" data-action="remove" title="${I18n.t('removeTitle')}">✕</button>
          </div>
        </div>`;
      }

      html += '</div>';
    }

    container.innerHTML = html;

    container.querySelectorAll('.result-action-btn[data-action="remove"]').forEach(btn => {
      btn.addEventListener('click', (e) => {
        e.stopPropagation();
        const item = btn.closest('.result-item');
        const phrase = item.dataset.phrase;
        const suggestion = item.dataset.suggestion;
        removePhrase(phrase, suggestion);
      });
    });
  }

  function removePhrase(phrase, suggestion) {
    if (!vditor) return;
    let text = vditor.getValue();
    const escaped = phrase.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    const regex = new RegExp(escaped, 'gi');
    text = text.replace(regex, suggestion || '');
    text = text.replace(/  +/g, ' ').replace(/\n{3,}/g, '\n\n');
    vditor.setValue(text);
    showToast(I18n.t('toastClearedPhrase', { phrase }), 'success');
    runAIScan();
  }

  function cleanAll() {
    if (!vditor) return;
    const text = vditor.getValue();
    const cleaned = aiCleaner.clean(text, {
      removeHigh: true,
      removeMedium: true,
      removeLow: false
    });
    vditor.setValue(cleaned);
    const n = (lastScanResults?.high.length || 0) + (lastScanResults?.medium.length || 0);
    showToast(I18n.t('toastClearedAll', { n }), 'success');
    runAIScan();
  }

  // ===================================================
  // Theme
  // ===================================================
  function initTheme() {
    const stored = localStorage.getItem('mdpro-theme');
    if (stored === 'dark') {
      isDark = true;
      document.body.classList.add('dark');
    }
  }

  function toggleTheme() {
    isDark = !isDark;
    document.body.classList.toggle('dark', isDark);
    localStorage.setItem('mdpro-theme', isDark ? 'dark' : 'light');

    if (vditor) {
      vditor.setTheme(
        isDark ? 'dark' : 'classic',
        isDark ? 'dark' : 'light',
        isDark ? 'github-dark' : 'github'
      );
    }
  }

  // ===================================================
  // Topbar Controls
  // ===================================================
  function initTopbar() {
    document.getElementById('btn-theme').addEventListener('click', toggleTheme);
    document.getElementById('btn-ai-toggle').addEventListener('click', toggleSidebar);
    document.getElementById('btn-lang').addEventListener('click', switchLang);
    initRecentDocs();

    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape') {
        const vditorEl = document.getElementById('vditor');
        if (vditorEl && vditorEl.classList.contains('vditor--fullscreen')) {
          const btn = vditorEl.querySelector('[data-type="fullscreen"]');
          if (btn) btn.click();
        }
      }
      if ((e.ctrlKey || e.metaKey) && e.key === 's') {
        e.preventDefault();
        saveToLocalFile();
      }
    });

    document.getElementById('btn-save').addEventListener('click', saveToLocalFile);

    document.getElementById('btn-copy-rich').addEventListener('click', copyAsRichText);

    document.getElementById('btn-preview-toggle').addEventListener('click', togglePreviewMode);

    const titleInput = document.getElementById('doc-title');
    titleInput.addEventListener('change', () => {
      saveCurrentDoc();
    });
    titleInput.addEventListener('keydown', (e) => {
      if (e.key === 'Enter') {
        e.preventDefault();
        titleInput.blur();
      }
    });
  }

  // ===================================================
  // Recent Documents Dropdown
  // ===================================================
  function initRecentDocs() {
    const btn = document.getElementById('btn-recent-docs');
    const dropdown = document.getElementById('recent-docs-dropdown');

    btn.addEventListener('click', async (e) => {
      e.stopPropagation();
      const isOpen = dropdown.classList.contains('open');
      if (isOpen) {
        dropdown.classList.remove('open');
        return;
      }
      await renderRecentDocs();
      dropdown.classList.add('open');
    });

    document.getElementById('btn-new-doc').addEventListener('click', (e) => {
      e.stopPropagation();
      dropdown.classList.remove('open');
      newDoc();
    });

    document.getElementById('btn-open-local-file').addEventListener('click', (e) => {
      e.stopPropagation();
      dropdown.classList.remove('open');
      document.getElementById('local-file-input').click();
    });

    document.getElementById('local-file-input').addEventListener('change', async (e) => {
      const file = e.target.files[0];
      if (!file) return;
      const reader = new FileReader();
      reader.onload = async (ev) => {
        const content = ev.target.result;
        const title = file.name.replace(/\.(md|markdown|txt)$/i, '');
        await saveCurrentDoc();
        storage.currentDocId = null;
        waitForVditor(() => {
          vditor.setValue(content);
          document.getElementById('doc-title').value = title;
          showToast(`已打开: ${title}`, 'success');
          setTimeout(runAIScan, 500);
        });
      };
      reader.readAsText(file, 'UTF-8');
      e.target.value = '';
    });

    document.addEventListener('click', (e) => {
      if (!document.getElementById('recent-docs-wrap').contains(e.target)) {
        dropdown.classList.remove('open');
      }
    });
  }

  async function renderRecentDocs() {
    const list = document.getElementById('recent-docs-list');
    let docs = [];
    try {
      docs = await storage.list();
    } catch (_) { /* not in extension context */ }

    if (docs.length === 0) {
      list.innerHTML = `<div class="recent-empty">${I18n.t('noRecentDocs')}</div>`;
      return;
    }

    list.innerHTML = docs.slice(0, 12).map(doc => {
      const isActive = doc.id === storage.currentDocId;
      return `<div class="recent-item${isActive ? ' active' : ''}" data-id="${escapeAttr(doc.id)}">
        <span class="recent-item-title">${escapeHtml(doc.title || I18n.t('defaultDocTitle'))}</span>
        <span class="recent-item-time">${relativeTime(doc.updatedAt)}</span>
        <button class="recent-item-del" data-id="${escapeAttr(doc.id)}" title="删除">×</button>
      </div>`;
    }).join('');

    list.querySelectorAll('.recent-item').forEach(item => {
      item.addEventListener('click', async (e) => {
        if (e.target.closest('.recent-item-del')) return;
        e.stopPropagation();
        document.getElementById('recent-docs-dropdown').classList.remove('open');
        await openDoc(item.dataset.id);
      });
    });

    list.querySelectorAll('.recent-item-del').forEach(btn => {
      btn.addEventListener('click', async (e) => {
        e.stopPropagation();
        e.preventDefault();
        const id = btn.dataset.id;
        // Remove from DOM immediately
        const item = btn.closest('.recent-item');
        if (item) item.remove();
        if (list.querySelectorAll('.recent-item').length === 0) {
          list.innerHTML = `<div class="recent-empty">${I18n.t('noRecentDocs')}</div>`;
        }
        if (id === storage.currentDocId) {
          storage.currentDocId = null;
        }
        await storage.remove(id);
      });
    });
  }

  async function openDoc(docId) {
    await saveCurrentDoc();
    let doc;
    try {
      doc = await storage.load(docId);
    } catch (_) { return; }
    if (!doc) return;
    storage.currentDocId = doc.id;
    waitForVditor(() => {
      vditor.setValue(doc.content || '');
      document.getElementById('doc-title').value = doc.title || I18n.t('defaultDocTitle');
      showToast(I18n.t('toastOpened', { title: doc.title }), 'info');
      setTimeout(runAIScan, 500);
    });
  }

  function newDoc() {
    saveCurrentDoc();
    storage.currentDocId = null;
    waitForVditor(() => {
      vditor.setValue('');
      document.getElementById('doc-title').value = I18n.t('defaultDocTitle');
      updateWordCount();
      runAIScan();
    });
  }

  function relativeTime(ts) {
    const diff = Date.now() - ts;
    const min = Math.floor(diff / 60000);
    const hr = Math.floor(diff / 3600000);
    const day = Math.floor(diff / 86400000);
    const isZh = I18n.getLang() === 'zh';
    if (min < 1) return isZh ? '刚刚' : 'just now';
    if (min < 60) return isZh ? `${min} 分钟前` : `${min}m ago`;
    if (hr < 24) return isZh ? `${hr} 小时前` : `${hr}h ago`;
    if (day < 7) return isZh ? `${day} 天前` : `${day}d ago`;
    return new Date(ts).toLocaleDateString();
  }

  // ===================================================
  // Sidebar
  // ===================================================
  function initSidebar() {
    document.getElementById('btn-sidebar-close').addEventListener('click', toggleSidebar);
    document.getElementById('btn-clean-all').addEventListener('click', cleanAll);
    document.getElementById('btn-rescan').addEventListener('click', () => {
      runAIScan();
      showToast(I18n.t('toastRescanned'), 'info');
    });
  }

  function toggleSidebar() {
    sidebarOpen = !sidebarOpen;
    document.getElementById('ai-sidebar').classList.toggle('open', sidebarOpen);
    document.getElementById('resize-handle').classList.toggle('visible', sidebarOpen);
    if (sidebarOpen) {
      runAIScan();
    }
  }

  // ===================================================
  // Resize Handle
  // ===================================================
  function initResizeHandle() {
    const handle = document.getElementById('resize-handle');
    const sidebar = document.getElementById('ai-sidebar');
    let dragging = false;
    let startX = 0;
    let startWidth = 0;

    handle.addEventListener('mousedown', (e) => {
      dragging = true;
      startX = e.clientX;
      startWidth = parseInt(getComputedStyle(sidebar).width, 10);
      handle.classList.add('dragging');
      document.body.style.cursor = 'col-resize';
      document.body.style.userSelect = 'none';
      e.preventDefault();
    });

    document.addEventListener('mousemove', (e) => {
      if (!dragging) return;
      const delta = startX - e.clientX;
      const newWidth = Math.max(200, Math.min(600, startWidth + delta));
      sidebar.style.width = newWidth + 'px';
    });

    document.addEventListener('mouseup', () => {
      if (!dragging) return;
      dragging = false;
      handle.classList.remove('dragging');
      document.body.style.cursor = '';
      document.body.style.userSelect = '';
    });
  }

  // ===================================================
  // Responsive
  // ===================================================
  function initResponsive() {
    let resizeTimer;
    window.addEventListener('resize', () => {
      clearTimeout(resizeTimer);
      resizeTimer = setTimeout(() => {
        if (vditor) {
          const h = window.innerHeight - 52 - 28;
          const el = document.getElementById('vditor');
          if (el) el.style.height = h + 'px';
        }
      }, 100);
    });
  }

  // ===================================================
  // Export
  // ===================================================
  function initExport() {
    const btn = document.getElementById('btn-export');
    const menu = document.getElementById('export-menu');

    btn.addEventListener('click', (e) => {
      e.stopPropagation();
      menu.classList.toggle('open');
    });

    document.addEventListener('click', () => {
      menu.classList.remove('open');
    });

    menu.querySelectorAll('.dropdown-item').forEach(item => {
      item.addEventListener('click', (e) => {
        e.stopPropagation();
        const action = item.dataset.action;
        const title = document.getElementById('doc-title').value || I18n.t('defaultDocTitle');

        switch (action) {
          case 'pdf':
            DocExporter.exportPDF(vditor.getHTML(), title);
            showToast(I18n.t('toastPDF'), 'info');
            break;
          case 'html':
            DocExporter.exportHTML(vditor.getHTML(), title);
            showToast(I18n.t('toastHTML'), 'success');
            break;
          case 'md':
            DocExporter.exportMarkdown(vditor.getValue(), title);
            showToast(I18n.t('toastMarkdown'), 'success');
            break;
        }

        menu.classList.remove('open');
      });
    });
  }

  // ===================================================
  // Status Bar
  // ===================================================
  function initStatusBar() {
    if (statusObserver) {
      statusObserver.disconnect();
    }
    statusObserver = new MutationObserver(() => {
      const el = document.querySelector('.vditor-content');
      if (!el) return;
      if (el.querySelector('.vditor-ir')) {
        document.getElementById('status-mode').textContent = I18n.t('modeIR');
      } else if (el.querySelector('.vditor-wysiwyg')) {
        document.getElementById('status-mode').textContent = I18n.t('modeWYSIWYG');
      } else if (el.querySelector('.vditor-sv')) {
        document.getElementById('status-mode').textContent = I18n.t('modeSV');
      }
    });
    statusObserver.observe(document.getElementById('vditor'), {
      childList: true, subtree: true, attributes: true
    });
  }

  // ===================================================
  // Drag & Drop local .md / .txt files
  // ===================================================
  function initDropZone() {
    const container = document.getElementById('editor-container');

    // Detect an external-file drag the same way Vditor does internally — checking
    // dataTransfer.types is reliable during dragover, whereas reading items[].kind
    // is not guaranteed for OS file drags before the drop fires.
    const isFileDrag = (e) =>
      !!(e.dataTransfer && Array.from(e.dataTransfer.types || []).includes('Files'));

    // Listen on window in the capture phase: we intercept the whole panel (not just
    // the editor box) and run before Vditor's own drop handler so it can't grab the
    // file as an image upload.
    window.addEventListener('dragenter', (e) => {
      if (!isFileDrag(e)) return;
      e.preventDefault();
      e.stopPropagation();
      container.classList.add('drag-over');
    }, true);

    window.addEventListener('dragover', (e) => {
      if (!isFileDrag(e)) return;
      e.preventDefault(); // required, otherwise the browser opens the file instead of firing drop
      e.stopPropagation();
      e.dataTransfer.dropEffect = 'copy';
      container.classList.add('drag-over');
    }, true);

    window.addEventListener('dragleave', (e) => {
      // relatedTarget is null only when the pointer leaves the window entirely
      if (e.relatedTarget === null) container.classList.remove('drag-over');
    }, true);

    window.addEventListener('drop', async (e) => {
      if (!isFileDrag(e)) return;
      e.preventDefault();
      e.stopPropagation();
      container.classList.remove('drag-over');

      const file = (Array.from(e.dataTransfer.files || []))
        .find(f => /\.(md|markdown|txt)$/i.test(f.name));
      if (!file) {
        showToast('仅支持 .md / .markdown / .txt 文件', 'error');
        return;
      }

      // Try to get a writable FileSystemFileHandle for save-back capability
      let handle = null;
      const item = Array.from(e.dataTransfer.items || []).find(i => i.kind === 'file');
      if (item && item.getAsFileSystemHandle) {
        try { handle = await item.getAsFileSystemHandle(); } catch (_) {}
      }

      const reader = new FileReader();
      reader.onload = (ev) => {
        const content = ev.target.result;
        if (content == null) return;
        waitForVditor(() => {
          vditor.setValue(content);
          const title = file.name.replace(/\.(md|markdown|txt)$/i, '');
          document.getElementById('doc-title').value = title;
          currentFileHandle = handle;
          updateLocalFileBadge();
          showToast(`已打开: ${file.name}`, 'success');
          setTimeout(runAIScan, 500);
        });
      };
      reader.onerror = () => showToast('文件读取失败', 'error');
      reader.readAsText(file, 'UTF-8');
    }, true);
  }

  function updateWordCount() {
    if (!vditor) return;
    const text = vditor.getValue() || '';
    const cjk = (text.match(/[一-鿿㐀-䶿]/g) || []).length;
    const words = (text.match(/[a-zA-Z]+/g) || []).length;
    const total = cjk + words;
    document.getElementById('status-words').textContent = `${total} ${I18n.t('wordUnit')}`;
  }

  // ===================================================
  // Storage
  // ===================================================
  async function saveCurrentDoc() {
    if (!vditor || !storage) return;
    const content = vditor.getValue();
    if (!content || content.trim().length === 0) return;

    if (!storage.currentDocId) {
      storage.currentDocId = storage.generateId();
    }

    await storage.save({
      id: storage.currentDocId,
      title: document.getElementById('doc-title').value || I18n.t('defaultDocTitle'),
      content: content
    });
  }

  async function saveToLocalFile() {
    if (!vditor) return;
    const content = vditor.getValue() || '';
    const title = document.getElementById('doc-title').value || 'document';

    try {
      // If we have a handle from drag-drop, verify write permission and save back
      if (currentFileHandle) {
        let perm = await currentFileHandle.queryPermission({ mode: 'readwrite' });
        if (perm !== 'granted') {
          perm = await currentFileHandle.requestPermission({ mode: 'readwrite' });
        }
        if (perm === 'granted') {
          const writable = await currentFileHandle.createWritable();
          await writable.write(content);
          await writable.close();
          showToast(I18n.t('toastSavedLocal'), 'success');
          showSaveIndicator('saved');
          return;
        }
      }

      // No handle or permission denied → show Save As picker
      const handle = await window.showSaveFilePicker({
        suggestedName: title + '.md',
        types: [{ description: 'Markdown', accept: { 'text/markdown': ['.md', '.markdown'] } }]
      });
      const writable = await handle.createWritable();
      await writable.write(content);
      await writable.close();
      currentFileHandle = handle;
      updateLocalFileBadge();
      showToast(I18n.t('toastSavedLocal'), 'success');
      showSaveIndicator('saved');
    } catch (err) {
      if (err.name !== 'AbortError') {
        showToast(I18n.t('toastSaveError'), 'error');
      }
    }
  }

  function updateLocalFileBadge() {
    const badge = document.getElementById('local-file-badge');
    if (!badge) return;
    if (currentFileHandle) {
      badge.textContent = currentFileHandle.name;
      badge.style.display = 'inline-flex';
    } else {
      badge.style.display = 'none';
    }
  }

  // ===================================================
  // Preview Mode Toggle
  // ===================================================
  let previewModeActive = false;

  function togglePreviewMode() {
    if (!vditor) return;
    previewModeActive = !previewModeActive;

    const editorContainer = document.getElementById('editor-container');
    const resizeHandle = document.getElementById('resize-handle');
    const previewPanel = document.getElementById('rich-preview-panel');
    const previewContent = document.getElementById('rich-preview-content');
    const toggleBtn = document.getElementById('btn-preview-toggle');

    if (previewModeActive) {
      // Render HTML into preview panel — sanitize first to satisfy MV3 CSP
      const raw = vditor.getHTML();
      previewContent.innerHTML = sanitizeHTML(raw) || '<p style="color:var(--text-hint)">（没有内容）</p>';

      editorContainer.style.display = 'none';
      resizeHandle.style.display = 'none';
      previewPanel.style.display = 'block';

      toggleBtn.classList.add('active');
    } else {
      previewPanel.style.display = 'none';
      editorContainer.style.display = '';
      resizeHandle.style.display = '';

      toggleBtn.classList.remove('active');
    }
  }

  async function copyAsRichText() {
    if (!vditor) return;
    const html = vditor.getHTML();
    if (!html || !html.trim()) {
      showToast('没有内容可复制', 'info');
      return;
    }

    // Wrap with minimal styles so bold/italic/code look right when pasted
    const styledHtml = `<div style="font-family:sans-serif;line-height:1.6">${html}</div>`;

    // Plain text fallback: strip all HTML tags
    const tempDiv = document.createElement('div');
    tempDiv.innerHTML = html;
    const plainText = tempDiv.innerText;

    try {
      await navigator.clipboard.write([
        new ClipboardItem({
          'text/html': new Blob([styledHtml], { type: 'text/html' }),
          'text/plain': new Blob([plainText], { type: 'text/plain' }),
        })
      ]);
      showToast('已复制富文本，可直接粘贴到邮件/Word/飞书', 'success');
    } catch (e) {
      // Fallback: copy plain text only
      try {
        await navigator.clipboard.writeText(plainText);
        showToast('已复制纯文本（无 Markdown 符号）', 'success');
      } catch (e2) {
        showToast('复制失败，请检查剪贴板权限', 'error');
      }
    }
  }

  function showSaveIndicator(state) {
    const el = document.getElementById('save-indicator');
    if (state === 'saving') {
      el.textContent = I18n.t('saving');
      el.classList.add('saving');
    } else {
      el.textContent = I18n.t('saved');
      el.classList.remove('saving');
    }
  }

  // ===================================================
  // Pending Action (from popup)
  // ===================================================
  async function handlePendingAction() {
    try {
      const result = await chrome.storage.local.get(['pendingAction', 'pendingPaste', 'pendingDocId', 'pendingTitle']);
      const { pendingAction, pendingPaste, pendingDocId, pendingTitle } = result;

      await chrome.storage.local.remove(['pendingAction', 'pendingPaste', 'pendingDocId', 'pendingTitle']);

      if (pendingAction === 'new') {
        // blank editor
      } else if (pendingAction === 'paste' && pendingPaste) {
        waitForVditor(() => {
          vditor.setValue(pendingPaste);
          showToast(I18n.t('toastPasted'), 'success');
          setTimeout(runAIScan, 500);
        });
      } else if (pendingAction === 'open-file' && pendingPaste) {
        waitForVditor(() => {
          storage.currentDocId = null;
          vditor.setValue(pendingPaste);
          const titleInput = document.getElementById('doc-title');
          if (pendingTitle) titleInput.value = pendingTitle;
          showToast(`已打开: ${pendingTitle || '文件'}`, 'success');
          setTimeout(runAIScan, 500);
        });
      } else if (pendingAction === 'open' && pendingDocId) {
        await openDoc(pendingDocId);
      }
    } catch (e) {
      console.log('No pending action or not in extension context');
    }
  }

  function waitForVditor(callback, maxRetries = 50) {
    let retries = 0;
    const check = () => {
      if (vditor && typeof vditor.getValue === 'function') {
        setTimeout(callback, 300);
      } else if (retries < maxRetries) {
        retries++;
        setTimeout(check, 100);
      }
    };
    check();
  }

  // ===================================================
  // Toast Notifications
  // ===================================================
  function showToast(message, type = 'info') {
    const container = document.getElementById('toast-container');
    const toast = document.createElement('div');
    toast.className = `toast ${type}`;

    const icons = { success: '✅', error: '❌', info: 'ℹ️' };
    toast.innerHTML = `<span>${icons[type] || 'ℹ️'}</span><span>${message}</span>`;

    container.appendChild(toast);

    setTimeout(() => {
      toast.style.animation = 'toastOut 0.3s ease forwards';
      setTimeout(() => toast.remove(), 300);
    }, 3000);
  }

  // ===================================================
  // Selection Copy Button (editor + preview)
  // ===================================================
  const COPY_ICON = `<svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><rect x="9" y="9" width="13" height="13" rx="2"/><path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"/></svg>`;
  const CHECK_ICON = `<svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><polyline points="20 6 9 17 4 12"/></svg>`;

  function initSelectionCopy() {
    const btn = document.createElement('button');
    btn.id = 'selection-copy-btn';
    btn.innerHTML = `${COPY_ICON} 复制`;
    btn.style.display = 'none';
    document.body.appendChild(btn);

    let hideTimer = null;

    function resetBtn() {
      btn.innerHTML = `${COPY_ICON} 复制`;
      btn.classList.remove('copied');
    }

    // Click: copy selected text, show inline success on button
    btn.addEventListener('mousedown', (e) => {
      e.preventDefault(); // keep the selection alive
      const sel = window.getSelection();
      const text = sel ? sel.toString().trim() : '';
      if (!text) return;

      navigator.clipboard.writeText(text).then(() => {
        // Show success state inline on the button itself
        btn.innerHTML = `${CHECK_ICON} 已复制`;
        btn.classList.add('copied');
        clearTimeout(hideTimer);
        hideTimer = setTimeout(() => {
          btn.style.display = 'none';
          resetBtn();
          if (sel) sel.removeAllRanges();
        }, 1200);
      }).catch(() => {
        btn.innerHTML = `${COPY_ICON} 失败`;
        clearTimeout(hideTimer);
        hideTimer = setTimeout(() => {
          btn.style.display = 'none';
          resetBtn();
        }, 1200);
      });
    });

    // Show button when text is selected in editor OR preview panel
    document.addEventListener('mouseup', () => {
      setTimeout(() => {
        // Skip if button is in "copied" state
        if (btn.classList.contains('copied')) return;

        const sel = window.getSelection();
        if (!sel || sel.isCollapsed || !sel.toString().trim()) {
          btn.style.display = 'none';
          return;
        }

        const anchor = sel.anchorNode;
        const previewContent = document.getElementById('rich-preview-content');
        const editorContainer = document.getElementById('editor-container');

        const inPreview = previewContent && previewContent.contains(anchor);
        const inEditor  = editorContainer && editorContainer.contains(anchor);

        if (!inPreview && !inEditor) {
          btn.style.display = 'none';
          return;
        }

        // Position above the selection end, flip below if no room
        const range = sel.getRangeAt(0);
        const rect = range.getBoundingClientRect();
        const btnW = 72;
        const btnH = 28;
        const gap = 6;

        let left = Math.round(rect.right - btnW);
        let top  = Math.round(rect.top - btnH - gap);

        if (left < 4) left = 4;
        if (left + btnW > window.innerWidth - 4) left = window.innerWidth - btnW - 4;
        if (top < 4) top = Math.round(rect.bottom + gap);

        btn.style.left = `${left}px`;
        btn.style.top  = `${top}px`;
        btn.style.display = 'flex';
      }, 20);
    });

    // Hide when clicking elsewhere
    document.addEventListener('mousedown', (e) => {
      if (e.target !== btn && !btn.contains(e.target)) {
        if (!btn.classList.contains('copied')) {
          btn.style.display = 'none';
        }
      }
    });

    // Hide on scroll (position stale)
    document.addEventListener('scroll', () => {
      if (!btn.classList.contains('copied')) btn.style.display = 'none';
    }, true);
  }

  // ===================================================
  // Utilities
  // ===================================================

  /**
   * Strip inline event handlers (on*) and javascript: hrefs from HTML.
   * Required by MV3 CSP — Chrome extensions forbid 'unsafe-inline' scripts.
   */
  function sanitizeHTML(html) {
    if (!html) return '';
    const doc = new DOMParser().parseFromString(html, 'text/html');
    doc.querySelectorAll('*').forEach(el => {
      // Remove every on* attribute
      Array.from(el.attributes).forEach(attr => {
        if (attr.name.startsWith('on')) el.removeAttribute(attr.name);
      });
      // Neutralise javascript: hrefs / srcs
      ['href', 'src', 'action'].forEach(attr => {
        const val = el.getAttribute(attr);
        if (val && /^\s*javascript:/i.test(val)) el.setAttribute(attr, '#');
      });
    });
    return doc.body.innerHTML;
  }

  function getExtensionURL(path) {
    if (typeof chrome !== 'undefined' && chrome.runtime && chrome.runtime.getURL) {
      return chrome.runtime.getURL(path);
    }
    return path;
  }

  function escapeHtml(str) {
    const div = document.createElement('div');
    div.textContent = str;
    return div.innerHTML;
  }

  function escapeAttr(str) {
    return str.replace(/"/g, '&quot;').replace(/'/g, '&#39;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
  }

})();
