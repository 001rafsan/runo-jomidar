// The landlord's house on the table: a corridor of 24 rooms in three rows, doors closed until someone lands on them,
// gold coins, ghosts and the strongbox at the far end. Players wait at the gate; the one whose turn it is walks in.
import { THREE, PI, V, INK, ink, lights, slab, piece, clock, hop, pulse, boardRoot, sign, inkText, canvas, rr, die as makeDie } from './kit3d.js';
import { toTexture } from './cards.js';
import { ROOMS, GHOSTS } from './engine.js';
import { L } from './scene.js';

export const COL = ['#e5233a', '#1f78e0', '#1a9c48', '#f2b705'];
export const GCOL = ['#fff4f4', '#c9f7c0', '#e2c9ff'];
const W = 7.8, D = 4.7, SP = .8, GATE = V(3.45, .13, 1.35);
export const roomAt = i => { if (i <= 0) return GATE.clone(); const k = i - 1, row = Math.floor(k / 8), c = k % 8, x = row % 2 ? -2.8 + c * SP : 2.8 - c * SP; return V(x, .13, 1.35 - row * 1.35); };
function paint(g, w, h) {
  const k = w / W, P = v => [(v.x + W / 2) * k, (v.z + D / 2) * k];
  g.fillStyle = '#3b2a3f'; g.fillRect(0, 0, w, h); g.fillStyle = 'rgba(255,255,255,.04)'; for (let x = 0; x < w; x += 40) g.fillRect(x, 0, 20, h);
  g.strokeStyle = '#8a1c2c'; g.lineWidth = SP * k * .78; g.lineJoin = 'round'; g.lineCap = 'round'; g.beginPath(); g.moveTo(...P(GATE)); for (let i = 1; i <= ROOMS; i++) g.lineTo(...P(roomAt(i))); g.stroke();
  g.strokeStyle = '#d9a63c'; g.lineWidth = 6; g.setLineDash([18, 14]); g.beginPath(); g.moveTo(...P(GATE)); for (let i = 1; i <= ROOMS; i++) g.lineTo(...P(roomAt(i))); g.stroke(); g.setLineDash([]);
  const [gx, gy] = P(GATE); g.fillStyle = '#6b4a2a'; rr(g, gx - 44, gy - 50, 88, 100, 16); g.fill(); g.lineWidth = 6; g.strokeStyle = INK; g.stroke(); inkText(g, 'GATE', gx, gy + 70, 30, '#ffe9a8');
  inkText(g, 'JOMIDAR BARI', w / 2, (D - .17) * k, 44, '#ffd36a');
  g.lineWidth = 10; g.strokeStyle = INK; g.strokeRect(5, 5, w - 10, h - 10);
}
function tex(draw) { const [k, g] = canvas(128); draw(g, 128); return toTexture(k); }
const DOOR = () => tex((g, s) => { g.fillStyle = '#7a4a22'; g.fillRect(0, 0, s, s); g.strokeStyle = '#4a2a10'; g.lineWidth = 6; g.strokeRect(14, 10, s - 28, s - 20); g.beginPath(); g.moveTo(s / 2, 10); g.lineTo(s / 2, s - 10); g.stroke(); inkText(g, '?', s / 2, s / 2 + 4, 64, '#ffd36a'); });
const FLOOR = c => tex((g, s) => { g.fillStyle = c; g.fillRect(0, 0, s, s); g.strokeStyle = 'rgba(0,0,0,.18)'; g.lineWidth = 3; for (let i = 1; i < 4; i++) { g.beginPath(); g.moveTo(i * s / 4, 0); g.lineTo(i * s / 4, s); g.stroke(); g.beginPath(); g.moveTo(0, i * s / 4); g.lineTo(s, i * s / 4); g.stroke(); } });
function ghostArt(g, w, h, k) { g.clearRect(0, 0, w, h); g.fillStyle = GCOL[k]; g.strokeStyle = INK; g.lineWidth = 7; g.beginPath(); g.moveTo(w * .18, h * .92); g.lineTo(w * .18, h * .4); g.arc(w / 2, h * .4, w * .32, PI, 0); g.lineTo(w * .82, h * .92); for (let i = 0; i < 4; i++) g.quadraticCurveTo(w * (.78 - i * .16), h * .8, w * (.74 - i * .16), h * .92); g.closePath(); g.fill(); g.stroke();
  g.fillStyle = INK; for (const x of [.38, .62]) { g.beginPath(); g.ellipse(w * x, h * .4, w * .06, h * .08, 0, 0, 7); g.fill(); } g.beginPath(); g.ellipse(w / 2, h * .6, w * .08, h * .06, 0, 0, 7); g.fill();
  if (k === 0) { g.fillStyle = '#d4142f'; g.fillRect(w * .47, h * .1, w * .06, h * .1); } if (k === 1) { g.fillStyle = INK; g.fillRect(w * .3, h * .04, w * .4, h * .06); } }
export function createBoard({ scene, camera }) {
  lights(scene);
  const root = boardRoot(scene, .25), C = clock(); slab(root, W, D, paint, { edge: '#24162a' });
  const door = DOOR(), floors = { empty: FLOOR('#c9b48a'), gold: FLOOR('#e8d08a'), ghost: FLOOR('#8a7aa8'), box: FLOOR('#d9a63c') };
  const tileGeo = new THREE.BoxGeometry(.66, .08, .66), tiles = [null], coins = [null], ghosts = [null];
  for (let i = 1; i <= ROOMS; i++) {
    const m = new THREE.Mesh(tileGeo, [0, 0, 1, 0, 0, 0].map(t => new THREE.MeshLambertMaterial({ color: t ? '#fff' : '#5a3a1a', map: t ? door : null }))), o = new THREE.Mesh(tileGeo, ink); o.scale.set(1.06, 1.25, 1.06); m.add(o); m.position.copy(roomAt(i)).setY(.17); root.add(m); tiles.push(m);
    const st = new THREE.Group(); for (let c = 0; c < 6; c++) { const coin = new THREE.Mesh(new THREE.CylinderGeometry(.11, .11, .04, 20), new THREE.MeshLambertMaterial({ color: '#f5c518', emissive: '#4a3000' })); const ol = new THREE.Mesh(coin.geometry, ink); ol.scale.set(1.12, 1.3, 1.12); coin.add(ol); coin.position.set((c % 2) * .1 - .05, .23 + c * .045, (c % 3) * .04 - .04); st.add(coin); } st.position.copy(roomAt(i)).setY(0); st.visible = false; root.add(st); coins.push(st);
    const gh = sign((g, w, h) => ghostArt(g, w, h, 0), { w: .55, h: .6, px: 160 }); gh.position.copy(roomAt(i)).setY(.55); gh.visible = false; root.add(gh); ghosts.push(gh);
  }
  // the strongbox
  const box = new THREE.Group(), bm = new THREE.MeshLambertMaterial({ color: '#b8862e' }); for (const [y, h] of [[.3, .22], [.46, .1]]) { const b = new THREE.Mesh(new THREE.BoxGeometry(.56, h, .4), bm), o = new THREE.Mesh(b.geometry, ink); o.scale.setScalar(1.08); b.position.y = y; o.position.y = y; box.add(o, b); } box.position.copy(roomAt(ROOMS)).setY(0); root.add(box);
  const boxTag = sign(() => {}, { w: .5, h: .3, px: 128 }); boxTag.position.copy(roomAt(ROOMS)).setY(.85); root.add(boxTag);
  const pawns = COL.map(c => { const o = piece(c, 'pawn', { scale: .72 }); root.add(o); return o; });
  const gateSpot = p => GATE.clone().add(V((p % 2) * .3 - .15, 0, Math.floor(p / 2) * .3 - .15));
  const dice = makeDie(root, C, { size: .34 }); dice.mesh.position.set(-3.4, .3, 1.35);
  const bagTag = sign(() => {}, { w: .5, h: .3, px: 128 }); bagTag.visible = false; root.add(bagTag);
  let state = null, me = 0, on = false, lastBox = -1, lastBag = -1;
  const tag = (s, n, c = '#ffd36a') => s.userData.redraw((g, w, h) => { g.fillStyle = '#fff'; rr(g, 6, 6, w - 12, h - 12, 22); g.fill(); g.lineWidth = 8; g.strokeStyle = INK; g.stroke(); inkText(g, '৳' === n ? n : String(n), w / 2, h / 2 + 2, 54, c); });
  function room(G, i) {
    const r = G.rooms[i], t = tiles[i]; if (!r || i === ROOMS) return;
    const open = r.open; t.material[2].map = open ? floors[r.k] || floors.empty : door; t.material[2].needsUpdate = true;
    coins[i].visible = open && r.k === 'gold'; if (coins[i].visible) coins[i].children.forEach((c, k) => { c.visible = k < Math.min(6, r.gold); });
    const gv = open && r.k === 'ghost'; if (gv && ghosts[i].userData.k !== r.g) { ghosts[i].userData.redraw((g, w, h) => ghostArt(g, w, h, r.g)); ghosts[i].userData.k = r.g; } ghosts[i].visible = gv;
  }
  function place(G) {
    for (let i = 1; i < ROOMS; i++) room(G, i);
    if (G.box !== lastBox) { lastBox = G.box; tag(boxTag, G.box); }
    for (let p = 0; p < 4; p++) { const o = pawns[p]; o.visible = p < G.n; if (p < G.n) o.position.copy(p === G.turn && !G.over && G.pos > 0 ? roomAt(G.pos).setY(.21) : gateSpot(p)); }
    const show = !G.over && G.pos > 0; bagTag.visible = show; if (show) { bagTag.position.copy(roomAt(G.pos)).setY(1.05); if (G.bag !== lastBag) { lastBag = G.bag; tag(bagTag, G.bag, '#f5c518'); } }
  }
  return {
    root,
    async sync(G, viewer, { instant = false, res } = {}) {
      me = viewer;
      if (!instant && res && state && res.t === 'roll') {
        const o = pawns[state.turn]; bagTag.visible = false;
        for (let i = res.from + 1; i <= res.to; i++) await hop(C, o, roomAt(i).setY(i === ROOMS ? .13 : .21), { h: .3, dur: .17 });
        if (res.to < ROOMS && res.was === 'new') { const t = tiles[res.to]; await C.tween(.18, e => { t.scale.y = 1 - e * .8; }); room(G, res.to); if (res.gold) { coins[res.to].visible = true; coins[res.to].children.forEach((c, k) => { c.visible = k < Math.min(6, res.gold); }); } await C.tween(.18, e => { t.scale.y = .2 + e * .8; }); }
        if (res.gold) { const st = coins[res.to], a = st.position.clone(); await C.tween(.35, e => { st.position.y = a.y + e * .8; st.scale.setScalar(1 - e * .7); }); st.visible = false; st.position.copy(a); st.scale.setScalar(1); }
        if (res.ghost != null) { const gh = ghosts[res.to]; gh.visible = true; await C.tween(.3, e => { gh.position.y = .55 + Math.sin(e * PI * 2) * .12; }); }
        if (res.scared || res.home) { await C.wait(.25); await C.tween(res.scared ? .45 : .6, e => o.position.lerpVectors(o.position.clone(), gateSpot(state.turn), e * e)); }
      } else if (!instant && res && state && res.t === 'bank') { const o = pawns[state.turn], a = o.position.clone(); bagTag.visible = false; await C.tween(.6, e => o.position.lerpVectors(a, gateSpot(state.turn), e)); }
      state = G; place(G); this.hilite(G, me, on);
    },
    hilite(G, viewer, v) { me = viewer; on = v; pawns.forEach((o, p) => { o.userData.ring.visible = v && G && !G.over && p === G.turn && p === me; }); },
    async roll(v, ms) { await dice.roll(v, ms); },
    show(v) { dice.show(v); },
    update(dt, T) { root.scale.setScalar(L.tall ? .82 : 1); root.position.z = L.tall ? -.45 : .25; C.update(dt); pulse(pawns, T); for (const s of [boxTag, bagTag, ...ghosts.slice(1)]) s.quaternion.copy(camera.quaternion); },
    clear() { on = false; pawns.forEach(o => { o.userData.ring.visible = false; }); },
  };
}
