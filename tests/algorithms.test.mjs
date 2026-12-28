import { test } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import { problems } from "../src/catalog.ts";
import { trace, cleanCode } from "../src/trace.ts";

const lexical = (n) => Array.from({ length: n }, (_, i) => i + 1).sort();
const expected = {
  35: [4, 1, 4],
  2616: [1, 0, 4],
  26: [4, 3, 1],
  27: [2, 5, 0],
  2016: [8, -1, 9],
  3423: [7, 5, 7],
  13: [1994, 58, 4],
  20: [true, false, true],
  58: [5, 2, 4],
  151: ["blue is sky the", "world hello", "one"],
  69: [2, 5, 0],
  2566: [99009, 99, 999],
  139: [true, true, false],
  2434: ["addb", "azz", "abc"],
  3445: [1, -1, -1],
  3442: [3, 1, -1],
  386: [13, 21, 8].map((n) => "[" + lexical(n).join(", ") + "]"),
  440: [22, 10, 17],
  3403: ["dbc", "g", "zxy"],
};
const run = (id, ...args) =>
  trace(
    problems.find((p) => p.id === id),
    args.map(String),
  ).at(-1).result;
test("one problem per Java file", () =>
  assert.deepEqual(
    problems.map((p) => p.file).sort(),
    fs.readdirSync("src/java").sort(),
  ));
for (const p of problems)
  test(p.name, () => {
    const code = cleanCode(fs.readFileSync("src/java/" + p.file, "utf8"));
    p.examples.forEach((example, i) => {
      const frames = trace(p, example);
      assert.equal(frames.at(-1).result, expected[p.id][i]);
      for (const frame of frames) {
        assert.ok(frame.text && frame.title && frame.rows.length);
        for (const line of frame.lines) assert.ok(code.includes(line), line);
      }
    });
  });
test("boundaries and validation", () => {
  assert.equal(run(35, "[3]", 0), 0);
  assert.equal(run(35, "[3]", 4), 1);
  assert.equal(run(35, "[3]", 3), 0);
  assert.equal(run(26, [1]), 1);
  assert.equal(run(2616, [7, 7, 8], 0), 0);
  assert.equal(run(3423, [3, 3]), 0);
  assert.equal(run(69, 2147483647), 46340);
  assert.equal(run(3403, "cab", 1), "cab");
  assert.equal(run(139, "cars", "car,ca,rs"), true);
  for (const args of [
    [35, "2,1", 0],
    [35, "1,1", 3],
    [139, "test", ""],
    [13, "IL"],
    [20, "a"],
    [3445, "111", 2],
    [440, 2, 4],
    [2616, [1, 2], 2],
    [3442, "zzz"],
  ])
    assert.throws(() => run(...args));
});
test("prefix counts agree with full dictionary ordering", () => {
  for (let n = 1; n < 75; n++)
    lexical(n).forEach((x, i) => assert.equal(run(440, n, i + 1), x));
});
test("sliding window matches exhaustive substring counts", () => {
  for (let bits = 0; bits < 128; bits++) {
    const s = bits.toString(2).padStart(7, "0");
    for (let k = 1; k <= 7; k++) {
      let best = -Infinity;
      for (let i = 0; i < s.length; i++)
        for (let j = i + k; j <= s.length; j++) {
          const ones = s.slice(i, j).replaceAll("0", "").length;
          const zeros = j - i - ones;
          for (const [a, b] of [
            [ones, zeros],
            [zeros, ones],
          ])
            if (a % 2 && b && !(b % 2)) best = Math.max(best, a - b);
        }
      if (Number.isFinite(best)) assert.equal(run(3445, s, k), best);
      else assert.throws(() => run(3445, s, k));
    }
  }
});
