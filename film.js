// The camera of the web page: shows only your part, writes a small H.264 film like the app does, and plays goobodies.
import { cut, moment, packets, pop, SHOW } from "./band.js"; import { st } from "./stickers.js";
const W = 1080, H = 1920, NECK = 0.232, WAIST = 0.445, M = 0.05, BAND = { head: [0, NECK], tummy: [NECK, WAIST], legs: [WAIST, 1], one: [0, 1], two: [0, 1] }, SECONDS = 2.1;
const INK = "#201337", CREAM = "#fffbed", COLOUR = { head: "#cabbff", tummy: "#5b6cff", legs: "#ffdb33", one: "#cabbff", two: "#5b6cff" };
const strip = (s) => { const [a, b] = BAND[s]; return [Math.max(0, a - (a ? M : 0)), Math.min(1, b + (b < 1 ? M : 0))]; };
const outline = globalThis.Path2D && new Path2D("M528 70c-84 0-128 66-128 158 0 82 36 142 76 170v52c-20 26-118 30-146 64-34 40-52 190-62 330-4 50 48 60 62 14l50-220c10 80 4 160-6 226-20 130-14 480-6 740-10 70-60 104-60 130 0 20 130 20 150 0 8-20 0-90 4-130l44-560h44l44 560c4 40-4 110 4 130 20 20 150 20 150 0 0-26-50-60-60-130 8-260 14-610-6-740-10-66-16-146-6-226l50 220c14 46 66 36 62-14-10-140-28-290-62-330-28-34-126-38-146-64v-52c40-28 76-88 76-170 0-92-44-158-128-158z");

/** One face made of two or three people, with the numbers of the app: the card is 260 wide, `box` is where a strip lies, `pic` where the whole picture lies behind it. */
const FACE = (() => {
  const w = 260, gap = w / 70, a = [0, 0, w, 142], b = [w * 0.04, 142 - gap, w * 0.92, 58 * 0.92], c = [0, b[1] + b[3] - gap, w, 116], pic = ([x, y, bw], up) => { const h = (bw * 320) / 260; return [x, y - up * h, bw, h]; };
  return { 3: { size: [w, c[1] + c[3]], list: [{ box: a, pic: pic(a, (142 * 0.06) / 320), turn: -0.035 }, { box: b, pic: pic(b, 0.455), turn: 0.035 }, { box: c, pic: pic(c, 0.61), turn: -0.0175 }] }, 2: { size: [w, 300], list: [0, 1].map((i) => ({ box: [130 * i, 0, 130, 300], pic: [0, -3, 260, 320], turn: i ? 0.026 : -0.026 })) } };
})();
const nth = { head: 0, tummy: 1, legs: 2, one: 0, two: 1 }, FW = 720, FH = 886, LILAC = "#cabbff";
/** What is kept of the face somebody films, in parts of the picture. The rest never reaches the film. */
const keep = (slot, n) => { const { box: b, pic: p } = FACE[n].list[nth[slot]], m = 0.05, x0 = n < 3 ? Math.max(0, (b[0] - p[0]) / p[2] - m) : 0, x1 = n < 3 ? Math.min(1, (b[0] + b[2] - p[0]) / p[2] + m) : 1, y0 = Math.max(0, (b[1] - p[1]) / p[3] - m), y1 = Math.min(1, (b[1] + b[3] - p[1]) / p[3] + m); return [x0, y0, x1 - x0, y1 - y0]; };

export class Film {
  static can() { return !!(navigator.mediaDevices?.getUserMedia && window.VideoEncoder && window.VideoFrame); }
  /** `face`: how many people make this face, 0 for a whole body. */
  constructor(canvas, slot, face = 0) { this.c = canvas; this.slot = slot; this.face = face; this.side = "user"; canvas.width = face ? FW : 720; canvas.height = face ? FH : 1280; this.g = canvas.getContext("2d"); this.v = document.createElement("video"); this.v.muted = this.v.playsInline = true; [this.top, this.bottom] = face ? [0, 1] : strip(slot); }
  async open() {
    this.s?.getTracks().forEach((t) => t.stop()); const s = await navigator.mediaDevices.getUserMedia({ audio: false, video: { facingMode: this.side, width: { ideal: 1920 }, height: { ideal: 1080 }, frameRate: { ideal: 30 } } }); if (this.dead) return s.getTracks().forEach((t) => t.stop());
    works().catch(() => {}); this.s = s; this.v.srcObject = s; await this.v.play(); if (!this.on) { this.on = true; this.look(); }
  }
  async flip() { this.side = this.side === "user" ? "environment" : "user"; await this.open(); }
  stop() { this.dead = true; cancelAnimationFrame(this.f); this.s?.getTracks().forEach((t) => t.stop()); }
  /** The camera on the 1080 x 1920 figure. A face is held close, so it is drawn smaller, and the edges are stretched. */
  place(g) {
    const v = this.v, vw = v.videoWidth, vh = v.videoHeight; if (!vw) return; const head = this.slot === "head", k = head ? (W * 0.66) / Math.min(vw, vh * 9 / 16) : Math.max(W / vw, H / vh), w = vw * k, h = vh * k, x = 528 - w / 2, y = (head ? 235 : H / 2) - h / 2;
    if (x > 0) g.drawImage(v, 0, 0, 2, vh, 0, y, x + 2, h); if (x + w < W) g.drawImage(v, vw - 2, 0, 2, vh, x + w - 2, y, W - x - w + 4, h); if (y > 0) g.drawImage(v, 0, 0, vw, 2, x, 0, w, y + 2); g.drawImage(v, x, y, w, h);
  }
  /** The middle of the camera on the 720 x 886 face picture. The oval helps to get the face where the others have theirs. */
  near(g) { const v = this.v, vw = v.videoWidth, vh = v.videoHeight; if (!vw) return; const h = Math.min(vh * 0.44, vw * FH / FW), w = h * FW / FH; g.drawImage(v, (vw - w) / 2, (vh - h) / 2, w, h, 0, 0, FW, FH); }
  /** Only my strip, the rest is plain colour. */
  mine(g) { const [x, y, w, h] = keep(this.slot, this.face); g.fillStyle = LILAC; g.fillRect(0, 0, FW, FH); g.save(); g.beginPath(); g.rect(x * FW, y * FH, w * FW, h * FH); g.clip(); this.near(g); g.restore(); }
  look() {
    const g = this.g, k = this.c.width / W, flip = this.side === "user"; g.setTransform(1, 0, 0, 1, 0, 0);
    if (this.face) {
      g.save(); if (flip) { g.translate(FW, 0); g.scale(-1, 1); } this.near(g); g.fillStyle = "#201337b8"; const [x, y, w, h] = keep(this.slot, this.face), r = [x * FW, y * FH, w * FW, h * FH]; g.beginPath(); g.rect(0, 0, FW, FH); g.rect(...r); g.fill("evenodd"); g.lineJoin = "round"; g.lineWidth = 12; g.strokeStyle = "#ffdb33"; g.strokeRect(r[0] + 6, r[1] + 6, r[2] - 12, r[3] - 12);
      if (!this.busy) { g.beginPath(); g.ellipse(FW / 2, FH * 0.52, FW * 0.36, FH * 0.45, 0, 0, 7); g.setLineDash([26, 20]); g.lineCap = "round"; g.lineWidth = 9; g.strokeStyle = CREAM; g.stroke(); g.setLineDash([]); } g.restore();
    } else {
      g.setTransform(k, 0, 0, k, 0, 0); for (const p of ["head", "tummy", "legs"]) { g.fillStyle = COLOUR[p]; g.fillRect(0, H * BAND[p][0], W, H * (BAND[p][1] - BAND[p][0]) + 2); }
      const rect = () => { g.beginPath(); g.rect(0, H * this.top, W, H * (this.bottom - this.top)); g.clip(); }; g.save(); rect(); if (flip) { g.translate(W, 0); g.scale(-1, 1); } this.place(g); g.restore();
      if (!this.busy) { g.save(); rect(); g.setLineDash([34, 26]); g.lineCap = "round"; g.lineWidth = 22; g.strokeStyle = INK; g.stroke(outline); g.lineWidth = 11; g.strokeStyle = CREAM; g.stroke(outline); g.restore(); }
    }
    this.f = requestAnimationFrame(() => this.look());
  }
  /** Two seconds of only this strip. The rest of you never reaches the film. */
  async record() {
    this.busy = true; const w = 720, h = this.face ? FH : Math.round((w * (H / W) * (this.bottom - this.top)) / 2) * 2, c = Object.assign(document.createElement("canvas"), { width: w, height: h }), g = c.getContext("2d"), small = Object.assign(document.createElement("canvas"), { width: 224, height: 224 }), q = small.getContext("2d", { willReadFrequently: true });
    const pics = []; let l; try { l = await encoder(w, h, 3_200_000); } catch (e) { this.busy = false; throw e; }
    const k = w / W, begin = performance.now(); let before = -1, n = 0; await new Promise((done) => { const step = () => { const t = (performance.now() - begin) / 1000; if (t >= SECONDS || this.dead || l.broken) return done(); if (t - before >= 1 / 31) { before = t; if (this.face) this.mine(g); else { g.setTransform(k, 0, 0, k, 0, -H * this.top * k); this.place(g); } const f = new VideoFrame(c, { timestamp: Math.round(t * 1e6) }); l.enc.encode(f, { keyFrame: n++ % 30 === 0 }); f.close(); if (pics.length < 3 && t >= SECONDS * [0.3, 0.55, 0.8][pics.length]) { const z = 224 / Math.max(w, h); q.fillStyle = "#808080"; q.fillRect(0, 0, 224, 224); q.drawImage(c, (224 - w * z) / 2, (224 - h * z) / 2, w * z, h * z); const d = q.getImageData(0, 0, 224, 224).data; let s = ""; for (let i = 0; i < d.length; i += 4) s += String.fromCharCode(d[i], d[i + 1], d[i + 2]); pics.push(btoa(s)); } } requestAnimationFrame(step); }; step(); });
    if (this.dead) return null; await within(l.enc.flush(), 8000); l.enc.close(); this.busy = false; if (l.broken || !l.head || l.out.length < 12 || pics.length < 3) throw new Error("nofilm"); return { file: new Blob([mp4(l.out, l.head, w, h, SECONDS)], { type: "video/mp4" }), top: this.top, bottom: this.bottom, pics };
  }
}

// MARK: the show. Everything is painted in the 1080 x 1920 of a finished video; the page only shows the part with the people.
const calm = () => matchMedia("(prefers-reduced-motion:reduce)").matches, naps = {}, STILL = "<style>.eo{display:none}</style>";
/** A sleeping sticker as a picture. */
const nap = (n) => { if (!naps[n]) { const i = (naps[n] = new Image()); i.src = "data:image/svg+xml;charset=utf-8," + encodeURIComponent(st(n, "", "sleep").replace("<svg ", '<svg xmlns="http://www.w3.org/2000/svg" ').replace(/viewBox="(\S+) (\S+) (\S+) (\S+)"/, (a, x, y, w, h) => `${a} width="${w * 2}" height="${h * 2}"`).replace(/(<svg[^>]*>)/, `$1${STILL}`)); } return naps[n]; };
/** Where the pieces of a body lie: a big head, a tummy, a pair of legs. `src` is the part of the 1080 x 1920 figure that is shown. */
const BODY = { head: { src: [318, 34, 420, 411], box: [292, 346, 496, 485], turn: -0.035 }, tummy: { src: [178, 445, 700, 409], box: [256, 812, 568, 332], turn: 0.03 }, legs: { src: [188, 854, 680, 1066], box: [334, 1126, 412, 646], turn: -0.012 } };
const PAIR = { one: { src: [198, 60, 660, 1800], box: [62, 480, 456, 1244], turn: -0.024 }, two: { src: [198, 60, 660, 1800], box: [562, 480, 456, 1244], turn: 0.024 } };
/** One piece of paper: ink around it, a cream edge, the film or a sleeping sticker in it. `r` is the roundness, `e` the edge. */
function card(g, [x, y, w, h], turn, colour, paint, r, e, ink) {
  g.save(); g.translate(x + w / 2, y + h / 2); g.rotate(turn); g.translate(-x - w / 2, -y - h / 2); const path = new Path2D(); path.roundRect(x, y, w, h, r); g.strokeStyle = INK; g.lineWidth = 2 * ink; g.stroke(path); g.save(); g.clip(path); g.fillStyle = colour; g.fillRect(x, y, w, h); paint(); g.restore(); const edge = new Path2D(); edge.roundRect(x + e / 2, y + e / 2, w - e, h - e, r - e / 2); g.strokeStyle = CREAM; g.lineWidth = e; g.stroke(edge); g.restore();
}
function sleeper(g, n, [x, y, w, h], t) { const i = nap(n); if (!i.complete || !i.naturalWidth) return; const k = Math.min((w * 0.84) / i.naturalWidth, (h * 0.84) / i.naturalHeight), a = i.naturalWidth * k, b = i.naturalHeight * k, up = calm() ? 0 : Math.sin(t * 2.1) * h * 0.012; g.drawImage(i, x + (w - a) / 2, y + (h - b) / 2 + up, a, b); }
const ready = (c) => c && c.v.readyState > 1;
const letters = (g, s, x, y, size, wide = 960) => { g.save(); g.translate(x, y); g.rotate(-0.052); g.font = `400 ${size}px Dela, Fig, sans-serif`; const w = g.measureText(s).width, k = Math.min(1, wide / w); g.scale(k, k); g.textAlign = "center"; g.textBaseline = "middle"; g.lineJoin = "round"; g.strokeStyle = INK; g.lineWidth = size * 0.29; g.strokeText(s, 0, size * 0.13); g.strokeText(s, 0, 0); g.fillStyle = CREAM; g.fillText(s, 0, 0); g.restore(); };
const RAYS = { sun: ["#ffdc3d", "#ffe978"], pink: ["#ff91c0", "#ffaed1"], mint: ["#84f3de", "#a6f8e8"], violet: ["#9270ff", "#a68aff"], sky: ["#8ce7ff", "#adeeff"], lilac: ["#b9a3ff", "#cbbaff"] };
function rays(g, name) { const [a, b] = RAYS[name] ?? RAYS.sun, x = W / 2, y = H * 0.6; g.fillStyle = a; g.fillRect(0, 0, W, H); g.fillStyle = b; for (let i = 0; i < 19; i++) { const p = (i / 19) * 2 * Math.PI; g.beginPath(); g.moveTo(x, y); g.arc(x, y, 1700, p, p + Math.PI / 19); g.fill(); } }
/** Our sign on free videos. It changes sides halfway, so it can't be cropped away. */
function sign(g, t, long, [a, b]) { const late = t > long / 2, [x, y] = late ? b : a, z = 62; g.save(); g.translate(x, y); const s = pop(late ? t - long / 2 : t + 1); g.scale(s, s); g.globalAlpha = 0.94; g.font = `400 ${z}px Dela, sans-serif`; g.textBaseline = "alphabetic"; const l = g.measureText("G").width, r = g.measureText("body").width, e = z * 0.66, all = l + 2 * e + r; g.lineJoin = "round"; for (const pass of [0, 1]) { g.strokeStyle = INK; g.lineWidth = z * 0.3; g.fillStyle = CREAM; if (!pass) { g.strokeText("G", -all / 2, 0); g.strokeText("body", -all / 2 + l + 2 * e, 0); } else { g.fillText("G", -all / 2, 0); g.fillText("body", -all / 2 + l + 2 * e, 0); } for (const i of [0, 1]) { const cx = -all / 2 + l + e * (i + 0.5), cy = -z * 0.3; g.beginPath(); g.ellipse(cx, cy, e * 0.47, e * 0.52, 0, 0, 7); if (!pass) { g.fillStyle = INK; g.lineWidth = z * 0.2; g.stroke(); g.fill(); } else { g.fillStyle = "#fff"; g.fill(); g.beginPath(); g.arc(cx + Math.sin(t * 1.7) * 4, cy + 3, e * 0.24, 0, 7); g.fillStyle = INK; g.fill(); } g.fillStyle = CREAM; } } g.restore(); }

/** A goobody on the page and in a video. `clips`: { url, slot, top, bottom, cover }. `o`: { face, pair, plain, still, onword, label }. */
export class Player {
  constructor(canvas, clips, o = {}) {
    this.c = canvas; this.o = o; this.of = {}; this.shy = new Set(clips.filter((c) => c.cover).map((c) => c.slot)); const [x, y, w, h] = (this.view = o.plain ? this.lonely(clips[0].slot) : o.face ? [60, 330, 960, 1300] : o.pair ? [20, 380, 1040, 1400] : [150, 250, 780, 1530]); const k = Math.min(1, 1100 / Math.max(w, h)); canvas.width = Math.round(w * k); canvas.height = Math.round(h * k); this.k = k; this.g = canvas.getContext("2d"); void x, y;
    // A friend who hasn't said yes isn't hidden behind a sticker, that film isn't here at all.
    for (const c of clips) if (!c.cover) { const v = document.createElement("video"); v.crossOrigin = "anonymous"; v.muted = v.playsInline = v.loop = true; v.src = c.url; v.play().catch(() => {}); this.of[c.slot] = { ...c, v }; }
    this.begin = o.plain || o.still || o.pair ? SHOW.from : 0; this.end = o.pair ? SHOW.pair : SHOW.end; this.from = 0; this.s = this.begin; this.f = requestAnimationFrame((t) => this.step(t));
  }
  lonely(slot) { if (this.o.face) return [60, 330, 960, 1300]; const [x, y, w, h] = (BODY[slot] ?? PAIR[slot]).box; return [x - 40, y - 40, w + 80, h + 80]; }
  ready() { return Object.values(this.of).every(ready); }
  step(t) {
    if (!this.from && this.ready()) { this.from = t; this.sound?.start(this.begin); } this.s = this.from ? this.begin + (t - this.from) / 1000 : this.begin; const g = this.g, m = moment(this.s, this.o.face); if (m.word !== this.word && !this.o.plain) { this.word = m.word; this.o.onword?.(m.word); }
    g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, this.c.width, this.c.height); g.setTransform(this.k, 0, 0, this.k, -this.view[0] * this.k, -this.view[1] * this.k); this.people(g, this.s); this.after?.(t); this.f = requestAnimationFrame((q) => this.step(q));
  }
  /** Everybody who is in it, at one moment of the show. */
  people(g, s) {
    const n = this.o.face, still = calm() || this.o.plain, m = moment(this.o.plain ? 99 : s, n), beat = (s - SHOW.head) / SHOW.beat, dance = !still && s > SHOW.dance, put = (c, src, box) => { const vh = H * (c.bottom - c.top), v = c.v, kx = v.videoWidth / W, ky = v.videoHeight / vh; let [x, y, w, h] = src, [bx, by, bw, bh] = box, cut = y - H * c.top; if (cut < 0) { const q = -cut * (bh / h); by += q; bh -= q; h += cut; cut = 0; } g.drawImage(v, x * kx, cut * ky, w * kx, h * ky, bx, by, bw, bh); };
    const move = (p, i) => { let x = 0, y = 0, a = 0; const since = s - m.at[p]; if (!still && since >= 0 && since < 0.5 && this.begin < 1) x = (1 - pop(since * 0.84)) * (i === 1 ? -330 : 330); if (!still && m.fake && p === m.last) { y = -Math.sin(Math.min(1, m.fake) * Math.PI) * 74; a = Math.sin(m.fake * Math.PI) * 0.12; } if (dance) { x += Math.sin((beat * Math.PI) / 2 + i * Math.PI) * 24; y -= Math.abs(Math.sin(beat * Math.PI)) * 16; } return [x, y, a]; };
    if (n) {
      const { size, list } = FACE[n], z = Math.min(900 / size[0], 1216 / size[1]), slots = n < 3 ? ["one", "two"] : ["head", "tummy", "legs"], as = ["head", "tummy", "legs"]; g.save(); g.translate(540 - (size[0] * z) / 2, 980 - (size[1] * z) / 2); g.scale(z, z);
      for (const i of n < 3 ? [0, 1] : [2, 1, 0]) { const p = slots[i], c = this.of[p], q = list[i], on = this.o.plain || m.on[as[i]], [x, y] = move(as[i], i); if (this.o.plain && !c) continue; g.save(); g.translate(x / z + (still || !on ? 0 : Math.sin(s * 1.85 - i * 0.9) * 3.1), y / z); card(g, q.box, q.turn, COLOUR[as[i]], () => { if (on && ready(c)) g.drawImage(c.v, 0, 0, c.v.videoWidth, c.v.videoHeight, ...q.pic); else sleeper(g, as[i], q.box, s); }, 26, 5.5, 4.1); g.restore(); } g.restore(); return;
    }
    const map = this.o.pair ? PAIR : BODY; for (const [i, p] of (this.o.pair ? ["one", "two"] : ["legs", "tummy", "head"]).entries()) { const c = this.of[p]; if (this.o.plain && !c) continue; const q = map[p], on = this.o.pair || this.o.plain || m.on[p], [x, y, a] = this.o.pair ? [0, still ? 0 : -Math.abs(Math.sin((s / SHOW.beat) * Math.PI + i * 1.57)) * 14, 0] : move(p, i); g.save(); g.translate(x, y); if (a) { const [bx, by, bw, bh] = q.box; g.translate(bx + bw / 2, by + bh); g.rotate(a); g.translate(-bx - bw / 2, -by - bh); } card(g, q.box, q.turn, COLOUR[p], () => { if (on && ready(c)) put(c, q.src, q.box); else sleeper(g, this.o.pair ? (i ? "tummy" : "head") : p, q.box, s); }, 46, 14, 11); g.restore(); if (this.o.label) { const [bx, by, bw] = q.box; letters(g, this.o.label[i], bx + bw / 2, by - 50, 46, 460); } }
  }
  /** One whole picture of the finished video. */
  paper(g, t, words, back, mark) { g.setTransform(1, 0, 0, 1, 0, 0); g.scale(g.canvas.width / W, g.canvas.width / W); rays(g, back); const s = this.o.pair ? SHOW.from + t : t, keepBegin = this.begin; this.begin = 0; this.people(g, s); this.begin = keepBegin; const m = moment(t, this.o.face), w = this.o.pair ? words.name : words[m.word]; g.save(); const q = pop(t - m.since + (this.o.pair ? 1 : 0)); g.translate(540, 200); g.scale(q, q); letters(g, w, 0, 0, w.length > 22 ? 78 : 104); g.restore(); if (mark) sign(g, t, this.end, this.o.pair ? [[540, 1640], [540, 600]] : this.o.face ? [[210, 1700], [860, 1700]] : [[172, 1640], [908, 1400]]); }
  again() { this.from = 0; } with(x) { this.sound?.stop(); this.sound = x; if (this.from) x?.start(this.s); }
  stop() { cancelAnimationFrame(this.f); this.sound?.stop(); for (const c of Object.values(this.of)) { c.v.pause(); c.v.removeAttribute("src"); c.v.load(); } }
}

/** Our music. It needs one press first, and a browser that can't play it just stays quiet. */
export class Tune {
  static #c = null; static #data = null; static off = false;
  static wake() { try { Tune.#c ??= new (window.AudioContext ?? window.webkitAudioContext)(); Tune.#c.resume?.().catch?.(() => {}); } catch {} }
  static bytes() { return (Tune.#data ??= fetch("s/show.aac").then((r) => { if (!r.ok) throw new Error("nosound"); return r.arrayBuffer(); }).then((b) => new Uint8Array(b)).catch((e) => { Tune.#data = null; throw e; })); }
  constructor() { Tune.bytes().catch(() => {}); }
  async start(from) {
    this.stop(); const c = Tune.#c, me = (this.turn = {}), asked = performance.now(); if (!c || Tune.off) return; try { this.b ??= await c.decodeAudioData((await Tune.bytes()).slice().buffer); } catch { return; } if (me !== this.turn) return;
    const n = (this.n = c.createBufferSource()), { from: a, to } = SHOW, z = Math.min(to, this.b.duration); let t = from + (performance.now() - asked) / 1000; if (t > z) t = a + ((t - a) % (z - a)); n.buffer = this.b; n.loop = true; n.loopStart = a; n.loopEnd = z; n.connect(c.destination); n.start(0, t);
  }
  stop() { this.turn = null; try { this.n?.stop(); } catch {} this.n = null; }
}

/** Never waits longer than this for a browser that says yes and then does nothing. */
const within = (p, ms) => Promise.race([p, new Promise((_, no) => setTimeout(() => no(new Error("nofilm")), ms))]);
function start(cfg) {
  const l = { out: [], head: null, broken: null };
  l.enc = new VideoEncoder({ output: (k, m) => { const q = m?.decoderConfig?.description; if (q) l.head = q instanceof ArrayBuffer ? new Uint8Array(q) : new Uint8Array(q.buffer, q.byteOffset, q.byteLength); const d = new Uint8Array(k.byteLength); k.copyTo(d); l.out.push({ d, t: k.timestamp, key: k.type === "key" }); }, error: (e) => l.broken = e }); l.enc.configure(cfg); return l;
}
/** Safari on the iPhone says it can do "main" and never delivers a picture. So every kind has to prove itself with three pictures first. */
let kind = null; const works = () => kind ??= (async () => {
  const c = Object.assign(document.createElement("canvas"), { width: 720, height: 1280 }), g = c.getContext("2d"); for (const codec of ["avc1.42e020", "avc1.42001f", "avc1.4d0020", "avc1.420020"]) {
    const cfg = { width: 720, height: 1280, bitrate: 2_600_000, framerate: 30, avc: { format: "avc" }, codec }; if (!(await VideoEncoder.isConfigSupported(cfg).catch(() => null))?.supported) continue;
    const l = start(cfg); try { for (let i = 0; i < 3; i++) { g.fillStyle = Object.values(COLOUR)[i]; g.fillRect(0, 0, 720, 1280); const f = new VideoFrame(c, { timestamp: i * 33333 }); l.enc.encode(f, { keyFrame: !i }); f.close(); } await within(l.enc.flush(), 2500); if (l.out.length === 3 && l.head) return codec; } catch {} finally { try { l.enc.close(); } catch {} }
  } throw new Error("nofilm");
})().catch((e) => { kind = null; throw e; });
const encoder = async (w, h, bitrate) => start({ width: w, height: h, bitrate, framerate: 30, avc: { format: "avc" }, codec: await works() });
/** The goobody as a film to keep: the whole show from its beginning, with the music, and with our name on it unless somebody in the group has Plus. */
export async function save(film, words, back, mark) {
  const c = Object.assign(document.createElement("canvas"), { width: 720, height: 1280 }), g = c.getContext("2d"), seconds = film.end, l = await encoder(720, 1280, 5_000_000); let music = null; try { const a = packets(await Tune.bytes()); if (a) music = cut(a, film.o.pair ? SHOW.from : 0, seconds); } catch {}
  await document.fonts?.load?.("400 60px Dela").catch?.(() => {}); let n = 0, before = -1, begin = 0; film.again(); await new Promise((done) => { film.after = (now) => { begin ||= now; const t = (now - begin) / 1000; if (t >= seconds || l.broken) { film.after = null; return done(); } if (t - before >= 1 / 31) { before = t; film.paper(g, t, words, back, mark); const f = new VideoFrame(c, { timestamp: Math.round(t * 1e6) }); l.enc.encode(f, { keyFrame: n++ % 30 === 0 }); f.close(); } }; const gone = () => { if (!film.after) return; if (document.hidden) { film.after = null; l.broken = true; done(); } }; document.addEventListener("visibilitychange", gone, { once: true }); });
  await within(l.enc.flush(), 8000); l.enc.close(); if (l.broken || !l.head || l.out.length < 20) throw new Error("nofilm"); return new File([mp4(l.out, l.head, 720, 1280, seconds, music)], "goobody.mp4", { type: "video/mp4" });
}

/** The smallest honest MP4: one H.264 track, and one with music if there is any. Index first, so every player starts at once. */
export function mp4(frames, avcC, w, h, seconds, music = null) {
  const u32 = (...n) => { const b = new Uint8Array(n.length * 4), d = new DataView(b.buffer); n.forEach((x, i) => d.setUint32(i * 4, x)); return b; }, u16 = (...n) => { const b = new Uint8Array(n.length * 2), d = new DataView(b.buffer); n.forEach((x, i) => d.setUint16(i * 2, x)); return b; }, txt = (s) => Uint8Array.from(s, (c) => c.charCodeAt(0)), zero = (n) => new Uint8Array(n);
  const join = (l) => { const o = new Uint8Array(l.reduce((a, x) => a + x.length, 0)); let i = 0; for (const x of l) { o.set(x, i); i += x.length; } return o; }, box = (t, ...l) => { const b = join(l); return join([u32(b.length + 8), txt(t), b]); };
  const R = 90000, at = frames.map((f) => Math.round(((f.t - frames[0].t) / 1e6) * R)), end = Math.max(Math.round(seconds * R), at.at(-1) + 1500), gaps = at.map((t, i) => (at[i + 1] ?? end) - t), M9 = [65536, 0, 0, 0, 65536, 0, 0, 0, 1073741824], data = join(frames.map((f) => f.d));
  const len = (t, b) => join([Uint8Array.of(t, b.length), b]), sizes = music?.list.map((p) => p.length) ?? [], song = music ? join(music.list) : zero(0), last = music ? sizes.length * 1024 : 0, long = Math.max(end, music ? Math.round((last / music.hz) * R) : 0);
  const sound = (off) => box("trak", box("tkhd", u32(3, 0, 0, 2, 0, Math.round((last / music.hz) * R)), zero(8), u16(0, 1, 256, 0), u32(...M9), u32(0, 0)), box("mdia", box("mdhd", u32(0, 0, 0, music.hz, last), u16(0x55c4, 0)), box("hdlr", u32(0, 0), txt("soun"), zero(12), txt("Goobody\0")), box("minf", box("smhd", u32(0, 0)), box("dinf", box("dref", u32(0, 1), box("url ", u32(1)))),
    box("stbl", box("stsd", u32(0, 1), box("mp4a", zero(6), u16(1), zero(8), u16(music.ways, 16, 0, 0), u32(music.hz * 65536), box("esds", u32(0), len(3, join([Uint8Array.of(0, 2, 0), len(4, join([Uint8Array.of(0x40, 0x15, 0, 0, 0), u32(160000, 128000), len(5, music.asc)])), len(6, Uint8Array.of(2))]))))), box("stts", u32(0, 1, sizes.length, 1024)), box("stsc", u32(0, 1, 1, sizes.length, 1)), box("stsz", u32(0, 0, sizes.length, ...sizes)), box("stco", u32(0, 1, off))))));
  const moov = (off) => box("moov", box("mvhd", u32(0, 0, 0, R, long, 65536), u16(256, 0), zero(8), u32(...M9), zero(24), u32(3)), box("trak", box("tkhd", u32(3, 0, 0, 1, 0, end), zero(8), u16(0, 0, 0, 0), u32(...M9), u32(w * 65536, h * 65536)), box("mdia", box("mdhd", u32(0, 0, 0, R, end), u16(0x55c4, 0)), box("hdlr", u32(0, 0), txt("vide"), zero(12), txt("Goobody\0")), box("minf", box("vmhd", u32(1), zero(8)), box("dinf", box("dref", u32(0, 1), box("url ", u32(1)))),
    box("stbl", box("stsd", u32(0, 1), box("avc1", zero(6), u16(1), zero(16), u16(w, h), u32(0x480000, 0x480000, 0), u16(1), zero(32), u16(24, 0xffff), box("avcC", avcC))), box("stts", u32(0, gaps.length, ...gaps.flatMap((x) => [1, x]))), box("stss", u32(0, frames.filter((f) => f.key).length, ...frames.flatMap((f, i) => (f.key ? [i + 1] : [])))), box("stsc", u32(0, 1, 1, frames.length, 1)), box("stsz", u32(0, 0, frames.length, ...frames.map((f) => f.d.length))), box("stco", u32(0, 1, off)))))), ...(music ? [sound(off + data.length)] : []));
  const type = box("ftyp", txt("isom"), u32(512), txt("isomiso2avc1mp41")); return join([type, moov(type.length + moov(0).length + 8), box("mdat", data, song)]);
}
