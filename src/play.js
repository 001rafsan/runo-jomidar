// What RUNO Jomidar Bari shows: your chest, the bag you carry, the ghosts you met this turn, the dice and the go-home button
import { GHOSTS, ROOMS } from './engine.js';
import { COL } from './board.js';
const bn = n => String(n).replace(/\d/g, d => '০১২৩৪৫৬৭৮৯'[d]);
export default {
  tapRolls: true,
  dice: true,
  badge: (G, p) => bn(G.chest[p]),
  made: (G, p) => G.chest[p] === Math.max(...G.chest) && G.chest[p] > 0,
  color: (G, p) => COL[p],
  status(G, p, me, on) { if (on && !G.over) return G.pos ? `ঘর ${bn(G.pos)} · থলিতে ${bn(G.bag)}` : 'ফটকে দাঁড়িয়ে'; return `সিন্দুকে ${bn(G.chest[p])}`; },
  score(G, name, me) {
    const risk = Math.round(G.risk() * 100), met = G.met.map(k => GHOSTS[k]).join(', ');
    let h = `<b>রাউন্ড ${bn(Math.min(G.round, G.rounds))}/${bn(G.rounds)}</b> · তোমার সিন্দুকে ${bn(G.chest[me])} মোহর<br>জমিদারের সিন্দুকে ${bn(G.box)} মোহর`;
    if (!G.over) h += `<br>${name(G.turn)}: থলিতে ${bn(G.bag)}` + (met ? ` · দেখা ভূত: ${met}` : '') + (G.lamps ? ` · লণ্ঠন ${bn(G.lamps)}` : '') + (G.pos ? ` · ঝুঁকি ${bn(risk)}%` : '');
    if (!G.over && G.turn === me) h += G.pos ? '<br>আরও এগোবে, না বাড়ি ফিরে থলি সিন্দুকে রাখবে?' : '<br>ছক্কা চেলে বাড়িতে ঢোকো';
    return h;
  },
  buttons(G, me, mine) {
    if (G.over || G.turn !== me) return [{ label: 'ছক্কা চালো', a: { t: 'roll' }, off: true }];
    const b = [{ label: G.pos ? 'আরও এগোও' : 'ছক্কা চালো', a: { t: 'roll' } }];
    if (G.pos) b.push({ html: `বাড়ি ফেরো<small>${bn(G.bag)} মোহর সিন্দুকে</small>`, a: { t: 'bank' }, cls: 'green' });
    return b;
  },
  botWait: () => 700,
  why: () => 'এখন তোমার পালা নয়',
  async show(ctx, p, a, res) {
    const { sfx } = ctx; if (!res) return;
    if (res.t === 'bank') { sfx.special(); ctx.say(p, res.got ? `${bn(res.got)} মোহর সিন্দুকে!` : 'খালি হাতে ফিরলাম', res.got ? 'joy' : ''); }
    else if (res.box != null) { sfx.win(); ctx.burst('জমিদারের সিন্দুক!', '#ffd36a'); ctx.say(p, `${bn(res.got)} মোহর নিয়ে বাড়ি!`, 'joy'); ctx.act(p, 'joy', 1.5); }
    else if (res.scared) { sfx.boom(); ctx.burst('ভূউউত!', GHOSTSCOL(res.ghost)); ctx.say(p, `আবার ${GHOSTS[res.ghost]}! ${bn(res.lost)} মোহর গেল`, 'cry'); ctx.act(p, 'cry', 1.2); }
    else if (res.chased) { sfx.special(); ctx.say(p, `লণ্ঠন দেখে ${GHOSTS[res.ghost]} পালাল`, 'joy'); }
    else if (res.ghost != null) { sfx.no(); ctx.say(p, `${GHOSTS[res.ghost]}! আরেকবার দেখা হলেই সর্বনাশ`, 'cry'); }
    else if (res.lamp) { sfx.card(); ctx.say(p, 'একটা লণ্ঠন পেলাম', 'joy'); }
    else if (res.gold) { sfx.play(); ctx.say(p, `${bn(res.gold)} মোহর!`, ''); }
    else sfx.tick();
    if (res.refill) ctx.toast('নতুন রাউন্ড: খালি ঘরে একটা করে মোহর');
    await ctx.sleep(150);
  },
  end(G) {
    const rows = [...Array(G.n).keys()].sort((a, b) => G.chest[b] - G.chest[a]).map(p => [p, `${bn(G.chest[p])} মোহর`, `সেরা থলি ${bn(G.best[p])} · ভয় পেয়েছে ${bn(G.scared[p])} বার`]);
    return { rows, goal: 'শেষ রাউন্ডের পরে সবচেয়ে বেশি মোহর' };
  },
};
function GHOSTSCOL(k) { return ['#ffffff', '#9ff59a', '#d9b8ff'][k] || '#fff'; }
