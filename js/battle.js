// 籠城戦。攻め手は門へ押し寄せ、城方は櫓と塀から矢を射る。疲れた攻め手は引き上げる。
import { KIND } from './data.js';
export class Battle {
  /** s: 城の状態, power: 攻め手の総勢, lv: 段階を仮に変えて試すときの上書き */
  constructor(s, power, route, over = {}) {
    this.P = s.plan; this.power = power; const L = id => over[id] ?? s.S[id]?.lv ?? 0, gun = 1 + (s.crew.gun.lv - 1) * .035; this.t = 0; this.shots = [];
    this.moat = L('moat'); const arm = 1 + L('armory') * .3, men = 1 + L('barracks') * .35;
    this.src = []; for (const q of s.slots) { const l = L(q.id); if (!l) continue; if (q.kind === 'tower') this.src.push({ q, r: 10.5 + l * 2 + q.ring * -.0, d: [0, 3.4, 7, 12][l] * arm * gun, x: q.x, z: q.z, y: q.y + 2 + l * 1.6, cd: Math.random() }); if (q.kind === 'gate') this.src.push({ q, r: 7.5, d: [0, 1.6, 5, 9][l] * arm * men * gun, x: q.x, z: q.z, y: q.y + 2 + l, cd: Math.random() }); if (q.kind === 'keep' && l > 1) this.src.push({ q, r: 13 + l, d: (l - 1) * 2.6 * arm * gun, x: q.x, z: q.z, y: q.y + 3 + l * 2, cd: 0 }); if (q.kind === 'wall') { const E = this.P.edges(q.ring).filter(e => e.f === q.f); this.src.push({ q, E, r: 8, d: [0, 1.2, 3.2, 6][l] * arm * men * gun, x: q.x, z: q.z, y: q.y + 1.4, cd: Math.random() }); } }
    this.gate = Object.fromEntries(this.P.gates.map(g => { const l = L(g.id), w = L(`w${g.k}${g.nx ? (g.nx > 0 ? 'R' : 'L') : 'F'}`); return [g.id, { g, l, hp: ([26, 80, 260, 560][l] + w * 40) * gun, max: 1 }]; })); for (const k in this.gate) this.gate[k].max = this.gate[k].hp;
    this.route = route || this.choose(); const [o, ka, ni, ho] = this.P.gates, g0 = this.route === 'ote' ? o : ka, keep = s.S.keep, st = this.legs = [[this.P.spawn, g0], [null, ni], [null, ho], [null, null]]; const out = (g, a) => [g.x + g.nx * a, g.z + g.nz * a]; let from = this.P.spawn; for (let i = 0; i < 4; i++) { const g = st[i][1], to = g ? out(g, 1.6) : [keep.x, keep.z + 5]; st[i] = { g: g?.id, pts: this.P.path(from, to) }; from = to; } for (const l of st) { l.d = [0]; for (let i = 1; i < l.pts.length; i++) l.d.push(l.d[i - 1] + Math.hypot(l.pts[i][0] - l.pts[i - 1][0], l.pts[i][1] - l.pts[i - 1][1])); l.len = l.d.at(-1); }
    const n = this.n = Math.max(8, Math.min(46, Math.round(6 + power ** .5 * .82))); this.u = []; for (let i = 0; i < n; i++) this.u.push({ i, hp: power / n, max: power / n, leg: 0, p: -i * .55 - (i / 8 | 0) * 1.6, ox: ((i * 37) % 9 / 8 - .5) * 2.6, oz: ((i * 53) % 7 / 6 - .5) * 1.2, x: this.P.spawn[0], z: this.P.spawn[1], st: 'go' }); this.fled = 0; this.down = 0;
  }
  /** 手薄な門をねらう */
  choose() { const f = id => { const G = this.gate[id], g = G.g; let d = G.hp; for (const s of this.src) if (Math.hypot(s.x - g.x, s.z - g.z) < s.r + 2) d += s.d * 9; return d; }; return f('ote') <= f('kara') * 1.12 ? 'ote' : 'kara'; }
  at(l, p, u) { const L = this.legs[l]; p = Math.max(0, Math.min(L.len, p)); let a = 0, b = L.d.length - 1; while (b - a > 1) { const m = a + b >> 1; if (L.d[m] <= p) a = m; else b = m; } const f = (p - L.d[a]) / Math.max(.001, L.d[b] - L.d[a]), A = L.pts[a], B = L.pts[b], dx = B[0] - A[0], dz = B[1] - A[1], n = Math.hypot(dx, dz) || 1; u.x = A[0] + dx * f - dz / n * u.ox * .5; u.z = A[1] + dz * f + dx / n * u.ox * .5; u.yaw = Math.atan2(dx, dz); }
  step(dt, on) {
    if (this.end) return this.end; this.t += dt; const alive = this.u.filter(u => u.st !== 'out'), front = {}; let best = 0;
    for (const u of alive) {
      if (u.st === 'flee') { u.p -= 5.2 * dt; if (u.p <= 0) { if (u.leg) { u.leg--; u.p = this.legs[u.leg].len; } else { u.st = 'out'; continue; } } this.at(u.leg, u.p, u); u.yaw += Math.PI; continue; }
      const L = this.legs[u.leg], G = L.g && this.gate[L.g], near = L.len - u.p < 9; u.p += (near && this.moat && u.leg === 0 ? 2.5 - this.moat * .35 : 2.9) * dt; const k = u.leg, q = front[k] = (front[k] || 0) + 1, hold = L.len - .4 - ((q - 1) / 4 | 0) * .85;
      if (G && G.hp > 0) { if (u.p >= hold) { u.p = hold; u.st = 'hit'; const lim = 12 - (u.leg === 0 ? this.moat * 2.5 : 0); if (q <= lim) { G.hp -= dt * (.9 + this.power / this.n * .035); if (G.hp <= 0) { on?.({ e: 'broken', id: L.g }); this.down++; } } } else u.st = 'go'; } else if (u.p >= L.len) { if (u.leg === 3) return this.finish(false); u.leg++; u.p = 0; u.st = 'go'; } else u.st = 'go';
      this.at(u.leg, u.p, u); best = Math.max(best, u.leg);
    }
    for (const s of this.src) { s.cd -= dt; if (s.cd > 0) continue; let t = null, d = 1e9, sx = s.x, sz = s.z; for (const u of alive) { if (u.st === 'flee' || u.p < 0) continue; let x = s.x, z = s.z; if (s.E) { let m = 1e9; for (const e of s.E) { const X = Math.max(Math.min(e.a[0], e.b[0]), Math.min(Math.max(e.a[0], e.b[0]), u.x)), Z = Math.max(Math.min(e.a[1], e.b[1]), Math.min(Math.max(e.a[1], e.b[1]), u.z)), q = Math.hypot(X - u.x, Z - u.z); if (q < m) { m = q; x = X; z = Z; } } } const q = Math.hypot(x - u.x, z - u.z); if (q < s.r && q < d) { d = q; t = u; sx = x; sz = z; } } if (!t) { s.cd = .2; continue; } s.cd = .9 + (s.q.kind === 'wall' ? .3 : 0); const dmg = s.d * s.cd; t.hp -= dmg; on?.({ e: 'shot', x: sx, y: s.y, z: sz, u: t, big: s.d > 9 }); if (t.hp <= 0) { t.st = 'flee'; this.fled++; on?.({ e: 'flee', u: t }); } }
    if (this.fled >= this.n * .62) { for (const u of alive) if (u.st !== 'flee') { u.st = 'flee'; } if (this.u.every(u => u.st === 'out' || u.leg === 0 && u.p < this.legs[0].len * .5)) return this.finish(true); if (!this.won) { this.won = true; on?.({ e: 'rout' }); } } else if (this.t > 170) return this.finish(true);
    return null;
  }
  finish(win) { return this.end = { win, down: this.down, left: 1 - this.fled / this.n, route: this.route }; }
  /** 終わりまで早送りして、余裕（-1〜1）を返す */
  static guess(s, power, over) { const key = s.log.length + '|' + (power | 0), C = s.gm?.key === key ? s.gm : s.gm = { key, m: {} }, k = JSON.stringify(over || 0); return C.m[k] ||= Battle.run(s, power, over); }
  static run(s, power, over) { const b = new Battle(s, power, null, over); let r; for (let i = 0; i < 1200 && !r && !b.won; i++) r = b.step(.2); if (b.won || r?.win) { let hp = 0, mx = 0; for (const L of b.legs) if (L.g) { hp += Math.max(0, b.gate[L.g].hp); mx += b.gate[L.g].max; } return { win: true, m: .15 + hp / mx * .85 - Math.min(.3, b.t / 600), route: b.route, down: b.down }; } return { win: false, m: -b.u.filter(u => u.st !== 'flee').length / b.n, route: b.route, down: b.down }; }
}
