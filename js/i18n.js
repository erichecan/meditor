// ===== MarkdownPro Studio — i18n =====
const I18n = (function () {
  'use strict';

  const STRINGS = {
    zh: {
      docTitlePlaceholder: '文档标题…',
      defaultDocTitle: '未命名文档',
      saved: '已保存',
      saving: '保存中…',
      exportBtn: '导出',
      aiBadgeTip: 'AI 痕迹扫描',
      langSwitchLabel: 'EN',
      exportPDF: '导出 PDF',
      exportHTML: '导出 HTML',
      exportMarkdown: '导出 Markdown',
      sidebarTitle: 'AI 痕迹扫描',
      issuesUnit: '处 AI 痕迹',
      cleanAll: '一键清除',
      rescan: '重新扫描',
      noIssues: '未检测到 AI 痕迹',
      noIssuesHint: '文档看起来很自然',
      highRisk: '🔴 高风险',
      mediumRisk: '🟡 中风险',
      lowRisk: '🟢 低风险',
      removeTitle: '删除',
      modeIR: '即时渲染模式',
      modeWYSIWYG: '所见即所得模式',
      modeSV: '分屏预览模式',
      wordUnit: '字',
      langLabel: '中文',
      placeholder: '在此处粘贴 Markdown 内容（Ctrl+V），右侧实时预览渲染结果。',
      aiScanTip: 'AI 痕迹扫描',
      vditorLang: 'zh_CN',
      toastPDF: '已在新标签页打开，请在打印对话框中选择「保存为 PDF」',
      toastHTML: 'HTML 已导出',
      toastMarkdown: 'Markdown 已导出',
      toastPasted: '已粘贴剪贴板内容',
      toastRescanned: '扫描完成',
      toastClearedAll: '已清除 {n} 处 AI 痕迹',
      toastClearedPhrase: '已清除: "{phrase}"',
      toastOpened: '已打开: {title}',
      newDoc: '新建文档',
      recentDocsTip: '最近文档',
      noRecentDocs: '暂无最近文档',
      saveBtn: '保存',
      saveBtnTip: '保存到本地文件 (Ctrl+S)',
      toastSavedLocal: '已保存到本地',
      toastSaveError: '保存失败',
    },
    en: {
      docTitlePlaceholder: 'Document title…',
      defaultDocTitle: 'Untitled',
      saved: 'Saved',
      saving: 'Saving…',
      exportBtn: 'Export',
      aiBadgeTip: 'AI Trace Scanner',
      langSwitchLabel: '中文',
      exportPDF: 'Export PDF',
      exportHTML: 'Export HTML',
      exportMarkdown: 'Export Markdown',
      sidebarTitle: 'AI Trace Scanner',
      issuesUnit: 'AI traces found',
      cleanAll: 'Clean All',
      rescan: 'Rescan',
      noIssues: 'No AI traces detected',
      noIssuesHint: 'The document looks natural',
      highRisk: '🔴 High Risk',
      mediumRisk: '🟡 Medium Risk',
      lowRisk: '🟢 Low Risk',
      removeTitle: 'Remove',
      modeIR: 'Instant Render',
      modeWYSIWYG: 'WYSIWYG',
      modeSV: 'Split View',
      wordUnit: 'words',
      langLabel: 'English',
      placeholder: 'Paste Markdown content here (Ctrl+V), preview renders on the right.',
      aiScanTip: 'AI Trace Scanner',
      vditorLang: 'en_US',
      toastPDF: 'Opened in new tab — choose "Save as PDF" in the print dialog',
      toastHTML: 'HTML exported',
      toastMarkdown: 'Markdown exported',
      toastPasted: 'Content pasted from clipboard',
      toastRescanned: 'Scan complete',
      toastClearedAll: 'Cleaned {n} AI traces',
      toastClearedPhrase: 'Removed: "{phrase}"',
      toastOpened: 'Opened: {title}',
      newDoc: 'New Document',
      recentDocsTip: 'Recent Documents',
      noRecentDocs: 'No recent documents',
      saveBtn: 'Save',
      saveBtnTip: 'Save to local file (Ctrl+S)',
      toastSavedLocal: 'Saved to local file',
      toastSaveError: 'Save failed',
    }
  };

  let _lang = localStorage.getItem('mdpro-lang') || 'zh';

  function t(key, vars) {
    const str = (STRINGS[_lang] && STRINGS[_lang][key]) || (STRINGS.zh && STRINGS.zh[key]) || key;
    if (!vars) return str;
    return str.replace(/\{(\w+)\}/g, (_, k) => (vars[k] !== undefined ? String(vars[k]) : '{' + k + '}'));
  }

  function getLang() { return _lang; }

  function setLang(newLang) {
    if (!STRINGS[newLang] || newLang === _lang) return;
    _lang = newLang;
    localStorage.setItem('mdpro-lang', _lang);
    applyToDOM();
    document.dispatchEvent(new CustomEvent('mdpro-langchange', { detail: { lang: _lang } }));
  }

  function applyToDOM() {
    document.querySelectorAll('[data-i18n]').forEach(el => {
      const val = t(el.dataset.i18n);
      if (val) el.textContent = val;
    });
    document.querySelectorAll('[data-i18n-placeholder]').forEach(el => {
      const val = t(el.dataset.i18nPlaceholder);
      if (val) el.placeholder = val;
    });
    document.querySelectorAll('[data-i18n-title]').forEach(el => {
      const val = t(el.dataset.i18nTitle);
      if (val) el.title = val;
    });
  }

  return { t, getLang, setLang, applyToDOM };
})();
