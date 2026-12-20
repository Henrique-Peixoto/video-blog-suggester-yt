import * as cheerio from "cheerio";
import type { AnyNode } from "domhandler";
import { FatalError } from "workflow";

export interface ParsedArticle {
  thumbnailUrl: string;
  mainHtml: string;
  chunks: string[];
}

const BLOCK_TAGS = new Set([
  "p",
  "div",
  "section",
  "article",
  "aside",
  "header",
  "footer",
  "blockquote",
  "pre",
  "ul",
  "ol",
  "li",
  "h1",
  "h2",
  "h3",
  "h4",
  "h5",
  "h6",
  "table",
  "thead",
  "tbody",
  "tr",
  "dt",
  "dd",
  "figure",
  "figcaption",
  "hr",
  "br",
]);

const IGNORED_TAGS = new Set(["script", "style", "noscript"]);
const CELL_TAGS = new Set(["td", "th"]);

function extractNodeText($: cheerio.CheerioAPI, node: AnyNode): string {
  if (node.type === "text") {
    return node.data.replace(/\s+/g, " ");
  }

  if (node.type !== "tag") {
    return "";
  }

  const tag = node.tagName.toLowerCase();
  if (IGNORED_TAGS.has(tag)) {
    return "";
  }

  if (tag === "br") {
    return "\n";
  }

  if (tag === "pre") {
    return `\n${$(node).text().replace(/\r\n/g, "\n").trim()}\n`;
  }

  let out = "";
  for (const child of node.children ?? []) {
    out += extractNodeText($, child);
  }

  if (BLOCK_TAGS.has(tag)) {
    return `\n${out.trim()}\n`;
  }

  if (CELL_TAGS.has(tag)) {
    return ` ${out.trim()} `;
  }

  return out;
}

function normalizeChunkText(raw: string): string {
  return raw
    .split("\n")
    .map((line) => line.trimEnd())
    .join("\n")
    .replace(/\n{3,}/g, "\n\n")
    .trim();
}

/**
 * Splits article main HTML into plain-text chunks delimited by `h2` headings.
 * Text appearing before the first `h2` is preserved as its own leading chunk.
 */
export function chunkMainHtmlByH2(mainHtml: string): string[] {
  // ALERT: this HTML structure seems to tight, could be more generic
  const $ = cheerio.load(`<div id="__article_main_root__">${mainHtml}</div>`);
  const root = $("#__article_main_root__").get(0);
  if (!root || root.type !== "tag") {
    return [];
  }

  const chunks: string[] = [];
  let current = "";

  function flush(): void {
    const cleaned = normalizeChunkText(current);
    if (cleaned) {
      chunks.push(cleaned);
    }
    current = "";
  }

  function walk(node: AnyNode): void {
    if (node.type === "text") {
      current += node.data.replace(/\s+/g, " ");
      return;
    }

    if (node.type !== "tag") {
      return;
    }

    const tag = node.tagName.toLowerCase();
    if (IGNORED_TAGS.has(tag)) {
      return;
    }

    if (tag === "h2") {
      flush();
      const headingText = $(node).text().replace(/\s+/g, " ").trim();
      current = headingText ? `${headingText}\n\n` : "";
      return;
    }

    // Recurse into containers that wrap an h2 so chunk boundaries stay exact.
    if ($(node).find("h2").length > 0) {
      for (const child of node.children ?? []) {
        walk(child);
      }
      return;
    }

    current += extractNodeText($, node);
  }

  for (const child of root.children ?? []) {
    walk(child);
  }

  flush();

  return chunks;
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
