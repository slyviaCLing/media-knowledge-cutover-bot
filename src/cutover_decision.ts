export type HandbookLane = "asset-ingestion" | "processing-jobs" | "creator-delivery";

export function chooseHandbookLane(question: string): HandbookLane {
  const words = question.toLowerCase();
  if (/(upload|asset|ingest|source)/.test(words)) return "asset-ingestion";
  if (/(encode|transcode|job|processing)/.test(words)) return "processing-jobs";
  return "creator-delivery";
}

export function cutoverAdvice(question: string): string {
  const lane = chooseHandbookLane(question);
  if (lane === "asset-ingestion") return "Verify the source asset record before moving ingestion traffic.";
  if (lane === "processing-jobs") return "Compare completed processing jobs before moving job traffic.";
  return "Keep the incumbent delivery path available until the creator receipt is confirmed.";
}
