// RUNO Jomidar Bari (জমিদার বাড়ি): a gold hunt in the old landlord's haunted house. Pure rules: no screen, no network.
// Each turn you enter at the gate with an empty bag, roll and walk the corridor; every room you land on opens:
// gold goes in your bag, a lantern keeps one ghost away, a ghost you already met this turn scares you out and you lose the bag.
// Go home whenever you like to put the bag in your chest. Each new round every emptied room gets one new coin. The landlord's strongbox waits at the far end.
// Most gold in the chest after the last round wins. 2 to 4 players, each for themselves.
export function seeded(seed) { let a = seed >>> 0; return () => { a = (a + 0x6d2b79f5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
export const ROOMS = 24, BOX = 15; // room 24 is the strongbox
export const GHOSTS = ['শাঁকচুন্নি', 'মামদো', 'পেত্নী'];
export const RULES = { classic: { rounds: 8, ghosts: 3, lamps: 2 }, quick: { rounds: 5, ghosts: 3, lamps: 1 } };

export class Game {
  constructor({ n = 2, rnd = Math.random, rules = 'classic' } = {}) {
    n = Math.max(2, Math.min(4, n | 0)); const R = RULES[rules] || RULES.classic;
    Object.assign(this, { n, rnd, rules, round: 1, rounds: R.rounds, over: false, winner: -1, winners: [], gained: 0, prize: 0, phase: 'play',
      chest: Array(n).fill(0), best: Array(n).fill(0), scared: Array(n).fill(0), pos: 0, bag: 0, met: [], lamps: 0, die: 0, last: null, box: BOX });
    // rooms 1..23: ghosts (each type R.ghosts times), lanterns, the rest gold, richer further in
    const deck = []; GHOSTS.forEach((_, k) => { for (let i = 0; i < R.ghosts; i++) deck.push({ k: 'ghost', g: k }); }); for (let i = 0; i < R.lamps; i++) deck.push({ k: 'lamp' });
    while (deck.length < ROOMS - 1) deck.push({ k: 'gold' });
    for (let i = deck.length - 1; i > 0; i--) { const j = Math.floor(rnd() * (i + 1)); [deck[i], deck[j]] = [deck[j], deck[i]]; }
    this.rooms = [null, ...deck.map((r, i) => ({ ...r, open: false, ...(r.k === 'gold' ? { gold: 1 + Math.floor((i + 1) / 6) + Math.floor(rnd() * 3) } : {}) })), { k: 'box', open: true }];
    this.turn = Math.floor(rnd() * n); this.first = this.turn;
  }
  roomOf(i) { return this.rooms[i]; }
  moves() { if (this.over) return []; const m = [{ t: 'roll' }]; if (this.pos > 0) m.push({ t: 'bank' }); return m; }
  act(p, a) {
    if (this.over || p !== this.turn || !a) return false;
    if (a.t === 'bank') { if (this.pos === 0) return false; const got = this.bag; this.chest[p] += got; this.best[p] = Math.max(this.best[p], got); const res = { t: 'bank', got }; this.last = { p, ...res }; this.pass(res); return res; }
    if (a.t !== 'roll') return false;
    const d = 1 + Math.floor(this.rnd() * 6), from = this.pos; this.die = d; this.pos = Math.min(ROOMS, from + d);
    const r = this.rooms[this.pos], res = { t: 'roll', die: d, from, to: this.pos, room: this.pos, was: r.open ? 'seen' : 'new' }; r.open = true;
    if (r.k === 'box') { res.box = this.box; this.bag += this.box; this.box = Math.max(3, Math.round(this.box / 2)); const got = this.bag; this.chest[p] += got; this.best[p] = Math.max(this.best[p], got); res.got = got; res.home = true; this.last = { p, ...res }; this.pass(res); return res; }
    if (r.k === 'gold') { res.gold = r.gold; this.bag += r.gold; r.gold = 0; r.k = 'empty'; }
    else if (r.k === 'lamp') { this.lamps++; res.lamp = true; r.k = 'empty'; r.wasLamp = true; }
    else if (r.k === 'ghost') {
      res.ghost = r.g;
      if (this.lamps > 0) { this.lamps--; res.chased = true; }
      else if (this.met.includes(r.g)) { res.scared = true; res.lost = this.bag; this.scared[p]++; this.bag = 0; this.last = { p, ...res }; this.pass(res); return res; }
      else this.met.push(r.g);
    }
    res.bag = this.bag; this.last = { p, ...res }; return res;
  }
  pass(res) {
    this.pos = 0; this.bag = 0; this.met = []; this.lamps = 0;
    const q = (this.turn + 1) % this.n; if (q === this.first) { this.round++; this.rooms.forEach(r => { if (r && r.k === 'empty') { r.k = 'gold'; r.gold = 1; } }); res.refill = true; }
    if (this.round > this.rounds) { this.finish(); res.end = true; return; }
    this.turn = q; res.next = q;
  }
  risk() { // the chance the next roll scares you out, from public knowledge only: open rooms, and how many ghosts of the kinds you met are still behind closed doors
    if (this.lamps > 0) return 0; const R = RULES[this.rules] || RULES.classic, closed = this.rooms.filter((r, i) => i > 0 && i < ROOMS && !r.open).length;
    const left = this.met.reduce((s, k) => s + R.ghosts - this.rooms.filter(r => r && r.open && r.k === 'ghost' && r.g === k).length, 0), q = closed ? Math.max(0, left) / closed : 0;
    let bad = 0; for (let d = 1; d <= 6; d++) { const i = Math.min(ROOMS, this.pos + d), r = this.rooms[i]; if (i === ROOMS) continue; bad += r.open ? (r.k === 'ghost' && this.met.includes(r.g) ? 1 : 0) : q; }
    return bad / 6;
  }
  finish() {
    this.phase = 'over'; this.over = true; const top = Math.max(...this.chest);
    this.winners = [...Array(this.n).keys()].filter(p => this.chest[p] === top); this.winner = this.winners[0]; this.turn = this.winner;
    this.gained = 20 + top * 2; this.prize = this.gained;
  }
  snapshot() { const { rnd, ...s } = this; return JSON.parse(JSON.stringify(s)); }
  static fromSnapshot(s, rnd = Math.random) { const g = Object.create(Game.prototype); Object.assign(g, JSON.parse(JSON.stringify(s)), { rnd }); return g; }
}
// what a player may see: unopened rooms stay secret
export function viewFor(g) { const s = g.snapshot(); s.rooms = s.rooms.map((r, i) => !r || r.open ? r : { k: 'closed', open: false }); return s; }
export const adopt = s => Game.fromSnapshot(s);
export function legal(g, p) { return g.over || p !== g.turn ? [] : g.moves(); }
// bots: roll on while the expected gain beats the expected loss; braver when behind or in the last round
export function think(g, rnd = Math.random) {
  if (g.over) return null; if (g.pos === 0) return { t: 'roll' };
  const p = g.turn, lead = g.chest[p] - Math.max(...g.chest.filter((_, q) => q !== p)), last = g.round === g.rounds;
  const risk = g.risk(), R = RULES[g.rules] || RULES.classic, closed = g.rooms.filter((r, i) => i > 0 && i < ROOMS && !r.open);
  const hidden = GHOSTS.length * R.ghosts + R.lamps - g.rooms.filter(r => r && r.open && (r.k === 'ghost' || (r.k === 'empty' && r.wasLamp))).length; // public count of non-gold rooms still closed (approx.)
  const perClosed = closed.length ? Math.max(0, closed.length - Math.max(0, hidden)) / closed.length * 3 : 0;
  let gain = 0; for (let d = 1; d <= 6; d++) { const i = Math.min(ROOMS, g.pos + d); gain += i === ROOMS ? g.box : g.rooms[i].open ? (g.rooms[i].k === 'gold' ? g.rooms[i].gold : 0) : perClosed; } gain /= 6;
  const brave = .9 + (lead < 0 ? .4 : 0) + (last && lead < 0 ? 1.5 : 0) + (rnd() - .5) * .3;
  return (1 - risk) * gain * brave > risk * g.bag ? { t: 'roll' } : { t: 'bank' };
}
export function applyMove(g, p, a) { if (!a || (a.t !== 'roll' && a.t !== 'bank')) return false; return g.act(p, a); }
export function sanitize(m) { const t = String(m?.t || ''); return t === 'roll' || t === 'bank' ? { t } : null; }
export function waitFor(g, a, res) { if (a.t === 'deal') return 1500; return a.t === 'roll' ? 1500 + (res?.scared ? 900 : 0) + (res?.box ? 900 : 0) : 900; }
export const GAME = { id: 'jomidar', min: 2, max: 4, modes: [2, 3, 4], mode: 2 };
export const VARIANTS = ['classic', 'quick'];
export const create = ({ n, rnd, rules }) => new Game({ n, rnd, rules });
