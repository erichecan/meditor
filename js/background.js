// ===== MarkdownPro Studio — Background Service Worker =====

chrome.runtime.onInstalled.addListener(() => {
  chrome.contextMenus.create({
    id: 'open-in-mdpro',
    title: '在 MarkdownPro Studio 中打开',
    contexts: ['selection']
  });
});

chrome.action.onClicked.addListener((tab) => {
  chrome.sidePanel.open({ windowId: tab.windowId });
});

chrome.contextMenus.onClicked.addListener((info, tab) => {
  if (info.menuItemId === 'open-in-mdpro' && info.selectionText) {
    chrome.storage.local.set({
      pendingAction: 'paste',
      pendingPaste: info.selectionText
    }, () => {
      chrome.sidePanel.open({ windowId: tab.windowId });
    });
  }
});
