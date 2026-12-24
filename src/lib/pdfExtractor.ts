import { extractText } from "unpdf";

export interface ExtractedChapterChunk {
  chapterNumber: number;
  titleHint: string;
  text: string;
}

export async function extractPdfText(buffer: Buffer): Promise<{
  text: string;
  pages: string[];
  totalPages: number;
}> {
  try {
    const uint8 = new Uint8Array(buffer);
    const res = await extractText(uint8, { mergePages: false });
    const pages = Array.isArray(res.text)
      ? res.text.map((p) => p.trim())
      : [String(res.text || "").trim()];
    return {
      text: pages.filter(Boolean).join("\n\n").trim(),
      pages,
      totalPages: res.totalPages || pages.length || 1,
    };
  } catch (error) {
    console.warn("PDF text extraction failed:", error);
    return {
      text: "",
      pages: [],
      totalPages: 1,
    };
  }
}

/**
 * Splits a full school textbook PDF into individual chapters by detecting chapter headings
 * or grouping page batches cleanly when headings are scanned images.
 */
export function splitTextbookIntoChapters(
  pages: string[],
  bookTitle: string,
  maxChapters = 8
): ExtractedChapterChunk[] {
  if (pages.length === 0) {
    return [
      {
        chapterNumber: 1,
        titleHint: `${bookTitle} — Chapter 1`,
        text: "",
      },
    ];
  }

  const chapterHeadingRegex =
    /^(?:chapter|lesson|unit|अध्यायः?|पाठः?|प्रथमः|द्वितीयः|तृतीयः|चतुर्थः|पञ्चमः|षष्ठः|सप्तमः|अष्टमः)\s*[:.\-–—]?\s*([^\n]{0,80})/im;

  const chunks: ExtractedChapterChunk[] = [];
  let currentLines: string[] = [];
  let currentTitle = `${bookTitle} — Chapter 1`;

  for (let i = 0; i < pages.length; i++) {
    const pageText = pages[i] || "";
    const firstLines = pageText.split("\n").slice(0, 6).join("\n");
    const match = firstLines.match(chapterHeadingRegex);

    if (match && currentLines.join("\n").trim().length > 150) {
      chunks.push({
        chapterNumber: chunks.length + 1,
        titleHint: currentTitle,
        text: currentLines.join("\n\n").trim(),
      });
      if (chunks.length >= maxChapters - 1) {
        currentLines = pages.slice(i);
        currentTitle = match[0].trim() || `${bookTitle} — Chapter ${chunks.length + 1}`;
        break;
      }
      currentLines = [pageText];
      currentTitle = match[0].trim() || `${bookTitle} — Chapter ${chunks.length + 1}`;
    } else {
      if (match && chunks.length === 0 && currentLines.length === 0) {
        currentTitle = match[0].trim() || currentTitle;
      }
      currentLines.push(pageText);
    }
  }

  if (currentLines.join("\n").trim().length > 0) {
    chunks.push({
      chapterNumber: chunks.length + 1,
      titleHint: currentTitle,
      text: currentLines.join("\n\n").trim(),
    });
  }

  // If textbook had many pages without detectable text headings, group into balanced chapters
  if (chunks.length === 1 && pages.length >= 6) {
    const pagesPerChapter = Math.max(2, Math.ceil(pages.length / Math.min(4, maxChapters)));
    const grouped: ExtractedChapterChunk[] = [];
    for (let start = 0; start < pages.length; start += pagesPerChapter) {
      const slice = pages.slice(start, start + pagesPerChapter);
      const num = grouped.length + 1;
      grouped.push({
        chapterNumber: num,
        titleHint: `${bookTitle} — Chapter ${num} (Pages ${start + 1}-${Math.min(
          pages.length,
          start + pagesPerChapter
        )})`,
        text: slice.join("\n\n").trim(),
      });
      if (grouped.length >= maxChapters) break;
    }
    return grouped;
  }

  return chunks.length
    ? chunks
    : [{ chapterNumber: 1, titleHint: `${bookTitle} — Chapter 1`, text: "" }];
}
