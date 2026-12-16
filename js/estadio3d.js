// ESTADIO DA TRANSMISSAO 3D (15/12): arquibancada continua em volta do campo, com torcedores um a um, cadeiras, escadas, placas,
// bandeiras, bancos de reservas com os tecnicos na area tecnica e trio de arbitragem. Tudo feito aqui: os torcedores sao o proprio
// boneco de atleta3d.js fotografado na hora, com a camisa do clube. Nao usa foto nem video de ninguem. Quem usa: visao3d.js.
(() => {
  if (typeof document === "undefined") return;
  const E = MB.estadio3d = {};
  const PELE = ["#d9a581", "#c48c62", "#9a6845", "#6a4229", "#4d2f1e", "#b87f58"], CAB = ["#17120f", "#2a1c12", "#4a3019", "#0d0d0d", "#6b6460"];
  const lerp = (a, b, u) => a + (b - a) * u, cl = (v, a, b) => Math.max(a, Math.min(b, v));
  // sorteio fixo: o mesmo estadio sempre sai igual
  const dado = s => () => { s |= 0; s = s + 0x6D2B79F5 | 0; let t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
  const tela = (T, w, h, f) => { const c = document.createElement("canvas"); c.width = w; c.height = h; f(c.getContext("2d"), w, h); const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; t.anisotropy = 8; return t; };

  // ---------- torcedores: fotografa 16 bonecos, quietos e de bracos para cima, numa folha so ----------
  const COL = 8, LIN = 4;
  function folha(T, rd, cores, semente) {
    const W = 128, H = 256, c = document.createElement("canvas"); c.width = COL * W; c.height = LIN * H; const x = c.getContext("2d"), r = dado(semente), [c1, c2] = cores;
    const tam = [rd.domElement.width, rd.domElement.height], pr = rd.getPixelRatio(), cor0 = new T.Color(), al = rd.getClearAlpha(); rd.getClearColor(cor0);
    rd.setPixelRatio(1); rd.setSize(W, H, false); rd.setClearColor("#000000", 0);
    const s = new T.Scene(), cam = new T.PerspectiveCamera(8, W / H, 10, 400); s.add(new T.HemisphereLight("#ffffff", "#8a8f99", 2)); const l = new T.DirectionalLight("#fff4e0", 1.9); l.position.set(-30, 60, 60); s.add(l);
    for (let i = 0; i < 16; i++) {
      const q = r(), f = i < 8 ? c1 : i < 12 ? c2 : ["#e9e9e9", "#23262d", "#8d949e", c1][i - 12];
      const m = MB.atleta3d.criar({ id: i * 7 + 3, num: "", nome: "", camisa: { f, b: i < 8 ? c2 : c1 }, calcao: ["#2b3a55", "#1d1f24", "#6b6255"][i % 3], meiao: PELE[(i * 5) % 6], chuteira: "#333333", pele: PELE[(i * 5) % 6], cabelo: CAB[i % 5], barba: q < .35 });
      s.add(m); const y = H * (i >> 3) * 2;
      for (const fes of [0, 1]) {
        MB.atleta3d.pose(m, { amp: 0, fase: 0, fes: fes ? .8 + r() * .2 : 0, chu: 0, dei: 0, id: i, vida: i * 1.7 });
        m.rotation.y = (r() - .5) * .9; cam.position.set(0, 24, 158); cam.lookAt(0, 10.6, 0); rd.render(s, cam);
        x.drawImage(rd.domElement, 0, 0, W, H, (i % 8) * W, y + fes * H, W, H);
      }
      s.remove(m); MB.atleta3d.soltar(m);
    }
    rd.setClearColor(cor0, al); rd.setPixelRatio(pr); rd.setSize(tam[0] / pr, tam[1] / pr, false);
    const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; t.anisotropy = 4; return t;
  }

  // ---------- contorno: retangulo de cantos redondos em volta do campo; n aponta para fora ----------
  const X0 = -12.5, X1 = 112.5, Z0 = -14, Z1 = 78, RC = 15;
  function contorno(d, passo, f) {   // f(x, z, nx, nz, s)
    const R = RC + d, reto = [[X0 + RC, X1 - RC], [Z0 + RC, Z1 - RC]], L1 = reto[0][1] - reto[0][0], L2 = reto[1][1] - reto[1][0], A = R * Math.PI / 2; let s0 = 0;
    const reta = (L, g) => { const n = Math.max(1, Math.round(L / passo)); for (let i = 0; i < n; i++) g((i + .5) / n, s0 + L * (i + .5) / n); s0 += L; };
    reta(L1, (u, s) => f(X0 + RC + L1 * u, Z0 - d, 0, -1, s)); reta(A, (u, s) => { const a = -Math.PI / 2 + u * Math.PI / 2; f(X1 - RC + Math.cos(a) * R, Z0 + RC + Math.sin(a) * R, Math.cos(a), Math.sin(a), s); });
    reta(L2, (u, s) => f(X1 + d, Z0 + RC + L2 * u, 1, 0, s)); reta(A, (u, s) => { const a = u * Math.PI / 2; f(X1 - RC + Math.cos(a) * R, Z1 - RC + Math.sin(a) * R, Math.cos(a), Math.sin(a), s); });
    reta(L1, (u, s) => f(X1 - RC - L1 * u, Z1 + d, 0, 1, s)); reta(A, (u, s) => { const a = Math.PI / 2 + u * Math.PI / 2; f(X0 + RC + Math.cos(a) * R, Z1 - RC + Math.sin(a) * R, Math.cos(a), Math.sin(a), s); });
    reta(L2, (u, s) => f(X0 - d, Z1 - RC - L2 * u, -1, 0, s)); reta(A, (u, s) => { const a = Math.PI + u * Math.PI / 2; f(X0 + RC + Math.cos(a) * R, Z0 + RC + Math.sin(a) * R, Math.cos(a), Math.sin(a), s); });
    return s0;
  }
  const VOLTA = (() => { const p = []; contorno(0, 1.5, (x, z, nx, nz, s) => p.push([x, z, nx, nz, s])); return p; })(), COMP = contorno(0, 1.5, () => { });
  const ehPerto = (z, nz) => nz > .5 || z > 70;   // lado da camera principal: some quando ela esta no ar
  // superficie entre dois perfis (distancia, altura), seguindo o contorno. uv: u em unidades do contorno, v de 0 a 1
  function casca(T, a, b, qual, uEsc) {
    const P = [], U = [], n = VOLTA.length;
    for (let i = 0; i < n; i++) {
      const p = VOLTA[i], q = VOLTA[(i + 1) % n]; if (ehPerto(p[1], p[3]) !== qual) continue;
      const s1 = i + 1 < n ? q[4] : COMP + q[4], pt = (o, e) => [o[0] + o[2] * e[0], e[1], o[1] + o[3] * e[0]], A = pt(p, a), B = pt(q, a), C = pt(q, b), D = pt(p, b), u0 = p[4] / uEsc, u1 = s1 / uEsc;
      P.push(...A, ...C, ...B, ...A, ...D, ...C); U.push(u0, 0, u1, 1, u1, 0, u0, 0, u0, 1, u1, 1);
    }
    const g = new T.BufferGeometry(); g.setAttribute("position", new T.Float32BufferAttribute(P, 3)); g.setAttribute("uv", new T.Float32BufferAttribute(U, 2)); g.computeVertexNormals(); return g;
  }
  // os dois aneis: primeira fila, filas, avanco e subida por fila
  const ANEIS = [{ d: .9, y: 2, n: 21, pd: 1, py: .6, passo: .86 }, { d: 18.2, y: 20.2, n: 17, pd: .98, py: .82, passo: .95 }], ESCADA = 17.5;

  // o: { casa, vis (clubes), cores: [[c1,c2],[c1,c2]], neutro, noite, competicao, bandeira(p, nome, w), sinalizador(g, x, y, z, cor, perto) }
  E.criar = (T, rd, o) => {
    const g = new T.Group(), perto = new T.Group(); g.add(perto);
    const R = dado(7), u = { uT: { value: 0 }, uF: { value: [0, 0] } }, tom = o.noite ? "#aab3c6" : "#ffffff", MAT = T.MeshBasicMaterial, luz = c => new T.Color(c).multiply(new T.Color(tom));
    const por = (a, b, mat, uE = 10) => { for (const q of [false, true]) { const m = new T.Mesh(casca(T, a, b, q, uE), mat); (q ? perto : g).add(m); } };
    // degraus com cadeiras na cor do clube e escadas
    const [c1, c2] = o.cores[0], cad = t => { const c = new T.Color(t), m = Math.max(c.r, c.g, c.b); return m < .06 ? "#3a3f49" : t; };
    for (const an of ANEIS) {
      const tx = tela(T, 512, an.n * 24, (c, W, H) => {
        c.fillStyle = "#8f949c"; c.fillRect(0, 0, W, H);
        for (let i = 0; i < an.n; i++) { const y = i * 24; c.fillStyle = "#6d727b"; c.fillRect(0, y + 18, W, 6); for (let k = 0; k < 20; k++) { c.fillStyle = cad((k + 1) % 20 < 14 ? c1 : c2); c.fillRect(44 + k * 23, y + 4, 18, 12); c.fillStyle = "rgba(0,0,0,.28)"; c.fillRect(44 + k * 23, y + 13, 18, 3); } c.fillStyle = "#c9ccd1"; c.fillRect(0, y, 34, 12); c.fillStyle = "#a5a9b0"; c.fillRect(0, y + 12, 34, 12); c.fillStyle = "#e0b422"; c.fillRect(0, y + 10, 34, 1.5); }
      });
      tx.wrapS = T.RepeatWrapping; por([an.d - .6, an.y - .25], [an.d + an.n * an.pd - .6, an.y + an.n * an.py - .25], new MAT({ map: tx, color: luz("#c4c6cc"), side: T.DoubleSide }), ESCADA);
    }
    const liso = (c, duplo) => new MAT({ color: luz(c), side: T.DoubleSide });
    por([0, 0], [0, 1.8], liso("#3b424f")); por([0, 1.8], [.4, 1.8], liso("#aeb4bf"));
    // parede entre os aneis, com a entrada dos tuneis
    const parede = tela(T, 256, 64, (c, W, H) => { c.fillStyle = "#4b5260"; c.fillRect(0, 0, W, H); c.fillStyle = "#343a46"; c.fillRect(0, 0, W, 10); c.fillStyle = "#12151b"; c.fillRect(96, 14, 64, 50); c.fillStyle = "#e6c04a"; c.fillRect(92, 10, 72, 4); }); parede.wrapS = T.RepeatWrapping;
    por([21.4, 14], [21.4, 19.4], new MAT({ map: parede, color: luz("#b9bdc6"), side: T.DoubleSide }), 17.5); por([17.4, 17.4], [21.4, 17.4], liso("#252a34"));
    // painel de LED no anel de cima e mureta do campo, com as frases de cada torcida
    const painel = (frases, w, h, fs) => { const t = tela(T, w, h, (c, W, H) => { const L = W / frases.length; frases.forEach(([s, f, b], i) => { c.fillStyle = f; c.fillRect(i * L, 0, L + 1, H); c.fillStyle = b; c.font = `800 ${fs}px system-ui, sans-serif`; c.textAlign = "center"; c.textBaseline = "middle"; c.fillText(s, i * L + L / 2, H / 2 + 1, L - 40); }); }); t.wrapS = T.RepeatWrapping; return t; };
    const est = String(o.casa.estadio || o.casa.curto).toUpperCase(), cu = String(o.casa.curto).toUpperCase(), tb = MB.textoSobre(c1), esc = "#10161f";
    const led = painel([[cu, c1, tb], [est, esc, "#ffffff"], ["VAMOS " + cu, c1, tb], ["MANAGER BRASIL", esc, "#ffd60a"]], 2048, 44, 30), aj = t => { t.repeat.x = Math.round(COMP / 92); return t; };
    aj(led); por([17.4, 17.4], [17.4, 19.6], new MAT({ map: led, color: "#e9edf5", side: T.DoubleSide }), COMP);
    // cobertura: fundo, forro, borda clara e refletores
    por([35.4, 33.8], [35.4, 42], liso("#59616f")); por([35.4, 42], [12, 45], liso(o.noite ? "#1d2430" : "#7d8694")); por([12, 45], [12, 46.6], liso("#e7ebf1")); por([12, 46.6], [36, 43.6], liso("#c3cad4"));
    const lamp = new MAT({ color: "#fffdf2" }), lg = new T.BoxGeometry(5, .7, .5);
    contorno(12.6, 14, (x, z, nx, nz) => { const m = new T.Mesh(lg, lamp); m.position.set(x, 44.3, z); m.rotation.y = Math.atan2(-nx, -nz); (ehPerto(z, nz) ? perto : g).add(m); if (o.noite && o.brilho) { const h = new T.Sprite(new T.SpriteMaterial({ map: o.brilho, color: "#dfe9ff", transparent: true, opacity: .5, depthWrite: false, fog: false })); h.scale.set(20, 13, 1); h.position.set(x - nx, 44, z - nz); (ehPerto(z, nz) ? perto : g).add(h); } });

    // torcedores: um retangulo por pessoa, todos num desenho so por setor; quem pula e quem levanta os bracos e conta da placa de video
    const visit = (x, z) => o.neutro ? x > 50 : x > 101 && z < 15, texs = [folha(T, rd, o.cores[0], 11), folha(T, rd, o.cores[1], 29)];
    const mont = {}, quem = (t, q) => mont[t + (q ? "p" : "l")] || (mont[t + (q ? "p" : "l")] = { P: [], U: [], C: [], F: [], t, q });
    for (const an of ANEIS) for (let f = 0; f < an.n; f++) {
      const d = an.d + f * an.pd, y = an.y + f * an.py;
      contorno(d, an.passo * (innerWidth < 800 ? 1.25 : 1), (x, z, nx, nz, s) => {
        const L = contornoBase(x, z, nx, nz, d), m = ((L % ESCADA) + ESCADA) % ESCADA; if (m < 1.5 || R() < .05) return;
        const t = visit(x, z) ? 1 : 0; if (!o.neutro && Math.abs(x - 101) < 2 && z < 0) return;   // vao entre as torcidas
        const b = quem(t, ehPerto(z, nz)), i = Math.floor(R() * 16), h = 2.95 * (.92 + R() * .14), w = h / 2, a = (R() - .5) * .3, jx = x + nz * a, jz = z - nx * a, tx = -nz, tz = nx, yb = y - .42 - (R() < .3 ? .22 : 0);
        const col = i % 8, lin = (i >> 3) * 2, v1 = 1 - lin / LIN - .002, v0 = 1 - (lin + 1) / LIN + .002, u0 = col / COL + .004, u1 = (col + 1) / COL - .004, inv = R() < .5, ua = inv ? u1 : u0, ub = inv ? u0 : u1;
        const p = (k, yy) => [jx + tx * k * w / 2, yy, jz + tz * k * w / 2], A = p(-1, yb), B = p(1, yb), C = p(1, yb + h), D = p(-1, yb + h), c = (.8 + R() * .25) * (an === ANEIS[1] ? .86 : 1), fa = R() * 6.28, li = R();
        b.P.push(...A, ...B, ...C, ...A, ...C, ...D); b.U.push(ua, v0, ub, v0, ub, v1, ua, v0, ub, v1, ua, v1); for (let k = 0; k < 6; k++) { b.C.push(c, c, c); b.F.push(fa, li); }
      });
    }
    let total = 0;
    for (const k in mont) {
      const b = mont[k], geo = new T.BufferGeometry(); total += b.P.length / 18;
      geo.setAttribute("position", new T.Float32BufferAttribute(b.P, 3)); geo.setAttribute("uv", new T.Float32BufferAttribute(b.U, 2)); geo.setAttribute("color", new T.Float32BufferAttribute(b.C, 3)); geo.setAttribute("fa", new T.Float32BufferAttribute(b.F, 2));
      const mat = new MAT({ map: texs[b.t], vertexColors: true, color: tom, alphaTest: .42, side: T.DoubleSide, toneMapped: false }), euf = { value: 0 }; u.uF.value[b.t] = u.uF.value[b.t] || []; u.uF.value[b.t].push(euf);
      mat.onBeforeCompile = s => {
        s.uniforms.uT = u.uT; s.uniforms.uE = euf;
        s.vertexShader = "attribute vec2 fa;\nuniform float uT;\nuniform float uE;\n" + s.vertexShader.replace("#include <uv_vertex>", `#include <uv_vertex>\nfloat pe = step(fa.y, uE);\nvMapUv.y -= pe * ${(1 / LIN).toFixed(4)};`).replace("#include <begin_vertex>", "#include <begin_vertex>\ntransformed.y += pe * abs(sin(uT * 5.2 + fa.x)) * .32 + (1. - pe) * sin(uT * 1.3 + fa.x) * .03;");
      };
      const m = new T.Mesh(geo, mat); m.frustumCulled = false; (b.q ? perto : g).add(m);
    }

    // placas de publicidade em volta do campo (no lado dos bancos, so nas pontas)
    const dz = -5.6, txP = painel([["MANAGER BRASIL", "#0b1220", "#ffffff"], [String(o.competicao || "FUTEBOL").toUpperCase(), "#0a5c36", "#ffffff"], ["BOLA ROLANDO", "#e0ac12", "#151515"], [est, c1, tb]], 2048, 52, 34);
    const placa = (x, z, w, ry, n0, pai) => { const t = txP.clone(); t.needsUpdate = true; t.repeat.x = w / 46; t.offset.x = n0 / 4; const m = new T.Mesh(new T.BoxGeometry(w, 1.15, .25), [liso("#20262f"), liso("#20262f"), liso("#20262f"), liso("#20262f"), new MAT({ map: t, color: "#eef1f6" }), liso("#20262f")]); m.position.set(x, .6, z); m.rotation.y = ry; m.castShadow = true; pai.add(m); };
    placa(10.5, dz, 34, 0, 0, g); placa(89.5, dz, 34, 0, 2, g); placa(-8.6, 32, 70, Math.PI / 2, 1, g); placa(108.6, 32, 70, -Math.PI / 2, 2, g); placa(50, 70, 112, Math.PI, 0, perto);

    // bandeiras e sinalizadores no meio do povo
    const fl = []; for (const [d, y, passo] of [[6, 5.4, 15], [13, 9.4, 21], [24, 25.6, 27]]) contorno(d, passo, (x, z, nx, nz) => {
      if (R() < .25) return; const t = visit(x, z) ? 1 : 0, cb = t ? o.vis : o.casa, b = o.bandeira(o.cores[t], MB.siglaClube(cb), 2.6 + R() * 2, ehPerto(z, nz) ? perto : null);
      b.position.set(x, y + .6, z); b.rotation.y = Math.atan2(-nx, -nz); (ehPerto(z, nz) ? perto : g).add(b); fl.push(b);
    });
    for (const [x, z, t] of [[38, -23, 0], [66, -25, 0], [-22, 20, 0], [-20, 46, 0], [112, -9, 1], [118, 4, 1]]) o.sinalizador(g, x, 8, z, o.cores[t][0]);

    // ---------- bancos, reservas, tecnicos e arbitragem ----------
    const ESC = o.esc, gente = [], nova = (cfg, pai) => { const q = new T.Group(), m = MB.atleta3d.criar(cfg); m.scale.setScalar(ESC); q.add(m); (pai || g).add(q); gente.push({ q, m }); return { q, m, id: cfg.id }; };
    const areas = [], vidro = new T.MeshLambertMaterial({ color: "#cfe3f2", transparent: true, opacity: .3, side: T.DoubleSide, depthWrite: false }), ferro = new T.MeshLambertMaterial({ color: "#e8ebf0" }), zB = -8.4;
    for (const t of [0, 1]) {
      const cx = t ? 63.5 : 36.5, cor = o.cores[t], b = new T.Group(); b.position.set(cx, 0, zB); g.add(b);
      const cx1 = (w, h, p, x, y, z, m) => { const k = new T.Mesh(new T.BoxGeometry(w, h, p), m); k.position.set(x, y, z); k.castShadow = k.receiveShadow = true; b.add(k); return k; }, claro = cad(cor[0]);
      cx1(14, .25, 3.2, 0, .12, 0, new T.MeshLambertMaterial({ color: "#5d6470" })); cx1(14, 2.7, .12, 0, 1.6, -1.5, new T.MeshLambertMaterial({ color: claro }));
      for (let i = 0; i < 9; i++) { const x = (i - 4) * 1.42; cx1(1.1, .16, .9, x, .92, -.55, new T.MeshLambertMaterial({ color: "#1d222b" })); cx1(1.1, 1.35, .14, x, 1.6, -1.02, new T.MeshLambertMaterial({ color: "#1d222b" })); cx1(.5, .7, .5, x, .5, -.6, ferro); }
      const teto = cx1(14.2, .1, 3.2, 0, 3.15, -.1, vidro); teto.rotation.x = .14; teto.castShadow = false; for (const s of [-7, 7]) { cx1(.1, 2.9, 2.6, s, 1.6, -.3, vidro).castShadow = false; cx1(.14, 3, .14, s, 1.6, 1, ferro); } cx1(14.2, .16, .16, 0, 3.32, 1.4, ferro);
      // reservas sentados, de agasalho do clube
      const res = (o.reservas[t] || []).slice(0, innerWidth < 800 ? 5 : 9);
      res.forEach((j, i) => { const h = nova({ id: j.id, num: j.num ? String(j.num) : "", nome: "", traje: "agasalho", camisa: { f: claro, b: cor[1] }, calcao: "#20242c", meiao: "#20242c", chuteira: "#f1f1f1", pele: PELE[j.id % 6], cabelo: CAB[(j.id >> 1) % 4], barba: j.id % 5 < 2 }); h.q.position.set(cx + (i - (res.length - 1) / 2) * 1.42, .25, zB - .42); h.q.rotation.y = (dado(j.id)() - .5) * .5; MB.atleta3d.pose(h.m, { amp: 0, fase: 0, fes: 0, chu: 0, dei: 0, id: j.id, vida: i * 2.1, sen: 1 }); h.m.castShadow = false; });
      // area tecnica pontilhada e o tecnico nela
      const li = new T.MeshBasicMaterial({ color: "#f2f4ee" }); for (let i = 0; i < 12; i++) { const k = new T.Mesh(new T.PlaneGeometry(.75, .12), li); k.rotation.x = -Math.PI / 2; k.position.set(cx - 7.3 + i * 1.33, .03, -1.5); g.add(k); } for (const s of [-8, 8]) for (let i = 0; i < 4; i++) { const k = new T.Mesh(new T.PlaneGeometry(.12, .75), li); k.rotation.x = -Math.PI / 2; k.position.set(cx + s, .03, -2 - i * 1.35); g.add(k); }
      const tc = nova({ id: 91 + t * 4, num: "", nome: "", traje: "terno", camisa: { f: t ? "#2a3140" : "#15181f", b: claro }, calcao: t ? "#2a3140" : "#15181f", meiao: "#15181f", chuteira: "#141414", pele: PELE[t ? 5 : 0], cabelo: t ? "#6b6460" : "#17120f", barba: !t });
      areas.push(Object.assign(tc, { x: cx, cx, fase: 0, amp: 0, ang: 0, fes: 0, apo: 0 }));
      const aux = nova({ id: 51 + t, num: "", nome: "", traje: "agasalho", camisa: { f: claro, b: cor[1] }, calcao: "#20242c", meiao: "#20242c", chuteira: "#f1f1f1", pele: PELE[(t * 3 + 2) % 6], cabelo: CAB[t] }); aux.q.position.set(cx + (t ? 7.8 : -7.8), 0, -6.4); MB.atleta3d.pose(aux.m, { amp: 0, fase: 0, fes: 0, chu: 0, dei: 0, id: 5 + t, vida: 3 });
    }
    const longe = c => Math.min(...o.kits.concat("#d8d43c", "#e8862a", "#4b8a36").map(k => MB.distCor(k, c))), juiz = { f: ["#1fb6cf", "#e64a93", "#16181d", "#7a4fd0"].sort((a, b) => longe(b) - longe(a))[0], b: "#f2f2f2" };
    const arb = [0, 1, 2].map(i => Object.assign(nova({ id: 200 + i * 5, num: "", nome: "", camisa: juiz, calcao: "#14161a", meiao: "#14161a", chuteira: "#111111", pele: PELE[(i * 2 + 1) % 6], cabelo: CAB[i] }), { x: [46, 75, 25][i], z: [28, -1.1, 65.1][i], fase: 0, amp: 0, ang: 0 }));
    // as bandeiras dos assistentes: quadriculado amarelo e vermelho, presa na mao direita
    const pano = document.createElement("canvas"); pano.width = pano.height = 64; { const c = pano.getContext("2d"); for (let i = 0; i < 4; i++) { c.fillStyle = (i + (i >> 1)) % 2 ? "#ff3b1f" : "#ffe01a"; c.fillRect((i % 2) * 32, (i >> 1) * 32, 32, 32); } }
    const tPano = new T.CanvasTexture(pano); tPano.colorSpace = T.SRGBColorSpace;
    for (const i of [1, 2]) {
      const b = new T.Group(), h = new T.Mesh(new T.BoxGeometry(.045, .9, .045), new T.MeshLambertMaterial({ color: "#f4f4f4" })), p = new T.Mesh(new T.PlaneGeometry(.56, .43), new T.MeshLambertMaterial({ map: tPano, side: T.DoubleSide }));
      h.position.y = .36; p.position.set(.29, .58, 0); h.castShadow = p.castShadow = true; b.add(h); b.add(p); arb[i].q.add(b); arb[i].pau = b; arb[i].pano = p;
    }
    const YY = new T.Vector3(0, 1, 0), vt = new T.Vector3();
    const segurar = (a, t, f) => { const m = MB.atleta3d.ponto(a.m, "maoR"), c = MB.atleta3d.ponto(a.m, "anteR"); a.pau.position.set(m[0] * ESC, m[1] * ESC, m[2] * ESC); vt.set(m[0] - c[0], m[1] - c[1], m[2] - c[2]).normalize(); a.pau.quaternion.setFromUnitVectors(YY, vt); a.pano.rotation.y = Math.sin(t * (f ? 9 : 4)) * (f ? .5 : .25); a.pano.rotation.z = f ? Math.sin(t * 7) * .08 : 0; };
    const q4 = nova({ id: 233, num: "", nome: "", camisa: juiz, calcao: "#14161a", meiao: "#14161a", chuteira: "#111111", pele: PELE[2], cabelo: CAB[1] }); q4.q.position.set(50, 0, -5.4); q4.m.castShadow = false; MB.atleta3d.pose(q4.m, { amp: 0, fase: 0, fes: 0, chu: 0, dei: 0, id: 9, vida: 5 });
    { const ms = new T.Mesh(new T.BoxGeometry(1.5, .8, .6), new T.MeshLambertMaterial({ color: "#2a313d" })); ms.position.set(50, .75, -6.6); g.add(ms); }   // mesa do quarto arbitro
    const vira = (a, b) => Math.atan2(Math.sin(b - a), Math.cos(b - a));
    const anda = (p, x, z, vm, dt, olha) => {
      const dx = x - p.x, dz = z - p.z, d = Math.hypot(dx, dz), v = Math.min(vm, d * 1.6); p.v = lerp(p.v || 0, d > .5 ? v : 0, Math.min(1, dt * 4)); if (d > .05) { p.x += dx / d * Math.min(d, p.v * dt); p.z += dz / d * Math.min(d, p.v * dt); }
      p.ang += vira(p.ang, p.v > 1 ? Math.atan2(dx, dz) : olha) * Math.min(1, dt * 6); p.amp = Math.min(1, p.v / 8); p.fase += dt * p.v / (ESC * lerp(MB.atleta3d.passo(false), MB.atleta3d.passo(true), cl((p.amp - .1) / .4, 0, 1)));
      p.q.position.set(p.x, 0, p.z); p.q.rotation.y = p.ang;
    };
    for (const a of areas) a.z = -3.2;
    return {
      g, perto, total,
      // festa: lado que comemora (0, 1 ou null); b: bola; linhas: distancia do penultimo defensor em cada lado do campo (x)
      quadro(dt, t, festa, b, linhas, foco) {
        u.uT.value = t;
        for (const l of [0, 1]) for (const e of u.uF.value[l] || []) e.value = lerp(e.value, festa === l ? .93 : festa == null ? .05 + .03 * Math.sin(t * .4) : 0, Math.min(1, dt * 3));
        if (!dt) return;
        areas.forEach((a, l) => { let gst = null; if (a.ges) { const o = a.ges; o.u += dt; if (o.u >= o.dur) a.ges = null; else gst = { t: o.t, u: o.u, f: Math.min(1, o.u / .3, (o.dur - o.u) / .4) }; } const tx = a.cx + cl((b.x - a.cx) * .12, -5.5, 5.5) + Math.sin(t * .23 + l * 2) * 1.2; anda(a, gst ? a.x : tx, gst ? -2.1 : -3.2, 2.2, dt, Math.atan2(b.x - a.x, b.y - a.z)); a.fes = lerp(a.fes, festa === l ? .95 : 0, Math.min(1, dt * 5)); a.apo = lerp(a.apo, !gst && festa == null && Math.sin(t * .5 + l * 2.4) > .55 ? 1 : 0, Math.min(1, dt * 4)); MB.atleta3d.pose(a.m, { amp: a.amp, fase: a.fase, fes: a.fes, apo: a.apo * (1 - a.fes), gst, chu: 0, dei: 0, id: 3 + l, vida: t }); });
        arb.forEach((a, i) => { const x = i ? cl(linhas[i - 1], i === 1 ? 50 : 1, i === 1 ? 99 : 50) : cl(lerp(b.x, 50, .22) - 5, 12, 88), z = i ? a.z : cl(b.y + (b.y > 32 ? -8 : 8), 8, 56); let ban = null;
          if (a.ban) { const o = a.ban; o.u += dt; if (o.u >= o.dur) a.ban = null; else { const sai = Math.min(1, (o.dur - o.u) / .5), v = i ? cl((o.u - 2.6) / .5, 0, 1) : 0; ban = { cima: Math.min(1, Math.max(0, o.u) / .28) * (1 - v) * sai, frente: v * sai, alt: o.alt }; } }
          anda(a, ban ? a.x : x, ban ? a.z : z, i ? 7.5 : 7, dt, ban && i ? (i === 1 ? 0 : Math.PI) : Math.atan2(b.x - a.x, b.y - a.z)); MB.atleta3d.pose(a.m, { amp: a.amp, fase: a.fase, fes: 0, chu: 0, dei: 0, id: 20 + i, vida: t, ban }); if (a.pau) segurar(a, t, ban && ban.cima > .3); });
      },
      tecnico: l => areas[l],
      assistente: i => arb[i],
      // impedimento: o assistente para e levanta a bandeira; depois aponta onde foi (perto, meio ou longe). O juiz levanta o braco (tiro livre indireto)
      bandeira(i, z) { const longe = i === 1 ? z : 64 - z; arb[i].ban = { u: 0, dur: 4.4, alt: longe > 43 ? .5 : longe > 21 ? 0 : -.45 }; arb[0].ban = { u: -.7, dur: 2.6, alt: 0 }; },
      gesticular(l, t, dur) { areas[l].ges = { t, u: 0, dur: dur || 2.8 }; },
      soltar() { for (const p of gente) MB.atleta3d.soltar(p.m); for (const t of texs) t.dispose(); g.traverse(k => { if (k.isSkinnedMesh) return; if (k.geometry) k.geometry.dispose(); for (const m of k.material ? [].concat(k.material) : []) { if (m.map && m.map !== o.brilho && m.map !== o.nuvem) m.map.dispose(); m.dispose(); } }); },
    };
  };
  // lugar no contorno de baixo (para as escadas ficarem alinhadas de fila em fila)
  function contornoBase(x, z, nx, nz, d) {
    const bx = x - nx * d, bz = z - nz * d, L1 = X1 - X0 - 2 * RC, L2 = Z1 - Z0 - 2 * RC, A = RC * Math.PI / 2, an = (x0, z0, a0) => (Math.atan2(bz - z0, bx - x0) - a0 + Math.PI * 4) % (Math.PI * 2) * RC;
    if (nz === -1) return bx - X0 - RC; if (nx === 1) return L1 + A + bz - Z0 - RC; if (nz === 1) return L1 + A + L2 + A + X1 - RC - bx; if (nx === -1) return 2 * L1 + L2 + 3 * A + Z1 - RC - bz;
    if (nx > 0 && nz < 0) return L1 + an(X1 - RC, Z0 + RC, -Math.PI / 2); if (nx > 0) return L1 + A + L2 + an(X1 - RC, Z1 - RC, 0); if (nz > 0) return 2 * L1 + L2 + 2 * A + an(X0 + RC, Z1 - RC, Math.PI / 2); return 2 * L1 + 2 * L2 + 3 * A + an(X0 + RC, Z0 + RC, Math.PI);
  }
})();
