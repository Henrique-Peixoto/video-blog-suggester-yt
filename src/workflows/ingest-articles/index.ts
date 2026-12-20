import { batchExec, type BatchSummary } from "../utils/batchExec";
import { getUnprocessedArticles, ingestArticle } from "./steps";

/**
 * Durable workflow that discovers un-ingested blog articles from the RSS feed
 * and ingests them.
 */
export async function ingestBlogArticlesWorkflow(): Promise<BatchSummary> {
  "use workflow";

  const articles = await getUnprocessedArticles();
  return await batchExec(articles, ingestArticle);
}
