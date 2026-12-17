// ===================== HUSH stick library (copied exactly from the locked mockup) =====================
const lin = (hex) => new THREE.Color(hex).convertSRGBToLinear();

// ---------- stick shape: superellipse oval cross-section (≈2.4" wide, 1.3" deep), ~5" tall
const A = 0.95, B = 0.95, NPOW = 2, N = 192, BODY_TOP = 3.78;   // ROUND cylinder stick, ~1.9" across
const ring0 = (() => {
  const raw = [];
  for (let j = 0; j <= N; j++) {               // j=0 at the back, j=N/2 at the front (+z); u runs left->right on the front
    const t = Math.PI * 1.5 - (j / N) * Math.PI * 2, c = Math.cos(t), s = Math.sin(t);
    raw.push({x: A * Math.sign(c) * Math.pow(Math.abs(c), 2 / NPOW), z: B * Math.sign(s) * Math.pow(Math.abs(s), 2 / NPOW)});
  }
  let L = 0; raw[0].L = 0;
  for (let j = 1; j <= N; j++) { L += Math.hypot(raw[j].x - raw[j - 1].x, raw[j].z - raw[j - 1].z); raw[j].L = L; }
  raw.forEach((p) => p.u = p.L / L); return raw;
})();

function sideGeo(profile) {                     // profile: [scale, y]
  const pos = [], uv = [], idx = [];
  const y0 = 0.08, y1 = BODY_TOP;
  profile.forEach(([s, y]) => ring0.forEach((p) => { pos.push(p.x * s, y, p.z * s); uv.push(p.u, Math.min(1, Math.max(0, (y - y0) / (y1 - y0)))); }));
  const W = N + 1;
  for (let i = 0; i < profile.length - 1; i++) for (let j = 0; j < N; j++) {
    const a = i * W + j, b = (i + 1) * W + j, c = i * W + j + 1, d = (i + 1) * W + j + 1;
    idx.push(a, c, b, c, d, b);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  g.setIndex(idx); g.computeVertexNormals(); return g;
}
function discGeo(scale, y, up) {
  const sh = new THREE.Shape(ring0.slice(0, N).map((p) => new THREE.Vector2(p.x * scale, (up ? -p.z : p.z) * scale)));
  const g = new THREE.ShapeGeometry(sh, 24); g.rotateX(up ? -Math.PI / 2 : Math.PI / 2); g.translate(0, y, 0); return g;
}
const bodyProfile = [[0.93, 0], [0.965, 0.012], [0.985, 0.035], [1, 0.08], [1, BODY_TOP - 0.02], [0.99, BODY_TOP]];
const capProfile = [[1.012, BODY_TOP + 0.025], [1.012, 4.80], [1.006, 4.87], [0.99, 4.925], [0.96, 4.965], [0.92, 4.99], [0.88, 5.0]];
const bodyG = sideGeo(bodyProfile), capG = sideGeo(capProfile);
const bottomG = discGeo(0.93, 0, false), topG = discGeo(0.88, 5.0, true), bodyTopG = discGeo(0.99, BODY_TOP, true);

// ---------- label print: colour + roughness (matte vs gloss) + metal (foil) + clearcoat (spot UV)
const CW = 2048, CH = 1300;
// ---------- colorways (2026-12-17): same locked layout, only colours change
const FOILS = {
  silver:    {stops: ['#f4f5f7', '#9ba1a9', '#e9ebee', '#8e949c'], line: '201,204,209', metal: '#d9dce0', full: true},
  gold:      {stops: ['#e2bf6e', '#b08433', '#d9b462', '#9c7226'], line: '156,122,60',  metal: '#d8b46a', full: false},
  champagne: {stops: ['#efe3c8', '#b7a588', '#e6dcc6', '#9d8e74'], line: '190,174,146', metal: '#d8cbb0', full: false},
  rose:      {stops: ['#f2cdb8', '#b27a62', '#e8bfa9', '#8f5b47'], line: '178,122,98',  metal: '#d9a58c', full: false},
  bronze:    {stops: ['#e0b88a', '#9a6a3a', '#d4a878', '#7d5229'], line: '154,106,58',  metal: '#c99a66', full: false},
  gunmetal:  {stops: ['#8a8d92', '#3c3e42', '#7c7f84', '#2e3034'], line: '70,72,76',    metal: '#5f6266', full: true},
  copper:    {stops: ['#efb28e', '#9c5634', '#e2a07c', '#7a3f22'], line: '156,86,52',   metal: '#c98058', full: false},
  citrus:    {stops: ['#fff3bf', '#e0b440', '#ffeaa0', '#c0952c'], line: '235,196,90',  metal: '#f0cf6a', full: false},   // brighter, lighter gold that pops on orange
  ivory:     {stops: ['#ffffff', '#e6ded0', '#fbf7f0', '#cfc5b5'], line: '240,233,220', metal: '#efe8dc', full: true},
  blackchrome:{stops: ['#5a5c60', '#0e0f10', '#4a4c50', '#060607'], line: '20,20,22',    metal: '#2a2b2e', full: true},
};
const PAL = {
  onyx:     {bg: '#151516', giant: '#1d1d20', gRou: 28, gMetal: false, small: '#8e9299', foil: 'silver', plastic: '#151516', env: 0.8},
  pearl:    {bg: '#d6cfc3', giant: '#f1ebe0', gRou: 40, gMetal: true,  small: '#3e3730', foil: 'gold',   plastic: '#d6cfc3', env: 0.4},
  charRose: {bg: '#38383a', giant: '#454447', gRou: 28, gMetal: false, small: '#cdbfb8', foil: 'rose',   plastic: '#38383a', env: 0.7},
  slate:    {bg: '#5d5f63', giant: '#6b6d72', gRou: 30, gMetal: false, small: '#ecebe8', foil: 'silver', plastic: '#5d5f63', env: 0.6},
  sand:     {bg: '#c9b79d', giant: '#bfac91', gRou: 34, gMetal: false, small: '#4a3a2a', foil: 'bronze',    plastic: '#c9b79d', env: 0.45},
  sage:     {bg: '#7b8876', giant: '#86937f', gRou: 30, gMetal: false, small: '#eeece4', foil: 'champagne', plastic: '#7b8876', env: 0.55},
  clay:     {bg: '#9c6650', giant: '#a8705a', gRou: 30, gMetal: false, small: '#f3e6dc', foil: 'champagne', plastic: '#9c6650', env: 0.55},
  midnight: {bg: '#1b2333', giant: '#243046', gRou: 28, gMetal: false, small: '#aab3c2', foil: 'silver',    plastic: '#1b2333', env: 0.8},
  bone:     {bg: '#e6e0d4', giant: '#dcd5c7', gRou: 36, gMetal: false, small: '#2f2f31', foil: 'gunmetal',  plastic: '#e6e0d4', env: 0.4},
  mocha:    {bg: '#4a3b33', giant: '#56463d', gRou: 28, gMetal: false, small: '#e2d6c8', foil: 'gold',      plastic: '#4a3b33', env: 0.7},
  // ---- clay family (2026-12-17, orange scent) ----
  clayGold: {bg: '#9c6650', giant: '#a8705a', gRou: 30, gMetal: false, small: '#f3e6dc', foil: 'gold',      plastic: '#9c6650', env: 0.55},
  clayBronze:{bg: '#a35f45', giant: '#ae6a50', gRou: 30, gMetal: false, small: '#f6e9df', foil: 'bronze',    plastic: '#a35f45', env: 0.55},
  burnt:    {bg: '#b0582c', giant: '#bb6438', gRou: 30, gMetal: false, small: '#fbeee3', foil: 'gold',      plastic: '#b0582c', env: 0.55},
  sunset:   {bg: '#8a3f2a', giant: '#964a34', gRou: 30, gMetal: false, small: '#f4e3d8', foil: 'champagne', plastic: '#8a3f2a', env: 0.6},
  rust:     {bg: '#73381f', giant: '#80432a', gRou: 28, gMetal: false, small: '#efdccf', foil: 'rose',      plastic: '#73381f', env: 0.65},
  apricot:  {bg: '#d39a72', giant: '#c98f67', gRou: 34, gMetal: false, small: '#4a2a18', foil: 'bronze',    plastic: '#d39a72', env: 0.45},
  burntChamp:{bg: '#b0582c', giant: '#bb6438', gRou: 30, gMetal: false, small: '#fbeee3', foil: 'champagne', plastic: '#b0582c', env: 0.55},
  burntBronze:{bg: '#b0582c', giant: '#bb6438', gRou: 30, gMetal: false, small: '#fbeee3', foil: 'bronze',   plastic: '#b0582c', env: 0.55},
  terraCopper:{bg: '#a35f45', giant: '#ae6a50', gRou: 30, gMetal: false, small: '#f6e9df', foil: 'copper',   plastic: '#a35f45', env: 0.55},
  rustBronze:{bg: '#73381f', giant: '#80432a', gRou: 28, gMetal: false, small: '#efdccf', foil: 'bronze',    plastic: '#73381f', env: 0.65},
  sunsetBronze:{bg: '#8a3f2a', giant: '#964a34', gRou: 30, gMetal: false, small: '#f4e3d8', foil: 'bronze',  plastic: '#8a3f2a', env: 0.6},
  adobe:    {bg: '#b5735a', giant: '#c07d63', gRou: 32, gMetal: false, small: '#fbefe7', foil: 'bronze',    plastic: '#b5735a', env: 0.5},
  canyon:   {bg: '#7f4530', giant: '#8b503a', gRou: 28, gMetal: false, small: '#f1e0d4', foil: 'copper',    plastic: '#7f4530', env: 0.65},
  clayRose: {bg: '#9c6650', giant: '#a8705a', gRou: 30, gMetal: false, small: '#f3e6dc', foil: 'rose',      plastic: '#9c6650', env: 0.55},
  // ---- round 3 (2026-12-17): make the thin front HUSH pop on orange without changing the font ----
  burntCitrus:{bg: '#b0582c', giant: '#bb6438', gRou: 30, gMetal: false, small: '#fbeee3', foil: 'citrus',     plastic: '#b0582c', env: 0.55, scent: ['VALENCIA', 'CITRUS · BERGAMOT']},
  deepBurnt: {bg: '#8f3f17', giant: '#9a4920', gRou: 28, gMetal: false, small: '#f8e6d6', foil: 'citrus',      plastic: '#8f3f17', env: 0.6},
  burntIvory:{bg: '#b0582c', giant: '#bb6438', gRou: 30, gMetal: false, small: '#fbeee3', foil: 'ivory',       plastic: '#b0582c', env: 0.55},
  burntBlack:{bg: '#b0582c', giant: '#bb6438', gRou: 30, gMetal: false, small: '#2a160c', foil: 'blackchrome', plastic: '#b0582c', env: 0.55},
  sunsetCitrus:{bg: '#8a3f2a', giant: '#964a34', gRou: 30, gMetal: false, small: '#f4e3d8', foil: 'citrus',    plastic: '#8a3f2a', env: 0.6},
  // ---- stock WHITE tube + cap (small runs), same burnt-orange full-wrap label ----
  valWhite:     {bg: '#b0582c', giant: '#bb6438', gRou: 30, gMetal: false, small: '#fbeee3', foil: 'citrus', plastic: '#f3f1ec', env: 0.4, scent: ['VALENCIA', 'CITRUS · BERGAMOT']},
  valWhitePlain:{bg: '#b0582c', giant: '#bb6438', gRou: 30, gMetal: false, small: '#fbeee3', foil: 'citrus', plastic: '#f3f1ec', env: 0.4, scent: ['VALENCIA', 'CITRUS · BERGAMOT'], noBand: true, noH: true},
  valCapWrap:   {bg: '#b0582c', giant: '#bb6438', gRou: 30, gMetal: false, small: '#fbeee3', foil: 'citrus', plastic: '#f3f1ec', cap: '#b0582c', env: 0.45, scent: ['VALENCIA', 'CITRUS · BERGAMOT']},
  valCapSides:  {bg: '#b0582c', giant: '#bb6438', gRou: 30, gMetal: false, small: '#fbeee3', foil: 'citrus', plastic: '#f3f1ec', cap: '#b0582c', capTop: '#f3f1ec', env: 0.45, scent: ['VALENCIA', 'CITRUS · BERGAMOT']},
  valCapSidesBlack:{bg: '#b0582c', giant: '#bb6438', gRou: 30, gMetal: false, small: '#fbeee3', foil: 'citrus', plastic: '#f3f1ec', cap: '#b0582c', capTop: '#0d0d0e', env: 0.45, scent: ['VALENCIA', 'CITRUS · BERGAMOT']},
  valBlack:     {bg: '#b0582c', giant: '#bb6438', gRou: 30, gMetal: false, small: '#fbeee3', foil: 'citrus', plastic: '#161617', env: 0.8, scent: ['VALENCIA', 'CITRUS · BERGAMOT']},
};
const palOf = (men) => typeof men === 'string' ? PAL[men] : (men ? PAL.onyx : PAL.pearl);

function labelMaps(men, design) {
  const P = palOf(men), F = FOILS[P.foil], silver = F.full;
  const mk = () => { const c = document.createElement('canvas'); c.width = CW; c.height = CH; return [c, c.getContext('2d')]; };
  const [colC, c] = mk(), [rouC, r] = mk(), [metC, m] = mk(), [coaC, k] = mk();
  const bg = P.bg, giant = P.giant, small = P.small;
  c.fillStyle = bg; c.fillRect(0, 0, CW, CH);
  r.fillStyle = 'rgb(205,205,205)'; r.fillRect(0, 0, CW, CH);       // matte plastic everywhere
  m.fillStyle = '#000'; m.fillRect(0, 0, CW, CH); k.fillStyle = '#000'; k.fillRect(0, 0, CW, CH);
  const cx = CW / 2;
  const each = (fn) => [[c, 'col'], [r, 'rou'], [m, 'met'], [k, 'coa']].forEach(([ctx, kind]) => { ctx.save(); fn(ctx, kind); ctx.restore(); });

  if (design !== 'three') {                                           // giant tone-on-tone HUSH, glossy spot-UV
    const gx = design === 'cLeft' ? cx - 250 : design === 'cLeft2' ? cx - 375 : design === 'cMid' ? cx : cx - 470;
    each((ctx, kind) => {
      if (kind === 'met' && !P.gMetal) return;                              // women's giant = real metallic champagne-pearl
      // women's: pearl-WHITE metallic (half-metal, near-white with the faintest warm/gold tint), glossy like the black one
      ctx.fillStyle = kind === 'col' ? giant : kind === 'rou' ? `rgb(${P.gRou},${P.gRou},${P.gRou})` : kind === 'met' ? 'rgb(115,115,115)' : '#fff';
      ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.translate(gx, CH * 0.5); ctx.rotate(-Math.PI / 2);
      ctx.font = '700 400px Jost'; ctx.fillText('HUSH', 0, 0);
    });
  }
  const stops = F.stops;
  each((ctx, kind) => {                                                // foil HUSH + shh line (+ —H— mark on #3)
    const paint = (y0, y1) => { if (kind === 'col') { const g = ctx.createLinearGradient(0, y0, 0, y1); stops.forEach((s, i) => g.addColorStop(i / 3, s)); return g; }
      // women's gold: part-metal so the gold colour itself shows, and no clear-coat sheen washing it out
      return kind === 'rou' ? 'rgb(70,70,70)' : kind === 'met' ? (silver ? '#fff' : 'rgb(150,150,150)') : (silver ? '#fff' : '#000'); };
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.font = '300 88px Jost'; ctx.letterSpacing = '44px'; ctx.fillStyle = paint(CH * 0.43, CH * 0.5); ctx.fillText('HUSH', cx + 22, CH * 0.46);
    const lw = design === 'three' ? 400 : 280;
    const lc = kind === 'col' ? F.line : kind === 'rou' ? '70,70,70' : kind === 'met' ? (silver ? '255,255,255' : '150,150,150') : (silver ? '255,255,255' : '0,0,0');
    const lg = ctx.createLinearGradient(cx - lw / 2, 0, cx + lw / 2, 0);
    lg.addColorStop(0, kind === 'rou' ? 'rgba(205,205,205,1)' : `rgba(${lc},0)`); lg.addColorStop(.5, `rgba(${lc},1)`); lg.addColorStop(1, kind === 'rou' ? 'rgba(205,205,205,1)' : `rgba(${lc},0)`);
    ctx.fillStyle = lg; ctx.fillRect(cx - lw / 2, CH * 0.52, lw, 4);
    if (P.scent) { ctx.font = '500 38px Jost'; ctx.letterSpacing = '11px'; ctx.fillStyle = paint(CH * 0.62, CH * 0.66); ctx.fillText(P.scent[0], cx + 5, CH * 0.642); }   // 2026-12-17 Hudson: scent name in FOIL so it pops
    if (design === 'three') { ctx.font = '300 52px Jost'; ctx.letterSpacing = '10px'; ctx.fillStyle = paint(CH * 0.3, CH * 0.35); ctx.fillText('— H —', cx + 5, CH * 0.33); }
  });
  c.fillStyle = small; c.textAlign = 'center'; c.textBaseline = 'middle';           // small matte ink
  c.font = '500 30px Jost'; c.letterSpacing = '9px'; c.fillText('DEODORANT', cx + 4, CH * 0.59);
  if (P.scent) {                                                     // 2026-12-17: scent NAME + notes (Valencia); coming-soon sticks show none
    c.font = '400 19px Jost'; c.letterSpacing = '4px'; c.fillText(P.scent[1], cx + 2, CH * 0.681);
  }
  c.font = '400 25px Jost'; c.letterSpacing = '6px';
  c.fillText('NET WT 2.6 OZ (75 g)', cx + 3, CH * 0.88);

  // ---- back panel (the seam side, u=0/1): drawn at x=0 and x=CW so it wraps across the seam
  const back = men ? {
    name: P.scent ? P.scent[0] : "",
    ing: 'Caprylic/Capric Triglyceride, Butyrospermum Parkii (Shea) Butter, Stearyl Alcohol, Maranta Arundinacea (Arrowroot) Root Powder, Hydrogenated Castor Oil, Magnesium Hydroxide, Zinc Ricinoleate, Simmondsia Chinensis (Jojoba) Seed Oil, Inulin, Fragrance (Parfum), Tocopherol.',
  } : {
    name: P.scent ? P.scent[0] : "",
    ing: 'Caprylic/Capric Triglyceride, Butyrospermum Parkii (Shea) Butter, Stearyl Alcohol, Maranta Arundinacea (Arrowroot) Root Powder, Hydrogenated Castor Oil, Magnesium Hydroxide, Zinc Ricinoleate, Simmondsia Chinensis (Jojoba) Seed Oil, Inulin, Fragrance (Parfum), Tocopherol.',
  };
  const wrapText = (txt, maxW, x, y, lh) => { const words = txt.split(' '); let line = '';
    for (const w of words) { const t = line ? line + ' ' + w : w; if (c.measureText(t).width > maxW && line) { c.fillText(line, x, y); y += lh; line = w; } else line = t; }
    if (line) c.fillText(line, x, y); return y + lh; };
  for (const ox of [0, CW]) {
    c.save(); c.translate(ox, 0); c.fillStyle = small; c.strokeStyle = small; c.textAlign = 'center'; c.textBaseline = 'alphabetic';
    let y = CH * 0.12;
    c.font = '300 34px Jost'; c.letterSpacing = '12px'; c.fillText('— H —', 6, y); y += 58;
    c.font = '500 22px Jost'; c.letterSpacing = '7px'; for (const ln of (back.name ? back.name.split(' & ') : []).map((t, i) => (i ? '& ' : '') + t)) { c.fillText(ln, 3, y); y += 30; } y += 4;
    c.globalAlpha = 0.5; c.fillRect(-300, y, 600, 1.5); c.globalAlpha = 1; y += 46;
    c.font = '500 20px Jost'; c.letterSpacing = '6px'; c.fillText('INGREDIENTS', 3, y); y += 34;
    c.font = '400 21px Jost'; c.letterSpacing = '0.5px'; y = wrapText(back.ing, 600, 0, y, 29) + 14;
    c.font = '500 20px Jost'; c.letterSpacing = '6px'; c.fillText('DIRECTIONS', 3, y); y += 34;
    c.font = '400 21px Jost'; c.letterSpacing = '0.5px'; y = wrapText('Twist up a little. Apply to clean, dry underarms. Reapply as needed.', 600, 0, y, 29) + 14;
    c.font = '500 20px Jost'; c.letterSpacing = '6px'; c.fillText('CAUTION', 3, y); y += 34;
    c.font = '400 21px Jost'; c.letterSpacing = '0.5px'; y = wrapText('For external use only. Do not apply to broken or irritated skin. Stop use if a rash or irritation occurs.', 600, 0, y, 29) + 22;
    c.globalAlpha = 0.5; c.fillRect(-300, y, 600, 1.5); c.globalAlpha = 1; y += 44;
    c.font = '500 19px Jost'; c.letterSpacing = '5px'; c.fillText('NO ALUMINUM  ·  NO BAKING SODA', 3, y); y += 30; c.fillText('MADE FOR THE HEAT', 3, y); y += 40;
    c.font = '400 19px Jost'; c.letterSpacing = '3px'; c.fillText('DISTRIBUTED BY HUSH · PHOENIX, AZ', 2, y); y += 30;
    c.fillText('NET WT 2.6 OZ (75 g)', 2, y);
    c.restore();
  }
  const tex = (cv, srgb) => { const t = new THREE.CanvasTexture(cv); if (srgb) t.encoding = THREE.sRGBEncoding; t.anisotropy = 8; return t; };
  return {map: tex(colC, true), rough: tex(rouC), metal: tex(metC), coat: tex(coaC)};
}

const bandG = sideGeo([[1.017, BODY_TOP + 0.03], [1.017, BODY_TOP + 0.16]]);
const hCanvas = document.createElement('canvas'); hCanvas.width = hCanvas.height = 512;
const hTex = new THREE.CanvasTexture(hCanvas);
let hCircle = false;
function drawH() { const x = hCanvas.getContext('2d');
  x.fillStyle = '#000'; x.fillRect(0, 0, 512, 512); x.fillStyle = '#fff'; x.textAlign = 'center'; x.textBaseline = 'middle';
  x.font = '300 280px Jost'; x.fillText('H', 256, 262);
  if (hCircle) { x.strokeStyle = '#fff'; x.lineWidth = 9; x.beginPath(); x.arc(256, 256, 205, 0, Math.PI * 2); x.stroke(); }
  hTex.needsUpdate = true; }
const hPlane = new THREE.PlaneGeometry(1.1, 1.1).rotateX(-Math.PI / 2).translate(0, 5.004, 0);
const LABELS = {};
function makeStick(men, sc) {
  const P = palOf(men), F = FOILS[P.foil];
  const g = new THREE.Group();
  const plastic = lin(P.plastic), env = P.env;   // P.plastic = tube + cap colour (stock white on small runs)
  const matte = new THREE.MeshPhysicalMaterial({color: plastic, roughness: 0.78, metalness: 0, envMapIntensity: env, side: THREE.DoubleSide});
  const bodyMat = new THREE.MeshPhysicalMaterial({roughness: 1, metalness: 1, clearcoat: 1, clearcoatRoughness: 0.06, envMapIntensity: env});
  const t = LABELS[men] || (LABELS[men] = labelMaps(men, 'cLeft2'));   // build each label once, share it
  bodyMat.map = t.map; bodyMat.roughnessMap = t.rough; bodyMat.metalnessMap = t.metal; bodyMat.clearcoatMap = t.coat;
  const capMat = new THREE.MeshPhysicalMaterial({color: P.cap ? lin(P.cap) : plastic,   // P.cap: wrap label on the cap
     roughness: 0.62, metalness: 0, envMapIntensity: env});
  const metal = new THREE.MeshPhysicalMaterial({color: lin(F.metal), metalness: 1, roughness: 0.18, envMapIntensity: 1.1, side: THREE.DoubleSide});
  const hMetal = new THREE.MeshPhysicalMaterial({color: lin(F.metal), metalness: 1, roughness: 0.32, envMapIntensity: 0.65, alphaMap: hTex, transparent: true, depthWrite: false});
  g.add(new THREE.Mesh(bodyG, bodyMat), new THREE.Mesh(capG, capMat), new THREE.Mesh(topG, P.capTop ? new THREE.MeshPhysicalMaterial({color: lin(P.capTop), roughness: 0.62, metalness: 0, envMapIntensity: env}) : capMat),
        new THREE.Mesh(bottomG, matte), new THREE.Mesh(bodyTopG, matte));
  if (!P.noBand) g.add(new THREE.Mesh(bandG, metal));      // P.noBand: plain stock cap, no foil strip
  if (!P.noH) g.add(new THREE.Mesh(hPlane, hMetal));       // P.noH: no 1" cap sticker
  const pivot = new THREE.Group(); g.position.y = -2.5; pivot.add(g); (sc || scene).add(pivot);   // pivot at the stick's middle
  return pivot;
}
