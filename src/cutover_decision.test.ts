import test from "node:test";
import assert from "node:assert/strict";
import { cutoverAdvice } from "./cutover_decision.ts";

test("processing questions preserve the job comparison step during cutover", () => {
  assert.equal(
    cutoverAdvice("Which processing job should we compare after transcode?"),
    "Compare completed processing jobs before moving job traffic.",
  );
});
