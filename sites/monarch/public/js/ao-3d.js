// Walk-around 3D view of an AO: ao-3d.html?ao=arkham reads data/ao-3d/arkham.json, which is made by the map project's export.py.
// Units are metres, x east, z south, y up.
(async () => {
  const $ = (id) => document.getElementById(id);
  const fail = (m) => { $('load').hidden = false; $('msg').textContent = m; $('leave').hidden = false; };
  const ao = (new URLSearchParams(location.search).get('ao') || '').replace(/[^a-z-]/g, '');
  $('back').onclick = (e) => { if (document.referrer.startsWith(location.origin + '/') && history.length > 1) { e.preventDefault(); history.back(); } };
  if (!window.THREE) return fail("The 3D view couldn't load. Check your connection and reload the page.");
  const T = THREE, touch = matchMedia('(pointer: coarse)').matches, calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
  let rend, D;
  try { rend = new T.WebGLRenderer({ canvas: $('c'), antialias: true }); } catch { return fail("Your browser has 3D graphics turned off right now. Close every browser window, open it again and come back. If that doesn't help, turn on graphics acceleration in your browser's settings, or try another browser."); }
  $('c').addEventListener('webglcontextlost', (e) => { e.preventDefault(); fail('The 3D view stopped. Reload the page to start it again.'); });
  try { const r = await fetch(`data/ao-3d/${ao}.json`, { cache: 'no-cache' }); if (!r.ok) throw 0; D = await r.json(); } catch { return fail("The map data couldn't load. Reload the page to try again."); }
  document.title = `Walk ${D.name} in 3D`; $('name').textContent = D.name; $('msg').textContent = `Building ${D.name}…`; $('c').setAttribute('aria-label', `3D view of ${D.name}. Use the walk and turn buttons to move, or pick a place from Spots.`);
  await new Promise((r) => setTimeout(r, 30));

  rend.setPixelRatio(Math.min(devicePixelRatio, touch ? 1.6 : 2));
  rend.shadowMap.enabled = !touch; rend.shadowMap.type = T.PCFSoftShadowMap; rend.shadowMap.autoUpdate = false;
  const scene = new T.Scene(), cam = new T.PerspectiveCamera(68, 1, .1, 1500);
  cam.rotation.order = 'YXZ'; scene.add(cam); scene.fog = new T.Fog(0, 60, 420);
  const mat = (color, o = {}) => new T.MeshPhongMaterial({ color, shininess: 4, specular: 0x111111, ...o });
  const add = (geo, m, x = 0, y = 0, z = 0, ry = 0, parent = scene) => {
    const o = new T.Mesh(geo, m); o.position.set(x, y, z); o.rotation.y = ry; o.castShadow = o.receiveShadow = true; parent.add(o); return o;
  };
  const box = (w, h, d) => new T.BoxGeometry(w, h, d);
  const lerp = (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t];
  const inside = (x, z, P) => { let r = false; for (let i = 0, j = P.length - 1; i < P.length; j = i++) { const [a, b] = P[i], [c, d] = P[j]; if ((b > z) !== (d > z) && x < (c - a) * (z - b) / (d - b) + a) r = !r; } return r; };
  let seed = 11; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;

  // ---- Terrain
  const [NX, NY] = D.grid, [[bx0, bz0], [bx1, bz1]] = D.bounds, bw = bx1 - bx0, bd = bz1 - bz0;
  const raw = Uint8Array.from(atob(D.heights), (c) => c.charCodeAt(0)), H = new Float32Array(NX * NY);
  for (let i = 0; i < H.length; i++) H[i] = (raw[2 * i] | raw[2 * i + 1] << 8) / 100;
  const ground = (x, z) => {
    const u = Math.max(0, Math.min(NX - 1.001, (x - bx0) / bw * (NX - 1))), v = Math.max(0, Math.min(NY - 1.001, (z - bz0) / bd * (NY - 1)));
    const i = u | 0, j = v | 0, a = u - i, b = v - j, k = j * NX + i;
    // same diagonal as PlaneGeometry's triangles, so nothing floats or sinks
    return a + b <= 1 ? H[k] + (H[k + 1] - H[k]) * a + (H[k + NX] - H[k]) * b
      : H[k + NX + 1] + (H[k + NX] - H[k + NX + 1]) * (1 - a) + (H[k + 1] - H[k + NX + 1]) * (1 - b);
  };
  const TS = Math.min(touch ? 2048 : 4096, rend.capabilities.maxTextureSize), tex = document.createElement('canvas'); tex.width = tex.height = TS;
  const g = tex.getContext('2d'), sx = TS / bw, sz = TS / bd;
  const trace = (P, close) => { g.beginPath(); P.forEach(([x, z], i) => g[i ? 'lineTo' : 'moveTo']((x - bx0) * sx, (z - bz0) * sz)); if (close) g.closePath(); };
  const area = (P, c) => { trace(P, 1); g.fillStyle = c; g.fill(); };
  const line = (P, w, c, close, dash = []) => { trace(P, close); g.lineWidth = w * sx; g.strokeStyle = c; g.lineJoin = g.lineCap = dash.length ? 'butt' : 'round'; g.setLineDash(dash.map((d) => d * sx)); g.stroke(); g.setLineDash([]); };
  const speckle = () => { for (let i = 0; i < 5200; i++) { const r = (2 + rnd() * 9) * sx, x = rnd() * TS, y = rnd() * TS, G = g.createRadialGradient(x, y, 0, x, y, r); const c = rnd() < .5 ? '40,62,24' : '190,196,120'; G.addColorStop(0, `rgba(${c},.13)`); G.addColorStop(1, `rgba(${c},0)`); g.fillStyle = G; g.fillRect(x - r, y - r, 2 * r, 2 * r); } };
  g.fillStyle = '#66824a'; g.fillRect(0, 0, TS, TS);
  D.paint.forEach((o, i) => { if (i === D.woods) speckle(); if (o[0] === 'p') area(o[2], o[1]); else line(o[3], o[2], o[1], o[4], o[5] ? [3, 6] : []); });
  // fine speckle so the ground has grain up close
  const sp = document.createElement('canvas'); sp.width = sp.height = 256; { const s = sp.getContext('2d'), im = s.createImageData(256, 256); for (let i = 0; i < im.data.length; i += 4) { const v = rnd() < .5 ? 0 : 255; im.data[i] = im.data[i + 1] = im.data[i + 2] = v; im.data[i + 3] = rnd() * 16; } s.putImageData(im, 0, 0); }
  g.fillStyle = g.createPattern(sp, 'repeat'); g.fillRect(0, 0, TS, TS);
  const canvasTex = (c, rep) => { const t = new T.CanvasTexture(c); t.anisotropy = rend.capabilities.getMaxAnisotropy(); if (rep) t.wrapS = T.RepeatWrapping; return t; };
  const tg = new T.PlaneGeometry(bw, bd, NX - 1, NY - 1); tg.rotateX(-Math.PI / 2); tg.translate((bx0 + bx1) / 2, 0, (bz0 + bz1) / 2);
  const tp = tg.attributes.position; for (let i = 0; i < H.length; i++) tp.setY(i, H[i]); tg.computeVertexNormals();
  // The painted ground is about 12 cm a pixel, so a small repeating texture adds blades and grit close to the eye
  const fine = document.createElement('canvas'); fine.width = fine.height = 512; { const c = fine.getContext('2d'); c.fillStyle = '#808080'; c.fillRect(0, 0, 512, 512); for (let i = 0; i < 15000; i++) { const x = rnd() * 512, y = rnd() * 512, v = rnd() < .5 ? 40 : 215, L = 3 + rnd() * 9, a = rnd() * 6.283; c.strokeStyle = `rgba(${v},${v},${v},.22)`; c.lineWidth = 1 + rnd(); for (const [ox, oy] of [[0, 0], [512, 0], [-512, 0], [0, 512], [0, -512]]) { c.beginPath(); c.moveTo(x + ox, y + oy); c.lineTo(x + ox + Math.cos(a) * L, y + oy + Math.sin(a) * L); c.stroke(); } } }
  const fineT = canvasTex(fine, 1); fineT.wrapT = T.RepeatWrapping;
  const groundM = mat(0xffffff, { map: canvasTex(tex), shininess: 0 });
  groundM.onBeforeCompile = (s) => { s.uniforms.fine = { value: fineT }; s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nuniform sampler2D fine;').replace('#include <map_fragment>', `#include <map_fragment>\n float gn = texture2D(fine, vUv * ${(bw / 2.2).toFixed(1)}).g * .65 + texture2D(fine, vUv * ${(bw / 7.3).toFixed(1)}).g * .35; diffuseColor.rgb *= .45 + 1.1 * gn;`); };
  add(tg, groundM).castShadow = false;

  // Draws a canvas over a four-corner patch of ground
  const drape = (q, W2, H2, draw) => {
    const c = document.createElement('canvas'); c.width = W2; c.height = H2; draw(c.getContext('2d'), W2, H2);
    const n = 12, geo = new T.PlaneGeometry(1, 1, n, n), p = geo.attributes.position;
    for (let i = 0; i < p.count; i++) { const [x, z] = lerp(lerp(q[0], q[1], p.getX(i) + .5), lerp(q[3], q[2], p.getX(i) + .5), .5 - p.getY(i)); p.setXYZ(i, x, ground(x, z) + .05, z); }
    geo.computeVertexNormals(); add(geo, mat(0xffffff, { map: canvasTex(c), side: T.DoubleSide, polygonOffset: true, polygonOffsetFactor: -2 })).castShadow = false;
  };
  D.decals.forEach((d) => { const k = Math.min(touch ? 16 : 26, 1024 / Math.max(d.w, d.h)); drape(d.q, Math.round(d.w * k), Math.round(d.h * k), (c, W, h) => {
    c.fillStyle = d.bg; c.fillRect(0, 0, W, h); c.fillStyle = c.createPattern(sp, 'repeat'); c.fillRect(0, 0, W, h); c.strokeStyle = '#f4f4ef'; c.lineWidth = Math.max(1.5, .09 * k);
    for (const l of d.l) { c.beginPath(); l.forEach(([u, v]) => c.lineTo(u * W, v * h)); c.stroke(); } }); });
  const by = {}; D.things.forEach((t) => (by[t.t] = by[t.t] || []).push(t)); const each = (k, f) => (by[k] || []).forEach(f);
  const centre = (P) => P.reduce((a, p) => [a[0] + p[0] / P.length, a[1] + p[1] / P.length], [0, 0]);

  // ---- Water, and the bridges you can cross it on
  const shape = (P) => { const s = new T.Shape(); P.forEach(([x, z], i) => s[i ? 'lineTo' : 'moveTo'](x, -z)); return s; };
  const flat = (P, y, m) => { const geo = new T.ShapeGeometry(shape(P)); geo.rotateX(-Math.PI / 2); return add(geo, m, 0, y, 0); };
  const water = mat(0x3f6f8c, { shininess: 90, specular: 0x9fc4dd, transparent: true, opacity: .93 }), pool = mat(0x4fa9c9, { shininess: 90, specular: 0x9fc4dd });
  each('water', (t) => { flat(t.p, t.y, t.pool ? pool : water).castShadow = false; });
  const decks = (by.bridge || []).map((t) => { const L = Math.hypot(t.to[0] - t.at[0], t.to[1] - t.at[1]); return { a: t.at, L, w: t.w, ux: (t.to[0] - t.at[0]) / L, uz: (t.to[1] - t.at[1]) / L, y0: ground(...t.at), y1: ground(...t.to) }; }).filter((d) => d.L > 1.5);
  const onDeck = (x, z) => { for (const d of decks) { const X = x - d.a[0], Z = z - d.a[1], u = X * d.ux + Z * d.uz, v = X * d.uz - Z * d.ux; if (u > -.6 && u < d.L + .6 && Math.abs(v) < d.w / 2 + .15) return Math.max(ground(x, z), d.y0 + (d.y1 - d.y0) * u / d.L + .15); } return null; };
  const footing = (x, z) => { const d = onDeck(x, z); return d === null ? ground(x, z) : d; };

  // ---- Buildings
  const facade = (wall, seam, brick) => { const c = document.createElement('canvas'), n = document.createElement('canvas'); c.width = n.width = 256; c.height = n.height = 224; const e = c.getContext('2d'), w = n.getContext('2d'); e.fillStyle = wall; e.fillRect(0, 0, 256, 224); w.fillRect(0, 0, 256, 224);
    if (brick) for (let y = 0; y < 224; y += 8) { e.fillStyle = seam; e.fillRect(0, y, 256, 1); for (let x = (y / 8 % 2) * 11; x < 256; x += 22) { e.fillRect(x, y, 1, 8); if (rnd() < .3) { e.fillStyle = 'rgba(60,25,15,.16)'; e.fillRect(x, y, 22, 8); e.fillStyle = seam; } } } else { e.fillStyle = seam; for (let x = 0; x < 256; x += 32) e.fillRect(x, 0, 1, 224); }
    e.fillStyle = '#e7e2d6'; e.fillRect(56, 46, 144, 112); e.fillStyle = '#33465a'; e.fillRect(64, 54, 60, 96); e.fillRect(132, 54, 60, 96); e.fillStyle = 'rgba(190,215,235,.28)'; e.beginPath(); e.moveTo(64, 120); e.lineTo(124, 60); e.lineTo(124, 90); e.lineTo(64, 150); e.fill();
    w.fillStyle = '#6b5426'; w.fillRect(64, 54, 60, 96); w.fillRect(132, 54, 60, 96); return [c, n]; };
  const wrap = (c) => { const t = canvasTex(c, 1); t.wrapT = T.RepeatWrapping; return t; }, wallMat = ([c, n]) => mat(0xffffff, { map: wrap(c), emissiveMap: wrap(n), emissive: 0xffffff, side: T.DoubleSide });
  const walls = { brick: wallMat(facade('#9a5b45', 'rgba(225,200,180,.35)', 1)), plain: wallMat(facade('#c8bda6', 'rgba(90,80,60,.25)')) }, roofM = mat(0x5b6168, { side: T.DoubleSide }), trim = mat(0xe7e2d6, { side: T.DoubleSide }), stone = mat(0xb4b2aa);
  const pane = document.createElement('canvas'); pane.width = pane.height = 128; { const c = pane.getContext('2d'); c.fillStyle = '#9fc6d6'; c.fillRect(0, 0, 128, 128); c.strokeStyle = '#f2f5f5'; c.lineWidth = 7; c.strokeRect(0, 0, 128, 128); c.beginPath(); c.moveTo(0, 0); c.lineTo(128, 128); c.stroke(); } walls.glass = mat(0xffffff, { map: wrap(pane), transparent: true, opacity: .82, shininess: 80, side: T.DoubleSide });
  const wallsOf = (P, y0, y1, m) => { const v = [], uv = [], ix = [], fl = Math.max(1, Math.round((y1 - y0) / 3.6));
    P.forEach((a, i) => { const b = P[(i + 1) % P.length], L = Math.hypot(b[0] - a[0], b[1] - a[1]), n = L < 2 ? .15 : Math.max(1, Math.round(L / 4.6)), k = v.length / 3; v.push(a[0], y0, a[1], b[0], y0, b[1], b[0], y1, b[1], a[0], y1, a[1]); uv.push(0, 0, n, 0, n, fl, 0, fl); ix.push(k, k + 1, k + 2, k, k + 2, k + 3); });
    const geo = new T.BufferGeometry(); geo.setAttribute('position', new T.Float32BufferAttribute(v, 3)); geo.setAttribute('uv', new T.Float32BufferAttribute(uv, 2)); geo.setIndex(ix); const n = geo.toNonIndexed(); n.computeVertexNormals(); return add(n, m); };
  const slab = (P, y, d, m) => { const geo = new T.ExtrudeGeometry(shape(P), { depth: d, bevelEnabled: false }); geo.rotateX(-Math.PI / 2); return add(geo, m, 0, y, 0); };
  const posts = (P, y1, r, m) => { const c = centre(P); P.forEach((a, i) => { const b = P[(i + 1) % P.length], n = Math.max(1, Math.round(Math.hypot(b[0] - a[0], b[1] - a[1]) / 7)); for (let k = 0; k < n; k++) { const q = lerp(a, b, k / n), L = Math.hypot(q[0] - c[0], q[1] - c[1]) || 1, [x, z] = lerp(q, c, Math.min(.3, .5 / L)), y = ground(x, z); if (y1 > y) add(box(r, y1 - y, r), m, x, (y1 + y) / 2, z); } }); };
  each('building', (t) => { const h = t.p.map((p) => ground(...p)), hi = Math.max(...h), lo = Math.min(...h) - .6, top = hi + t.h;
    if (t.kind === 'canopy') { slab(t.p, top - .4, .4, trim); posts(t.p, top - .4, .4, stone); }
    else if (t.kind === 'garage') { for (let y = hi + .1; y < top; y += 3) { slab(t.p, y - .3, .3, stone); wallsOf(t.p, y, y + .95, trim); } posts(t.p, top - 2, .6, stone); }
    else { wallsOf(t.p, lo, top, walls[t.kind]); flat(t.p, top - .15, t.kind === 'glass' ? walls.glass : roofM); if (t.kind !== 'glass') wallsOf(t.p, top - .5, top + .12, trim); } });

  // ---- Houses
  const siding = [0xd9d2c3, 0xb9c1c4, 0xc7b49a, 0xa9b19c].map((c) => mat(c)), shingle = [0x57514c, 0x6b4f43, 0x474d55].map((c) => mat(c)), dark = mat(0x2d3a47), glowM = mat(0x2d3a47, { emissive: 0x6b5426 });
  each('house', ({ at: [x, z], w, d, a }, i) => { const y = ground(x, z), o = new T.Group(), hw = w / 2, tall = w * d > 60 ? 5.7 : 3.2; o.position.set(x, y, z); o.rotation.y = Math.PI / 2 - a * Math.PI / 180; scene.add(o);
    add(box(w, tall + 1.5, d), siding[i % 4], 0, (tall - 1.5) / 2, 0, 0, o); const s = new T.Shape(); s.moveTo(-hw - .5, 0); s.lineTo(hw + .5, 0); s.lineTo(0, w * .32); const e = new T.ExtrudeGeometry(s, { depth: d + .7, bevelEnabled: false }); e.translate(0, 0, -d / 2 - .35); add(e, shingle[i % 3], 0, tall, 0, 0, o);
    if (d > 7) for (const s2 of [-1, 1]) for (const zz of [-.29, 0, .29]) add(box(.1, 1.4, 1.3), (i + zz * 100 + s2 | 0) % 4 ? dark : glowM, s2 * (hw + .02), tall - 2.1, zz * d, 0, o); });
  // ---- Trees (instanced)
  const inst = (geo, m, list, set) => { // one batch per map square, so trees behind you cost nothing
    const M = new T.Matrix4(), c = new T.Color(), cells = {}; list.forEach((t, i) => { const k = `${(t[0] - bx0) / bw * 5 | 0},${(t[1] - bz0) / bd * 5 | 0}`; (cells[k] = cells[k] || []).push([t, i]); });
    Object.values(cells).forEach((L) => { const g2 = geo.clone(), o = new T.InstancedMesh(g2, m, L.length), B = new T.Box3(), v = new T.Vector3(); L.forEach(([t, i], n) => { set(M, t, i, c); o.setMatrixAt(n, M); if (m.userData.tint) o.setColorAt(n, c); const y = ground(t[0], t[1]); B.expandByPoint(v.set(t[0] - 6, y, t[1] - 6)); B.expandByPoint(v.set(t[0] + 6, y + 18, t[1] + 6)); }); g2.boundingSphere = B.getBoundingSphere(new T.Sphere()); o.castShadow = o.receiveShadow = true; scene.add(o); }); };
  const put = (M, t, y, w, h) => M.compose(new T.Vector3(t[0], ground(t[0], t[1]) + y, t[1]), new T.Quaternion().setFromEuler(new T.Euler(0, t[0] * 7 % 6, 0)), new T.Vector3(w, h, w));
  const leafy = D.trees.filter((t) => !t[3]), pine = D.trees.filter((t) => t[3]), leafM = mat(0xffffff, { flatShading: true, shininess: 0 }), pineM = leafM.clone(); leafM.userData.tint = pineM.userData.tint = 1;
  inst(new T.CylinderGeometry(.16, .3, 1, 6), mat(0x5d4a38), D.trees, (M, t) => put(M, t, 2 * t[2], t[2], 4.6 * t[2]));
  const ball = new T.IcosahedronGeometry(1, 1); { const p = ball.attributes.position, seen = {}; for (let i = 0; i < p.count; i++) { const k = [p.getX(i), p.getY(i), p.getZ(i)].map((v) => v.toFixed(2)).join(); const s = seen[k] = seen[k] || .84 + rnd() * .3; p.setXYZ(i, p.getX(i) * s, p.getY(i) * s, p.getZ(i) * s); } ball.computeVertexNormals(); }
  const hue = (c, i, base) => c.setHSL(base + (i * 37 % 10) / 220, .36 + (i * 13 % 10) / 60, .27 + (i * 29 % 10) / 110);
  inst(ball, leafM, leafy, (M, t, i, c) => { put(M, t, 6.3 * t[2], 3 * t[2], 3.6 * t[2]); hue(c, i, .25); });
  if (!touch || leafy.length < 1300) inst(ball, leafM, leafy, (M, t, i, c) => { put(M, [t[0] + 1.3, t[1] - .9], 8.3 * t[2], 2 * t[2], 2.4 * t[2]); hue(c, i + 3, .26); });
  for (const [y, w, h] of [[3.4, 2.5, 4.4], [5.9, 1.9, 4], [8.2, 1.2, 3.4]]) inst(new T.ConeGeometry(1, 1, 8), pineM, pine, (M, t, i, c) => { put(M, t, y * t[2], w * t[2], h * t[2]); c.setHSL(.36, .32, .2 + (i % 5) / 90); });

  // ---- Equipment
  const steel = mat(0xc4c9cc, { shininess: 50, specular: 0x666666 }), post = mat(0x3e6b96), red = mat(0xb5342f), wood = mat(0x9c7a4d), white = mat(0xf5f5f0), slide = mat(0x2f7fc1);
  const rod = (a, b, r, m, parent = scene) => { const A = new T.Vector3(...a), B = new T.Vector3(...b), o = add(new T.CylinderGeometry(r, r, A.distanceTo(B), 8), m, 0, 0, 0, 0, parent); o.position.copy(A).add(B).multiplyScalar(.5); o.quaternion.setFromUnitVectors(new T.Vector3(0, 1, 0), B.sub(A).normalize()); return o; };
  const group = (x, z, ry = 0, s = 1) => { const o = new T.Group(); o.position.set(x, ground(x, z), z); o.rotation.y = ry; o.scale.setScalar(s); scene.add(o); return o; };
  each('hoop', ({ at: p, to }) => { const [x, z] = lerp(p, to, .03), o = group(x, z, Math.atan2(to[0] - x, to[1] - z)); rod([0, 0, -.6], [0, 3.3, -.6], .08, steel, o); rod([0, 3.3, -.6], [0, 3.4, .5], .06, steel, o); add(box(1.8, 1.1, .06), white, 0, 3.45, .55, 0, o); add(box(.6, .45, .02), red, 0, 3.3, .59, 0, o); const r = add(new T.TorusGeometry(.23, .025, 6, 20), mat(0xd9622b), 0, 3.05, .86, 0, o); r.rotation.x = Math.PI / 2; });
  each('gaga', (t) => { const o = group(...t.at); for (let k = 0; k < 8; k++) { const a = (k + .5) * Math.PI / 4; add(box(2.5, .8, .1), wood, Math.sin(a) * 3, .4, Math.cos(a) * 3, a, o); } });
  each('goal', (t) => { const [x, z] = t.at, o = group(x, z, Math.atan2(x - t.to[0], z - t.to[1])), W = t.w / 2, h = t.h; rod([-W, 0, 0], [-W, h, 0], .05, white, o); rod([W, 0, 0], [W, h, 0], .05, white, o); rod([-W, h, 0], [W, h, 0], .05, white, o);
    for (const s of [-W, W]) rod([s, h, 0], [s, 0, 1.3], .03, white, o); rod([-W, 0, 1.3], [W, 0, 1.3], .03, white, o); for (let i = 0; i <= 8; i++) rod([-W + i * W / 4, h, 0], [-W + i * W / 4, 0, 1.3], .009, white, o); for (let i = 1; i < 5; i++) rod([-W, h * (1 - i / 5), 1.3 * i / 5], [W, h * (1 - i / 5), 1.3 * i / 5], .009, white, o); });
  each('play', (t, n) => { const o = group(...t.at, .5 + n, t.s);
    for (const [a, b] of [[-1.2, -1.2], [1.2, -1.2], [1.2, 1.2], [-1.2, 1.2]]) rod([a, 0, b], [a, 3.4, b], .07, post, o);
    add(box(2.5, .12, 2.5), wood, 0, 1.5, 0, 0, o); const r = add(new T.ConeGeometry(2.2, 1.2, 4), red, 0, 4, 0, Math.PI / 4, o);
    const sl = add(box(.8, .08, 3.6), slide, 0, .82, 2.8, 0, o); sl.rotation.x = .43; for (const e of [-.42, .42]) { const q = add(box(.06, .3, 3.6), slide, e, .95, 2.8, 0, o); q.rotation.x = .43; }
    for (let i = 0; i < 5; i++) rod([-1.3, .3 + i * .28, -.4], [-1.3, .3 + i * .28, .4], .03, steel, o);
    // pull-up bars and dip bars beside the tower
    rod([-2.6, 0, -2.6], [-2.6, 2.4, -2.6], .06, post, o); rod([-4.4, 0, -2.6], [-4.4, 2.1, -2.6], .06, post, o); rod([-6.2, 0, -2.6], [-6.2, 2.1, -2.6], .06, post, o); rod([-2.6, 2.4, -2.6], [-4.4, 2.4, -2.6], .03, steel, o); rod([-4.4, 0, -2.6], [-4.4, 2.4, -2.6], .06, post, o); rod([-4.4, 2.05, -2.6], [-6.2, 2.05, -2.6], .03, steel, o);
    for (const e of [-.3, .3]) { rod([-3, 0, 1 + e], [-3, 1.2, 1 + e], .05, post, o); rod([-4.4, 0, 1 + e], [-4.4, 1.2, 1 + e], .05, post, o); rod([-3, 1.2, 1 + e], [-4.4, 1.2, 1 + e], .03, steel, o); } });
  each('swings', (t) => { const o = group(...t.at, -t.a * Math.PI / 180, .8); for (const x of [-8, -2.7, 2.7, 8]) { rod([x, 0, -1.2], [x, 2.7, 0], .06, post, o); rod([x, 0, 1.2], [x, 2.7, 0], .06, post, o); } rod([-8, 2.7, 0], [8, 2.7, 0], .06, post, o);
    for (const x of [-6.4, -4.3, -1, 1, 4.3, 6.4]) { for (const e of [-.22, .22]) rod([x + e, 2.7, 0], [x + e, .55, 0], .012, steel, o); add(box(.5, .05, .2), dark, x, .53, 0, 0, o); } });
  each('flag', (t) => { const [x, z] = t.at, o = group(x, z), c = document.createElement('canvas'); c.width = 190; c.height = 100; const f = c.getContext('2d'); for (let i = 0; i < 13; i++) { f.fillStyle = i % 2 ? '#fff' : '#b22234'; f.fillRect(0, i * 100 / 13, 190, 8); } f.fillStyle = '#3c3b6e'; f.fillRect(0, 0, 76, 54); f.fillStyle = '#fff'; for (let r = 0; r < 9; r++) for (let k = 0; k < (r % 2 ? 5 : 6); k++) { f.beginPath(); f.arc(6.5 + (r % 2 ? 6.4 : 0) + k * 12.7, 6 + r * 5.3, 1.6, 0, 7); f.fill(); }
    rod([0, 0, 0], [0, 9, 0], .06, steel, o); const geo = new T.PlaneGeometry(2.6, 1.4, 14, 1), p = geo.attributes.position; for (let i = 0; i < p.count; i++) p.setZ(i, Math.sin((p.getX(i) + 1.3) * 3) * .12); add(geo, mat(0xffffff, { map: canvasTex(c), side: T.DoubleSide }), 1.36, 8.2, 0, 0, o); });

  const between = (a, b) => ({ L: Math.hypot(b[0] - a[0], b[1] - a[1]), m: lerp(a, b, .5), r: Math.atan2(b[0] - a[0], b[1] - a[1]) }), mesh = mat(0x9aa3a8, { transparent: true, opacity: .4, side: T.DoubleSide }), yellow = mat(0xe3b92f), turf = mat(0x8d9aa6);
  each('goalpost', (t) => { const [x, z] = t.at, o = group(x, z, Math.atan2(t.to[0] - x, t.to[1] - z)); rod([0, 0, -1.6], [0, 3, -1.6], .12, yellow, o); rod([0, 3, -1.6], [0, 3, 0], .1, yellow, o); rod([-3.4, 3, 0], [3.4, 3, 0], .07, yellow, o); for (const s of [-3.4, 3.4]) rod([s, 3, 0], [s, 9, 0], .05, yellow, o); });
  each('backstop', (t) => { const [x, z] = t.at, o = group(x, z, Math.atan2(t.to[0] - x, t.to[1] - z)); for (const [a, b] of [[[-7, 4], [-3.5, 0]], [[-3.5, 0], [3.5, 0]], [[3.5, 0], [7, 4]]]) { const s = between(a, b); add(box(.02, 4.6, s.L), mesh, s.m[0], 2.3, s.m[1], s.r, o).castShadow = false; rod([a[0], 0, a[1]], [a[0], 4.6, a[1]], .06, steel, o); rod([b[0], 0, b[1]], [b[0], 4.6, b[1]], .06, steel, o); rod([a[0], 4.6, a[1]], [b[0], 4.6, b[1]], .05, steel, o); } });
  each('net', (t) => { const s = between(t.at, t.to), y = ground(...s.m); add(box(.02, t.y1 - t.y0, s.L), mesh, s.m[0], y + (t.y0 + t.y1) / 2, s.m[1], s.r).castShadow = false; add(box(.04, .08, s.L), white, s.m[0], y + t.y1, s.m[1], s.r); for (const p of [t.at, t.to]) { const q = ground(...p); rod([p[0], q, p[1]], [p[0], y + t.y1 + .05, p[1]], .05, post); } });
  each('steps', (t) => { const s = between(t.at, t.to), n = Math.max(3, Math.round(s.L / .42)); for (let k = 0; k < n; k++) { const [x, z] = lerp(t.at, t.to, (k + .5) / n); add(box(t.w, .5, s.L / n), k % 2 ? stone : trim, x, ground(x, z) - .13, z, s.r); } });
  each('bridge', (t) => { const s = between(t.at, t.to); if (s.L < 1.5) return; const a = ground(...t.at) + .1, b = ground(...t.to) + .1, o = group(...s.m, s.r); o.position.y = (a + b) / 2; o.rotation.order = 'YXZ'; o.rotation.x = -Math.atan2(b - a, s.L); add(box(t.w, .16, s.L + .4), wood, 0, -.03, 0, 0, o); for (const e of [-1, 1]) { for (const h of [.55, 1.05]) add(box(.08, .1, s.L), wood, e * t.w / 2, h, 0, 0, o); const n = Math.max(1, Math.round(s.L / 2)); for (let k = 0; k <= n; k++) add(box(.12, 1.1, .12), wood, e * t.w / 2, .52, (k / n - .5) * s.L, 0, o); } });
  each('shelter', (t) => { const o = group(...t.at, -t.a * Math.PI / 180), w = t.w / 2, d = t.d / 2, n = t.oct ? 8 : 4; for (let k = 0; k < n; k++) { const a = (k + .5) * 2 * Math.PI / n, x = t.oct ? Math.cos(a) * w * .85 : Math.sign(Math.cos(a)) * (w - .5), z = t.oct ? Math.sin(a) * w * .85 : Math.sign(Math.sin(a)) * (d - .5); add(box(.28, 3.6, .28), wood, x, 1.1, z, 0, o); }
    const r = new T.ConeGeometry(t.oct ? w * 1.12 : Math.SQRT1_2 * 2, 1, n); if (!t.oct) { r.rotateY(Math.PI / 4); r.scale(w + .5, 1, d + .5); } r.scale(1, Math.min(3, w * .5 + .4), 1); add(r, mat(0x7a5238), 0, 2.85 + Math.min(3, w * .5 + .4) / 2, 0, 0, o); add(box(1.8, .08, .8), wood, w * .3, .75, 0, 0, o); add(box(1.8, .06, .3), wood, w * .3, .45, .7, 0, o); add(box(1.8, .06, .3), wood, w * .3, .45, -.7, 0, o); });
  each('stands', (t) => { let [a, b, c, d] = t.p; if (t.flip) [a, b, c, d] = [d, c, b, a]; const n = Math.max(3, Math.min(16, Math.round(Math.hypot(d[0] - a[0], d[1] - a[1]) / .8))), y = Math.min(ground(...a), ground(...b)); for (let k = 0; k < n; k++) { const s = between(lerp(a, d, (k + .5) / n), lerp(b, c, (k + .5) / n)), h = .4 * (k + 1); add(box(Math.hypot(d[0] - a[0], d[1] - a[1]) / n * .62, .07, s.L), steel, s.m[0], y + h + .06, s.m[1], s.r); add(box(.06, h, s.L), turf, s.m[0], y + h / 2, s.m[1], s.r); } const s = between(d, c); add(box(.06, 1, s.L), mesh, s.m[0], y + .4 * n + .7, s.m[1], s.r).castShadow = false; });
  each('row', (t) => { for (let i = 1; i < t.p.length; i++) { const s = between(t.p[i - 1], t.p[i]); add(box(.5, .8, s.L + .1), stone, s.m[0], ground(...s.m) + .05, s.m[1], s.r); } });
  each('bench', (t) => { const o = group(...t.at, t.a * Math.PI / 180); add(box(1.8, .07, .45), wood, 0, .45, 0, 0, o); add(box(1.8, .4, .06), wood, 0, .75, -.22, 0, o); for (const x of [-.7, .7]) add(box(.08, .45, .4), dark, x, .22, 0, 0, o); });
  each('picnic', (t) => { const o = group(...t.at, t.a * Math.PI / 180); add(box(1.9, .07, .8), wood, 0, .75, 0, 0, o); for (const z of [-.7, .7]) add(box(1.9, .06, .3), wood, 0, .45, z, 0, o); for (const x of [-.65, .65]) add(box(.1, .75, 1.2), wood, x, .36, 0, 0, o); });
  each('grave', (t, i) => { const o = group(...t.at, 0, .8 + i % 3 * .15); add(box(.7, .9, .16), stone, 0, .4, 0, 0, o); });
  each('watertower', (t) => { const o = group(...t.at); add(new T.CylinderGeometry(1.5, 2.6, 26, 16), white, 0, 13, 0, 0, o); const b = add(new T.SphereGeometry(7.5, 24, 16), white, 0, 30, 0, 0, o); b.scale.y = .8; });
  // The Awakening: a giant rising out of the ground
  each('statue', (t) => { const o = group(...t.at, .6), m = mat(0x9aa0a2, { shininess: 45, specular: 0x555555, flatShading: true }), blob = (x, y, z, a, b, c) => { const q = add(new T.IcosahedronGeometry(1, 2), m, x, y, z, 0, o); q.scale.set(a, b, c); return q; }, limb = (a, b, r1, r2) => { const A = new T.Vector3(...a), B = new T.Vector3(...b), q = add(new T.CylinderGeometry(r2, r1, A.distanceTo(B), 9), m, 0, 0, 0, 0, o); q.position.copy(A).add(B).multiplyScalar(.5); q.quaternion.setFromUnitVectors(new T.Vector3(0, 1, 0), B.sub(A).normalize()); };
    const hand = (x, y, z) => { blob(x, y, z, .62, .7, .34); for (let k = 0; k < 4; k++) limb([x - .42 + k * .28, y + .4, z], [x - .62 + k * .42, y + 1.25 - Math.abs(k - 1.5) * .12, z + .35], .13, .09); limb([x + .45, y, z], [x + .95, y + .55, z + .3], .15, .1); };
    blob(0, .5, 0, 1.05, 1.15, 1.35); blob(0, .9, .95, .22, .3, .35); blob(0, .15, 1.1, .7, .75, .6); limb([-3.4, -.5, -.4], [-3.8, 3.6, 0], .75, .45); hand(-3.8, 4.1, 0); limb([2.8, -.5, 1], [3.1, .5, 1.2], .5, .42); hand(3.1, 1, 1.2); limb([1.5, -.6, 6.4], [1.6, 2.6, 7.4], .95, .7); limb([1.6, 2.6, 7.4], [1.7, -.6, 9.6], .72, .55); blob(1.6, 2.6, 7.4, .85, .8, .85); blob(-1.4, .8, 10.6, .6, 1.25, .42); for (let k = 0; k < 5; k++) blob(-1.95 + k * .27, 2.05 - k * .1, 10.6, .15, .2, .2); });

  // ---- Signs
  const sprite = (w, h, draw) => { const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d')); const s = new T.Sprite(new T.SpriteMaterial({ map: new T.CanvasTexture(c), depthTest: false, fog: false, transparent: true })); s.renderOrder = 5; scene.add(s); return s; };
  await Promise.race([Promise.all(['600 44px Oswald', '700 44px Inter'].map((f) => document.fonts.load(f))), new Promise((r) => setTimeout(r, 2500))]).catch(() => {});
  D.spots.forEach((s) => {
    const y = footing(...s.p) + (s.up || 0); s.y = y;
    s.disc = sprite(96, 96, (c) => { c.beginPath(); c.arc(48, 48, 42, 0, 7); c.fillStyle = '#b51f2b'; c.fill(); c.lineWidth = 7; c.strokeStyle = '#fff'; c.stroke(); c.fillStyle = '#fff'; c.font = '700 46px Inter,sans-serif'; c.textAlign = 'center'; c.fillText(s.n, 48, 65); });
    const m = document.createElement('canvas').getContext('2d'); m.font = '600 44px Oswald,sans-serif'; s.w = m.measureText(s.name).width + 44;
    s.plate = sprite(s.w, 78, (c) => { c.fillStyle = '#0d1b2a'; c.strokeStyle = '#a8c8e8'; c.lineWidth = 4; c.beginPath(); c.rect(2, 2, s.w - 4, 74); c.fill(); c.stroke(); c.fillStyle = '#fff'; c.font = '600 44px Oswald,sans-serif'; c.fillText(s.name, 22, 55); });
  });

  // ---- Join everything that stands still into one mesh per material
  { scene.updateMatrixWorld(true); const sets = new Map(); scene.traverse((o) => { if (o.isMesh && !o.isInstancedMesh && o.material !== groundM) { const k = o.material.uuid + o.castShadow; if (!sets.has(k)) sets.set(k, []); sets.get(k).push(o); } });
    for (const L of sets.values()) { if (L.length < 2) continue; const P = [], N = [], U = []; for (const o of L) { let q = o.geometry.index ? o.geometry.toNonIndexed() : o.geometry.clone(); q.applyMatrix4(o.matrixWorld); const n = q.attributes.position.count; P.push(q.attributes.position.array); N.push(q.attributes.normal.array); U.push(q.attributes.uv ? q.attributes.uv.array : new Float32Array(n * 2)); o.parent.remove(o); }
      const join = (A) => { const r = new Float32Array(A.reduce((n, a) => n + a.length, 0)); let i = 0; for (const a of A) { r.set(a, i); i += a.length; } return r; }, geo = new T.BufferGeometry(); geo.setAttribute('position', new T.BufferAttribute(join(P), 3)); geo.setAttribute('normal', new T.BufferAttribute(join(N), 3)); geo.setAttribute('uv', new T.BufferAttribute(join(U), 2)); add(geo, L[0].material).castShadow = L[0].castShadow; } }

  // ---- Someone waiting at centre court. Kept here, not in the map data, so a new export doesn't drop him. Add voice: 'audio/....mp3' to have him speak.
  const guest = { 'the-stable': { at: [-37.5, -44.7], img: 'images/ao-3d/goldschlager.webp', name: 'Goldschlager', say: ['Hello, I’m Goldschlager.', 'Go fuck yourself.'] } }[ao];
  if (guest) {
    const [x, z] = guest.at, o = group(x, z), low = .85, tall = 1.15; add(box(.95, low, .5), mat(0x20262d), 0, low / 2, 0, 0, o); add(box(1.05, .05, .6), mat(0xd4a63a, { shininess: 60 }), 0, low, 0, 0, o);
    guest.o = o; guest.m = new T.MeshBasicMaterial({ transparent: true, alphaTest: .35, side: T.DoubleSide });
    new T.TextureLoader().load(guest.img, (t) => { t.anisotropy = rend.capabilities.getMaxAnisotropy(); guest.m.map = t; guest.m.needsUpdate = true; const q = new T.Mesh(new T.PlaneGeometry(tall * t.image.width / t.image.height, tall), guest.m); q.position.set(0, low + .02 + tall / 2, 0); o.add(q); });
    guest.bubble = sprite(720, 300, (c) => { c.fillStyle = '#fff'; c.strokeStyle = '#0d1b2a'; c.lineWidth = 8; c.lineJoin = 'round'; c.beginPath(); c.moveTo(6, 6); c.lineTo(714, 6); c.lineTo(714, 230); c.lineTo(400, 230); c.lineTo(360, 292); c.lineTo(320, 230); c.lineTo(6, 230); c.closePath(); c.fill(); c.stroke(); c.fillStyle = '#0d1b2a'; c.textAlign = 'center'; c.font = '700 48px Inter,sans-serif'; c.fillText(guest.say[0], 360, 98); c.font = '700 60px Inter,sans-serif'; c.fillText(guest.say[1], 360, 184); });
    guest.bubble.center.set(.5, 0); guest.bubble.renderOrder = 7; guest.bubble.visible = false; if (guest.voice) { guest.audio = new Audio(guest.voice); guest.audio.preload = 'auto'; }
  }
  const meet = (k) => {
    const [x, z] = guest.at, d = Math.hypot(x - me.x, z - me.z), hi = !fly && d < (guest.on ? 7.5 : 6); guest.o.rotation.y = Math.atan2(me.x - x, me.z - z);
    if (hi !== !!guest.on) { guest.on = hi; guest.bubble.visible = hi; if (guest.audio) { if (hi) { guest.audio.currentTime = 0; guest.audio.play().catch(() => {}); } else guest.audio.pause(); } }
    if (hi) { const w = Math.min(340, innerWidth * .82) * k * Math.max(d, 1); guest.bubble.position.set(x, guest.o.position.y + 2.08, z); guest.bubble.scale.set(w, w * 300 / 720, 1); }
    return hi;
  };

  // ---- Light and sky
  const hemi = new T.HemisphereLight(), sun = new T.DirectionalLight(); scene.add(hemi, sun, sun.target); sun.castShadow = true; sun.shadow.mapSize.set(4096, 4096); sun.shadow.bias = -.0006; sun.shadow.normalBias = .25;
  Object.assign(sun.shadow.camera, { left: -190, right: 190, top: 200, bottom: -200, near: 1, far: 700 });
  const lamp = new T.SpotLight(0xfff1d6, 0, 46, .52, .6, 1.1); cam.add(lamp, lamp.target); lamp.position.set(0, .1, 0); lamp.target.position.set(0, -.12, -1);
  const sky = new T.Mesh(new T.SphereGeometry(1200, 24, 16), new T.ShaderMaterial({ side: T.BackSide, depthWrite: false, fog: false, uniforms: { a: { value: new T.Color() }, b: { value: new T.Color() } }, vertexShader: 'varying float h;void main(){h=normalize(position).y;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}', fragmentShader: 'uniform vec3 a,b;varying float h;void main(){gl_FragColor=vec4(mix(a,b,pow(clamp(h*1.5,0.,1.),.6)),1.);}' })); sky.renderOrder = -2; scene.add(sky);
  const stars = (() => { const v = []; for (let i = 0; i < 900; i++) { const a = rnd() * 6.283, h = .08 + rnd() * .92, r = Math.sqrt(1 - h * h); v.push(Math.cos(a) * r * 1100, h * 1100, Math.sin(a) * r * 1100); } const q = new T.BufferGeometry(); q.setAttribute('position', new T.Float32BufferAttribute(v, 3)); const p = new T.Points(q, new T.PointsMaterial({ color: 0xffffff, size: 1.7, sizeAttenuation: false, fog: false, transparent: true, opacity: .85 })); scene.add(p); return p; })();
  let gloom;
  const setTime = (night) => {
    gloom = night; const low = night ? 0x31496b : 0xc9dfee, F = scene.fog;
    sky.material.uniforms.a.value.set(low); sky.material.uniforms.b.value.set(night ? 0x0a1428 : 0x4f8fc9); F.color.set(night ? 0x24374f : 0xc9dfee); F.near = night ? 25 : 90; F.far = night ? 300 : 460;
    hemi.color.set(night ? 0x7f9dcb : 0xdcecff); hemi.groundColor.set(night ? 0x2a3444 : 0x6f6a4c); hemi.intensity = night ? .62 : .62;
    sun.color.set(night ? 0x9db8e8 : 0xfff0d2); sun.intensity = night ? .22 : .85; sun.position.set(night ? -120 : 170, 210, night ? -80 : 110);
    lamp.intensity = night ? 1.35 : 0; stars.visible = night; if (guest) guest.m.color.set(night ? 0xc4cad6 : 0xffffff); for (const m of [walls.brick, walls.plain, glowM]) m.emissiveIntensity = night ? 1 : 0; water.color.set(night ? 0x2c4766 : 0x3f6f8c); rend.shadowMap.needsUpdate = true;
    $('time').textContent = night ? 'Show daylight' : 'Show the gloom';
  };

  // ---- Moving
  const [[wx0, wz0], [wx1, wz1]] = D.walk, me = { x: 0, z: 0, yaw: 0, pitch: 0, y: 0 }, hold = {}; let fly = null, picked = null;
  const face = (from, to) => Math.atan2(from[0] - to[0], from[1] - to[1]);
  const solids = D.solids.map((P) => ({ P, x0: Math.min(...P.map((p) => p[0])) - .5, x1: Math.max(...P.map((p) => p[0])) + .5, z0: Math.min(...P.map((p) => p[1])) - .5, z1: Math.max(...P.map((p) => p[1])) + .5 }));
  const blocked = (x, z) => guest && Math.hypot(x - guest.at[0], z - guest.at[1]) < 1.3 || x < wx0 || x > wx1 || z < wz0 || z > wz1 || onDeck(x, z) === null && solids.some(({ P, x0, x1, z0, z1 }) => { if (x < x0 || x > x1 || z < z0 || z > z1) return false; for (const [a, b] of [[0, 0], [.5, 0], [-.5, 0], [0, .5], [0, -.5]]) if (inside(x + a, z + b, P)) return true; });
  const place = (p, look, tilt = -.04) => { me.x = p[0]; me.z = p[1]; me.y = footing(...p); me.yaw = face(p, look); me.pitch = tilt; };
  const go = (s) => {
    picked = s; const yaw = face(s.from, s.look); if (calm) return place(s.from, s.look, s.tilt);
    fly = { t: 0, tilt: s.tilt || -.04, a: { ...me }, b: { x: s.from[0], z: s.from[1] }, dy: Math.atan2(Math.sin(yaw - me.yaw), Math.cos(yaw - me.yaw)), d: Math.hypot(s.from[0] - me.x, s.from[1] - me.z) };
  };
  { const s = D.spots[D.start - 1]; place(s.from, s.look); }
  const used = () => { $('help').hidden = true; };
  addEventListener('keydown', (e) => { if (e.key === 'Escape') menu(false); });
  const letGo = () => { for (const k in hold) delete hold[k]; }; addEventListener('blur', letGo); document.addEventListener('visibilitychange', letGo);
  let look = null; const C = $('c');
  C.addEventListener('pointerdown', (e) => { menu(false); look = { id: e.pointerId, x: e.clientX, y: e.clientY }; C.setPointerCapture(e.pointerId); });
  C.addEventListener('pointermove', (e) => { if (!look || e.pointerId !== look.id) return; const k = touch ? .0052 : .0036; me.yaw += (e.clientX - look.x) * k; me.pitch = Math.max(-1.2, Math.min(1.2, me.pitch + (e.clientY - look.y) * k)); look.x = e.clientX; look.y = e.clientY; });
  for (const n of ['pointerup', 'pointercancel']) C.addEventListener(n, () => { look = null; });
  // Walk buttons: held down with a mouse, a finger, or Enter/Space when focused
  document.querySelectorAll('#pad [data-go]').forEach((b) => {
    const k = b.dataset.go, on = () => { menu(false); fly = null; hold[k] = 1; b.classList.add('on'); }, off = () => { delete hold[k]; b.classList.remove('on'); };
    b.addEventListener('pointerdown', (e) => { if (e.button) return; b.setPointerCapture(e.pointerId); on(); });
    for (const n of ['pointerup', 'pointercancel', 'lostpointercapture', 'blur']) b.addEventListener(n, off);
    b.addEventListener('keydown', (e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); on(); } }); b.addEventListener('keyup', off);
    b.addEventListener('contextmenu', (e) => e.preventDefault());
  });
  let run = false; $('run').onclick = () => { run = !run; $('run').setAttribute('aria-pressed', String(run)); };

  // ---- Panels
  $('sub').textContent = `${D.place}. ${D.when}`;
  $('ok').onclick = used; $('time').onclick = () => setTime(!gloom);
  const menu = (open) => { $('spots').hidden = !open; $('menu').setAttribute('aria-expanded', String(open)); if (open) used(); }; $('menu').onclick = () => menu($('spots').hidden);
  D.spots.forEach((s) => { const b = document.createElement('button'); b.type = 'button'; b.append(Object.assign(document.createElement('b'), { textContent: s.n }), Object.assign(document.createElement('span'), { textContent: s.name }), Object.assign(document.createElement('small'), { textContent: s.text })); b.onclick = () => { menu(false); go(s); C.focus({ preventScroll: true }); }; $('spots').append(b); });

  // ---- Small map
  const mw = wx1 - wx0, md = wz1 - wz0, map = $('map'), mc = map.getContext('2d'), MS = 344 / mw; map.width = 344; map.height = Math.round(md * MS); const mm = (x, z) => [(x - wx0) * MS, (z - wz0) * MS];
  const base = document.createElement('canvas'); base.width = map.width; base.height = map.height; { const c = base.getContext('2d'); c.drawImage(tex, (wx0 - bx0) * sx, (wz0 - bz0) * sz, mw * sx, md * sz, 0, 0, base.width, base.height); const poly = (P, f) => { c.beginPath(); P.forEach((p) => c.lineTo(...mm(...p))); c.closePath(); c.fillStyle = f; c.fill(); }; each('water', (t) => poly(t.p, '#5fa3c9')); each('building', (t) => poly(t.p, t.kind === 'canopy' ? '#9a7a55' : '#33475e')); c.fillStyle = 'rgba(30,62,30,.8)'; D.trees.forEach(([x, z, s]) => { c.beginPath(); c.arc(...mm(x, z), 2.4 * s * MS, 0, 7); c.fill(); }); D.spots.forEach((s) => { c.beginPath(); c.arc(...mm(...s.p), 7, 0, 7); c.fillStyle = '#b51f2b'; c.fill(); c.lineWidth = 2; c.strokeStyle = '#fff'; c.stroke(); }); }
  const drawMap = () => { mc.drawImage(base, 0, 0); const [x, y] = mm(me.x, me.z); mc.save(); mc.translate(x, y); mc.rotate(-me.yaw); mc.beginPath(); mc.moveTo(0, 0); mc.arc(0, 0, 62, -Math.PI / 2 - .55, -Math.PI / 2 + .55); mc.fillStyle = 'rgba(255,212,121,.4)'; mc.fill(); mc.beginPath(); mc.moveTo(0, -19); mc.lineTo(12, 13); mc.lineTo(0, 7); mc.lineTo(-12, 13); mc.closePath(); mc.fillStyle = '#ffd479'; mc.fill(); mc.lineWidth = 3; mc.strokeStyle = '#0d1b2a'; mc.stroke(); mc.restore(); };

  const size = () => { rend.setSize(innerWidth, innerHeight, false); cam.aspect = innerWidth / innerHeight; cam.fov = cam.aspect < 1 ? 78 : 66; cam.updateProjectionMatrix(); }; addEventListener('resize', size); size();
  let last = performance.now(), near = null, bob = 0, frames = 0;
  const step = (now) => {
    requestAnimationFrame(step); const dt = Math.min(.05, (now - last) / 1000); last = now; let lift = 0;
    const f = (hold.forward || 0) - (hold.back || 0); let turning = (hold.left || 0) - (hold.right || 0); if (turning) { me.yaw += turning * 1.5 * dt; used(); }
    if (fly) { fly.t = Math.min(1, fly.t + dt / Math.min(2.4, .9 + fly.d / 110)); const e = fly.t * fly.t * (3 - 2 * fly.t); me.x = fly.a.x + (fly.b.x - fly.a.x) * e; me.z = fly.a.z + (fly.b.z - fly.a.z) * e; me.yaw = fly.a.yaw + fly.dy * e; me.pitch = fly.a.pitch * (1 - e) + fly.tilt * e; lift = Math.sin(Math.PI * e) * Math.min(24, fly.d * .22 + 1); if (fly.t === 1) fly = null; }
    else if (f) {
      used(); const v = f * (run ? 7 : 3.6) * dt, dx = -Math.sin(me.yaw) * v, dz = -Math.cos(me.yaw) * v;
      if (!blocked(me.x + dx, me.z)) me.x += dx; if (!blocked(me.x, me.z + dz)) me.z += dz; if (!calm) bob += dt * (run ? 13 : 9);
    }
    const gy = footing(me.x, me.z); me.y += (gy - me.y) * Math.min(1, dt * 12);
    cam.position.set(me.x, me.y + 1.7 + lift + Math.sin(bob) * .03, me.z); cam.rotation.set(me.pitch, me.yaw, 0); sky.position.copy(cam.position); stars.position.copy(cam.position);
    let best = null, bd2 = 15; const k = 2 * Math.tan(cam.fov * Math.PI / 360) / innerHeight;
    for (const s of D.spots) {
      const d = Math.hypot(s.p[0] - me.x, s.p[1] - me.z), px = d * k; if (d < bd2) { bd2 = d; best = s; }
      const y = s.y + Math.max(3.2, 2.6 + d * .035); s.disc.position.set(s.p[0], y, s.p[1]); s.disc.scale.setScalar(Math.max(.5, 30 * px)); s.disc.material.opacity = d < 3 ? 0 : 1;
      s.plate.visible = d < 75 && d > 3; s.plate.position.set(s.p[0], y + Math.max(.45, 28 * px), s.p[1]); const h = Math.max(.42, 25 * px); s.plate.scale.set(h * s.w / 78, h, 1);
    }
    if (picked && !fly && Math.hypot(picked.from[0] - me.x, picked.from[1] - me.z) > 6) picked = null; if (picked) best = fly ? null : picked; if (guest && meet(k)) best = { name: guest.name, text: guest.say.join(' ') }, near && near.name === guest.name && (best = near); if (best !== near) { near = best; $('info').hidden = !near; if (near) { $('info').children[0].textContent = near.name; $('info').children[1].textContent = near.text; } }
    if (frames++ % 3 === 0) drawMap(); rend.render(scene, cam);
  };
  setTime(true); requestAnimationFrame(step); requestAnimationFrame(() => { $('load').hidden = true; });
  window.AO3D = { me, go: (n) => { const s = picked = D.spots[n - 1]; place(s.from, s.look, s.tilt); }, setTime, blocked, spots: D.spots, info: rend.info, frames: () => frames };
})();
