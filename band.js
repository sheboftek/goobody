// The show of an open goobody: when every part wakes up, our music, and who meets whom in a mix. No screen in here, so it can be tested alone.
/** The hits of our wake-up music, the same as in the app. After 9.6 seconds the groove goes round and round, 120 beats a minute. */
export const SHOW = { legs: 0.5, tummy: 1.6, fake: 2.7, head: 4.1, dance: 6, end: 9.6, from: 9.6, to: 41.6, beat: 0.5, pair: 8 };
/** What the title says and who is awake. `n` is how many people a face has, 0 for a whole body. */
export function moment(t, n = 0) {
  const two = n === 2, at = two ? { head: 0.5, tummy: 4.1, legs: 99 } : SHOW, on = { head: t >= (two ? 0.5 : at.head), tummy: t >= at.tummy, legs: t >= at.legs };
  return { on, at, fake: t > SHOW.fake && t < SHOW.head ? (t - SHOW.fake) / 1.3 : 0, last: two ? "tummy" : "head", word: t < 0.5 ? "shh" : two ? (t < 2.7 ? "first" : t < 4.1 ? "wait" : "name") : t < 1.6 ? "first" : t < 2.7 ? "second" : t < 4.1 ? "wait" : "name", since: t < 0.5 ? 0 : two ? (t < 2.7 ? 0.5 : t < 4.1 ? 2.7 : 4.1) : t < 1.6 ? 0.5 : t < 2.7 ? 1.6 : t < 4.1 ? 2.7 : 4.1 };
}
/** A soft spring from nothing to one, a little too far on the way. */
export const pop = (t) => (t <= 0 ? 0.4 : t >= 0.42 ? 1 : 1 - 0.6 * Math.exp(-9 * t) * Math.cos(17 * t));

/** The music as its AAC packets, ready for a film: [one packet per 1024 samples]. */
export function packets(d) {
  const l = []; let i = 0, info = null; while (i + 7 <= d.length && d[i] === 0xff && (d[i + 1] & 0xf0) === 0xf0) {
    const head = d[i + 1] & 1 ? 7 : 9, n = ((d[i + 3] & 3) << 11) | (d[i + 4] << 3) | (d[i + 5] >> 5); if (n <= head || i + n > d.length) break;
    info ??= { kind: (d[i + 2] >> 6) + 1, rate: (d[i + 2] >> 2) & 15, ways: ((d[i + 2] & 1) << 2) | (d[i + 3] >> 6) }; l.push(d.subarray(i + head, i + n)); i += n;
  }
  if (!info || !l.length) return null; const hz = [96000, 88200, 64000, 48000, 44100, 32000, 24000, 22050, 16000][info.rate]; return { list: l, hz, ways: info.ways, asc: Uint8Array.of((info.kind << 3) | (info.rate >> 1), ((info.rate & 1) << 7) | (info.ways << 3)) };
}
/** The packets from one moment to another. The coder puts about 2112 samples of silence in front. */
export const cut = (a, from, seconds) => { const o = Math.round((from * a.hz + (from ? 2112 : 0)) / 1024); return { ...a, list: a.list.slice(o, o + Math.round((seconds * a.hz) / 1024)) }; };

/** The next person of a mix. `ours` are friends, the others are our own actors. Friends first as long as there is a person nobody saw. It always finds one, and it changes whenever it can. */
export function next(pool, seen, now, dice = Math.random) {
  const slots = Object.keys(pool), key = (m) => m.map((c) => c.id ?? c.url).join(), all = slots.reduce((l, s) => l.flatMap((m) => (pool[s].length ? pool[s].map((c) => [...m, c]) : [m])), [[]]), was = key(now), most = slots.filter((s) => pool[s].some((c) => c.ours)).length, us = (m) => m.filter((c) => c.ours).length;
  const other = all.filter((m) => key(m) !== was); if (!other.length) return now; const pick = (l) => l[Math.floor(dice() * l.length)];
  for (let round = 0; round < 2; round++) { const fresh = other.filter((m) => !seen.has(key(m))); for (let n = most; n >= Math.max(1, most - 1) || (n === 0 && !most); n--) { const l = fresh.filter((m) => us(m) === n); if (l.length) { const m = pick(l); seen.add(key(m)); return m; } } seen.clear(); }
  const m = pick(other); seen.add(key(m)); return m;
}
