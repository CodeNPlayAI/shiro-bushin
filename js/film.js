// 城の歩み。約1分の振り返り映像の台本と、動画の録画・保存。
import { honor, MASTER, rank } from './data.js';
const yen = n => Math.floor(n).toLocaleString();
export function script(s, ending) {
  const H = s.hist, by = k => H.filter(h => h.k === k), out = [], add = h => { if (h && !out.includes(h)) out.push(h); }, wins = by('win'), top = l => [...l].sort((a, b) => b.w - a.w)[0]; add(wins[0]); add(H.find(h => h.a === '陣が、砦になる')); add(by('fort')[0]); add(by('base')[0]); add(by('une')[0]); add(by('post').find(h => /馬隠し/.test(h.a))); add(top(by('build'))); add(top(by('retire'))); add(by('keep')[0]); add(by('loss')[0]); add(by('lord')[0]); const keep = H.find(h => /五重の天守/.test(h.a)), fin = wins.at(-1);
  let sc = out.filter(h => h !== keep).slice(0, keep ? 6 : 7); if (keep) sc.push(keep); if (fin && !sc.includes(fin)) sc.push(fin); sc = sc.sort((a, b) => a.t - b.t).slice(0, 8).map(h => ({ ...h, dur: h === keep ? 5.6 : 3.6 }));
  const h = honor(s), c = Object.values(s.crew), name = s.stage ? s.name : (s.S.outer.lv ? '野の砦' : '野の陣'), KC = ['#4a6a84', '#6c7d50', '#865f49', '#55637f', '#a33d2b', '#5f7d79', '#8b6350']; return { name, ending, old: !!s.old, scenes: sc, honor: h, lords: `主は${s.lord.gen}代目、${s.lord.n}`, crowd: Array.from({ length: 11 }, (_, i) => KC[i % 7]), crew: [c.map(m => m.n).slice(0, 2).join('、') + 'ほか', '石工、大工、軍師、騎馬の衆、そして名もない人足たち'],
    open: { s: `${s.year}年の記録`, b: '小さな陣から', l: [] }, stats: { s: '歩みが残したもの', b: `合戦 ${s.wins}勝${s.losses ? `${s.losses}敗` : ' 負けなし'}`, l: [`追い返した敵 ${yen(s.kills)}人　馬隠しの手柄 ${yen(s.rode)}人`, s.stage ? `積んだ石 ${yen(s.laid)}　運んだ荷 ${yen(s.moved)}　城下の家 ${s.houses | 0}軒` : `運んだ荷 ${yen(s.moved)}`, s.hall.length ? `隠居した名工 ${s.hall.length}人` : ''].filter(Boolean) }, fin: { s: ending ? 'この城に贈る名は' : `${name}の称号`, b: h[1], l: [h[2], ending ? '遊んでくれて、ありがとう' : ''].filter(Boolean) } };
}

/** 画面と同じ内容を、文字も入れて録画する */
export class Recorder {
  static type() { if (!window.MediaRecorder || !HTMLCanvasElement.prototype.captureStream) return ''; return ['video/mp4;codecs=avc1.4D401F,mp4a.40.2', 'video/mp4;codecs=avc1.42E01F,mp4a.40.2', 'video/mp4', 'video/webm;codecs=vp9,opus', 'video/webm;codecs=vp8,opus', 'video/webm'].find(t => MediaRecorder.isTypeSupported(t)) || ''; }
  constructor(src, sound) {
    this.src = src; const tall = src.clientWidth < src.clientHeight; const c = this.c = document.createElement('canvas'); c.width = tall ? 720 : 1280; c.height = tall ? 1280 : 720; this.x = c.getContext('2d'); this.tall = tall; this.x.fillRect(0, 0, c.width, c.height);
    const st = c.captureStream(30); if (sound) for (const t of sound.getAudioTracks()) st.addTrack(t); this.st = st; this.parts = []; const type = Recorder.type(); this.r = new MediaRecorder(st, { mimeType: type, videoBitsPerSecond: 6e6, audioBitsPerSecond: 128000 }); this.ext = type.includes('mp4') ? 'mp4' : 'webm'; this.r.ondataavailable = e => { if (e.data.size) this.parts.push(e.data); }; this.r.start(1000);
  }
  stop() { return new Promise((ok, ng) => { const end = () => { this.st.getVideoTracks().forEach(t => t.stop()); const b = new Blob(this.parts, { type: 'video/' + this.ext }); b.size ? ok(b) : ng(new Error('empty')); }; if (this.r.state === 'inactive') return end(); this.r.onstop = end; this.r.onerror = ng; this.r.stop(); }); }
  wrap(t, w) { const x = this.x, out = []; let l = ''; for (const ch of t) { if (x.measureText(l + ch).width > w && l) { if (/[、。」）]/.test(ch)) { l += ch; continue; } out.push(l); l = ch; } else l += ch; } if (l) out.push(l); return out; }
  frame(cap, card, name) {
    const { x, c, src } = this, W = c.width, H = c.height, k = Math.max(W / src.width, H / src.height), w = src.width * k, h = src.height * k, D = '"Kaisei Decol","Hiragino Mincho ProN",serif', M = '"Zen Maru Gothic","Hiragino Maru Gothic ProN",sans-serif'; x.drawImage(src, (W - w) / 2, (H - h) / 2, w, h); x.textBaseline = 'top';
    const text = (t, X, Y, f, a = 'left') => { x.font = f; x.textAlign = a; x.fillStyle = '#fff'; x.shadowColor = 'rgba(5,30,36,.85)'; x.shadowBlur = 10; x.shadowOffsetY = 2; x.fillText(t, X, Y); x.shadowColor = 'transparent'; x.shadowBlur = x.shadowOffsetY = 0; };
    if (card) { x.fillStyle = 'rgba(28,34,52,.5)'; x.fillRect(0, 0, W, H); const big = this.tall ? 62 : 80; x.font = `700 ${big}px ${D}`; const L = this.wrap(card.b, W * .88); x.font = `700 28px ${M}`; const R = card.l.flatMap(t => this.wrap(t, W * .88)); let y = H / 2 - (46 + L.length * big * 1.2 + 16 + R.length * 42) / 2; text(card.s, W / 2, y, `700 28px ${M}`, 'center'); y += 46; for (const t of L) { text(t, W / 2, y, `700 ${big}px ${D}`, 'center'); y += big * 1.2; } y += 16; for (const t of R) { text(t, W / 2, y, `700 28px ${M}`, 'center'); y += 42; } }
    else if (cap.a) { const P = this.tall ? 36 : 56, big = this.tall ? 44 : 50; x.font = `700 26px ${M}`; const B = cap.b ? this.wrap(cap.b, W - P * 2) : []; x.font = `700 ${big}px ${D}`; const L = this.wrap(cap.a, W - P * 2); let y = H - P - B.length * 38 - L.length * big * 1.22 - 58; x.font = `700 24px ${M}`; const tw = x.measureText(cap.k).width + 28; x.fillStyle = '#c2452f'; x.beginPath(); x.roundRect ? x.roundRect(P, y, tw, 40, 10) : x.rect(P, y, tw, 40); x.fill(); x.textAlign = 'left'; x.fillStyle = '#fff'; x.fillText(cap.k, P + 14, y + 8); y += 52; for (const t of L) { text(t, P, y, `700 ${big}px ${D}`); y += big * 1.22; } y += 4; for (const t of B) { text(t, P, y, `700 26px ${M}`); y += 38; } }
    text('城普請', W - 28, 24, `700 24px ${D}`, 'right');
  }
}
/** 動画を保存する。Claude の中では専用の保存機能、スマホでは共有画面、それ以外はダウンロード */
export async function saveVideo(blob, name, dl) {
  if (window.claude?.use) { const d = await dl; if (!d) throw { code: 'unavailable' }; return d.save({ filename: name, data: blob }); }
  const f = new File([blob], name, { type: blob.type }); if (matchMedia('(pointer:coarse)').matches && navigator.canShare?.({ files: [f] })) return navigator.share({ files: [f] });
  const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = name; document.body.append(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 60000);
}
