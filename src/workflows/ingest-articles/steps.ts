import { FatalError } from "workflow";
import { db } from "@/db/db";
import { content } from "@/db/schemas/content";
import { chunks } from "@/db/schema";
import {
  parseArticleHtml,
  type ParsedArticle
} from "@/lib/articles/parse";
import Parser from "rss-parser";
import z from "zod";

const RSS_FEED_URL = "https://blog.webdevsimplified.com/rss.xml";

const feedItemSchema = z.object({
  title: z.string(),
  description: z.string(),
  link: z.url(),
  pubDate: z.coerce.date().refine(d => !Number.isNaN(d.getTime()))
})

export type FeedItem = z.infer<typeof feedItemSchema>;

/**
 * Fetches the blog RSS feed and returns articles not yet stored in `content`.
 */
export async function getUnprocessedArticles() {
  "use step";

  const parser = new Parser({ customFields: { item: ['description']}});
  const { items } = await parser.parseURL(RSS_FEED_URL);

  const existingUrls = await db.query.content.findMany({
    where: { type: "article" },
    columns: { url: true } // checking for existing URLs only
  }).then(data => data.map(r => r.url))

  return items.filter((item) => item.link && !(new Set(existingUrls).has(item.link)));
}

/**
 * Saves the HTML and feed item into the database
 */
async function insertFeedItemIntoDb(feedItem: FeedItem, parsed: ParsedArticle) {
  await db.transaction(async (tx) => {
    const [contentRow] = await tx
      .insert(content)
      .values({
        type: "article",
        title: feedItem.title,
        description: feedItem.description,
        publishDate: feedItem.pubDate,
        url: feedItem.link,
        thumbnailUrl: parsed.thumbnailUrl,
        content: parsed.mainHtml
      })
      .onConflictDoNothing()
      .returning({ id: content.id })

    if (contentRow?.id == null) {
      throw new FatalError(`Duplicate detected and failed to insert - ${feedItem.link}`)
    }

    if (parsed.chunks.length > 0) {
      const insertedChunks = await tx
        .insert(chunks)
        .values(
          parsed.chunks.map(textChunk => ({
            contentId: contentRow.id,
            startPosition: null,
            embedding: null,
            text: textChunk
          }))
        )
        .returning({ id: chunks.id })

      if (insertedChunks.length !== parsed.chunks.length) {
        throw new Error(`Expected ${parsed.chunks.length}, but inserted ${insertedChunks.length} for ${feedItem.link}`);
      }
    }
  })
}

/**
 * Fetches an article's HTML, extracts `<article> <main>` and `og:image`,
 * chunks the plain text by `h2`, and persists `content` and `chunks`.
 */
export async function ingestArticle(feedItem: Parser.Item): Promise<string> {
  "use step";

  const { error, data: item } = feedItemSchema.safeParse(feedItem);

  if (error) {
    throw new FatalError(`Failed to process RSS feed item ${feedItem.link} - ${error.message}`)
  }

  const response = await fetch(item.link);

  if (!response.ok) {
    const message = `Failed to fetch article ${item.link}: (${response.status} ${response.statusText})`;
    if (
      response.status >= 400 &&
      response.status < 500 &&
      response.status !== 408 &&
      response.status !== 429
    ) {
      throw new FatalError(message);
    }
    throw new Error(message);
  }

  const html = await response.text();
  const parsed = parseArticleHtml(html, item.link);
  await insertFeedItemIntoDb(item, parsed)

  return item.link;
}
