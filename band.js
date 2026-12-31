// The show of an open goobody: when every part comes, the pack's music, and who meets whom in a jumble. No screen in here, so it can be tested alone.
/** Beats per minute of every pack, the same as in the app. */
export const BPM = { classics: 124, secret: 118, couples: 104, genz: 138, crush: 108, school: 128, besties: 122, star: 96, animals: 132, scary: 110, grandpa: 134, work: 116, family: 120, night: 92 };
export const songOf = (r) => (r.pack === "classics" && r.mode === "secret" ? "secret" : BPM[r.pack] ? r.pack : "classics");
/** Everything falls on a beat. Legs, tummy, a head that is only pretending, the head, then all three go crazy. */
export const times = (song) => { const b = 60 / BPM[song], L = 0.5; return { beat: b, legs: L, tummy: L + 2 * b, fake: L + 4 * b, head: L + 6 * b, crazy: L + 8 * b, from: L + 10 * b, to: L + 14 * b, end: L + 16 * b }; };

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

/** The next person of a jumble. `ours` are friends, the others are our own cast. Three friends as long as there is a person nobody saw, else two friends and one of the cast. It always finds one, and it changes whenever it can. */
export function next(pool, seen, now, dice = Math.random) {
  const slots = Object.keys(pool), key = (m) => m.map((c) => c.id ?? c.url).join(), all = slots.reduce((l, s) => l.flatMap((m) => (pool[s].length ? pool[s].map((c) => [...m, c]) : [m])), [[]]), was = key(now), most = slots.filter((s) => pool[s].some((c) => c.ours)).length, us = (m) => m.filter((c) => c.ours).length;
  const other = all.filter((m) => key(m) !== was); if (!other.length) return now; const pick = (l) => l[Math.floor(dice() * l.length)];
  for (let round = 0; round < 2; round++) { const fresh = other.filter((m) => !seen.has(key(m))); for (let n = most; n >= Math.max(1, most - 1) || (n === 0 && !most); n--) { const l = fresh.filter((m) => us(m) === n); if (l.length) { const m = pick(l); seen.add(key(m)); return m; } } seen.clear(); }
  const m = pick(other); seen.add(key(m)); return m;
}
