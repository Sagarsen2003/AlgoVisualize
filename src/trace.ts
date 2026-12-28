import type { Problem } from "./catalog.ts";

type Value = string | number | boolean;
export type Mark = "blue" | "teal" | "orange" | "dim" | "green" | "purple";
export type Pointer = [number, string, Mark];
export type Row = {
  cells: Value[];
  label?: string;
  points?: Pointer[];
  marks?: Record<number, Mark>;
  indexed?: boolean;
};
export type Frame = {
  title: string;
  text: string;
  lines: string[];
  rows: Row[];
  vars: Record<string, Value>;
  result?: Value;
};
export function cleanCode(source: string) {
  return source
    .split(/\r?\n/)
    .map((l) => l.split("//")[0].trimEnd())
    .filter((l) => l.trim() && !l.startsWith("import "))
    .join("\n");
}
function check(ok: unknown, message: string): asserts ok {
  if (!ok) throw Error(message);
}
function integer(x: string, low = 0, high = 9999) {
  check(
    /^-?\d+$/.test(x.trim()) && +x >= low && +x <= high,
    "Enter a whole number from " + low + " to " + high + ".",
  );
  return Number(x);
}
function range(
  start: number,
  end: number,
  color: Mark = "green",
): Record<number, Mark> {
  return Object.fromEntries(
    Array.from({ length: end - start }, (_, i) => [i + start, color]),
  );
}
function group(label: string, cells: Value[], marks?: Row["marks"]): Row {
  return { label, cells: [...cells], marks, indexed: false };
}
function frequencies(s: string) {
  const map: Record<string, number> = {};
  for (const c of s) map[c] = (map[c] ?? 0) + 1;
  return map;
}
export function trace(problem: Problem, inputs: string[]): Frame[] {
  const { id } = problem;
  const [s, v] = inputs,
    chars = [...s];
  const frames: Frame[] = [];
  function step(
    title: string,
    text: string,
    line: string,
    rows: Row[],
    vars: Frame["vars"] = {},
    result?: Value,
  ) {
    frames.push({ title, text, lines: line.split("|"), rows, vars, result });
  }
  function end(
    result: Value,
    text: string,
    line: string,
    rows: Row[],
    title = "Return the result",
  ) {
    step(title, text, line, rows, { return: result }, result);
  }
  check(s.trim(), "Enter a nonempty value.");
  if (problem.fields[0] === "nums") {
    const parts = s
      .trim()
      .replace(/^\[(.*)\]$/, "$1")
      .split(",");
    check(parts.length <= 14, "Use at most 14 comma-separated numbers.");
    const nums = parts.map((x) =>
      integer(x, id === 2616 ? 0 : id === 2016 ? 1 : -999, 999),
    );
    const n = nums.length;
    if (id === 35 || id === 26)
      check(
        nums.every(
          (x, i) => !i || (id === 35 ? x > nums[i - 1] : x >= nums[i - 1]),
        ),
        id === 35
          ? "Use strictly increasing numbers without duplicates."
          : "Sort the numbers in ascending order first.",
      );
    if (id === 35) {
      const target = integer(v, -999, 999);
      let left = 0,
        right = n - 1;
      while (left <= right) {
        const mid = Math.floor((left + right) / 2),
          x = nums[mid];
        const row: Row = {
          cells: nums,
          points: [
            [left, "left", "teal"],
            [mid, "mid", "blue"],
            [right, "right", "orange"],
          ],
          marks: { ...range(0, left, "dim"), ...range(right + 1, n, "dim") },
        };
        const vars = { left, mid, right };
        step(
          frames.length ? "Recalculate the midpoint" : "Initialize the search",
          frames.length
            ? "The remaining range runs from index " +
                left +
                " to " +
                right +
                ". Its middle index is " +
                mid +
                ", which holds " +
                x +
                "."
            : "Set left to 0 and right to " +
                right +
                ". The middle index is " +
                mid +
                ", so we compare nums[" +
                mid +
                "] = " +
                x +
                " with the target " +
                target +
                ".",
          frames.length ? "int mid" : "int left|int right|int mid",
          [row],
          vars,
        );
        if (x === target) {
          end(
            mid,
            "The value at index " +
              mid +
              " equals " +
              target +
              ". Return the index of this match.",
            "return mid",
            [{ cells: nums, points: [[mid, "found", "green"]] }],
            "Target found",
          );
          break;
        }
        const goRight = x < target;
        const text = goRight
          ? x +
            " is less than " +
            target +
            ". Discard indices " +
            left +
            " through " +
            mid +
            " and move left to " +
            (mid + 1) +
            "."
          : x +
            " is greater than " +
            target +
            ". Discard indices " +
            mid +
            " through " +
            right +
            " and move right to " +
            (mid - 1) +
            ".";
        if (goRight) left = mid + 1;
        else right = mid - 1;
        step(
          goRight ? "Search the right half" : "Search the left half",
          text,
          goRight ? "left = mid" : "right = mid",
          [
            {
              cells: nums,
              points:
                left <= right
                  ? [
                      [left, "left", "teal"],
                      [right, "right", "orange"],
                    ]
                  : [],
              marks: {
                ...range(0, left, "dim"),
                ...range(right + 1, n, "dim"),
              },
            },
          ],
          { left, right },
        );
      }
      if (left > right)
        end(
          left,
          "The pointers have crossed. Inserting " +
            target +
            " at index " +
            left +
            " keeps the array sorted. The diagram previews this insertion.",
          "return left",
          [
            {
              cells: nums.toSpliced(left, 0, target),
              points: [[left, "insert", "green"]],
            },
          ],
          "Insertion position found",
        );
    }
    if (id === 26 || id === 27) {
      const distinct = id === 26,
        val = distinct ? 0 : integer(v, -999, 999);
      let k = distinct ? 1 : 0;
      step(
        distinct ? "Keep the first value" : "Start with an empty prefix",
        distinct
          ? "The first value is unique so far. Read from the next position."
          : "Write retained elements from index 0. Skip every occurrence of " +
              val +
              ".",
        distinct ? "int uniqueIndex" : "int k",
        [
          {
            cells: [...nums],
            points: [[0, distinct ? "unique" : "k", "teal"]],
          },
        ],
        distinct ? { uniqueIndex: 0 } : { k },
      );
      for (let i = k; i < n; i++) {
        const x = nums[i],
          keep = distinct ? nums[k - 1] !== x : x !== val;
        const pos = k;
        if (keep) nums[k++] = x;
        step(
          keep ? "Keep " + x : "Skip " + x,
          keep
            ? "Write " +
                x +
                " at index " +
                pos +
                ". The retained prefix now has length " +
                k +
                "."
            : distinct
              ? x +
                " matches the last unique value. Keep the write pointer in place."
              : x + " equals the value to remove. Leave k unchanged.",
          distinct
            ? keep
              ? "uniqueIndex++|nums[uniqueIndex] ="
              : "if (nums[i]"
            : keep
              ? "nums[k] =|k++"
              : "if (nums[i]",
          [
            {
              cells: [...nums],
              points: [
                [distinct ? k - 1 : k, distinct ? "unique" : "k", "teal"],
                [i, "i", "blue"],
              ],
              marks: range(0, k),
            },
          ],
          distinct ? { i, uniqueIndex: k - 1 } : { i, k },
        );
      }
      end(
        k,
        "The first " +
          k +
          " positions hold [" +
          nums.slice(0, k).join(", ") +
          "]. Anything after that prefix is ignored.",
        distinct ? "return uniqueIndex" : "return k",
        [{ cells: nums, marks: { ...range(0, k), ...range(k, n, "dim") } }],
      );
    }
    if (id === 2016 || id === 3423) {
      check(n >= 2, "Use at least two numbers.");
      const circular = id === 3423;
      let best = circular ? 0 : -1,
        min = 0,
        pair: number[] = [];
      step(
        circular ? "Start at index zero" : "Track the first minimum",
        circular
          ? "Check each value against its next neighbor, including the wrap back to index zero."
          : "Start with a minimum of " +
              nums[0] +
              ". Keep −1 until a positive gain appears.",
        circular ? "int maxDifference" : "int minVal|int maxDiff",
        [{ cells: nums, points: [[0, circular ? "i" : "min", "teal"]] }],
        { best },
      );
      for (let i = circular ? 0 : 1; i < n; i++) {
        const a = circular ? i : min,
          b = circular ? (i + 1) % n : i;
        const diff = circular ? Math.abs(nums[b] - nums[a]) : nums[b] - nums[a];
        if (diff > best && diff > 0) {
          best = diff;
          pair = [a, b];
        }
        if (!circular && diff <= 0) min = i;
        step(
          circular
            ? b
              ? "Compare neighbors"
              : "Wrap around"
            : diff <= 0
              ? "Update the minimum"
              : "Measure the gain",
          circular
            ? "The absolute gap between " +
                nums[a] +
                " and " +
                nums[b] +
                " is " +
                diff +
                ". The largest gap so far is " +
                best +
                "."
            : diff <= 0
              ? nums[i] + " becomes the new minimum for future comparisons."
              : nums[b] +
                " − " +
                nums[a] +
                " = " +
                diff +
                ". The best gain so far is " +
                best +
                ".",
          circular
            ? "int nextIndex|int difference|maxDifference = Math"
            : diff > 0
              ? "maxDiff = Math"
              : "minVal = nums[i]",
          [
            {
              cells: nums,
              points: [
                [circular ? a : min, circular ? "i" : "min", "teal"],
                [b, circular ? "next" : "i", "blue"],
              ],
            },
          ],
          circular
            ? { i, nextIndex: b, best }
            : { minVal: nums[min], maxDiff: best },
        );
      }
      end(
        best,
        best === -1
          ? "No later number was strictly larger than an earlier one."
          : pair.length
            ? "Indices " +
              pair.join(" and ") +
              " give the largest difference of " +
              best +
              "."
            : "All adjacent values are equal.",
        circular ? "return maxDifference" : "return maxDiff",
        [
          {
            cells: nums,
            marks: Object.fromEntries(pair.map((i) => [i, "green"])),
          },
        ],
      );
    }
    if (id === 2616) {
      const p = integer(v, 0, Math.floor(n / 2));
      nums.sort((a, b) => a - b);
      let l = 0,
        r = nums[n - 1] - nums[0],
        answer = r,
        winning: Row = { cells: nums };
      step(
        "Sort the numbers",
        "Try adjacent values first. The largest possible difference is " +
          r +
          ".",
        "Arrays.sort",
        [{ cells: nums }],
        { left: l, right: r, p },
      );
      while (l <= r) {
        const mid = Math.floor((l + r) / 2),
          marks: Record<number, Mark> = {};
        let pairs = 0;
        for (let i = 0; i < n - 1;) {
          if (nums[i + 1] - nums[i] <= mid) {
            marks[i] = marks[i + 1] = (
              ["teal", "blue", "orange", "purple"] as Mark[]
            )[pairs % 4];
            pairs++;
            i += 2;
          } else i++;
        }
        const ok = pairs >= p,
          row = { cells: nums, marks };
        step(
          "Test a limit of " + mid,
          "Pair unused neighbors with a gap of at most " +
            mid +
            ". We can make " +
            pairs +
            " of the required " +
            p +
            " pairs. " +
            (ok ? "Try a smaller limit." : "Try a larger limit."),
          "nums[i + 1] - nums[i]|if (isValid|" +
            (ok ? "right = mid" : "left = mid"),
          [row],
          { left: l, mid, right: r, pairs },
        );
        if (ok) {
          answer = mid;
          winning = row;
          r = mid - 1;
        } else l = mid + 1;
      }
      end(
        answer,
        "The smallest limit that permits at least " +
          p +
          " disjoint pairs is " +
          answer +
          ".",
        "return result",
        [winning],
      );
    }
  } else {
    check(s.length <= 24, "Use at most 24 characters for a readable diagram.");
    if ([139, 2434, 3442, 3403].includes(id))
      check(/^[a-z]+$/.test(s), "Use lowercase letters a–z only.");
    if (id === 13) {
      check(
        /^M{0,3}(CM|CD|D?C{0,3})(XC|XL|L?X{0,3})(IX|IV|V?I{0,3})$/.test(s),
        "Enter a valid uppercase Roman numeral from I to MMMCMXCIX.",
      );
      const map: Record<string, number> = {
        I: 1,
        V: 5,
        X: 10,
        L: 50,
        C: 100,
        D: 500,
        M: 1000,
      };
      let sum = 0;
      chars.forEach((c, i) => {
        const x = map[c],
          next = map[chars[i + 1]],
          sub = x < next;
        sum += sub ? -x : x;
        step(
          (sub ? "Subtract " : "Add ") + x,
          c +
            " is worth " +
            x +
            ". " +
            (sub
              ? "It precedes the larger " + chars[i + 1] + ", so subtract it."
              : next
                ? "The next symbol is no larger, so add it."
                : "Add the final symbol.") +
            " The total is " +
            sum +
            ".",
          sub ? "result -=" : "result +=",
          [
            {
              cells: chars,
              points: [
                [i, "current", "blue"],
                [i + 1, "next", "orange"],
              ],
              marks: range(0, i, "dim"),
            },
            group(
              "Values",
              chars.map((x) => map[x]),
              { [i]: "blue" },
            ),
          ],
          { currentVal: x, result: sum },
        );
      });
      end(sum, s + " represents " + sum + ".", "return result", [
        group("Total", [sum], { 0: "green" }),
      ]);
    }
    if (id === 20) {
      check(
        /^[(){}\[\]]+$/.test(s),
        "Use only parentheses, square brackets and braces.",
      );
      let rest = s;
      step(
        "Look for neighboring pairs",
        "Scan for adjacent (), [] or {}. Removing these pairs exposes any matching outer brackets.",
        "while (s.contains",
        [{ cells: chars }],
        { length: s.length },
      );
      while (/\(\)|\[\]|\{\}/.test(rest)) {
        for (const pair of ["()", "[]", "{}"]) {
          if (!rest.includes(pair)) continue;
          const before = rest,
            marks: Record<number, Mark> = {};
          for (let i = 0; i < rest.length - 1; i++)
            if (rest.slice(i, i + 2) === pair) marks[i] = marks[i + 1] = "blue";
          rest = rest.replaceAll(pair, "");
          step(
            "Remove " + pair,
            "Remove every adjacent " +
              pair +
              " pair in this pass. " +
              (rest ? "New pairs may now touch." : "No brackets remain."),
            'replace("' + pair + '"',
            [{ cells: [...before], marks }, group("Remaining", [...rest])],
            { length: rest.length },
          );
        }
      }
      end(
        !rest,
        rest
          ? "No matching neighbors remain, but there are still brackets left."
          : "All brackets have been matched and removed.",
        "return s.isEmpty()",
        [group("Remaining", [...rest])],
        rest ? "Unmatched brackets" : "Balanced brackets",
      );
    }
    if (id === 58 || id === 151) {
      check(/^[a-zA-Z ]+$/.test(s), "Use letters and spaces only.");
      const trimmed = s.trim(),
        start = s.indexOf(trimmed);
      step(
        "Trim the ends",
        "Remove any outer spaces. The trimmed string contains " +
          trimmed.length +
          " characters.",
        "s.trim()",
        [
          {
            cells: chars,
            marks: {
              ...range(0, start, "dim"),
              ...range(start + trimmed.length, s.length, "dim"),
            },
          },
        ],
        { length: trimmed.length },
      );
      if (id === 58) {
        const last = trimmed.lastIndexOf(" "),
          count = trimmed.length - last - 1;
        const row: Row = {
          cells: [...trimmed],
          marks: range(last + 1, trimmed.length),
        };
        step(
          "Locate the final space",
          last === -1
            ? "There is only one word, so the space index is −1."
            : "The final space is at index " +
                last +
                ". Count the letters to its right.",
          "lastIndexOf",
          [{ ...row, points: [[last, "space", "blue"]] }],
          { lastSpaceIndex: last },
        );
        end(
          count,
          "“" +
            trimmed.slice(last + 1) +
            "” has " +
            trimmed.length +
            " − (" +
            last +
            ") − 1 = " +
            count +
            " letters.",
          "return s.length",
          [row],
        );
      } else {
        const words = trimmed.split(/ +/),
          result: string[] = [];
        step(
          "Split into words",
          "Each run of spaces separates two words.",
          "s.split",
          [{ cells: words }],
          { words: words.length },
        );
        for (let i = words.length - 1; i >= 0; i--) {
          result.push(words[i]);
          step(
            "Append “" + words[i] + "”",
            i
              ? "Add this word and a space before moving left."
              : "Add the first word without a trailing space.",
            "reversed.append(words",
            [
              { cells: words, points: [[i, "i", "blue"]] },
              group("Output", result, range(0, result.length)),
            ],
            { i },
          );
        }
        end(
          result.join(" "),
          "All words are in reverse order with single spaces.",
          "return reversed",
          [group("Output", result)],
        );
      }
    }
    if (id === 69) {
      const x = integer(s, 0, 2147483647),
        root = Math.sqrt(x),
        ans = Math.floor(root);
      step(
        "Compute the square root",
        "Math.sqrt produces a double. Here the square root of " +
          x +
          " is " +
          Number(root.toFixed(6)) +
          (ans === root ? "." : " (rounded for display)."),
        "output = Math.sqrt",
        [
          group("Square root", ["√" + x, "→", Number(root.toFixed(6))], {
            2: "blue",
          }),
        ],
        { x },
      );
      end(
        ans,
        "Casting to int drops any fractional digits. " +
          ans +
          "² ≤ " +
          x +
          " < " +
          (ans + 1) +
          "².",
        "return (int)",
        [
          group("Bounds", [ans + "²", "≤", x, "<", ans + 1 + "²"], {
            0: "green",
            2: "blue",
          }),
        ],
      );
    }
    if (id === 2566) {
      check(
        /^[1-9]\d{0,8}$/.test(s),
        "Use a positive integer with up to nine digits and no leading zero.",
      );
      const from = chars.find((x) => x !== "9"),
        max = from ? s.replaceAll(from, "9") : s,
        min = s.replaceAll(s[0], "0");
      const changed = (t: string) =>
        Object.fromEntries(
          chars.flatMap((x, i) => (x === t[i] ? [] : [[i, "green" as Mark]])),
        );
      const hi = group("Maximum", [...max], changed(max)),
        lo = group("Minimum", [...min], changed(min));
      step(
        "Maximize the digits",
        from
          ? "Replace every " +
              from +
              " with 9 to increase the earliest possible digit."
          : "Every digit is already 9.",
        "maxStr =",
        [group("Original", chars), hi],
        { maxStr: max },
      );
      step(
        "Minimize the digits",
        "Start again from the input. Replace every " +
          s[0] +
          " with 0. Leading zeros are allowed.",
        "minStr =",
        [group("Original", chars), lo],
        { minStr: min },
      );
      end(
        +max - +min,
        Number(max) + " − " + Number(min) + " = " + (+max - +min) + ".",
        "return maxValue",
        [hi, lo],
      );
    }
    if (id === 139) {
      check(
        /^[a-z]+(\s*,\s*[a-z]+)*$/.test(v) && v.length <= 100,
        "Use comma-separated lowercase words, up to 100 characters.",
      );
      const dict = new Set(v.split(/\s*,\s*/)),
        dp: boolean[] = Array(s.length + 1).fill(false);
      dp[0] = true;
      const table = (checked = s.length) =>
        group(
          "dp · prefix lengths",
          dp.map((x, i) => (x ? i + " ✓" : i + (i <= checked ? " ×" : " ·"))),
          Object.fromEntries(dp.flatMap((x, i) => (x ? [[i, "green"]] : []))),
        );
      step(
        "Start with the empty prefix",
        "Length 0 is reachable. Look for words from this dictionary: " +
          [...dict].join(", ") +
          ".",
        "dp[0] =",
        [{ cells: chars }, table(0)],
        { "dp[0]": true },
      );
      for (let i = 1; i <= s.length; i++) {
        let j = 0;
        for (; j < i; j++)
          if (dp[j] && dict.has(s.slice(j, i))) {
            dp[i] = true;
            break;
          }
        step(
          "Check prefix “" + s.slice(0, i) + "”",
          dp[i]
            ? "Length " +
                j +
                " is reachable and “" +
                s.slice(j, i) +
                "” is in the dictionary. Mark length " +
                i +
                " reachable."
            : "No reachable split leaves a dictionary word ending here. Keep dp[" +
                i +
                "] false.",
          dp[i] ? "dp[i] = true" : "if (dp[j]",
          [
            {
              cells: chars,
              marks: range(dp[i] ? j : 0, i, dp[i] ? "green" : "orange"),
            },
            table(i),
          ],
          { i, ["dp[" + i + "]"]: dp[i] },
        );
      }
      end(
        dp[s.length],
        dp[s.length]
          ? "The full length is reachable, so the string can be segmented."
          : "The final length is unreachable. No sequence of dictionary words covers the input.",
        "return dp",
        [table()],
      );
    }
    if (id === 2434) {
      const suffix = [...chars],
        stack: string[] = [],
        out: string[] = [];
      for (let i = s.length - 2; i >= 0; i--)
        suffix[i] = chars[i] < suffix[i + 1] ? chars[i] : suffix[i + 1];
      step(
        "Find suffix minima",
        "Read from right to left. Each lower cell gives the smallest letter at or after its index.",
        "minRight[i] =",
        [group("Input", chars), group("Smallest remaining", suffix)],
        { smallest: suffix[0] },
      );
      chars.forEach((c, i) => {
        const next = suffix[i + 1] ?? "—";
        const rows = () => [
          group("Unread", chars.slice(i + 1)),
          group("Stack · top at right", stack, { [stack.length - 1]: "blue" }),
          group("Paper", out, range(0, out.length)),
        ];
        stack.push(c);
        step(
          "Push “" + c + "”",
          next === "—"
            ? "The input is exhausted. Empty the stack."
            : "The smallest unread letter is “" +
                next +
                "”. " +
                (c > next
                  ? "Wait for that smaller letter."
                  : "The top is safe to print."),
          "t.push(s.",
          rows(),
          { i, next },
        );
        while (stack.length && (i === s.length - 1 || stack.at(-1)! <= next)) {
          const top = stack.pop()!;
          out.push(top);
          step(
            "Print “" + top + "”",
            next === "—"
              ? "Pop the next letter from the stack."
              : "“" +
                  top +
                  "” is no larger than “" +
                  next +
                  "”, so print it now.",
            "paper.append",
            rows(),
            { i, next },
          );
        }
      });
      end(
        out.join(""),
        "The stack is empty. The paper holds the smallest possible string.",
        "return paper",
        [group("Paper", out)],
      );
    }
    if (id === 3442) {
      const freq = frequencies(s),
        keys = Object.keys(freq).sort();
      check(
        keys.some((k) => freq[k] % 2) && keys.some((k) => !(freq[k] % 2)),
        "Include both an odd and a positive even letter count.",
      );
      let odd = 0,
        even = s.length + 1;
      const counts = keys.map((k) => k + " × " + freq[k]);
      step(
        "Count the letters",
        "Count each letter once per occurrence. Ignore letters that do not appear.",
        "freq[ch",
        [group("Input", chars), group("Frequency", counts)],
      );
      keys.forEach((k, i) => {
        const f = freq[k];
        if (f % 2) odd = Math.max(odd, f);
        else even = Math.min(even, f);
        step(
          "Check the count of “" + k + "”",
          f +
            " is " +
            (f % 2
              ? "odd. Keep the largest odd count."
              : "even. Keep the smallest even count."),
          f % 2 ? "maxOdd = Math" : "minEven = Math",
          [group("Frequency", counts, { [i]: "blue" })],
          { maxOdd: odd || "—", minEven: even > s.length ? "—" : even },
        );
      });
      end(
        odd - even,
        odd + " − " + even + " = " + (odd - even) + ".",
        "return maxOdd",
        [group("Odd minus even", [odd, "−", even], { 0: "teal", 2: "orange" })],
      );
    }
    if (id === 3445) {
      check(/^[0-4]{3,16}$/.test(s), "Use 3 to 16 digits from 0 to 4.");
      const k = integer(v, 1, s.length),
        digits = [...new Set(chars)].sort(),
        freq = frequencies(s);
      let answer = -Infinity,
        winner: Row = { cells: chars };
      step(
        "Choose ordered digit pairs",
        "Try each possible odd digit a and even digit b. Skip absent digits and those that cannot supply two copies of b. Each window needs at least " +
          k +
          " characters.",
        "for (char a|for (char b",
        [{ cells: chars }],
        { k },
      );
      for (const a of digits)
        for (const b of digits) {
          if (a === b || freq[b] < 2) continue;
          const best = Array(4).fill(Infinity),
            starts = Array(4).fill(-1);
          let A = 0,
            B = 0,
            pa = 0,
            pb = 0,
            l = 0;
          for (let r = 0; r < s.length; r++) {
            A += Number(s[r] === a);
            B += Number(s[r] === b);
            while (r + 1 - l >= k && B - pb >= 2) {
              const state = (pa % 2) * 2 + (pb % 2);
              if (pa - pb < best[state]) {
                best[state] = pa - pb;
                starts[state] = l;
              }
              pa += Number(s[l] === a);
              pb += Number(s[l] === b);
              l++;
            }
            if (r + 1 < k || B < 2) continue;
            const target = ((A % 2) * 2 + (B % 2)) ^ 2,
              start = starts[target],
              score = A - B - best[target];
            const row: Row = {
              cells: chars,
              marks: range(
                Math.max(0, start),
                r + 1,
                start < 0 ? "dim" : "green",
              ),
              points: [
                [start, "start", "teal"],
                [r, "end", "blue"],
              ],
            };
            if (score > answer) {
              answer = score;
              winner = row;
            }
            step(
              "Try a = " + a + " and b = " + b,
              "At index " +
                r +
                ", look for prefix state " +
                target.toString(2).padStart(2, "0") +
                " to get odd " +
                a +
                "s and even " +
                b +
                "s. " +
                (start < 0
                  ? "No eligible prefix has this state."
                  : "“" +
                    s.slice(start, r + 1) +
                    "” gives (" +
                    A +
                    " − " +
                    B +
                    ") − (" +
                    best[target] +
                    ") = " +
                    score +
                    "."),
              start < 0 ? "int targetStatus" : "ans = Math",
              [
                row,
                group(
                  "Best prefix difference",
                  best.map(
                    (x, i) =>
                      i.toString(2).padStart(2, "0") +
                      " → " +
                      (isFinite(x) ? x : "∞"),
                  ),
                  { [target]: "blue" },
                ),
              ],
              { a, b, k, best: isFinite(answer) ? answer : "—" },
            );
          }
        }
      check(
        isFinite(answer),
        "No qualifying substring. Include an odd count and a positive even count in a window of length at least k.",
      );
      end(
        answer,
        "The highlighted window achieves the best difference across all ordered pairs.",
        "return (ans",
        [winner],
      );
    }
    if (id === 386) {
      const n = integer(s, 1, 50),
        result: number[] = [];
      function visit(x: number) {
        result.push(x);
        const parent = Math.floor(x / 10),
          siblings = Array.from(
            { length: 10 },
            (_, i) => parent * 10 + i,
          ).filter((v) => v && v <= n);
        step(
          "Visit " + x,
          parent
            ? "Append " +
                (x % 10) +
                " to prefix " +
                parent +
                ". Record " +
                x +
                " before exploring its children."
            : "Visit root " +
                x +
                ". Explore numbers beginning with this digit before moving to the next root.",
          "result.add",
          [
            group(parent ? "Children of " + parent : "Roots", siblings, {
              [siblings.indexOf(x)]: "blue",
            }),
            group("Traversal", result, { [result.length - 1]: "green" }),
          ],
          { curr: x, n },
        );
        for (let i = 0; i < 10 && 10 * x + i <= n; i++) visit(10 * x + i);
      }
      for (let i = 1; i <= Math.min(9, n); i++) visit(i);
      end(
        "[" + result.join(", ") + "]",
        "All " + n + " numbers have been visited in prefix order.",
        "return result",
        [group("Traversal", result)],
      );
    }
    if (id === 440) {
      const n = integer(s, 1, 999999),
        k = integer(v, 1, n);
      let curr = 1,
        remaining = k - 1;
      step(
        "Start at prefix 1",
        "The first number already occupies one position. Move forward " +
          remaining +
          " more positions.",
        "int curr|k = k - 1",
        [group("Prefix", [1], { 0: "blue" })],
        { n, k },
      );
      while (remaining > 0) {
        let steps = 0;
        const levels: string[] = [];
        for (let a = curr, b = a + 1; a <= n; a *= 10, b *= 10) {
          const hi = Math.min(n + 1, b);
          steps += hi - a;
          levels.push(hi - a === 1 ? String(a) : a + "–" + (hi - 1));
        }
        const skip = steps <= remaining,
          prev = curr;
        if (skip) {
          curr++;
          remaining -= steps;
        } else {
          curr *= 10;
          remaining--;
        }
        step(
          skip ? "Skip the subtree" : "Descend one level",
          "Prefix " +
            prev +
            " covers " +
            steps +
            " numbers. " +
            (skip
              ? "Skip all of them and move to sibling " + curr + "."
              : "The answer lies inside this branch. Visit its first child, " +
                curr +
                "."),
          "long steps = countSteps|" + (skip ? "curr++" : "curr *="),
          [
            group("Levels under " + prev, levels),
            group("Move", [prev, "→", curr], { 2: "blue" }),
          ],
          { steps, curr, remaining },
        );
      }
      end(
        curr,
        "No moves remain. Position " + k + " holds " + curr + ".",
        "return curr",
        [group("Position " + k, [curr], { 0: "green" })],
      );
    }
    if (id === 3403) {
      const friends = integer(v, 1, s.length),
        limit = s.length - friends + 1;
      let best = "",
        pos = 0;
      if (friends > 1) {
        for (let i = 0; i < s.length; i++) {
          const part = s.slice(i, i + limit),
            better = part > best;
          if (better) {
            best = part;
            pos = i;
          }
          step(
            "Consider “" + part + "”",
            "Leave room for " +
              (friends - 1) +
              " other parts. Take up to " +
              limit +
              " letters from index " +
              i +
              ". " +
              (better
                ? "This is the new largest piece."
                : "The current best still wins."),
            "String subString|subString.compareTo",
            [
              { cells: chars, marks: range(i, i + part.length, "blue") },
              group("Best", [...best]),
            ],
            { i, limit, best },
          );
        }
      } else {
        best = s;
        step(
          "Check the number of friends",
          "With a single friend, the word cannot be split.",
          "if (numFriends",
          [{ cells: chars }],
          { friends },
        );
      }
      end(
        best,
        "The largest possible piece is “" + best + "”.",
        friends === 1 ? "return word" : "return result",
        [{ cells: chars, marks: range(pos, pos + best.length) }],
      );
    }
  }
  return frames;
}
