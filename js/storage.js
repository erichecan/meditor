// ===== Document Storage Layer =====

class DocStorage {
  constructor() {
    this.autoSaveTimer = null;
    this.currentDocId = null;
  }

  /**
   * Generate a unique document ID
   */
  generateId() {
    return 'doc_' + Date.now() + '_' + Math.random().toString(36).substring(2, 8);
  }

  /**
   * Save a document
   */
  async save(doc) {
    const result = await chrome.storage.local.get('documents');
    const docs = result.documents || [];

    const existing = docs.findIndex(d => d.id === doc.id);
    if (existing >= 0) {
      docs[existing] = { ...docs[existing], ...doc, updatedAt: Date.now() };
    } else {
      docs.push({
        ...doc,
        createdAt: Date.now(),
        updatedAt: Date.now()
      });
    }

    await chrome.storage.local.set({ documents: docs });
    return doc;
  }

  /**
   * Load a document by ID
   */
  async load(docId) {
    const result = await chrome.storage.local.get('documents');
    const docs = result.documents || [];
    return docs.find(d => d.id === docId) || null;
  }

  /**
   * List all documents, sorted by updatedAt desc
   */
  async list() {
    const result = await chrome.storage.local.get('documents');
    const docs = result.documents || [];
    return docs.sort((a, b) => b.updatedAt - a.updatedAt);
  }

  /**
   * Delete a document
   */
  async remove(docId) {
    const result = await chrome.storage.local.get('documents');
    const docs = (result.documents || []).filter(d => d.id !== docId);
    await chrome.storage.local.set({ documents: docs });
  }

  /**
   * Start auto-saving at interval
   * @param {function} getContent - Function that returns { title, content }
   * @param {number} intervalMs - Auto-save interval in ms (default 5000)
   */
  startAutoSave(getContent, intervalMs = 5000) {
    this.stopAutoSave();

    this.autoSaveTimer = setInterval(async () => {
      const { title, content } = getContent();
      if (!content || content.trim().length === 0) return;

      if (!this.currentDocId) {
        this.currentDocId = this.generateId();
      }

      await this.save({
        id: this.currentDocId,
        title: title || '未命名文档',
        content: content
      });

    }, intervalMs);
  }

  /**
   * Stop auto-saving
   */
  stopAutoSave() {
    if (this.autoSaveTimer) {
      clearInterval(this.autoSaveTimer);
      this.autoSaveTimer = null;
    }
  }
}

// Export
if (typeof window !== 'undefined') {
  window.DocStorage = DocStorage;
}
