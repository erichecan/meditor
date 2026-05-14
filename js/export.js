// ===== Export Module =====

class DocExporter {
  /**
   * Export as PDF — opens rendered content in a new tab then triggers print
   * @param {string} htmlContent - Rendered HTML content
   * @param {string} title - Document title
   */
  static exportPDF(htmlContent, title) {
    const printStyles = `
      body {
        font-family: 'Noto Serif SC', 'Source Serif Pro', Georgia, serif;
        max-width: 800px;
        margin: 0 auto;
        padding: 40px 48px;
        color: #1a1a1a;
        line-height: 1.8;
        font-size: 13pt;
      }
      h1 { font-size: 22pt; font-weight: 700; border-bottom: 1.5pt solid #ddd; padding-bottom: 6pt; margin-bottom: 8pt; }
      h2 { font-size: 16pt; font-weight: 600; margin-top: 20pt; margin-bottom: 6pt; }
      h3 { font-size: 13pt; font-weight: 600; margin-top: 14pt; margin-bottom: 4pt; }
      a { color: #1a1a1a; text-decoration: none; }
      pre { background: #f5f5f5; border: 0.5pt solid #ddd; padding: 10pt; border-radius: 4pt; page-break-inside: avoid; overflow-x: auto; }
      code { font-size: 9pt; background: #f5f5f5; padding: 1pt 4pt; border-radius: 2pt; }
      pre code { background: none; padding: 0; }
      table { border-collapse: collapse; width: 100%; page-break-inside: avoid; margin: 12pt 0; }
      th, td { border: 0.5pt solid #ccc; padding: 5pt 8pt; font-size: 10pt; }
      th { background: #f0f0f0; font-weight: 600; }
      blockquote { border-left: 3pt solid #ddd; padding-left: 12pt; color: #555; font-style: italic; margin: 12pt 0; }
      img { max-width: 100%; }
      h1, h2 { page-break-after: avoid; }
      p, li { orphans: 3; widows: 3; }
      @page { size: A4; margin: 2cm 2.5cm; }
    `;
    const fullHTML = `<!DOCTYPE html>
<html lang="zh-CN">
<head>
  <meta charset="UTF-8">
  <title>${DocExporter.escapeHtml(title || 'document')}</title>
  <style>${printStyles}</style>
</head>
<body>
${htmlContent}
<script>
  window.addEventListener('load', function() {
    setTimeout(function() { window.print(); }, 300);
  });
<\/script>
</body>
</html>`;

    const blob = new Blob([fullHTML], { type: 'text/html;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const win = window.open(url, '_blank');
    if (!win) {
      // Fallback if popup blocked
      const a = document.createElement('a');
      a.href = url;
      a.target = '_blank';
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
    }
    setTimeout(() => URL.revokeObjectURL(url), 60000);
  }

  /**
   * Export as HTML file
   * @param {string} htmlContent - Rendered HTML content
   * @param {string} title - Document title
   */
  static exportHTML(htmlContent, title) {
    const fullHTML = `<!DOCTYPE html>
<html lang="zh-CN">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>${DocExporter.escapeHtml(title)}</title>
  <style>
    body {
      font-family: 'Noto Serif SC', 'Source Serif Pro', Georgia, serif;
      max-width: 800px;
      margin: 40px auto;
      padding: 0 24px;
      color: #1a1a1a;
      line-height: 1.8;
      font-size: 16px;
    }
    h1 { font-size: 28px; border-bottom: 2px solid #eee; padding-bottom: 8px; }
    h2 { font-size: 22px; margin-top: 32px; }
    h3 { font-size: 18px; margin-top: 24px; }
    code {
      font-family: 'JetBrains Mono', monospace;
      background: #f5f5f5;
      padding: 2px 6px;
      border-radius: 4px;
      font-size: 14px;
    }
    pre {
      background: #f5f5f5;
      padding: 16px;
      border-radius: 8px;
      overflow-x: auto;
    }
    pre code { background: none; padding: 0; }
    blockquote {
      border-left: 4px solid #ddd;
      padding-left: 16px;
      color: #666;
      margin: 16px 0;
    }
    table {
      border-collapse: collapse;
      width: 100%;
      margin: 16px 0;
    }
    th, td {
      border: 1px solid #ddd;
      padding: 8px 12px;
      text-align: left;
    }
    th { background: #f8f8f8; font-weight: 600; }
    img { max-width: 100%; border-radius: 8px; }
    a { color: #4f46e5; }
  </style>
</head>
<body>
${htmlContent}
</body>
</html>`;

    DocExporter.downloadFile(fullHTML, `${title || 'document'}.html`, 'text/html');
  }

  /**
   * Export as Markdown file
   * @param {string} markdown - Raw markdown content
   * @param {string} title - Document title
   */
  static exportMarkdown(markdown, title) {
    DocExporter.downloadFile(markdown, `${title || 'document'}.md`, 'text/markdown');
  }

  /**
   * Trigger file download
   */
  static downloadFile(content, filename, mimeType) {
    const blob = new Blob([content], { type: mimeType + ';charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  }

  /**
   * Escape HTML entities
   */
  static escapeHtml(str) {
    const div = document.createElement('div');
    div.textContent = str;
    return div.innerHTML;
  }
}

// Export
if (typeof window !== 'undefined') {
  window.DocExporter = DocExporter;
}
