// ===== AI Trace Detection & Removal Engine =====

class AICleaner {
  constructor() {
    this.results = [];
    this.rules = window.AI_RULES || { zh: [], en: [] };
  }

  /**
   * Scan text content for AI traces
   * @param {string} text - Markdown text to scan
   * @returns {{ total: number, high: array, medium: array, low: array }}
   */
  scan(text) {
    this.results = [];
    if (!text || text.trim().length === 0) {
      return this.getSummary();
    }

    const allRules = [...this.rules.zh, ...this.rules.en];

    for (const rule of allRules) {
      let matches;
      if (rule.isRegex) {
        const regex = new RegExp(rule.phrase, 'gi');
        matches = [...text.matchAll(regex)];
      } else {
        // Case-insensitive literal search
        const escaped = rule.phrase.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
        const regex = new RegExp(escaped, 'gi');
        matches = [...text.matchAll(regex)];
      }

      for (const match of matches) {
        this.results.push({
          phrase: match[0],
          rule: rule,
          index: match.index,
          length: match[0].length,
          severity: rule.severity,
          suggestion: rule.suggestion || null,
          // Get surrounding context (20 chars before/after)
          context: text.substring(
            Math.max(0, match.index - 20),
            Math.min(text.length, match.index + match[0].length + 20)
          )
        });
      }
    }

    // Sort by position in document
    this.results.sort((a, b) => a.index - b.index);

    return this.getSummary();
  }

  /**
   * Get summary of scan results
   */
  getSummary() {
    const high = this.results.filter(r => r.severity === 'high');
    const medium = this.results.filter(r => r.severity === 'medium');
    const low = this.results.filter(r => r.severity === 'low');
    return {
      total: this.results.length,
      high,
      medium,
      low,
      all: this.results
    };
  }

  /**
   * Clean all AI traces from text
   * @param {string} text - Text to clean
   * @param {object} options - { removeHigh, removeMedium, removeLow }
   * @returns {string} Cleaned text
   */
  clean(text, options = {}) {
    const {
      removeHigh = true,
      removeMedium = true,
      removeLow = false
    } = options;

    let cleaned = text;
    const allRules = [...this.rules.zh, ...this.rules.en];

    // Process rules from longest phrase to shortest to avoid partial replacements
    const sortedRules = allRules
      .filter(rule => {
        if (rule.severity === 'high' && !removeHigh) return false;
        if (rule.severity === 'medium' && !removeMedium) return false;
        if (rule.severity === 'low' && !removeLow) return false;
        return true;
      })
      .sort((a, b) => b.phrase.length - a.phrase.length);

    for (const rule of sortedRules) {
      let regex;
      if (rule.isRegex) {
        regex = new RegExp(rule.phrase, 'gi');
      } else {
        const escaped = rule.phrase.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
        regex = new RegExp(escaped, 'gi');
      }

      if (rule.suggestion) {
        // Replace with suggestion
        cleaned = cleaned.replace(regex, rule.suggestion);
      } else if (rule.severity === 'high') {
        // Remove entirely for high-severity with no suggestion
        cleaned = cleaned.replace(regex, '');
      }
      // For medium/low with no suggestion, leave as-is (just highlight)
    }

    // Clean up artifacts: double spaces, empty lines
    cleaned = cleaned
      .replace(/  +/g, ' ')        // double spaces
      .replace(/\n{3,}/g, '\n\n')  // triple+ newlines
      .replace(/^ +$/gm, '')       // whitespace-only lines
      .trim();

    return cleaned;
  }

  /**
   * Remove a single phrase from text
   * @param {string} text - Full text
   * @param {object} result - A result object from scan
   * @returns {string} Text with that one instance removed/replaced
   */
  cleanOne(text, result) {
    const before = text.substring(0, result.index);
    const after = text.substring(result.index + result.length);
    const replacement = result.suggestion || '';
    return before + replacement + after;
  }
}

// Export
if (typeof window !== 'undefined') {
  window.AICleaner = AICleaner;
}
