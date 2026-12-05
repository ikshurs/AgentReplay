import { test } from "node:test";
import assert from "node:assert/strict";
import { computeTimeBounds, timelinePosition } from "./span-timing.ts";
import type { SpanOut } from "./api";

// Only the fields these functions read.
const span = (startMs: number, duration_ms: number) =>
  ({ started_at: new Date(startMs).toISOString(), duration_ms }) as SpanOut;

const place = (spans: SpanOut[], target: SpanOut) =>
  timelinePosition(target, computeTimeBounds(spans));

const near = (actual: number, expected: number) =>
  assert.ok(Math.abs(actual - expected) < 1e-9, `${actual} !~ ${expected}`);

const inside = (offsetPct: number, widthPct: number) => {
  assert.ok(offsetPct >= 0, `offset ${offsetPct} < 0`);
  assert.ok(offsetPct + widthPct <= 100 + 1e-9, `end ${offsetPct + widthPct} > 100`);
};

test("a final zero-duration span stays inside the track", () => {
  const whole = span(0, 1000);
  const last = span(1000, 0);
  const { offsetPct, widthPct } = place([whole, last], last);
  near(widthPct, 0.6);
  inside(offsetPct, widthPct);
});

test("a tiny span ending at the boundary stays inside the track", () => {
  const whole = span(0, 1000);
  const tiny = span(999, 1);
  const { offsetPct, widthPct } = place([whole, tiny], tiny);
  inside(offsetPct, widthPct);
});

test("an initial zero-duration span keeps offset 0 and minimum width", () => {
  const first = span(0, 0);
  const last = span(1000, 0);
  const { offsetPct, widthPct } = place([first, last], first);
  near(offsetPct, 0);
  near(widthPct, 0.6);
});

test("ordinary spans keep their offset and width", () => {
  const whole = span(0, 1000);
  const mid = span(200, 300);
  const { offsetPct, widthPct } = place([whole, mid], mid);
  near(offsetPct, 20);
  near(widthPct, 30);
});

test("a wide span ending at the boundary keeps its width", () => {
  const whole = span(0, 1000);
  const tail = span(500, 500);
  const { offsetPct, widthPct } = place([whole, tail], tail);
  near(offsetPct, 50);
  near(widthPct, 50);
});