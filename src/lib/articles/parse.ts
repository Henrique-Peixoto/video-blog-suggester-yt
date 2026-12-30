import * as cheerio from "cheerio";
import { FatalError } from "workflow";

export interface ParsedArticle {
  thumbnailUrl: string;
  mainHtml: string;
  chunks: string[];
}

/**
 * Splits article main HTML into plain-text chunks delimited by `h2` headings.
 * Text appearing before the first `h2` is preserved as its own leading chunk.
 */
export function chunkMainHtmlByH2(mainHtml: string): string[] {
  const result: string[] = [];
  const $ = cheerio.load(mainHtml, null, false);
  const $main = $.root();

  let currentChunk = "";
  
  $main.children().each((_, el) => {
    const text = $(el).text().trim();
    
    if (el.name === "h2") {
      if (currentChunk.trim()) {
        result.push(currentChunk.trim());
      }

      currentChunk = "";
    }
    
    if (text) {
      currentChunk += `${text}\n\n`;
    }
  })
  
  if (currentChunk.trim()) {
    result.push(currentChunk.trim());
  }

  return result;
}

/**
 * Extracts the OG image, `<article> <main>` HTML, and `h2`-delimited text chunks.
 */
export function parseArticleHtml(html: string, articleUrl: string): ParsedArticle {
  const $ = cheerio.load(html);
  const mainHtml = $("article main").html();
  const thumbnailUrl = 
    $('meta[property="og:image"]').attr("content") ??
    $('meta[name="twitter:image"]').attr("content");

  if (mainHtml == null || thumbnailUrl == null) {
    throw new FatalError(`Failed to load HTML ${articleUrl}`);
  }

  const chunks = chunkMainHtmlByH2(mainHtml);

  return {
    thumbnailUrl,
    mainHtml,
    chunks
  };
}
