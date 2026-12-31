// The camera of the web page: shows only your part, writes a small H.264 film like the app does, and plays goobodies.
const W = 1080, H = 1920, NECK = 0.232, WAIST = 0.445, M = 0.05, BAND = { head: [0, NECK], tummy: [NECK, WAIST], legs: [WAIST, 1], one: [0, 1], two: [0, 1] }, COLOUR = { head: "#FF7EB6", tummy: "#2F3FE0", legs: "#FFCB1F" }, SECONDS = 2.1;
const strip = (s) => { const [a, b] = BAND[s]; return [Math.max(0, a - (a ? M : 0)), Math.min(1, b + (b < 1 ? M : 0))]; };
const outline = new Path2D("M528 70c-84 0-128 66-128 158 0 82 36 142 76 170v52c-20 26-118 30-146 64-34 40-52 190-62 330-4 50 48 60 62 14l50-220c10 80 4 160-6 226-20 130-14 480-6 740-10 70-60 104-60 130 0 20 130 20 150 0 8-20 0-90 4-130l44-560h44l44 560c4 40-4 110 4 130 20 20 150 20 150 0 0-26-50-60-60-130 8-260 14-610-6-740-10-66-16-146-6-226l50 220c14 46 66 36 62-14-10-140-28-290-62-330-28-34-126-38-146-64v-52c40-28 76-88 76-170 0-92-44-158-128-158z");

export class Film {
  static can() { return !!(navigator.mediaDevices?.getUserMedia && window.VideoEncoder && window.VideoFrame); }
  constructor(canvas, slot) { this.c = canvas; this.slot = slot; this.side = "user"; canvas.width = 540; canvas.height = 960; this.g = canvas.getContext("2d"); this.v = document.createElement("video"); this.v.muted = this.v.playsInline = true; [this.top, this.bottom] = strip(slot); }
  async open() {
    this.s?.getTracks().forEach((t) => t.stop()); const s = await navigator.mediaDevices.getUserMedia({ audio: false, video: { facingMode: this.side, width: { ideal: 1280 }, height: { ideal: 720 }, frameRate: { ideal: 30 } } }); if (this.dead) return s.getTracks().forEach((t) => t.stop());
    works().catch(() => {}); this.s = s; this.v.srcObject = s; await this.v.play(); if (!this.on) { this.on = true; this.look(); }
  }
  async flip() { this.side = this.side === "user" ? "environment" : "user"; await this.open(); }
  stop() { this.dead = true; cancelAnimationFrame(this.f); this.s?.getTracks().forEach((t) => t.stop()); }
  /** The camera on the 1080 x 1920 figure. A face is held close, so it is drawn smaller, and the edges are stretched. */
  place(g) {
    const v = this.v, vw = v.videoWidth, vh = v.videoHeight; if (!vw) return; const head = this.slot === "head", k = head ? (W * 0.66) / Math.min(vw, vh * 9 / 16) : Math.max(W / vw, H / vh), w = vw * k, h = vh * k, x = 528 - w / 2, y = (head ? 235 : H / 2) - h / 2;
    if (x > 0) g.drawImage(v, 0, 0, 2, vh, 0, y, x + 2, h); if (x + w < W) g.drawImage(v, vw - 2, 0, 2, vh, x + w - 2, y, W - x - w + 4, h); if (y > 0) g.drawImage(v, 0, 0, vw, 2, x, 0, w, y + 2); g.drawImage(v, x, y, w, h);
  }
  look() {
    const g = this.g, k = this.c.width / W; g.setTransform(k, 0, 0, k, 0, 0); for (const p of ["head", "tummy", "legs"]) { g.fillStyle = COLOUR[p]; g.fillRect(0, H * BAND[p][0], W, H * (BAND[p][1] - BAND[p][0]) + 2); }
    g.save(); g.beginPath(); g.rect(0, H * this.top, W, H * (this.bottom - this.top)); g.clip(); if (this.side === "user") { g.translate(W, 0); g.scale(-1, 1); } this.place(g); g.restore();
    if (!this.busy) { g.save(); g.beginPath(); g.rect(0, H * this.top, W, H * (this.bottom - this.top)); g.clip(); g.setLineDash([34, 26]); g.lineCap = "round"; g.lineWidth = 20; g.strokeStyle = "#1C1036"; g.stroke(outline); g.lineWidth = 9; g.strokeStyle = "#fff"; g.stroke(outline); g.restore(); }
    this.f = requestAnimationFrame(() => this.look());
  }
  /** Two seconds of only this strip. The rest of you never reaches the film. */
  async record() {
    this.busy = true; const w = 720, h = Math.round((w * (H / W) * (this.bottom - this.top)) / 2) * 2, c = Object.assign(document.createElement("canvas"), { width: w, height: h }), g = c.getContext("2d"), small = Object.assign(document.createElement("canvas"), { width: 224, height: 224 }), q = small.getContext("2d", { willReadFrequently: true });
    const pics = []; let l; try { l = await encoder(w, h, 2_600_000); } catch (e) { this.busy = false; throw e; }
    const k = w / W, begin = performance.now(); let before = -1, n = 0; await new Promise((done) => { const step = () => { const t = (performance.now() - begin) / 1000; if (t >= SECONDS || this.dead || l.broken) return done(); if (t - before >= 1 / 31) { before = t; g.setTransform(k, 0, 0, k, 0, -H * this.top * k); this.place(g); const f = new VideoFrame(c, { timestamp: Math.round(t * 1e6) }); l.enc.encode(f, { keyFrame: n++ % 30 === 0 }); f.close(); if (pics.length < 3 && t >= SECONDS * [0.3, 0.55, 0.8][pics.length]) { const z = 224 / Math.max(w, h); q.fillStyle = "#808080"; q.fillRect(0, 0, 224, 224); q.drawImage(c, (224 - w * z) / 2, (224 - h * z) / 2, w * z, h * z); const d = q.getImageData(0, 0, 224, 224).data; let s = ""; for (let i = 0; i < d.length; i += 4) s += String.fromCharCode(d[i], d[i + 1], d[i + 2]); pics.push(btoa(s)); } } requestAnimationFrame(step); }; step(); });
    if (this.dead) return null; await within(l.enc.flush(), 8000); l.enc.close(); this.busy = false; if (l.broken || !l.head || l.out.length < 12 || pics.length < 3) throw new Error("nofilm"); return { file: new Blob([mp4(l.out, l.head, w, h, SECONDS)], { type: "video/mp4" }), top: this.top, bottom: this.bottom, pics };
  }
  /** Plays strips as one person, or two people with swapped legs. New goobodies are uncovered part by part, legs first. */
  static play(canvas, clips, kind, plain = false, still = false) {
    canvas.width = 720; canvas.height = 1280; const g = canvas.getContext("2d"), of = {}; for (const c of clips) { const v = document.createElement("video"); v.crossOrigin = "anonymous"; v.muted = v.playsInline = v.loop = true; v.src = c.url; v.play().catch(() => {}); of[c.slot] = { ...c, v }; }
    let f, from = 0; const k = canvas.width / W, put = (c, [a, b], x = 0) => { if (!c || c.v.readyState < 2) return; g.save(); g.beginPath(); g.rect(x, H * a, W, H * (b - a) + 1); g.clip(); g.drawImage(c.v, x, H * c.top, W, H * (c.bottom - c.top)); g.restore(); };
    const step = (t) => { if (!from && Object.values(of).every((c) => c.v.readyState > 1)) from = t; const s = plain || still ? 99 : from ? (t - from) / 1000 : 0; g.setTransform(k, 0, 0, k, 0, 0);
      if (kind === "duo" && !plain) { g.fillStyle = "#fff"; g.fillRect(0, 0, W, H); [[of.one, of.two], [of.two, of.one]].forEach(([a, b], i) => { g.save(); g.beginPath(); g.rect(i * W / 2 + (i ? 3 : 0), 0, W / 2 - 3, H); g.clip(); const x = i * W / 2 - W / 4; put(a, [0, WAIST], x); put(b, [WAIST, 1], x); g.restore(); }); }
      else { ["head", "tummy", "legs"].forEach((p) => { g.fillStyle = COLOUR[p]; g.fillRect(0, H * BAND[p][0], W, H * (BAND[p][1] - BAND[p][0]) + 2); }); if (plain) for (const c of Object.values(of)) put(c, [c.top, c.bottom]); else ["legs", "tummy", "head"].forEach((p, i) => { if (s > 0.5 + i * 0.9) put(of[p], BAND[p]); }); }
      if (kind !== "duo") for (const p of ["legs", "tummy", "head"]) if (of[p]?.cover) mask(g, p);
      after?.(g); f = requestAnimationFrame(step); }; let after = null; f = requestAnimationFrame(step);
    return { ready: () => Object.values(of).every((c) => c.v.readyState > 1), draw: (fn) => { after = fn; }, stop() { cancelAnimationFrame(f); for (const c of Object.values(of)) { c.v.pause(); c.v.removeAttribute("src"); c.v.load(); } } };
  }
}

/** The cartoon face over a part of a friend who hasn't said yes. Each band has its own face. */
function mask(g, p) { const [a, b] = BAND[p]; g.save(); g.fillStyle = COLOUR[p]; g.fillRect(0, H * a, W, H * (b - a) + 1); g.translate(0, H * (a + b) / 2 - 250); g.lineWidth = 16; g.strokeStyle = "#1C1036"; g.fillStyle = "#fff"; for (const x of [410, 670]) { g.beginPath(); g.arc(x, 190, 78, 0, 7); g.fill(); g.stroke(); } g.fillStyle = "#1C1036"; for (const x of [430, 690]) { g.beginPath(); g.arc(x, 202, 32, 0, 7); g.fill(); } g.beginPath(); g.moveTo(430, 320); g.quadraticCurveTo(540, 370, 650, 320); g.quadraticCurveTo(620, 425, 540, 425); g.quadraticCurveTo(455, 425, 430, 320); g.fill(); g.restore(); }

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
/** The goobody as a film to keep: what the stage shows, four seconds, with our name on it. */
export async function save(film, canvas, seconds = 4.2) {
  const l = await encoder(canvas.width, canvas.height, 4_000_000), begin = performance.now(); let n = 0, before = -1;
  await new Promise((done) => film.draw((g) => { const t = (performance.now() - begin) / 1000; g.font = "400 54px Dela, sans-serif"; g.textAlign = "center"; g.lineJoin = "round"; g.lineWidth = 16; g.strokeStyle = "#1C1036"; g.strokeText("goobody", W / 2, H - 70); g.fillStyle = "#fff"; g.fillText("goobody", W / 2, H - 70); if (t >= seconds || l.broken) { film.draw(null); return done(); } if (t - before >= 1 / 31) { before = t; const f = new VideoFrame(canvas, { timestamp: Math.round(t * 1e6) }); l.enc.encode(f, { keyFrame: n++ % 30 === 0 }); f.close(); } }));
  await within(l.enc.flush(), 8000); l.enc.close(); if (l.broken || !l.head || l.out.length < 20) throw new Error("nofilm"); return new File([mp4(l.out, l.head, canvas.width, canvas.height, seconds)], "goobody.mp4", { type: "video/mp4" });
}

/** The smallest honest MP4: one H.264 track, index first, so every player starts at once. */
export function mp4(frames, avcC, w, h, seconds) {
  const u32 = (...n) => { const b = new Uint8Array(n.length * 4), d = new DataView(b.buffer); n.forEach((x, i) => d.setUint32(i * 4, x)); return b; }, u16 = (...n) => { const b = new Uint8Array(n.length * 2), d = new DataView(b.buffer); n.forEach((x, i) => d.setUint16(i * 2, x)); return b; }, txt = (s) => Uint8Array.from(s, (c) => c.charCodeAt(0)), zero = (n) => new Uint8Array(n);
  const join = (l) => { const o = new Uint8Array(l.reduce((a, x) => a + x.length, 0)); let i = 0; for (const x of l) { o.set(x, i); i += x.length; } return o; }, box = (t, ...l) => { const b = join(l); return join([u32(b.length + 8), txt(t), b]); };
  const R = 90000, at = frames.map((f) => Math.round(((f.t - frames[0].t) / 1e6) * R)), end = Math.max(Math.round(seconds * R), at.at(-1) + 1500), gaps = at.map((t, i) => (at[i + 1] ?? end) - t), M9 = [65536, 0, 0, 0, 65536, 0, 0, 0, 1073741824], data = join(frames.map((f) => f.d));
  const moov = (off) => box("moov", box("mvhd", u32(0, 0, 0, R, end, 65536), u16(256, 0), zero(8), u32(...M9), zero(24), u32(2)), box("trak", box("tkhd", u32(3, 0, 0, 1, 0, end), zero(8), u16(0, 0, 0, 0), u32(...M9), u32(w * 65536, h * 65536)), box("mdia", box("mdhd", u32(0, 0, 0, R, end), u16(0x55c4, 0)), box("hdlr", u32(0, 0), txt("vide"), zero(12), txt("Goobody\0")), box("minf", box("vmhd", u32(1), zero(8)), box("dinf", box("dref", u32(0, 1), box("url ", u32(1)))),
    box("stbl", box("stsd", u32(0, 1), box("avc1", zero(6), u16(1), zero(16), u16(w, h), u32(0x480000, 0x480000, 0), u16(1), zero(32), u16(24, 0xffff), box("avcC", avcC))), box("stts", u32(0, gaps.length, ...gaps.flatMap((x) => [1, x]))), box("stss", u32(0, frames.filter((f) => f.key).length, ...frames.flatMap((f, i) => (f.key ? [i + 1] : [])))), box("stsc", u32(0, 1, 1, frames.length, 1)), box("stsz", u32(0, 0, frames.length, ...frames.map((f) => f.d.length))), box("stco", u32(0, 1, off)))))));
  const type = box("ftyp", txt("isom"), u32(512), txt("isomiso2avc1mp41")); return join([type, moov(type.length + moov(0).length + 8), box("mdat", data)]);
}
