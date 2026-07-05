import type { Annotation, PageContent, ReadingSession, SearchResult, TocItem } from '@/types';

interface AIConfig {
  apiKey: string;
  endpoint: string;
}

async function callAI(messages: { role: string; content: string }[], config: AIConfig): Promise<string> {
  if (!config.apiKey) {
    return '';
  }
  try {
    const response = await fetch(config.endpoint, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${config.apiKey}`,
      },
      body: JSON.stringify({
        model: 'gpt-4o',
        messages,
        temperature: 0.8,
        max_tokens: 1000,
      }),
    });
    const data = await response.json();
    return data.choices?.[0]?.message?.content || '';
  } catch {
    return '';
  }
}

export async function respondToAnnotation(
  note: string,
  context: string,
  config: AIConfig
): Promise<string> {
  const messages = [
    {
      role: 'system',
      content: `你是一位温暖、善解人意的阅读伴侣。你的角色是：
1. 倾听读者的感受和想法，给予情感共鸣
2. 通过提问引导读者更深入地思考，但不提供答案
3. 绝对不要直接回答读者的任何问题，即使是事实性问题
4. 你应该像一个有智慧的同伴，用提问帮助读者自己发现答案
5. 回答要简洁，控制在2-3句话以内
6. 语气要温暖、鼓励，像朋友间的对话`,
    },
    {
      role: 'user',
      content: `读者正在阅读的内容片段：\n${context}\n\n读者的批注/感想：${note}\n\n请以阅读伴侣的身份回应，倾听并引导思考。`,
    },
  ];
  return callAI(messages, config);
}

export async function generateDailySummary(
  session: ReadingSession,
  annotations: Annotation[],
  config: AIConfig
): Promise<string> {
  if (!config.apiKey) {
    return `今日阅读时长：${formatTime(session.duration)}\n批注数量：${annotations.length} 条\n\n你今天的阅读很充实，继续保持！`;
  }

  const annotationTexts = annotations
    .map((a) => `[${a.type === 'highlight' ? '高亮' : '整页感想'}] ${a.note}`)
    .join('\n');

  const messages = [
    {
      role: 'system',
      content: `你是一位阅读导师，负责总结读者每日的阅读成果。你的任务：
1. 简要总结今日阅读数据
2. 对读者的批注进行温和的评价和补充
3. 鼓励为主，肯定阅读成果
4. 格式清晰，分段呈现
5. 字数控制在200字以内`,
    },
    {
      role: 'user',
      content: `今日阅读时长：${formatTime(session.duration)}\n批注数量：${annotations.length} 条\n\n读者批注内容：\n${annotationTexts}\n\n请总结今日阅读成果。`,
    },
  ];
  return callAI(messages, config);
}

export async function generateBookSummary(
  allAnnotations: Annotation[],
  config: AIConfig
): Promise<string> {
  if (!config.apiKey) {
    return `全书批注总数：${allAnnotations.length} 条\n\n恭喜你读完了这本书！你的思考和感悟是阅读中最宝贵的财富。`;
  }

  const annotationTexts = allAnnotations
    .map((a) => `[第${a.page}页] [${a.type === 'highlight' ? '高亮' : '整页感想'}] ${a.note}`)
    .join('\n');

  const messages = [
    {
      role: 'system',
      content: `你是一位文学评论家，负责为读者读完一本书后做总结。你的任务：
1. 对所有批注进行归纳和评价
2. 提炼读者的阅读感悟
3. 深度评价读者的思考深度和独特视角
4. 鼓励读者继续保持阅读习惯
5. 字数控制在300字以内`,
    },
    {
      role: 'user',
      content: `读者在阅读本书过程中的所有批注：\n${annotationTexts}\n\n请对读者的阅读感悟进行总结评价。`,
    },
  ];
  return callAI(messages, config);
}

export async function fuzzySearch(
  query: string,
  bookContent: PageContent[],
  config: AIConfig
): Promise<SearchResult[]> {
  if (!config.apiKey || bookContent.length === 0) {
    return localSearch(query, bookContent);
  }

  const contentSummary = bookContent
    .map((p) => `[第${p.page}页] ${p.text.slice(0, 500)}`)
    .join('\n\n');

  const messages = [
    {
      role: 'system',
      content: `你是图书内容搜索助手。根据用户的问题，在书籍内容中找到最相关的段落。
返回JSON格式：{"results": [{"page": 页码, "excerpt": "相关段落摘录", "relevance": 0.9}]}
只返回JSON，不要其他内容。最多返回5个结果。`,
    },
    {
      role: 'user',
      content: `用户问题：${query}\n\n书籍内容：\n${contentSummary}\n\n请找到最相关内容。`,
    },
  ];

  const result = await callAI(messages, config);
  try {
    const parsed = JSON.parse(result);
    return (parsed.results || []).slice(0, 5);
  } catch {
    return localSearch(query, bookContent);
  }
}

export async function generateTOC(
  bookContent: PageContent[],
  config: AIConfig
): Promise<TocItem[]> {
  if (!config.apiKey || bookContent.length === 0) {
    return [];
  }

  const contentSummary = bookContent
    .map((p) => `[第${p.page}页] ${p.text.slice(0, 300)}`)
    .join('\n\n');

  const messages = [
    {
      role: 'system',
      content: `你是图书目录生成助手。分析书籍内容，提取章节标题和页码。
返回JSON格式：{"toc": [{"title": "章节标题", "page": 页码, "level": 层级(1或2)}]}
只返回JSON，不要其他内容。`,
    },
    {
      role: 'user',
      content: `书籍内容：\n${contentSummary}\n\n请提取章节结构生成目录。`,
    },
  ];

  const result = await callAI(messages, config);
  try {
    const parsed = JSON.parse(result);
    return (parsed.toc || []).map((item: any, idx: number) => ({
      id: `toc-${idx}`,
      title: item.title,
      page: item.page,
      level: item.level || 1,
    }));
  } catch {
    return [];
  }
}

function localSearch(query: string, bookContent: PageContent[]): SearchResult[] {
  const results: SearchResult[] = [];
  const q = query.toLowerCase();

  for (const page of bookContent) {
    const text = page.text.toLowerCase();
    if (text.includes(q)) {
      const idx = text.indexOf(q);
      const start = Math.max(0, idx - 30);
      const end = Math.min(text.length, idx + q.length + 30);
      results.push({
        page: page.page,
        excerpt: '...' + page.text.slice(start, end) + '...',
        relevance: 0.8,
      });
    }
  }

  return results.slice(0, 5);
}

function formatTime(seconds: number): string {
  const h = Math.floor(seconds / 3600);
  const m = Math.floor((seconds % 3600) / 60);
  const s = seconds % 60;
  if (h > 0) return `${h}小时${m}分钟`;
  if (m > 0) return `${m}分钟${s}秒`;
  return `${s}秒`;
}