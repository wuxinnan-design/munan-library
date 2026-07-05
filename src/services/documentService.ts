import * as pdfjsLib from 'pdfjs-dist';
import mammoth from 'mammoth';

pdfjsLib.GlobalWorkerOptions.workerSrc = new URL(
  'pdfjs-dist/build/pdf.worker.min.mjs',
  import.meta.url
).toString();

export interface ParsedDocument {
  title: string;
  author: string;
  content: string;
  totalPages: number;
  format: 'pdf' | 'word' | 'epub' | 'txt';
  coverImage: string;
}

export async function parsePDFFile(file: File): Promise<ParsedDocument> {
  const arrayBuffer = await file.arrayBuffer();
  const pdf = await pdfjsLib.getDocument({ data: arrayBuffer }).promise;

  let fullText = '';
  const totalPages = pdf.numPages;

  for (let i = 1; i <= totalPages; i++) {
    const page = await pdf.getPage(i);
    const textContent = await page.getTextContent();
    const pageText = textContent.items
      .map((item: any) => item.str)
      .join(' ');
    fullText += pageText + '\n\n';
  }

  const title = file.name.replace(/\.pdf$/i, '') || '未命名文档';

  return {
    title,
    author: '未知作者',
    content: fullText,
    totalPages: Math.max(totalPages, Math.ceil(fullText.length / 1500)),
    format: 'pdf',
    coverImage: '',
  };
}

export async function parseWordFile(file: File): Promise<ParsedDocument> {
  const arrayBuffer = await file.arrayBuffer();
  const result = await mammoth.extractRawText({ arrayBuffer });

  const text = result.value;
  const title = file.name.replace(/\.(docx|doc)$/i, '') || '未命名文档';
  const totalPages = Math.max(1, Math.ceil(text.length / 1500));

  return {
    title,
    author: '未知作者',
    content: text,
    totalPages,
    format: 'word',
    coverImage: '',
  };
}

export async function parseTxtFile(file: File): Promise<ParsedDocument> {
  const text = await file.text();
  const title = file.name.replace(/\.txt$/i, '') || '未命名文档';
  const totalPages = Math.max(1, Math.ceil(text.length / 1500));

  return {
    title,
    author: '未知作者',
    content: text,
    totalPages,
    format: 'txt',
    coverImage: '',
  };
}

export async function parseEPUBFile(file: File): Promise<ParsedDocument> {
  const text = await file.text();
  const title = file.name.replace(/\.epub$/i, '') || '未命名文档';
  
  let content = '';
  try {
    const parser = new DOMParser();
    const doc = parser.parseFromString(text, 'text/xml');
    content = doc.body?.textContent || text;
  } catch {
    content = text;
  }

  const totalPages = Math.max(1, Math.ceil(content.length / 1500));

  return {
    title,
    author: '未知作者',
    content,
    totalPages,
    format: 'epub',
    coverImage: '',
  };
}

export async function parseFile(file: File): Promise<ParsedDocument> {
  const name = file.name.toLowerCase();

  if (name.endsWith('.pdf')) {
    return parsePDFFile(file);
  } else if (name.endsWith('.docx') || name.endsWith('.doc')) {
    return parseWordFile(file);
  } else if (name.endsWith('.epub')) {
    return parseEPUBFile(file);
  } else if (name.endsWith('.txt')) {
    return parseTxtFile(file);
  }

  throw new Error('不支持的文件格式');
}

export function paginateContent(content: string, charsPerPage: number = 1500): string[] {
  const pages: string[] = [];
  const paragraphs = content.split(/\n\n+/);

  let currentPage = '';

  for (const para of paragraphs) {
    if (currentPage.length + para.length > charsPerPage && currentPage.length > 0) {
      pages.push(currentPage.trim());
      currentPage = para;
    } else {
      currentPage += (currentPage ? '\n\n' : '') + para;
    }
  }

  if (currentPage.trim()) {
    pages.push(currentPage.trim());
  }

  return pages.length > 0 ? pages : [content];
}

export function generateBookCover(title: string, format: string): string {
  const colors = [
    ['#3D2C1E', '#B8860B'],
    ['#2D4A3E', '#7A9B8C'],
    ['#4A3728', '#DAA520'],
    ['#1E3A5F', '#5B8FB9'],
    ['#5C2E2E', '#C27070'],
  ];
  const index = Math.abs(title.charCodeAt(0) + title.charCodeAt(title.length - 1)) % colors.length;
  const [bg, accent] = colors[index];

  const canvas = document.createElement('canvas');
  canvas.width = 200;
  canvas.height = 280;
  const ctx = canvas.getContext('2d');
  if (!ctx) return '';

  const gradient = ctx.createLinearGradient(0, 0, 0, 280);
  gradient.addColorStop(0, bg);
  gradient.addColorStop(1, adjustColor(bg, -20));
  ctx.fillStyle = gradient;
  ctx.fillRect(0, 0, 200, 280);

  ctx.fillStyle = 'rgba(255, 255, 255, 0.1)';
  ctx.fillRect(0, 0, 15, 280);

  ctx.fillStyle = accent;
  ctx.fillRect(25, 40, 3, 200);

  ctx.fillStyle = '#F5F1E8';
  ctx.font = 'bold 18px "Noto Serif SC", serif';
  ctx.textAlign = 'left';

  const displayTitle = title.length > 10 ? title.substring(0, 10) + '\n' + title.substring(10, 20) : title;
  const lines = displayTitle.split('\n');
  lines.forEach((line, i) => {
    ctx.fillText(line, 40, 80 + i * 28);
  });

  ctx.fillStyle = 'rgba(245, 241, 232, 0.7)';
  ctx.font = '12px "Noto Sans SC", sans-serif';
  ctx.fillText(format.toUpperCase(), 40, 250);

  return canvas.toDataURL('image/png');
}

function adjustColor(color: string, amount: number): string {
  const hex = color.replace('#', '');
  const r = Math.max(0, Math.min(255, parseInt(hex.substring(0, 2), 16) + amount));
  const g = Math.max(0, Math.min(255, parseInt(hex.substring(2, 4), 16) + amount));
  const b = Math.max(0, Math.min(255, parseInt(hex.substring(4, 6), 16) + amount));
  return `#${r.toString(16).padStart(2, '0')}${g.toString(16).padStart(2, '0')}${b.toString(16).padStart(2, '0')}`;
}
