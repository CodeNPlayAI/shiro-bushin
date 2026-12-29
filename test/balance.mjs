// 軍師と奉行のAIに自動で守らせ、行き詰まらないかを確かめる。使い方: node test/balance.mjs 回数 年数
import { Sim, newSeed } from '../js/sim.js'; import { Manager } from '../js/manager.js'; import { YEAR, GOALS } from '../js/data.js';
const N = +process.argv[2] || 8, Y = +process.argv[3] || 140; let ok = 0;
for (let i = 0; i < N; i++) { const s = new Sim(null, newSeed()), m = new Manager(s); while (s.t < Y * YEAR && s.done.length < GOALS.length) { s.tick(.1); m.tick(.1); } const b = new Sim(s.save()), same = b.slots.every((q, k) => q.lv === s.slots[k].lv) && b.jobs.length === s.jobs.length, done = s.done.length === GOALS.length; if (done && same) ok++; console.log(`${s.name} 種${s.seed} ${done ? s.year + '年で完成（' + Math.round(s.t / 60) + '分）' : '未完成'} 普請${s.log.length} 合戦${s.wins}勝${s.losses}敗 家${s.houses | 0} 保存${same ? '可' : '不一致'}`); }
console.log(`${ok}/${N} 回、すべての目標を達成`); process.exit(ok === N ? 0 : 1);
