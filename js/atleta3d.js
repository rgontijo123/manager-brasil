// ATLETA DA TRANSMISSAO 3D (15/12): corpo humano (MakeHuman, CC0), uniforme do clube e movimentos captados de atletas (CMU, uso livre).
// Dados em lib/atleta.json, gerado por fontes_3d/montar_atleta.py. Quem usa: visao3d.js.
// MB.atleta3d.abrir(THREE) carrega uma vez; .criar({...}) devolve o boneco; .pose(b, s) aplica a postura.
(() => {
  if (typeof document === "undefined") return;
  const A = MB.atleta3d = {};
  let T = null, D = null, geo = null, geoT = null, carga = null, Textura = null, Matriz = null;
  const NB = () => D.ossos.length;
  const bytes = s => { const b = atob(s), u = new Uint8Array(b.length); for (let i = 0; i < b.length; i++) u[i] = b.charCodeAt(i); return u.buffer; };
  A.abrir = THREE => carga || (carga = fetch("lib/atleta.json").then(r => { if (!r.ok) throw new Error("atleta " + r.status); return r.json(); }).then(d => {
    T = THREE; D = d; Textura = Object.getPrototypeOf(T.CanvasTexture); Matriz = new T.Group().matrix.constructor;
    const at = (n, v, k) => geo.setAttribute(n, new T.Float32BufferAttribute(v, k)), f = (a, e) => Float32Array.from(a, x => x * e);
    geo = new T.BufferGeometry();
    at("position", f(new Int16Array(bytes(d.pos)), d.esc / 32767), 3); at("normal", f(new Int8Array(bytes(d.nor)), 1 / 127), 3); at("uv", f(new Uint16Array(bytes(d.uv)), 1 / 65535), 2);
    const s = new Uint8Array(bytes(d.som)), c = new Float32Array(s.length * 3); for (let i = 0; i < s.length; i++) c[i * 3] = c[i * 3 + 1] = c[i * 3 + 2] = s[i] / 255; at("color", c, 3);
    at("skinIndex", Float32Array.from(new Uint8Array(bytes(d.si))), 4);
    const w = Float32Array.from(new Uint8Array(bytes(d.sw))); for (let i = 0; i < w.length; i += 4) { const t = w[i] + w[i + 1] + w[i + 2] + w[i + 3] || 1; for (let k = 0; k < 4; k++) w[i + k] /= t; } at("skinWeight", w, 4);
    geo.setIndex(Array.from(new Uint16Array(bytes(d.idx))));
    for (const k in d.clipes) { const cl = d.clipes[k]; cl.q = f(new Int16Array(bytes(cl.q)), 1 / 32767); }
    d.I = {}; d.ossos.forEach((o, i) => d.I[o[0]] = i);
    prontas();
    // versao de roupa comprida (tecnico, reservas): bracos na cor da manga, pernas na cor da calca; maos e pescoco continuam pele
    geoT = new T.BufferGeometry(); for (const n of ["position", "normal", "color", "skinIndex", "skinWeight"]) geoT.setAttribute(n, geo.attributes[n]); geoT.setIndex(geo.index);
    const uv = Float32Array.from(geo.attributes.uv.array), si = geo.attributes.skinIndex.array, sw = geo.attributes.skinWeight.array, pele = new Set(["maoL", "maoR", "pescoco", "cabeca", "peito", "clavL", "clavR"].map(n => d.I[n])), perna = new Set(["coxaL", "coxaR", "canelaL", "canelaR", "peL", "peR"].map(n => d.I[n]));
    for (let i = 0; i < uv.length / 2; i++) { if (uv[i * 2] > .125 || uv[i * 2 + 1] > .5 || uv[i * 2 + 1] < .25) continue; let k = 0; for (let j = 1; j < 4; j++) if (sw[i * 4 + j] > sw[i * 4 + k]) k = j; const o = si[i * 4 + k]; if (pele.has(o)) { uv[i * 2] += .125; uv[i * 2 + 1] -= .25; } else if (perna.has(o)) { uv[i * 2] += .25; uv[i * 2 + 1] -= .25; } }
    // calca justa: a barra do calcao encosta na perna
    const ps = Float32Array.from(geo.attributes.position.array), u0 = geo.attributes.uv.array; for (let i = 0; i < ps.length / 3; i++) { if (u0[i * 2] < .376 || u0[i * 2] > .499 || u0[i * 2 + 1] > .5 || u0[i * 2 + 1] < .25) continue; const k = i * 3, f = Math.max(0, Math.min(1, (9 - (ps[k + 1] - d.chao)) / 2.6)), ex = Math.sign(ps[k]) * 1.28, e = 1 - .36 * f; ps[k] = ex + (ps[k] - ex) * e; ps[k + 2] = .25 + (ps[k + 2] - .25) * e; }
    geoT.setAttribute("position", new T.Float32BufferAttribute(ps, 3));
    geoT.setAttribute("uv", new T.Float32BufferAttribute(uv, 2));
    return A;
  }).catch(e => { carga = null; throw e; }));
  A.altura = () => D.info.topo - D.chao;

  // ---------- pintura: uniforme, pele, rosto e cabelo num quadro de 512 x 512 ----------
  const mix = (a, b, u) => { const p = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16)), x = p(a), y = p(b); return "#" + x.map((v, i) => Math.round(v + (y[i] - v) * u).toString(16).padStart(2, "0")).join(""); };
  const hex = c => { c = String(c || "#888888"); return /^#[0-9a-f]{3}$/i.test(c) ? "#" + [...c.slice(1)].map(x => x + x).join("") : /^#[0-9a-f]{6}$/i.test(c) ? c : "#888888"; };
  let ruidoTx = null;
  const ruido = () => ruidoTx || (ruidoTx = (() => { const c = document.createElement("canvas"); c.width = c.height = 256; const x = c.getContext("2d"), d = x.createImageData(256, 256); for (let i = 0; i < d.data.length; i += 4) { const v = Math.random() * 255; d.data[i] = d.data[i + 1] = d.data[i + 2] = v; d.data[i + 3] = 16; } x.putImageData(d, 0, 0); return c; })());
  function desenhoCamisa(c, k, x0, w, h) {   // desenho do clube: listras, aros, faixa...
    c.fillStyle = k.f; c.fillRect(x0, 0, w, h);
    if (!k.tipo || k.tipo === "liso") return;
    c.fillStyle = k.k2;
    if (k.tipo === "listras") for (let i = 0, p = w / 9; i < 9; i++) { if (i % 2) { c.fillStyle = k.k3 && i % 4 === 3 ? k.k3 : k.k2; c.fillRect(x0 + i * p, 0, p, h); } }
    else if (k.tipo === "aros") for (let y = h * .1; y < h; y += h * .2) c.fillRect(x0, y, w, h * .1);
    else if (k.tipo === "faixa") { c.beginPath(); c.moveTo(x0 + w * .16, 0); c.lineTo(x0 + w * .36, 0); c.lineTo(x0 + w * .86, h); c.lineTo(x0 + w * .66, h); c.fill(); }
    else { c.fillRect(x0, h * .34, w, h * .13); if (k.k3) { c.fillStyle = k.k3; c.fillRect(x0, h * .47, w, h * .13); } }
  }
  function pintar(o) {
    const c = document.createElement("canvas"); c.width = c.height = 512; const x = c.getContext("2d"), I = D.info, pele = o.pele, cam = { ...o.camisa, f: hex(o.camisa.f) }, letra = hex(o.camisa.b);
    // camisa: frente (0-256) e costas (256-512)
    for (const x0 of [0, 256]) {
      desenhoCamisa(x, cam, x0, 256, 256);
      // dobras do tecido
      for (let i = 0; i < 16; i++) { const px = x0 + 30 + (o.id * 37 + i * 53) % 196, py = 70 + (o.id * 17 + i * 41) % 176, g = x.createLinearGradient(px - 12, 0, px + 12, 0); g.addColorStop(0, "rgba(0,0,0,0)"); g.addColorStop(.5, i % 2 ? "rgba(0,0,0,.16)" : "rgba(255,255,255,.12)"); g.addColorStop(1, "rgba(0,0,0,0)"); x.save(); x.translate(px, py); x.rotate((i % 5 - 2) * .22); x.translate(-px, -py); x.fillStyle = g; x.fillRect(px - 12, py - 34, 24, 68); x.restore(); }
      const g = x.createLinearGradient(0, 0, 0, 256); g.addColorStop(0, "rgba(255,255,255,.08)"); g.addColorStop(1, "rgba(0,0,0,.2)"); x.fillStyle = g; x.fillRect(x0, 0, 256, 256);
      const num = o.num || "", txt = cam.tipo && cam.tipo !== "liso" ? (MB.textoSobre ? MB.textoSobre(cam.f) : letra) : letra;
      x.textAlign = "center"; x.textBaseline = "middle"; x.lineJoin = "round"; x.fillStyle = txt; x.strokeStyle = cam.f; const meio = x0 + 128;
      if (x0) { if (o.nome) { x.font = "800 15px system-ui, sans-serif"; x.lineWidth = 5; const n = o.nome.toUpperCase(); x.strokeText(n, meio, 62, 84); x.fillText(n, meio, 62, 84); } x.font = "900 74px system-ui, sans-serif"; x.lineWidth = 9; x.strokeText(num, meio, 112, 88); x.fillText(num, meio, 112, 88); }
      else { x.font = "900 26px system-ui, sans-serif"; x.lineWidth = 5; x.strokeText(num, meio, 104); x.fillText(num, meio, 104); }
    }
    if (o.traje === "terno") {   // paleto, camisa branca e gravata na cor do clube
      x.fillStyle = cam.f; x.fillRect(0, 0, 512, 256); x.fillStyle = "#f3f4f6"; x.beginPath(); x.moveTo(104, 0); x.lineTo(152, 0); x.lineTo(128, 132); x.fill(); x.fillStyle = letra; x.beginPath(); x.moveTo(123, 26); x.lineTo(133, 26); x.lineTo(136, 108); x.lineTo(128, 122); x.lineTo(120, 108); x.fill();
      x.strokeStyle = "rgba(255,255,255,.2)"; x.lineWidth = 2; x.beginPath(); x.moveTo(102, 0); x.lineTo(128, 136); x.lineTo(154, 0); x.moveTo(128, 136); x.lineTo(128, 250); x.stroke(); x.fillStyle = "rgba(0,0,0,.5)"; for (const y of [156, 186]) { x.beginPath(); x.arc(132, y, 2.6, 0, 7); x.fill(); }
    } else if (o.traje) {   // agasalho: ziper e gola
      x.fillStyle = letra; x.fillRect(126, 0, 4, 256); x.globalAlpha = .85; x.fillRect(0, 0, 512, 14); x.globalAlpha = 1;
    }
    // retalhos: pele, meiao, chuteira, calcao, cabelo
    const cel = (i, cor) => { const cx = (i % 4) * 64, cy = 256 + (i >> 2) * 128; x.fillStyle = cor; x.fillRect(cx, cy, 64, 128); return [cx, cy]; };
    cel(0, o.traje ? cam.f : pele); cel(5, pele); cel(6, hex(o.calcao));
    let [mx, my] = cel(1, hex(o.meiao)); if (!o.traje) { x.fillStyle = letra; x.fillRect(mx, my + 20, 64, 9); } x.fillStyle = "rgba(0,0,0,.14)"; x.fillRect(mx, my + 84, 64, 44);
    [mx, my] = cel(2, o.chuteira); x.fillStyle = "rgba(255,255,255,.85)"; x.fillRect(mx, my + 96, 64, 8); x.fillStyle = "rgba(0,0,0,.45)"; x.fillRect(mx, my + 104, 64, 24);
    [mx, my] = cel(3, hex(o.calcao)); { const g = x.createLinearGradient(0, my, 0, my + 128); g.addColorStop(0, "rgba(0,0,0,.18)"); g.addColorStop(.5, "rgba(255,255,255,.05)"); g.addColorStop(1, "rgba(0,0,0,.16)"); x.fillStyle = g; x.fillRect(mx, my, 64, 128); }
    cel(4, o.cabelo);
    // rosto, projetado de frente
    const [rx, ry, R] = I.rosto, E = 256 / (2 * R), X = v => 384 + (v - rx) * E, Y = v => 384 - (v - ry) * E, esc = mix(pele, "#1a0d08", .5), verm = mix(pele, "#8a2c22", .42);
    x.save(); x.beginPath(); x.rect(256, 256, 256, 256); x.clip();
    x.fillStyle = pele; x.fillRect(256, 256, 256, 256);
    const borrao = (px, py, a, b, cor, al) => { x.save(); x.translate(px, py); x.scale(a, b); const g = x.createRadialGradient(0, 0, 0, 0, 0, 1); g.addColorStop(0, cor); g.addColorStop(1, cor + "00"); x.globalAlpha = al; x.fillStyle = g; x.beginPath(); x.arc(0, 0, 1, 0, 7); x.fill(); x.restore(); };
    const by = Y(I.boca[1]), ey = Y(I.olhos[0][1]);
    if (o.barba) { borrao(X(0), by + 12, 56, 34, o.cabelo, .75); x.globalAlpha = 1; borrao(X(0), by - 13, 24, 7, o.cabelo, .6); borrao(X(-.62), by - 10, 13, 34, o.cabelo, .55); borrao(X(.62), by - 10, 13, 34, o.cabelo, .55); } else borrao(X(0), by + 8, 48, 30, esc, .2);
    for (const s of [-1, 1]) borrao(X(s * .42), (ey + by) / 2, 15, 13, verm, .28);
    borrao(X(0), by - 25, 13, 6, esc, .5);
    x.fillStyle = verm; x.beginPath(); x.ellipse(X(0), by, 17, 4.6, 0, 0, 7); x.fill(); x.strokeStyle = mix(pele, "#1a0705", .78); x.lineWidth = 1.4; x.beginPath(); x.moveTo(X(0) - 17, by); x.quadraticCurveTo(X(0), by + 1.5, X(0) + 17, by); x.stroke();
    for (const q of I.olhos) {
      const ex = X(q[0]), s = Math.sign(q[0]); borrao(ex, ey - 1, 19, 12, esc, .55);
      x.fillStyle = "#e6e0da"; x.beginPath(); x.ellipse(ex, ey, 11, 5, 0, 0, 7); x.fill(); x.fillStyle = "#2c1a10"; x.beginPath(); x.arc(ex, ey, 4.6, 0, 7); x.fill(); x.fillStyle = "#050505"; x.beginPath(); x.arc(ex, ey, 2.2, 0, 7); x.fill();
      x.strokeStyle = "#140c08"; x.lineWidth = 2.2; x.beginPath(); x.moveTo(ex - 12, ey + 1); x.quadraticCurveTo(ex, ey - 8.5, ex + 12, ey + 1); x.stroke();
      x.strokeStyle = o.cabelo; x.lineWidth = 4.6; x.lineCap = "round"; x.beginPath(); x.moveTo(ex - s * 11, ey - 12); x.quadraticCurveTo(ex + s * 4, ey - 18, ex + s * 15, ey - 11.5); x.stroke();
    }
    x.restore();
    x.globalAlpha = 1; for (const a of [0, 256]) for (const b of [0, 256]) x.drawImage(ruido(), a, b);
    const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; t.anisotropy = 4; return t;
  }

  // ---------- boneco ----------
  A.criar = o => {
    const n = NB(), dados = new Float32Array(n * 16), tx = new Textura({ data: dados, width: n * 4, height: 1 });
    Object.assign(tx, { isDataTexture: true, format: 1023, type: 1015, magFilter: 1003, minFilter: 1003, generateMipmaps: false, flipY: false, unpackAlignment: 1, needsUpdate: true });
    const m = new T.Mesh(o.traje ? geoT : geo, new T.MeshLambertMaterial({ map: pintar(o), vertexColors: true }));
    m.isSkinnedMesh = true; m.bindMode = "attached"; m.bindMatrix = new Matriz(); m.bindMatrixInverse = new Matriz(); m.frustumCulled = false;
    m.skeleton = { boneTexture: tx, bones: [], frame: -1, update() { } };
    m.castShadow = true; m.receiveShadow = true; m._osso = { dados, tx, q: new Float32Array(n * 4), R: new Float32Array(n * 9), p: new Float32Array(n * 3) };
    return m;
  };
  A.soltar = m => { m.material.map.dispose(); m.material.dispose(); m._osso.tx.dispose(); };   // a geometria e de todos: nao e apagada
  A._geo = () => geo;

  // ---------- movimento ----------
  // soma ponderada de posturas (nlerp): q += peso * quadro do clipe
  const alt = { v: 0 };
  function somar(q, nome, t, peso, soBraco) {
    if (peso <= .001) return; const c = D.clipes[nome], n = NB(), f = c.laco ? ((t % c.n) + c.n) % c.n : Math.max(0, Math.min(c.n - 1.001, t)), a = Math.floor(f), b = c.laco ? (a + 1) % c.n : Math.min(a + 1, c.n - 1), u = f - a;
    for (let i = 0; i < n; i++) {
      const A0 = (a * n + i) * 4, B0 = (b * n + i) * 4, k = i * 4, s2 = c.q[A0] * c.q[B0] + c.q[A0 + 1] * c.q[B0 + 1] + c.q[A0 + 2] * c.q[B0 + 2] + c.q[A0 + 3] * c.q[B0 + 3] < 0 ? -1 : 1;
      const x = c.q[A0] * (1 - u) + c.q[B0] * u * s2, y = c.q[A0 + 1] * (1 - u) + c.q[B0 + 1] * u * s2, z = c.q[A0 + 2] * (1 - u) + c.q[B0 + 2] * u * s2, w = c.q[A0 + 3] * (1 - u) + c.q[B0 + 3] * u * s2;
      const s = (q[k] * x + q[k + 1] * y + q[k + 2] * z + q[k + 3] * w < 0 ? -1 : 1) * peso; q[k] += x * s; q[k + 1] += y * s; q[k + 2] += z * s; q[k + 3] += w * s;
    }
    alt.v += (c.y[a] * (1 - u) + c.y[b] * u) * peso;
  }
  let PB = null, PM = null, PA = null, PS = null, PR = null, PF = null, PL = null;   // posturas prontas dos bracos: para cima (gol, defesa) e abertos
  function prontas() {
    const O = D.ossos, I = D.I, dir = (a, b) => { const v = [0, 1, 2].map(k => O[I[b]][k + 2] - O[I[a]][k + 2]), l = Math.hypot(...v); return v.map(x => x / l); };
    const entre = (a, b) => { const l = Math.hypot(...b); b = b.map(x => x / l); const q = [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0], 1 + a[0] * b[0] + a[1] * b[1] + a[2] * b[2]], n = Math.hypot(...q); return q.map(x => x / n); };
    const conj = q => [-q[0], -q[1], -q[2], q[3]], mul = (a, b) => [a[3] * b[0] + a[0] * b[3] + a[1] * b[2] - a[2] * b[1], a[3] * b[1] - a[0] * b[2] + a[1] * b[3] + a[2] * b[0], a[3] * b[2] + a[0] * b[1] - a[1] * b[0] + a[2] * b[3], a[3] * b[3] - a[0] * b[0] - a[1] * b[1] - a[2] * b[2]];
    PR = {}; for (const s of ["L", "R"]) { const e = s === "L" ? 1 : -1, b = entre(dir("braco" + s, "ante" + s), [e * .42, 1, .12]), a = entre(dir("ante" + s, "mao" + s), [e * .12, 1, .22]); PR["braco" + s] = b; PR["ante" + s] = mul(conj(b), a); PR["mao" + s] = [0, 0, 0, 1]; PR["clav" + s] = entre([e, 0, 0], [e, .34, 0]); }
    // apontando o campo com o braco direito; sentado: coxa para a frente, canela para baixo, maos nas pernas
    PA = { bracoR: entre(dir("bracoR", "anteR"), [-.35, .02, 1]) }; { const a = entre(dir("anteR", "maoR"), [-.2, .12, 1]); PA.anteR = mul(conj(PA.bracoR), a); }
    // gestos do tecnico: os dois bracos a frente (calma) e os dois para o lado (abre, fecha aquele lado)
    PF = {}; for (const s of ["L", "R"]) { const e = s === "L" ? 1 : -1, b = entre(dir("braco" + s, "ante" + s), [e * .3, -.25, 1]), a = entre(dir("ante" + s, "mao" + s), [e * .18, .12, 1]); PF["braco" + s] = b; PF["ante" + s] = mul(conj(b), a); }
    PL = {}; { const b = entre(dir("bracoR", "anteR"), [-1, .12, .25]), a = entre(dir("anteR", "maoR"), [-1, .2, .3]); PL.bracoR = b; PL.anteR = mul(conj(b), a); const c = entre(dir("bracoL", "anteL"), [.1, -.55, 1]), d = entre(dir("anteL", "maoL"), [-.9, .25, .8]); PL.bracoL = c; PL.anteL = mul(conj(c), d); }
    // bandeirinha: braco direito esticado para cima (impedimento) e depois para a frente (onde foi)
    const reto = (v, w) => { const b = entre(dir("bracoR", "anteR"), v), a = entre(dir("anteR", "maoR"), w); return { bracoR: b, anteR: mul(conj(b), a), maoR: [0, 0, 0, 1] }; };
    PB = reto([-.16, 1, .12], [-.04, 1, .1]); PB.clavR = entre([-1, 0, 0], [-1, .38, 0]); PM = reto([-.12, .05, 1], [-.04, .08, 1]);
    const gx = g => [Math.sin(g / 2), 0, 0, Math.cos(g / 2)]; PS = { quadril: gx(-.08), coluna: gx(.12), coxaL: gx(-1.42), coxaR: gx(-1.42), canelaL: gx(1.45), canelaR: gx(1.45), peL: [0, 0, 0, 1], peR: [0, 0, 0, 1] };
    for (const s of ["L", "R"]) { const e = s === "L" ? 1 : -1, b = entre(dir("braco" + s, "ante" + s), [e * .3, -1, .35]), a = entre(dir("ante" + s, "mao" + s), [-e * .25, -.35, 1]); PS["braco" + s] = b; PS["ante" + s] = mul(conj(b), a); }
  }
  const girar = (q, osso, g) => { const i = D.I[osso] * 4, s = Math.sin(g / 2), c = Math.cos(g / 2), l = Math.hypot(q[i], q[i + 1], q[i + 2], q[i + 3]) || 1, x = q[i] / l, y = q[i + 1] / l, z = q[i + 2] / l, w = q[i + 3] / l; q[i] = x * c + w * s; q[i + 1] = y * c + z * s; q[i + 2] = z * c - y * s; q[i + 3] = w * c - x * s; };   // dobra para a frente (+) ou para tras (-)
  // s: amp (0 parado, 1 correndo), fase (passada, em voltas), fes (bracos para cima), chu (0 a 1: chute, contato em 0,4), dei (mergulho do goleiro), vida (tempo, para respirar)
  A.pose = (m, s) => {
    const o = m._osso, q = o.q, n = NB(), O = D.ossos, C = D.clipes, par = C.parado, cor = C.corre, and = C.anda; q.fill(0); alt.v = 0;
    const a = s.amp, pc = Math.max(0, Math.min(1, (a - .22) / .4)), pa = Math.max(0, Math.min(1, a / .16)) * (1 - pc), pp = 1 - pc - pa, ch = s.chu ? Math.min(1, s.chu / .2, (1 - s.chu) / .22) : 0;
    somar(q, "parado", (s.vida || 0) * 14 + (s.id || 0) * 3, pp * (1 - ch)); somar(q, "anda", s.fase * and.n, pa * (1 - ch)); somar(q, "corre", s.fase * cor.n, pc * (1 - ch));
    if (ch) { const nc = s.id % 2 ? "chute" : "chute2", c = C[nc]; somar(q, nc, (c.bate + (s.chu - .4) * .75 * (s.pas ? .62 : 1)) * c.fps, ch); }   // pas: passe, com balanco mais curto
    const usar = (P, f) => { if (f > .01) for (const k in P) { const i = D.I[k] * 4, b = P[k], sg = q[i] * b[0] + q[i + 1] * b[1] + q[i + 2] * b[2] + q[i + 3] * b[3] < 0 ? -1 : 1; for (let j = 0; j < 4; j++) q[i + j] = q[i + j] * (1 - f) + b[j] * sg * f; } };
    if (s.ban) { usar(PB, s.ban.cima); usar(PM, s.ban.frente); if (s.ban.frente > .01) girar(q, "bracoR", -s.ban.alt * s.ban.frente); }
    usar(PS, s.sen || 0); usar(PA, s.apo || 0); usar(PR, s.fes);
    if (s.gst) {   // ordem do tecnico na beira do campo
      const { t, u, f } = s.gst, o = Math.sin(u * 7.5), e = Math.max(0, Math.sin(u * 6));
      if (t === "calma") { usar(PF, f); for (const b of ["bracoL", "bracoR"]) girar(q, b, (.12 + .3 * o) * f); }
      else if (t === "sobe") { usar(PR, f * .8); for (const b of ["anteL", "anteR"]) girar(q, b, (.35 + .55 * o) * f); girar(q, "coluna", .1 * f); }
      else if (t === "lado") { usar(PL, f); girar(q, "bracoR", .25 * o * f); girar(q, "anteL", .3 * o * f); }
      else if (t === "longe") { usar(PA, f); girar(q, "bracoR", (-.9 + 1.1 * e) * f); girar(q, "anteR", (-.7 + .7 * e) * f); girar(q, "coluna", .16 * e * f); }
      else { usar(PA, f); girar(q, "bracoR", .2 * o * f); girar(q, "anteR", -.3 * Math.max(0, o) * f); }
    }
    if (s.dom) {   // dominio: o pe direito sobe e amortece a bola
      const f = Math.sin(Math.min(1, s.dom) * Math.PI); girar(q, "coxaR", -.55 * f); girar(q, "canelaR", .5 * f); girar(q, "coluna", .12 * f);
    }
    if (s.cab) {   // cabecada: arqueia para tras na subida e fecha para a frente no contato (0,5)
      const u = s.cab, f = Math.min(1, u / .2, (1 - u) / .25), a = u < .36 ? -.42 * Math.sin(u / .36 * Math.PI / 2) : u < .54 ? -.42 + .86 * (u - .36) / .18 : .44 * (1 - (u - .54) / .46);
      usar(PR, .3 * f); girar(q, "coluna", a * .5); girar(q, "peito", a * .6); girar(q, "pescoco", a * .45); girar(q, "cabeca", a * .3);
      girar(q, "coxaL", -.25 * f); girar(q, "coxaR", .2 * f); girar(q, "canelaL", .7 * f); girar(q, "canelaR", 1.0 * f);
    }
    if ((s.pit || s.rol) && MB.gestos3d) MB.gestos3d.inclinar(q, D, s.pit || 0, s.rol || 0);
    const ar = s.mov && s.mov.w > .005 && MB.gestos3d ? MB.gestos3d.aplicar(q, D, s.mov) : null;   // carrinho, queda, drible (gestos3d.js)
    if (s.sen) alt.v = alt.v * (1 - s.sen) - 3.9 * s.sen;
    // da raiz para as pontas: giro e lugar de cada osso
    const R = o.R, P = o.p, d = o.dados;
    for (let i = 0; i < n; i++) {
      const k = i * 4, l = Math.hypot(q[k], q[k + 1], q[k + 2], q[k + 3]) || 1, x = q[k] / l, y = q[k + 1] / l, z = q[k + 2] / l, w = q[k + 3] / l, r = i * 9, p = O[i][1];
      const a0 = 1 - 2 * (y * y + z * z), a1 = 2 * (x * y - z * w), a2 = 2 * (x * z + y * w), b0 = 2 * (x * y + z * w), b1 = 1 - 2 * (x * x + z * z), b2 = 2 * (y * z - x * w), c0 = 2 * (x * z - y * w), c1 = 2 * (y * z + x * w), c2 = 1 - 2 * (x * x + y * y);
      if (p < 0) { R[r] = a0; R[r + 1] = a1; R[r + 2] = a2; R[r + 3] = b0; R[r + 4] = b1; R[r + 5] = b2; R[r + 6] = c0; R[r + 7] = c1; R[r + 8] = c2; P[0] = O[0][2]; P[1] = O[0][3] + alt.v; P[2] = O[0][4]; }
      else {
        const g = p * 9; for (let v = 0; v < 3; v++) { const e = R[g + v * 3], f = R[g + v * 3 + 1], h = R[g + v * 3 + 2]; R[r + v * 3] = e * a0 + f * b0 + h * c0; R[r + v * 3 + 1] = e * a1 + f * b1 + h * c1; R[r + v * 3 + 2] = e * a2 + f * b2 + h * c2; P[i * 3 + v] = P[p * 3 + v] + e * (O[i][2] - O[p][2]) + f * (O[i][3] - O[p][3]) + h * (O[i][4] - O[p][4]); }
      }
      const t = i * 16, jx = O[i][2], jy = O[i][3], jz = O[i][4];
      d[t] = R[r]; d[t + 1] = R[r + 3]; d[t + 2] = R[r + 6]; d[t + 3] = 0; d[t + 4] = R[r + 1]; d[t + 5] = R[r + 4]; d[t + 6] = R[r + 7]; d[t + 7] = 0; d[t + 8] = R[r + 2]; d[t + 9] = R[r + 5]; d[t + 10] = R[r + 8]; d[t + 11] = 0;
      for (let v = 0; v < 3; v++) d[t + 12 + v] = P[i * 3 + v] - (R[r + v * 3] * jx + R[r + v * 3 + 1] * jy + R[r + v * 3 + 2] * jz); d[t + 15] = 1;
    }
    if (ar != null) { const y = MB.gestos3d.assentar(P, D) * s.mov.w + ar; for (let i = 0; i < n; i++) { P[i * 3 + 1] += y; d[i * 16 + 13] += y; } }   // o ponto mais baixo do corpo fica na grama
    o.tx.needsUpdate = true;
  };
  // ---------- onde o corpo encosta na bola (bola3d.js), na medida do campo: f a frente, l ao lado, h altura ----------
  const ESC = 2.4 / 16.8, guardado = {}; let prova = null, corrida = null;
  const molde = s => { const n = NB(); prova = prova || { _osso: { dados: new Float32Array(n * 16), tx: {}, q: new Float32Array(n * 4), R: new Float32Array(n * 9), p: new Float32Array(n * 3) } }; A.pose(prova, Object.assign({ amp: 0, fase: 0, fes: 0, chu: 0, vida: 0, id: 0 }, s)); return prova._osso; };
  const ponto = (o, nome, v) => { const i = D.I[nome] * 3, r = D.I[nome] * 9; return [0, 1, 2].map(k => o.p[i + k] + o.R[r + k * 3] * v[0] + o.R[r + k * 3 + 1] * v[1] + o.R[r + k * 3 + 2] * v[2]); };
  A.ponto = (m, nome, v) => ponto(m._osso, nome, v || [0, 0, 0]);
  A.SALTO = .55;   // quanto sobe na cabecada
  A.contato = (id, tipo) => {
    const c = tipo + id % 2; if (guardado[c]) return guardado[c];
    if (tipo === "testa") { const p = ponto(molde({ cab: .5, id }), "cabeca", [0, 1.35, 1.15]); return guardado[c] = { f: p[2] * ESC + .15, l: -p[0] * ESC, h: p[1] * ESC + A.SALTO - .16 }; }
    const o = molde({ chu: .4, id }), a = ponto(o, "dedoL", [0, 0, .7]), b = ponto(o, "dedoR", [0, 0, .7]), p = a[2] > b[2] ? a : b; return guardado[c] = { f: p[2] * ESC + .15, l: -p[0] * ESC, h: 0 };
  };
  // conducao: em que ponto da passada o pe direito esta mais a frente, e quanto
  A.alcance = amp => {
    if (!corrida) corrida = [0, .12, 1].map(a => { let m = { f: -9, l: 0, fase: 0 }; for (let i = 0; i < 24; i++) { const p = ponto(molde({ amp: a, fase: i / 24 }), "dedoR", [0, 0, .7]); if (p[2] * ESC > m.f) m = { f: p[2] * ESC, l: -p[0] * ESC, fase: i / 24 }; if (!a) break; } return m; });
    const [p, a, c] = corrida, u = Math.min(1, amp / .12), v = Math.max(0, Math.min(1, (amp - .22) / .4)); return { f: (p.f * (1 - u) + a.f * u) * (1 - v) + c.f * v, l: (p.l * (1 - u) + a.l * u) * (1 - v) + c.l * v, fase: v > .5 ? c.fase : a.fase };
  };
  A.passo = corre => { const c = D.clipes[corre ? "corre" : "anda"]; return c.vel * c.n / c.fps; };   // distancia de uma passada completa, na medida do corpo
})();
