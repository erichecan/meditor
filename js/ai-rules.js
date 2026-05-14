// ===== AI Detection Rules Database =====
// Severity: 'high' = obvious AI, 'medium' = common AI, 'low' = might be AI

const AI_RULES = {
  zh: [
    // --- High severity (明显的 AI 痕迹) ---
    { phrase: '作为一个AI', severity: 'high', suggestion: '' },
    { phrase: '作为一名AI', severity: 'high', suggestion: '' },
    { phrase: '作为一个大语言模型', severity: 'high', suggestion: '' },
    { phrase: '作为AI助手', severity: 'high', suggestion: '' },
    { phrase: '我无法提供', severity: 'high', suggestion: '' },
    { phrase: '我没有能力', severity: 'high', suggestion: '' },

    // --- Medium severity (常见 AI 句式) ---
    { phrase: '综上所述', severity: 'medium', suggestion: '总结来看' },
    { phrase: '总而言之', severity: 'medium', suggestion: '归纳起来' },
    { phrase: '总之', severity: 'medium', suggestion: '' },
    { phrase: '首先.*其次.*最后', severity: 'medium', isRegex: true, suggestion: '' },
    { phrase: '值得注意的是', severity: 'medium', suggestion: '需要关注' },
    { phrase: '需要指出的是', severity: 'medium', suggestion: '这里强调' },
    { phrase: '需要注意的是', severity: 'medium', suggestion: '要留意' },
    { phrase: '让我们来', severity: 'medium', suggestion: '我们' },
    { phrase: '我们可以看到', severity: 'medium', suggestion: '可以看到' },
    { phrase: '在当今.*的背景下', severity: 'medium', isRegex: true, suggestion: '' },
    { phrase: '随着.*的不断发展', severity: 'medium', isRegex: true, suggestion: '' },
    { phrase: '随着.*的日益', severity: 'medium', isRegex: true, suggestion: '' },
    { phrase: '不断提升', severity: 'medium', suggestion: '提升' },
    { phrase: '持续优化', severity: 'medium', suggestion: '优化' },
    { phrase: '积极推动', severity: 'medium', suggestion: '推动' },
    { phrase: '具体来说', severity: 'medium', suggestion: '' },
    { phrase: '以下是', severity: 'medium', suggestion: '' },
    { phrase: '希望.*有所帮助', severity: 'medium', isRegex: true, suggestion: '' },
    { phrase: '供您参考', severity: 'medium', suggestion: '' },

    // --- Low severity (可能是 AI) ---
    { phrase: '相关部门', severity: 'low', suggestion: '' },
    { phrase: '有关部门', severity: 'low', suggestion: '' },
    { phrase: '与此同时', severity: 'low', suggestion: '同时' },
    { phrase: '不可或缺', severity: 'low', suggestion: '必要' },
    { phrase: '至关重要', severity: 'low', suggestion: '很重要' },
    { phrase: '日益增长', severity: 'low', suggestion: '增长' },
    { phrase: '发挥着.*作用', severity: 'low', isRegex: true, suggestion: '' },
  ],

  en: [
    // --- High severity ---
    { phrase: 'As an AI language model', severity: 'high', suggestion: '' },
    { phrase: 'as an AI', severity: 'high', suggestion: '' },
    { phrase: 'I\'d be happy to help', severity: 'high', suggestion: '' },
    { phrase: 'I\'d be happy to', severity: 'high', suggestion: '' },
    { phrase: 'I don\'t have the ability', severity: 'high', suggestion: '' },
    { phrase: 'I cannot provide', severity: 'high', suggestion: '' },

    // --- Medium severity ---
    { phrase: 'In conclusion', severity: 'medium', suggestion: 'To wrap up' },
    { phrase: 'To summarize', severity: 'medium', suggestion: 'In short' },
    { phrase: 'In summary', severity: 'medium', suggestion: 'Summing up' },
    { phrase: 'It\'s worth noting that', severity: 'medium', suggestion: 'Note that' },
    { phrase: 'It\'s important to note', severity: 'medium', suggestion: 'Notably' },
    { phrase: 'It is important to note', severity: 'medium', suggestion: 'Notably' },
    { phrase: 'Let\'s dive into', severity: 'medium', suggestion: 'Let\'s look at' },
    { phrase: 'Let me break this down', severity: 'medium', suggestion: '' },
    { phrase: 'In today\'s rapidly evolving', severity: 'medium', suggestion: '' },
    { phrase: 'In the realm of', severity: 'medium', suggestion: 'In' },
    { phrase: 'Here are some', severity: 'medium', suggestion: '' },
    { phrase: 'I hope this helps', severity: 'medium', suggestion: '' },
    { phrase: 'Feel free to', severity: 'medium', suggestion: '' },

    // --- Low severity (single AI-favored words) ---
    { phrase: 'delve', severity: 'low', suggestion: 'explore' },
    { phrase: 'leverage', severity: 'low', suggestion: 'use' },
    { phrase: 'utilize', severity: 'low', suggestion: 'use' },
    { phrase: 'facilitate', severity: 'low', suggestion: 'help' },
    { phrase: 'robust', severity: 'low', suggestion: 'strong' },
    { phrase: 'seamless', severity: 'low', suggestion: 'smooth' },
    { phrase: 'cutting-edge', severity: 'low', suggestion: 'modern' },
    { phrase: 'comprehensive', severity: 'low', suggestion: 'thorough' },
    { phrase: 'streamline', severity: 'low', suggestion: 'simplify' },
    { phrase: 'paradigm', severity: 'low', suggestion: 'model' },
    { phrase: 'synergy', severity: 'low', suggestion: 'collaboration' },
    { phrase: 'empower', severity: 'low', suggestion: 'enable' },
    { phrase: 'harness', severity: 'low', suggestion: 'use' },
    { phrase: 'pivotal', severity: 'low', suggestion: 'key' },
    { phrase: 'multifaceted', severity: 'low', suggestion: 'complex' },
    { phrase: 'nuanced', severity: 'low', suggestion: 'detailed' },
    { phrase: 'tapestry', severity: 'low', suggestion: '' },
    { phrase: 'landscape', severity: 'low', suggestion: 'field' },
    { phrase: 'Navigate', severity: 'low', suggestion: '' },
    { phrase: 'Embark', severity: 'low', suggestion: '' },
  ]
};

// Export for use in other modules
if (typeof window !== 'undefined') {
  window.AI_RULES = AI_RULES;
}
