import { NextResponse } from "next/server";
import { start } from "workflow/api";
import { ingestBlogArticlesWorkflow } from "@/workflows/ingest-articles";

/**
 * Triggers the blog article ingestion workflow asynchronously.
 */
export async function POST() {
  // TODO: unauthenticated POST lets anyone trigger RSS fetches and DB writes. Guard with session auth or a CRON_SECRET header check.
  const run = await start(ingestBlogArticlesWorkflow, []);

  return NextResponse.json(
    {
      runId: run.runId,
      status: "started",
    },
    { status: 202 },
  );
}
