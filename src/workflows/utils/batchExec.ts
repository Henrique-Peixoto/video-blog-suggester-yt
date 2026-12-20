import { sleep } from "workflow";

export interface BatchSummary {
  total: number;
  succeeded: number;
  failed: number;
}

export async function batchExec<T>(
  items: T[], 
  fn: (batch: T) => Promise<unknown>, 
  { batchSize = 10, delayMs = 0 } = {}): Promise<BatchSummary>
{
  let totalSucceeded = 0;
  let totalFailed = 0;

  for (let i = 0; i < items.length; i += batchSize) {
    const batch = items.slice(i, i + batchSize);
    const outcomes = await Promise.allSettled(batch.map(fn));

    outcomes.forEach(outcome => {
      if (outcome.status === 'fulfilled') {
        totalSucceeded++;
      } else {
        console.error(outcome.reason);
        totalFailed++;
      }
    })

    if (delayMs > 0 && i + batchSize < items.length) {
      await sleep(delayMs);
    }
  }

  return {
    total: items.length,
    succeeded: totalSucceeded,
    failed: totalFailed
  }
}