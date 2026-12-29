// 普請奉行AI。敵の備え、材料の流れ、城の見ばえを見くらべて、次の普請を決める。
import { KIND, STYLE, YEAR } from './data.js';
export class Manager {
  constructor(s) { this.s = s; this.wait = 1.5; this.say = '山を見わたしています'; this.why = ''; }
  talk(a, b = '') { if (a !== this.say) { this.say = a; this.why = b; this.s.on({ e: 'say', a, b }); } }
  /** 普請の候補を、いま必要な順に並べる */
  rate(q) {
    const s = this.s, S = s.S, L = id => S[id]?.lv ?? 9, n = q.lv, built = s.log.length, k = q.kind, sum = K => s.slots.filter(o => o.kind === K).reduce((a, o) => a + o.lv, 0); const prod = Math.min(4, 1 + built / 13);
    if (k === 'kiln' && !n) return built >= 2 ? 9 : 5; if (/quarry|forest|kiln/.test(k)) { const m = { quarry: 's', forest: 'w', kiln: 't' }[k], short = s.jobs.some(j => j.need[m] - j.got[m] > 8) && s.site[m] < 6 && s.stock[m] < 6; return n < prod ? 4.5 + (short ? 4 : 0) : short ? 3.6 : .5; }
    if (k === 'lodge') return built + s.jobs.length < 1 ? 5.6 : n < 1.4 + built / 9 ? 7.2 : 1.5; if (k === 'field') return n < prod + .4 ? 5.4 : 1.2; if (k === 'town') return n ? (n < 1 + built / 11 ? 5.8 : 1.8) : built >= 3 ? 7 : 3; if (k === 'granary') return n < built / 18 ? 4.4 : 1.4;
    if (k === 'wall') { const base = { 3: { F: 7, L: 4, R: 4, B: 3 }, 2: { F: 4.4, L: 3.2, R: 3.2, B: 2.8 }, 1: { F: 4.6, L: 4.2, R: 4.2, B: 4.2 } }[q.ring][q.f]; return base - n * (q.ring === 1 && n < 2 ? .5 : 2.1) + (q.ring === 1 && built > 16 ? 1.5 : 0); }
    if (k === 'gate') return { ote: 6, kara: 4, ni: 4.2, hon: 3.6 }[q.id] - n * 1.5 + (n ? 0 : 1); if (k === 'tower') return 3.9 - n * 1.3 + (q.ring === 3 && q.sz > 0 ? .8 : 0); if (k === 'moat') return n ? 4.8 - n * .8 : 4.9; if (k === 'keep') return 6.2 + n * .4; if (k === 'goten') return 3 - n * .5; if (k === 'garden') return 2.9 - n * .4; if (k === 'barracks' || k === 'armory') return 3.6 - n * .7; return 1; }
  pick() {
    const s = this.s, c = s.slots.filter(q => !s.why(q)).map(q => ({ q, v: this.rate(q) + (Math.sin(s.seed + q.id.length * 7 + q.id.charCodeAt(1)) * .25), c: s.cost(q) })); this.alarm = null;
    const N = s.next, left = N ? (N.t - s.t) / YEAR : 9; if (N && left < 4.5) { const g = s.guess(); if (g.m < .42) { this.alarm = g; const D = c.filter(o => /wall|gate|tower|moat|barracks|armory/.test(o.q.kind) && o.c.k < 60).sort((a, b) => b.v - a.v).slice(0, 14); for (const o of D) { const h = s.guess({ [o.q.id]: o.q.lv + 1 }); o.gain = h.m - g.m; if (o.gain > .01) o.v += 4 + Math.min(6, o.gain * 14 / Math.max(.6, o.c.c / 300)); o.war = o.gain > .01; } } }
    return c.sort((a, b) => b.v - a.v); }
  tick(dt) {
    this.wait -= dt; if (this.wait > 0) return; this.wait = 1.6; const s = this.s; if (s.war) { this.talk(`${s.war.info.who}を迎え撃っています`, '櫓と塀から、力を合わせて守ります'); return; }
    if (s.jobs.length >= s.maxJobs) { const j = s.jobs[0]; this.talk(`${s.S[j.id].n}の普請を見守っています`, `${s.jobs.length}か所で進めています`); this.wait = 1; return; }
    const c = this.pick(); if (!c.length) { this.talk('すべての普請が終わりました', '城下のにぎわいを見守っています'); this.wait = 6; return; } let b = c[0]; if (s.gold < b.c.c) { const w = (b.c.c - s.gold) / Math.max(1, s.tax || 2); const o = c.find(o => o.c.c < s.gold * .45 && o.v > b.v - 3.2); if (w > 9 && o && !b.war) b = o; else { this.talk(`${s.title(b.q, b.q.lv + 1)}の費用をためています`, `目標 ${b.c.c.toLocaleString()}`); return; } }
    const q = b.q; if (q.id === 'keep' && q.lv === 1 && !s.style) { const p = o => { const k = Object.keys(o); return k[Math.random() * k.length | 0]; }; s.style = { wall: p(STYLE.wall), roof: p(STYLE.roof), top: p(STYLE.top) }; s.on({ e: 'style' }); }
    const lack = b.war ? `次の${s.next.who}は${s.plan.gates.find(g => g.id === this.alarm.route).n}をねらいそうです。守りを固めます` : { wall: '城の土台を固めます', gate: '門は、敵がまず来る所です', tower: '見晴らしと守りの要になります', moat: '門に取りつく敵を減らします', keep: q.lv ? '城の顔が、また一段高くなります' : 'いよいよ天守の土台です', goten: '城主の住まいを整えます', garden: '人の心を引く庭にします', barracks: '塀を守る兵をふやします', armory: '矢の力を強めます', granary: '米を高く売れるようにします', quarry: '石が足りなくなりそうです', forest: '材木が足りなくなりそうです', kiln: q.lv ? '瓦が足りなくなりそうです' : '塀や櫓には、瓦がいります', field: '年貢をふやします', lodge: '荷を運ぶ組をふやします', town: '人が集まる町にします' }[q.kind]; if (s.start(q)) { this.talk(`${s.title(q, q.lv + 1)}の普請を始めます`, lack); this.wait = 1.4; }
  }
}
