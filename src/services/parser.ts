import type { PageContent, FileType } from '@/types';
import * as mammoth from 'mammoth';

let pdfjsLib: any = null;

async function getPdfJs() {
  if (!pdfjsLib) {
    pdfjsLib = await import('pdfjs-dist');
    pdfjsLib.GlobalWorkerOptions.workerSrc = '';
  }
  return pdfjsLib;
}

export async function parsePdf(file: ArrayBuffer): Promise<PageContent[]> {
  const pdfjs = await getPdfJs();
  const pdf = await pdfjs.getDocument({ data: file }).promise;
  const pages: PageContent[] = [];

  for (let i = 1; i <= pdf.numPages; i++) {
    const page = await pdf.getPage(i);
    const textContent = await page.getTextContent();
    let text = '';
    textContent.items.forEach((item: any) => {
      if (item.str) {
        text += item.str + ' ';
      }
    });
    const html = text
      .split('\n')
      .filter((l) => l.trim())
      .map((l) => `<p>${l.trim()}</p>`)
      .join('\n');

    pages.push({ page: i, text: text.trim(), html });
  }

  return pages;
}

export async function parseDocx(file: ArrayBuffer): Promise<PageContent[]> {
  const result = await mammoth.convertToHtml({ arrayBuffer: file });
  const html = result.value;
  const text = await mammoth.extractRawText({ arrayBuffer: file });

  const paragraphs = html
    .split(/<\/p>|<br\s*\/?>/)
    .filter((p) => p.replace(/<[^>]+>/g, '').trim());

  const charsPerPage = 2000;
  const pages: PageContent[] = [];
  let currentPage = 1;
  let currentHtml = '';
  let currentText = '';
  let charCount = 0;

  paragraphs.forEach((p) => {
    const cleanText = p.replace(/<[^>]+>/g, '').trim();
    if (!cleanText) return;

    const pContent = `<p>${p.replace(/^<p>/, '').replace(/<\/p>$/, '')}</p>`;
    if (charCount > 0 && charCount + cleanText.length > charsPerPage) {
      pages.push({
        page: currentPage,
        text: currentText.trim(),
        html: currentHtml,
      });
      currentPage++;
      currentHtml = '';
      currentText = '';
      charCount = 0;
    }
    currentHtml += pContent;
    currentText += cleanText + '\n';
    charCount += cleanText.length;
  });

  if (currentHtml) {
    pages.push({
      page: currentPage,
      text: currentText.trim(),
      html: currentHtml,
    });
  }

  return pages;
}

export async function parseEpub(file: ArrayBuffer): Promise<PageContent[]> {
  const ePub = (await import('epubjs')).default;
  const book = ePub(file);

  await book.ready;
  const spine = book.spine;
  const pages: PageContent[] = [];

  const spineLength = (spine as any).length || (spine as any).spineItems?.length || 0;
  for (let i = 0; i < spineLength; i++) {
    const section = spine.get(i);
    if (!section) continue;

    try {
      const doc = await section.load(book.load.bind(book));
      const text = (doc as any).innerText || (doc as any).textContent || '';
      const html = (doc as any).innerHTML || text;

      const charsPerPage = 2000;
      const paragraphs = html.split(/(?:<\/p>|<\/div>|<br\s*\/?>)/);
      const filtered = paragraphs.filter(
        (p: string) => p.replace(/<[^>]+>/g, '').trim()
      );

      let currentHtml = '';
      let currentText = '';
      let charCount = 0;

      filtered.forEach((p: string) => {
        const cleanText = p.replace(/<[^>]+>/g, '').trim();
        if (!cleanText) return;

        if (charCount > 0 && charCount + cleanText.length > charsPerPage) {
          pages.push({
            page: pages.length + 1,
            text: currentText.trim(),
            html: currentHtml,
          });
          currentHtml = '';
          currentText = '';
          charCount = 0;
        }
        currentHtml += `<p>${cleanText}</p>`;
        currentText += cleanText + '\n';
        charCount += cleanText.length;
      });

      if (currentHtml) {
        pages.push({
          page: pages.length + 1,
          text: currentText.trim(),
          html: currentHtml,
        });
      }
    } catch {
      // skip problematic sections
    }
  }

  return pages;
}

export async function parseDocument(
  file: ArrayBuffer,
  fileType: FileType
): Promise<PageContent[]> {
  switch (fileType) {
    case 'pdf':
      return parsePdf(file);
    case 'docx':
      return parseDocx(file);
    case 'epub':
      return parseEpub(file);
    default:
      throw new Error(`Unsupported file type: ${fileType}`);
  }
}

export function getFileType(fileName: string): FileType | null {
  const ext = fileName.split('.').pop()?.toLowerCase();
  switch (ext) {
    case 'pdf':
      return 'pdf';
    case 'docx':
    case 'doc':
      return 'docx';
    case 'epub':
      return 'epub';
    default:
      return null;
  }
}