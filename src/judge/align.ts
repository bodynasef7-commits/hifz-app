/** Edit distance between two unit sequences, with the substitutions split by kind. */
export type Diff = { distance: number; vowelOnly: boolean };

export function diffUnits(heard: readonly number[], expected: readonly number[], vowels: ReadonlySet<number>): Diff {
  const n = heard.length;
  const m = expected.length;
  if (n === 0) return { distance: m, vowelOnly: m > 0 && expected.every((u) => vowels.has(u)) };
  if (m === 0) return { distance: n, vowelOnly: heard.every((u) => vowels.has(u)) };
  // dp over distance, and whether every edit on the best path touched only vowels
  let prev = new Array<number>(m + 1);
  let prevV = new Array<boolean>(m + 1);
  let cur = new Array<number>(m + 1);
  let curV = new Array<boolean>(m + 1);
  prev[0] = 0;
  prevV[0] = true;
  for (let j = 1; j <= m; j++) {
    prev[j] = j;
    prevV[j] = prevV[j - 1] && vowels.has(expected[j - 1]);
  }
  for (let i = 1; i <= n; i++) {
    const h = heard[i - 1];
    cur[0] = i;
    curV[0] = prevV[0] && vowels.has(h);
    for (let j = 1; j <= m; j++) {
      const e = expected[j - 1];
      // match or substitute
      let best = prev[j - 1] + (h === e ? 0 : 1);
      let bestV = prevV[j - 1] && (h === e || (vowels.has(h) && vowels.has(e)));
      // heard an extra unit
      const ins = prev[j] + 1;
      const insV = prevV[j] && vowels.has(h);
      if (ins < best || (ins === best && insV && !bestV)) { best = ins; bestV = insV; }
      // missed an expected unit
      const del = cur[j - 1] + 1;
      const delV = curV[j - 1] && vowels.has(e);
      if (del < best || (del === best && delV && !bestV)) { best = del; bestV = delV; }
      cur[j] = best;
      curV[j] = bestV;
    }
    [prev, cur] = [cur, prev];
    [prevV, curV] = [curV, prevV];
  }
  return { distance: prev[m], vowelOnly: prev[m] > 0 && prevV[m] };
}

/** The closest legal form of a word: its distance relative to the form's length (0 = exact). */
export function scoreWord(heard: readonly number[], forms: readonly (readonly number[])[], vowels: ReadonlySet<number>) {
  let best = { ratio: Infinity, distance: Infinity, vowelOnly: false, form: 0 };
  forms.forEach((f, i) => {
    const d = diffUnits(heard, f, vowels);
    const ratio = d.distance / Math.max(f.length, heard.length, 1);
    if (ratio < best.ratio || (ratio === best.ratio && d.vowelOnly && !best.vowelOnly)) {
      best = { ratio, distance: d.distance, vowelOnly: d.vowelOnly, form: i };
    }
  });
  return best;
}
