import type { Annotation } from '@/types';

const listeningResponses = [
  '我在听，这个想法很有意思。你能再多说说吗？',
  '嗯，我理解你的感受。这段文字让你想到了什么？',
  '这是一个很有深度的观察。你觉得作者为什么会这样写？',
  '我感受到了你对这段内容的共鸣。它唤起了你怎样的记忆？',
  '很有趣的视角！如果是你，会怎么回应这个观点？',
  '你提出了一个很好的问题。带着这个疑问继续读下去，也许会有新的发现。',
  '这段文字确实引人深思。你觉得这和你之前读过的什么内容有关联？',
  '我明白了，这一点确实触动人心。你认为这背后的核心是什么？',
  '你的感受很真实。如果把这个想法延伸开去，你会想到什么？',
  '这是一个值得反复品味的句子。你最喜欢其中的哪个词？',
];

const questionPrompts = [
  '如果换一个角度来看，你会有什么不同的理解？',
  '你觉得这个观点在今天还适用吗？为什么？',
  '这段内容让你联想到了生活中的什么经历？',
  '如果让你给作者写一封信，你会说些什么？',
  '你觉得接下来会发生什么？你的预判是什么？',
  '这让你想起了哪本书或哪部电影？它们有什么共通之处？',
  '你认同这个说法吗？你的理由是什么？',
  '如果用一句话总结这段的核心，你会怎么说？',
  '你觉得主人公此刻的心情是怎样的？',
  '这段文字的哪个细节最打动你？为什么？',
];

const summaryTemplates = {
  daily: (stats: { totalTime: number; pagesRead: number; annotations: number }) => {
    const hours = Math.floor(stats.totalTime / 3600);
    const minutes = Math.floor((stats.totalTime % 3600) / 60);
    const timeStr = hours > 0 ? `${hours}小时${minutes}分钟` : `${minutes}分钟`;
    return [
      `今天你阅读了${timeStr}，翻阅了${stats.pagesRead}页，写下了${stats.annotations}条批注。`,
      `你的专注力令人钦佩。每一个批注都是你与作者深度对话的见证。`,
      stats.annotations > 3
        ? '你今天的思考特别活跃，多条批注展现了你对内容的深入挖掘。继续保持这份敏锐！'
        : '阅读不在于数量，而在于质量。你留下的每一条思考都很珍贵。',
      `明天期待与你继续这段阅读之旅。晚安，读书人。`,
    ].join('\n\n');
  },
  bookComplete: (stats: { totalTime: number; annotations: number; readCount: number }) => {
    const hours = Math.floor(stats.totalTime / 3600);
    const minutes = Math.floor((stats.totalTime % 3600) / 60);
    const timeStr = hours > 0 ? `${hours}小时${minutes}分钟` : `${minutes}分钟`;
    return [
      `恭喜你读完了这本书！这是你第${stats.readCount}次通读它。`,
      `你总共花了${timeStr}沉浸在这本书中，留下了${stats.annotations}条珍贵的思考。`,
      `回看你的批注，我看到了一个思考者的成长轨迹。从最初的好奇，到深入的共鸣，再到独立的见解，每一步都清晰可见。`,
      `这些批注不只是对书的回应，更是你内心世界的投射。建议你每隔一段时间重读自己的批注，也许会有新的感悟。`,
      `这本书已经成为你知识体系的一部分。期待在下一本书中与你相遇。`,
    ].join('\n\n');
  },
};

export function generateAIResponse(userThought: string): string {
  const listening = listeningResponses[Math.floor(Math.random() * listeningResponses.length)];
  const question = questionPrompts[Math.floor(Math.random() * questionPrompts.length)];
  return `${listening}\n\n${question}`;
}

export function generateDailySummary(stats: {
  totalTime: number;
  pagesRead: number;
  annotations: number;
}): string {
  return summaryTemplates.daily(stats);
}

export function generateBookSummary(stats: {
  totalTime: number;
  annotations: number;
  readCount: number;
}): string {
  return summaryTemplates.bookComplete(stats);
}

export function fuzzySearch(
  query: string,
  content: string,
  totalPages: number,
  charsPerPage: number = 1500
): Array<{ page: number; text: string; highlight: string }> {
  const results: Array<{ page: number; text: string; highlight: string }> = [];
  const queryLower = query.toLowerCase();
  const queryWords = queryLower.split(/\s+/).filter((w) => w.length > 1);

  if (queryWords.length === 0) return results;

  let searchIndex = 0;
  const contentLower = content.toLowerCase();

  while (searchIndex < contentLower.length && results.length < 20) {
    let bestMatchIndex = -1;
    let bestMatchScore = 0;

    for (const word of queryWords) {
      const idx = contentLower.indexOf(word, searchIndex);
      if (idx !== -1) {
        const score = word.length;
        if (bestMatchIndex === -1 || idx < bestMatchIndex) {
          bestMatchIndex = idx;
          bestMatchScore = score;
        } else if (idx === bestMatchIndex) {
          bestMatchScore += score;
        }
      }
    }

    if (bestMatchIndex === -1) break;

    const page = Math.floor(bestMatchIndex / charsPerPage) + 1;
    const start = Math.max(0, bestMatchIndex - 50);
    const end = Math.min(content.length, bestMatchIndex + 100);
    const contextText = content.substring(start, end);

    const before = content.substring(Math.max(0, bestMatchIndex - 20), bestMatchIndex);
    const matchText = content.substring(bestMatchIndex, bestMatchIndex + 30);
    const after = content.substring(
      bestMatchIndex + 30,
      Math.min(content.length, bestMatchIndex + 50)
    );

    results.push({
      page: Math.min(page, totalPages),
      text: `...${contextText}...`,
      highlight: `...${before}${matchText}${after}...`,
    });

    searchIndex = bestMatchIndex + 1;
  }

  return results.slice(0, 10);
}

export function generateTableOfContents(
  content: string,
  totalPages: number,
  charsPerPage: number = 1500
): Array<{ id: string; bookId: string; title: string; startPage: number; level: number }> {
  const chapters: Array<{ id: string; bookId: string; title: string; startPage: number; level: number }> = [];
  const lines = content.split(/\n+/);

  const chapterPatterns = [
    { pattern: /^第[一二三四五六七八九十百千0-9]+章\s*(.+)?$/, level: 1 },
    { pattern: /^第[一二三四五六七八九十百千0-9]+节\s*(.+)?$/, level: 2 },
    { pattern: /^Chapter\s*\d+[\.:：]\s*(.+)?$/i, level: 1 },
    { pattern: /^Section\s*\d+[\.:：]\s*(.+)?$/i, level: 2 },
    { pattern: /^[一二三四五六七八九十]+、\s*(.+)$/, level: 1 },
    { pattern: /^（[一二三四五六七八九十]+）\s*(.+)$/, level: 2 },
    { pattern: /^\d+\.\s*(.+)$/, level: 1 },
    { pattern: /^\d+\.\d+\s*(.+)$/, level: 2 },
  ];

  let charIndex = 0;

  for (const line of lines) {
    const trimmedLine = line.trim();
    const lineLength = line.length + 1;

    if (trimmedLine.length > 0 && trimmedLine.length < 50) {
      for (const { pattern, level } of chapterPatterns) {
        const match = trimmedLine.match(pattern);
        if (match) {
          const title = match[1] || trimmedLine;
          const page = Math.floor(charIndex / charsPerPage) + 1;
          chapters.push({
            id: `chapter-${chapters.length + 1}`,
            bookId: 'current',
            title: title.length > 30 ? title.substring(0, 30) + '...' : title,
            startPage: Math.min(page, totalPages),
            level,
          });
          break;
        }
      }
    }

    charIndex += lineLength;
  }

  if (chapters.length === 0) {
    const approxChapters = Math.max(5, Math.floor(totalPages / 20));
    for (let i = 1; i <= approxChapters; i++) {
      const page = Math.floor(((i - 1) * totalPages) / approxChapters) + 1;
      chapters.push({
        id: `chapter-${i}`,
        bookId: 'current',
        title: `第${i}部分`,
        startPage: Math.min(page, totalPages),
        level: 1,
      });
    }
  }

  return chapters;
}

export function evaluateAnnotations(annotations: Annotation[]): string {
  const highlightCount = annotations.filter((a) => a.type === 'highlight').length;
  const noteCount = annotations.filter((a) => a.type === 'note').length;
  const totalCount = annotations.length;

  if (totalCount === 0) {
    return '你还没有留下任何批注。下次阅读时，试着把闪过脑海的想法记录下来吧——哪怕只是一句话。';
  }

  let analysis = '';

  if (noteCount > highlightCount) {
    analysis += '你更倾向于记录自己的感想和思考，这是深度阅读的好迹象。';
  } else if (highlightCount > noteCount) {
    analysis += '你喜欢用高亮标记重要内容，这有助于快速回顾。试着为一些高亮添加你的想法吧，那会让收获加倍。';
  } else {
    analysis += '你在高亮标记和感想记录之间取得了很好的平衡。';
  }

  const avgLength =
    annotations.reduce((sum, a) => sum + a.content.length, 0) / totalCount;

  if (avgLength > 100) {
    analysis += '\n\n你的批注内容很丰富，说明你在阅读时进行了深入的思考。';
  } else if (avgLength > 30) {
    analysis += '\n\n你的批注简洁有力，抓住了核心感受。';
  } else {
    analysis += '\n\n你的批注简短精悍。有时候，一个词也能承载丰富的含义。';
  }

  analysis += '\n\n这些批注是你阅读旅程的足迹。回过头来看，你会发现自己的思考轨迹是如此有趣。';

  return analysis;
}
