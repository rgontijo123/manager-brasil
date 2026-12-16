// VISAO 3D / TRANSMISSAO (PROMPT_DEVS_concorrencia.md item 20 e PROMPT_DEVS_jogo_transmissao.md, 15/12). A mesma partida vista como
// na TV: camera na lateral, corte para perto do gol na hora do chute, torcida, comemoracao e replay em camera lenta. E so outro jeito
// de ver: le as posicoes do campinho (M.vis) e do lance animado (lance2d.js), sem mexer em nada do jogo. Desligada por padrao;
// botao "Assistir na TV" no campinho (localStorage "mb-visao3d"). Nao existe zoom: as cameras sao fixas e so giram com a bola.
// A biblioteca (lib/three-mb.js, three.js MIT, local) so e baixada quando o 3D e ligado pela primeira vez.
(() => {
  if (typeof document === "undefined") return;
  const G = MB.visao3d = {};
  let T = null, M = null, el = null, cv = null, rot = null, bt = null, rd = null, cena = null, cam = null, raf = 0, ult = 0;
  let jog = {}, bola = null, sombraB = null, redes = [], foco = { x: 50, z: 32 }, chaveKit = "", qual = 1.5;
  const luzes = {};
  let sol = null, elenco = {}, vento = [];
  const campo = { x: 40, y: 4, z: 32, ax: 55, az: 32 };
  let corre = null, corteCam = false, anel = null, marcado = null, fala = null;   // corre: onde cada um esta (corre3d.js); fala: ordem do tecnico no ar
  let plano = "tv", vistoR = null, buf = [], Q = null, cheia = false, capa = {}, tLeg = 0;   // plano: camera no ar; buf: quadros do lance; Q: replay no ar
  const medida = { n: 0, t0: 0, fps: 0, soma: 0, q: 0, lentos: 0 };
  const cl = (v, a, b) => Math.max(a, Math.min(b, v)), lerp = (a, b, u) => a + (b - a) * u;
  G.ligado = () => localStorage.getItem("mb-visao3d") === "sim";
  const qualCam = () => localStorage.getItem("mb-cam3d") || "campo", noCampo = () => qualCam() === "campo";   // "Dentro do campo": atras da bola, olhando para o gol que o seu time ataca
  G.cortes = () => localStorage.getItem("mb-cam3d") !== "fixa" && !matchMedia("(prefers-reduced-motion: reduce)").matches;
  G.cheia = () => cheia;
  G.fps = () => medida.fps;
  G.custo = () => medida.q ? +(medida.soma / medida.q).toFixed(2) : 0;
  let carga = null;
  const biblioteca = () => carga || (carga = new Promise((ok, ruim) => {
    const s = document.createElement("script"); s.src = "lib/three-mb.js";
    s.onload = () => { T = window.THREE_MB; T ? ok() : ruim(new Error("sem biblioteca")); };
    s.onerror = () => { carga = null; s.remove(); ruim(new Error("nao carregou")); };
    document.head.appendChild(s);
  }));

  // ---------- montagem (chamada pelo desenharCampo, depois do lance2d) ----------
  const botao = (cls, titulo, f) => { const b = document.createElement("button"); b.className = "lance2d-bt " + cls; b.title = titulo; b.onclick = ev => { ev.stopPropagation(); f(); }; return b; };
  let btCam = null, btCheia = null, btPausa = null;
  G.montar = (Mx, onde) => {
    const outra = M !== Mx; M = Mx; el = onde;
    bt = botao("v3d-bt", "Trocar entre o campinho 2D e a transmissão em 3D", () => {
      const on = !G.ligado(); localStorage.setItem("mb-visao3d", on ? "sim" : "nao");
      const l2 = el.querySelector(".lance2d-bt:not(.v3d-bt):not(.v3d-extra)"); if (on && l2 && !MB.lance2d.ligado()) l2.click();   // sem os lances animados nao ha o que transmitir
      on ? ligar() : desligar(); rotulo();
    });
    btCam = botao("v3d-extra v3d-cam", "TV: a câmera corta para perto do gol nos chutes. Dentro do campo: você vê de trás da bola, perto dos jogadores. Fixa: sempre a câmera da lateral.", () => { const c = qualCam(); localStorage.setItem("mb-cam3d", c === "campo" ? "fixa" : c === "fixa" ? "tv" : "campo"); corteCam = true; fimReplay(); plano = "tv"; rotulo(); });
    btCheia = botao("v3d-extra v3d-cheia", "Tela cheia", () => telaCheia(!cheia));
    btPausa = botao("v3d-extra v3d-pausa", "Pausar ou continuar", () => { const b = document.getElementById("b-pausa"); if (b) b.click(); });
    el.append(bt, btCam, btCheia, btPausa); rotulo();
    if (outra) { chaveKit = ""; medida.lentos = 0; zerar(); }
    if (G.ligado()) ligar();
  };
  const zerar = () => { plano = "tv"; vistoR = null; buf = []; Q = null; };
  const rotulo = () => { if (!bt) return; bt.textContent = G.ligado() ? "Voltar ao 2D" : "Assistir na TV (3D)"; bt.classList.toggle("ativo", G.ligado()); btCam.textContent = "Câmera: " + ({ fixa: "fixa", campo: "dentro do campo" }[qualCam()] || "TV"); btCheia.textContent = cheia ? "Sair da tela cheia" : "Tela cheia"; };
  const falhou = e => {
    console.warn("visao 3D", e); localStorage.setItem("mb-visao3d", "nao"); desligar(); rotulo();
    MB.ui.aviso("Este aparelho não conseguiu abrir a visão 3D. A partida segue no campinho 2D.");
  };
  async function ligar() {
    const onde = el;
    try {
      if (!T) { bt.textContent = "Abrindo o estádio..."; await biblioteca(); await MB.atleta3d.abrir(T); rotulo(); }
      if (el !== onde || !el.isConnected || !G.ligado()) return;
      if (!rd) iniciarGL();
      el.appendChild(cv); el.appendChild(capa.raiz); el.classList.add("em-3d"); document.body.classList.add("em-tv");
      montarTimes();
      ult = 0; if (!raf) raf = requestAnimationFrame(quadro);
    } catch (e) { falhou(e); }
  }
  function desligar() {
    if (raf) cancelAnimationFrame(raf); raf = 0; if (MB.ordem3d) MB.ordem3d.fechar(); telaCheia(false); zerar();
    if (cv) cv.remove(); if (capa.raiz) capa.raiz.remove(); if (el) el.classList.remove("em-3d"); document.body.classList.remove("em-tv");
  }
  // ---------- tela cheia: o campo ocupa a tela inteira e o tecnico vai para o canto ----------
  let lugarTec = null;
  function telaCheia(on) {
    if (on === cheia) return; if (MB.ordem3d) MB.ordem3d.fechar(); cheia = on;
    document.body.classList.toggle("tv-cheia", on);
    const p = document.getElementById("vp-painel");
    if (on) {
      if (p) { lugarTec = { pai: p.parentNode, antes: p.nextSibling }; el.appendChild(p); }
      const d = document.documentElement;
      if (d.requestFullscreen && !document.fullscreenElement) d.requestFullscreen().then(() => { try { const o = screen.orientation; if (o && o.lock && innerWidth < 1000) o.lock("landscape").catch(() => { }); } catch (e) { } }).catch(() => { });
    } else {
      if (p && lugarTec && lugarTec.pai.isConnected) lugarTec.pai.insertBefore(p, lugarTec.antes && lugarTec.antes.parentNode === lugarTec.pai ? lugarTec.antes : null);
      lugarTec = null;
      if (document.fullscreenElement && document.exitFullscreen) document.exitFullscreen().catch(() => { });
    }
    rotulo();
  }
  G.telaCheia = telaCheia;
  let eraNativa = false;
  document.addEventListener("fullscreenchange", () => { const n = !!document.fullscreenElement; if (eraNativa && !n && cheia) telaCheia(false); eraNativa = n; });
  document.addEventListener("keydown", ev => { if (ev.key === "Escape" && cheia) telaCheia(false); });

  function iniciarGL() {
    cv = document.createElement("canvas"); cv.className = "v3d";
    const raiz = document.createElement("div"); raiz.className = "v3d-capa";
    raiz.innerHTML = `<div class="v3d-placar"><i class="c0"></i><b class="n0"></b><span class="g"></span><b class="n1"></b><i class="c1"></i><em></em></div><div class="v3d-rep">REPLAY</div><div class="v3d-rot"></div><div class="v3d-tarja"></div><div class="v3d-leg"></div><canvas class="v3d-fusao"></canvas><div class="v3d-vinheta"></div><div class="v3d-pular">Toque para pular</div>`;
    const a = c => raiz.querySelector(c); rot = a(".v3d-rot");
    capa = { raiz, c0: a(".c0"), c1: a(".c1"), n0: a(".n0"), n1: a(".n1"), g: a(".g"), min: a("em"), rep: a(".v3d-rep"), tarja: a(".v3d-tarja"), leg: a(".v3d-leg"), vin: a(".v3d-vinheta"), fus: a(".v3d-fusao"), pular: a(".v3d-pular") };
    cv.onclick = ev => { if (Q || plano === "torcida" || plano === "festa") return G.pular(); const k = quemEsta(ev); if (k) falarCom(k); };
    cv.title = "Toque num jogador para falar com ele";
    cv.onmousemove = ev => { const a = performance.now(); if (a - (cv._mm || 0) < 60) return; cv._mm = a; cv.style.cursor = !Q && quemEsta(ev) ? "pointer" : ""; };
    rd = new T.WebGLRenderer({ canvas: cv, antialias: true, powerPreference: "high-performance" });
    rd.shadowMap.enabled = true; rd.shadowMap.type = 1; rd.toneMapping = 4; rd.toneMappingExposure = 1.12;   // sombra macia e curva de cor de cinema
    cv.addEventListener("webglcontextlost", ev => { ev.preventDefault(); rd = null; cena = null; redes = []; grupoTimes = null; elenco = {}; vento = []; estadio = null; chaveKit = ""; falhou("contexto perdido"); });
    cena = new T.Scene(); cena.background = new T.Color("#070d18"); cena.fog = new T.Fog("#070d18", 170, 330);
    cam = new T.PerspectiveCamera(28, 1.5, 0.5, 420);
    luzes.ceu = new T.HemisphereLight("#cfdcff", "#3d6246", 1.75); cena.add(luzes.ceu);
    sol = new T.DirectionalLight("#fff1d8", 3.1); sol.castShadow = true; Object.assign(sol.shadow.camera, { left: -46, right: 46, top: 40, bottom: -40, near: 10, far: 220 }); const ms = innerWidth < 800 ? 1024 : 2048; sol.shadow.mapSize.set(ms, ms); sol.shadow.bias = -0.0006; sol.shadow.normalBias = 0.03; cena.add(sol, sol.target);
    const contra = new T.DirectionalLight("#b9d0ff", 1.9); contra.position.set(50, 45, -90); cena.add(contra); luzes.contra = contra;
    gramado(); gols();
    bola = new T.Mesh(new T.SphereGeometry(0.5, 16, 12), new T.MeshLambertMaterial({ map: tela(128, 64, (c, w, h) => { c.fillStyle = "#fff"; c.fillRect(0, 0, w, h); c.fillStyle = "#22262e"; for (const [x, y] of [[16, 32], [48, 14], [48, 52], [80, 32], [112, 14], [112, 52]]) { c.beginPath(); c.arc(x, y, 7, 0, 7); c.fill(); } }), emissive: "#444444" }));
    sombraB = mancha(0.55); cena.add(bola, sombraB);
    anel = new T.Mesh(new T.PlaneGeometry(3.4, 3.4), new T.MeshBasicMaterial({ map: tela(128, 128, c => { c.strokeStyle = "#ffd60a"; c.lineWidth = 9; c.beginPath(); c.arc(64, 64, 52, 0, 7); c.stroke(); }), transparent: true, depthWrite: false })); anel.rotation.x = -Math.PI / 2; anel.renderOrder = 2; anel.visible = false; cena.add(anel);
  }
  const tela = (w, h, f) => { const c = document.createElement("canvas"); c.width = w; c.height = h; f(c.getContext("2d"), w, h); const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; t.anisotropy = 8; return t; };
  const mancha = r => { const m = new T.Mesh(new T.CircleGeometry(r, 14), new T.MeshBasicMaterial({ color: 0, transparent: true, opacity: 0.32, depthWrite: false })); m.rotation.x = -Math.PI / 2; m.position.y = 0.04; return m; };
  // junta varias pecas num desenho so, com a cor em cada ponto: o boneco fica mais detalhado sem pesar
  function fundir(pecas) {
    const P = [], N = [], C = [];
    for (const [g0, cor] of pecas) {
      const g = g0.index ? g0.toNonIndexed() : g0, c = new T.Color(cor), p = g.attributes.position.array, n = g.attributes.normal.array;
      for (let i = 0; i < p.length; i++) { P.push(p[i]); N.push(n[i]); }
      for (let i = 0; i < p.length; i += 3) C.push(c.r, c.g, c.b);
      if (g !== g0) g.dispose(); g0.dispose();
    }
    const o = new T.BufferGeometry(), at = (nome, v) => o.setAttribute(nome, new T.Float32BufferAttribute(v, 3));
    at("position", P); at("normal", N); at("color", C); return o;
  }
  function gramado() {
    const folha = tela(512, 512, (c, w, h) => {
      c.fillStyle = "#4a7f38"; c.fillRect(0, 0, w, h);
      for (let i = 0; i < 30000; i++) { const x = Math.random() * w, y = Math.random() * h, t = Math.random(), l = 3 + Math.random() * 7, a = (Math.random() - .5) * 5; c.strokeStyle = t < .3 ? "rgba(40,84,28,.38)" : t < .75 ? "rgba(92,150,62,.42)" : t < .97 ? "rgba(128,180,84,.36)" : "rgba(176,186,118,.3)"; c.lineWidth = .7 + Math.random() * .9; for (const ox of [0, w, -w]) for (const oy of [0, h]) { if (x + ox < -9 || x + ox > w + 9 || y + oy - l > h) continue; c.beginPath(); c.moveTo(x + ox, y + oy); c.lineTo(x + ox + a, y + oy - l); c.stroke(); } }
    });
    folha.wrapS = folha.wrapT = T.RepeatWrapping; folha.repeat.set(116 / 5, 80 / 5); folha.anisotropy = 16;
    const E = innerWidth < 800 ? 17.6 : 26, tx = tela(Math.round(116 * E), Math.round(80 * E), (c, w, h) => {
      for (let i = 0; i < 24; i++) { c.fillStyle = i % 2 ? "rgba(14,50,14,.17)" : "rgba(206,236,140,.1)"; c.fillRect(i * w / 24, 0, w / 24 + 1, h); }
      const gasto = (x, y, rx, ry, n) => { for (let i = 0; i < n; i++) { c.fillStyle = i % 3 ? "rgba(132,120,66,.05)" : "rgba(70,56,30,.05)"; c.beginPath(); c.ellipse((8 + x + (Math.random() + Math.random() - 1) * rx) * E, (8 + y + (Math.random() + Math.random() - 1) * ry) * E, (.2 + Math.random() * .7) * E, (.1 + Math.random() * .4) * E, Math.random() * 3, 0, 7); c.fill(); } };
      gasto(2.5, 32, 4, 5, 420); gasto(97.5, 32, 4, 5, 420); gasto(50, 32, 5, 5, 160); gasto(50, 65, 40, 2, 260); gasto(50, -1, 40, 2, 200);
      c.setTransform(E, 0, 0, E, 8 * E, 8 * E); c.strokeStyle = "rgba(246,248,240,.9)"; c.lineWidth = 0.14;
      const r = (x, y, a, b) => c.strokeRect(x, y, a, b), arco = (x, y, a, b, q = 8) => { c.beginPath(); c.arc(x, y, q, a, b); c.stroke(); };
      r(0, 0, 100, 64); r(0, 15, 15, 34); r(85, 15, 15, 34); r(0, 25, 5, 14); r(95, 25, 5, 14);
      c.beginPath(); c.moveTo(50, 0); c.lineTo(50, 64); c.stroke(); arco(50, 32, 0, 7);
      const a = Math.acos(4.5 / 8); arco(10.5, 32, -a, a); arco(89.5, 32, Math.PI - a, Math.PI + a);
      arco(0, 0, 0, 1.57, 1); arco(100, 0, 1.57, 3.14, 1); arco(0, 64, -1.57, 0, 1); arco(100, 64, 3.14, 4.71, 1);
      c.fillStyle = "#f4f6ee"; for (const x of [10.5, 50, 89.5]) { c.beginPath(); c.arc(x, 32, 0.18, 0, 7); c.fill(); }
      c.globalCompositeOperation = "destination-out"; for (let i = 0; i < 9000; i++) { c.fillStyle = "rgba(0,0,0,.35)"; c.fillRect(Math.random() * 100, Math.random() * 64, .05, .12); }   // a cal falha entre as folhas
    });
    tx.anisotropy = 16;
    const deitar = (m, y) => { m.rotation.x = -Math.PI / 2; m.position.set(50, y, 32); m.receiveShadow = true; cena.add(m); };
    deitar(new T.Mesh(new T.PlaneGeometry(116, 80), new T.MeshLambertMaterial({ map: folha, color: "#dccfc6" })), 0);
    const riscos = new T.Mesh(new T.PlaneGeometry(116, 80), new T.MeshLambertMaterial({ map: tx, transparent: true, depthWrite: false })); riscos.renderOrder = 1; deitar(riscos, 0.012);
    deitar(new T.Mesh(new T.PlaneGeometry(400, 300), new T.MeshLambertMaterial({ color: "#4d6a45" })), -0.1);
    // bandeirinhas de escanteio
    const b = [];
    for (const x of [0, 100]) for (const z of [0, 64]) { const h = new T.CylinderGeometry(0.06, 0.06, 2.2, 5); h.translate(x, 1.1, z); b.push([h, "#f4f4f4"]); const f = new T.BoxGeometry(0.9, 0.6, 0.04); f.translate(x + (x ? -0.45 : 0.45), 1.9, z); b.push([f, "#ffd60a"]); }
    cena.add(new T.Mesh(fundir(b), new T.MeshLambertMaterial({ vertexColors: true })));
  }
  // trave maior que a do campo 2D (7 de largura), na medida dos jogadores daqui; abre() leva bola e jogadores para a trave nova,
  // senao a bola na trave bateria no ar. Longe do gol nada muda.
  const ALT_GOL = 3.6, MEIA = 4.4, Z0 = 32 - MEIA, Z1 = 32 + MEIA;
  const abre = (x, z) => { const perto = cl(1 - (Math.min(Math.abs(x), Math.abs(100 - x)) - 2) / 10, 0, 1), d = z - 32, a = Math.abs(d), m = a <= 3.5 ? a * (MEIA / 3.5 - 1) : (MEIA - 3.5) * cl(1 - (a - 3.5) / 8, 0, 1); return z + Math.sign(d) * m * perto; };
  function gols() {
    const mt = new T.MeshLambertMaterial({ color: "#ffffff", emissive: "#777777" }), H = ALT_GOL;
    for (const x of [0, 100]) {
      const s = x ? 1 : -1, g = new T.Group();
      for (const z of [Z0, Z1]) { const p = new T.Mesh(new T.CylinderGeometry(0.1, 0.1, H, 12), mt); p.position.set(x, H / 2, z); g.add(p); }
      const t = new T.Mesh(new T.CylinderGeometry(0.1, 0.1, MEIA * 2 + .2, 12), mt); t.rotation.x = Math.PI / 2; t.position.set(x, H, 32); g.add(t);
      const v = []; const L = (...p) => v.push(...p);
      for (let k = 0; k <= 32; k++) { const z = Z0 + k * MEIA / 16; L(s * 1.1, H, z, s * 3, 0, z, 0, H, z, s * 1.1, H, z); }
      for (let k = 0; k <= 18; k++) { const u = k / 18, px = s * (1.1 + 1.9 * u), y = H * (1 - u); L(px, y, Z0, px, y, Z1); for (const z of [Z0, Z1]) { L(0, y, z, px, y, z); L(px, 0, z, px, y, z); } }
      const ge = new T.BufferGeometry(); ge.setAttribute("position", new T.Float32BufferAttribute(v, 3));
      const rede = new T.LineSegments(ge, new T.LineBasicMaterial({ color: "#ffffff", transparent: true, opacity: 0.34 })); rede.position.x = x; g.add(rede); redes.push({ x, rede });
      cena.add(g);
    }
  }

  // ---------- estadio e torcida (refeitos quando muda a partida) ----------
  let grupoTimes = null, perto = null;
  const PELES = ["#f0c8a0", "#d9a273", "#a86f45", "#7a4a2b", "#e3b48a"], CABELOS = ["#17120f", "#2a1c12", "#4a3019", "#0d0d0d"];
  const coresDe = l => { const c = M.S.clubes[M.P.t[l].id]; return [c.cor1, c.cor2]; };
  const rgb = h => { const c = document.createElement("canvas").getContext("2d"); c.fillStyle = h; return [1, 3, 5].map(i => parseInt(c.fillStyle.slice(i, i + 2), 16)); };
  // pano que balanca (bandeiras) e arquibancada que pula: os pontos da malha se mexem a cada quadro
  function ventar(t) {
    for (const o of vento) {
      if (o.dono && !o.dono.visible) continue;
      const p = o.geo.attributes.position, a = p.array, z = o.base;
      if (o.tipo === "pano") for (let i = 0; i < a.length; i += 3) { const u = (z[i] + o.w / 2) / o.w; a[i + 2] = Math.sin(u * 5.5 - t * 5.2 + o.f) * .42 * u * o.e + Math.sin(u * 9 - t * 8 + o.f * 2) * .12 * u * o.e; a[i + 1] = z[i + 1] + Math.sin(u * 4 - t * 4.6 + o.f) * .22 * u * o.e; a[i] = z[i] - u * u * .3 * o.e * (1 + Math.sin(t * 2.3 + o.f)) * .5; }
      p.needsUpdate = true;
      if (o.mastro) o.mastro.rotation.z = o.inc + Math.sin(t * 1.9 + o.f) * .3;
    }
  }
  const mexer = (geo, o) => { vento.push(Object.assign({ geo, base: Float32Array.from(geo.attributes.position.array), f: Math.random() * 6, e: 1 }, o)); return geo; };
  function bandeira(p, nome, w, dono) {   // pano com as cores e o nome do clube
    const h = w * .66, tx = tela(256, 170, (c, W, H) => { const k = Math.random(); c.fillStyle = p[0]; c.fillRect(0, 0, W, H); c.fillStyle = p[1]; if (k < .4) { c.fillRect(0, H * .36, W, H * .28); } else if (k < .7) { c.beginPath(); c.moveTo(0, H); c.lineTo(W, 0); c.lineTo(W, H); c.fill(); } else for (let i = 0; i < 4; i++) c.fillRect(0, i * H / 4, W, H / 8);
      c.font = "900 40px system-ui, sans-serif"; c.textAlign = "center"; c.textBaseline = "middle"; c.lineWidth = 9; c.lineJoin = "round"; c.strokeStyle = p[0]; c.fillStyle = MB.textoSobre(p[0]); c.strokeText(nome, W / 2, H / 2, W - 24); c.fillText(nome, W / 2, H / 2, W - 24); });
    const g = new T.Group(), m = new T.Mesh(new T.PlaneGeometry(w, h, 9, 4), new T.MeshLambertMaterial({ map: tx, side: T.DoubleSide, emissive: "#2a2a2a" })); m.position.set(w / 2, 1.1 * w, 0); g.add(m);
    const h2 = new T.Mesh(new T.CylinderGeometry(.04, .05, 1.5 * w, 5), new T.MeshLambertMaterial({ color: "#c9c9c9" })); h2.position.y = .72 * w; g.add(h2);
    const inc = (Math.random() - .5) * .5; mexer(m.geometry, { tipo: "pano", w, mastro: h2.parent, inc, dono }); const fora = new T.Group(); fora.add(g); return fora;
  }
  const ehNoite = () => { const d = M.jogo && M.jogo.data ? MB.diaSemana(M.jogo.data) : 0; return d >= 1 && d <= 5; };   // fim de semana a tarde, meio de semana a noite
  let estadio = null, bolaV = null, bolaM = null;   // bolaV: a bola e quem toca nela (bola3d.js)
  function arquibancada() {
    if (estadio) { cena.remove(estadio.g); estadio.soltar(); estadio = null; } vento = []; fumaca = [];
    const noite = G._noite == null ? ehNoite() : G._noite, casa = M.S.clubes[M.P.t[0].id], vis = M.S.clubes[M.P.t[1].id];
    estadio = MB.estadio3d.criar(T, rd, { casa, vis, cores: [coresDe(0), coresDe(1)], neutro: !!M.jogo.neutro, noite, competicao: MB.COMP_NOMES[M.jogo.comp], esc: ESC, brilho: brilho(), nuvem: nuvem(), kits: M.kit.map(k => k.f),
      reservas: [0, 1].map(l => (M.P.t[l].reservas || []).map(id => M.S.jogadores[id]).filter(Boolean).map(j => ({ id: +j.id || 1, num: j.num }))), bandeira, sinalizador: (g, x, y, z, c) => sinalizador(g, x, [y, z], c) });
    perto = estadio.perto; cena.add(estadio.g);
    // luz do dia ou refletores
    const ceu = noite ? "#0a1426" : "#a9cbe8"; cena.background = new T.Color(ceu); cena.fog = new T.Fog(ceu, 150, 420);
    luzes.ceu.color.set(noite ? "#cfdcff" : "#dcebff"); luzes.ceu.groundColor.set(noite ? "#3d6246" : "#6f8f55"); luzes.ceu.intensity = noite ? 1.9 : 2.1; sol.color.set(noite ? "#eef3ff" : "#fff0d2"); sol.intensity = noite ? 2.7 : 3.6; luzes.contra.intensity = noite ? 1.5 : .5; rd.toneMappingExposure = noite ? 1.12 : 1.16;
  }
  // luz, fumaca de sinalizador e papel picado
  let fumaca = [], texB = null, texF = null, papel = null;
  const brilho = () => texB || (texB = tela(128, 128, c => { const g = c.createRadialGradient(64, 64, 0, 64, 64, 64); g.addColorStop(0, "rgba(255,255,255,.9)"); g.addColorStop(.2, "rgba(255,255,255,.32)"); g.addColorStop(1, "rgba(255,255,255,0)"); c.fillStyle = g; c.fillRect(0, 0, 128, 128); }));
  const nuvem = () => texF || (texF = tela(128, 128, c => { for (let i = 0; i < 26; i++) { const a = Math.random() * 7, q = Math.random() * 30, x = 64 + Math.cos(a) * q, y = 64 + Math.sin(a) * q, R = 14 + Math.random() * 20, g = c.createRadialGradient(x, y, 0, x, y, R); g.addColorStop(0, "rgba(255,255,255,.16)"); g.addColorStop(1, "rgba(255,255,255,0)"); c.fillStyle = g; c.fillRect(0, 0, 128, 128); } }));
  function sinalizador(g, x, [y, z], cr, ehPerto) {
    const cf = rgb(cr), cl = Math.max(...cf) < 60 || Math.min(...cf) > 200 ? "#d8dbe2" : cr, b = new T.Sprite(new T.SpriteMaterial({ map: brilho(), color: "#ff6a4a", transparent: true, depthWrite: false })); b.scale.set(3.2, 3.2, 1); b.position.set(x, y + 2.6, z + .8); g.add(b);
    const n = []; for (let i = 0; i < 6; i++) { const s = new T.Sprite(new T.SpriteMaterial({ map: nuvem(), color: cl, transparent: true, opacity: 0, depthWrite: false })); g.add(s); n.push(s); }
    fumaca.push({ x, y: y + 2.6, z: z + 1, b, n, f: Math.random() * 9, dono: ehPerto ? perto : null });
  }
  function fumacar(t) { for (const o of fumaca) { if (o.dono && !o.dono.visible) continue; o.b.material.opacity = .75 + Math.sin(t * 31 + o.f) * .25; o.n.forEach((s, i) => { const u = (t * .16 + o.f + i / 6) % 1, k = 2.4 + u * 9; s.scale.set(k, k, 1); s.position.set(o.x + Math.sin(o.f + i) * u * 2 + u * 3.5, o.y + u * 10, o.z + u); s.material.opacity = Math.min(1, u * 6) * (1 - u) * .62; }); } }
  function papelPicado(R, t) {
    const no = !!(plano === "torcida" || plano === "festa");
    if (!papel) { const n = 260, P = new Float32Array(n * 18), N = new Float32Array(n * 18).fill(.57), C = new Float32Array(n * 18), g = new T.BufferGeometry(); g.setAttribute("position", new T.Float32BufferAttribute(P, 3)); g.setAttribute("normal", new T.Float32BufferAttribute(N, 3)); g.setAttribute("color", new T.Float32BufferAttribute(C, 3)); papel = new T.Mesh(g, new T.MeshBasicMaterial({ vertexColors: true, side: T.DoubleSide })); papel.frustumCulled = false; papel._s = Array.from({ length: n }, () => [Math.random(), Math.random(), Math.random(), Math.random() * 9]); cena.add(papel); }
    papel.visible = no; if (!no) return;
    const g = papel.geometry, a = g.attributes.position.array, c = g.attributes.color.array;
    if (papel._r !== R) { papel._r = R; const q = [...coresDe(R.at), "#ffffff"].map(h => new T.Color(h)); for (let i = 0; i < c.length; i += 18) { const k = q[(i / 18) % 3]; for (let j = 0; j < 18; j += 3) { c[i + j] = k.r; c[i + j + 1] = k.g; c[i + j + 2] = k.b; } } g.attributes.color.needsUpdate = true; }
    const d = cam.position, v = new T.Vector3(0, 0, -1).applyQuaternion(cam.quaternion), px = d.x + v.x * 11, pz = d.z + v.z * 11;
    papel._s.forEach((s, i) => { const x = px + (s[0] - .5) * 22 + Math.sin(t * 1.4 + s[3]) * .5, y = 9 - ((s[1] * 9 + t * (1 + s[2])) % 9), z = pz + (s[2] - .5) * 18, r = t * 5 + s[3], w = Math.hypot(x - d.x, z - d.z) < (plano === "torcida" ? 8 : 4.5) ? 0 : .055, e = Math.cos(r) * w, f = Math.sin(r) * w, k = i * 18; a.set([x - e, y - f, z - w, x + e, y + f, z - w, x + e, y + f, z + w, x - e, y - f, z - w, x + e, y + f, z + w, x - e, y - f, z + w], k); });
    g.attributes.position.needsUpdate = true;
  }

  // ---------- jogadores ----------
  const ESC = 2.4 / 16.8;   // jogador com 2,4 unidades
  function montarTimes() {
    const ch = [0, 1].map(l => M.P.t[l].campo.map(x => x.id + (x.saiu ? "s" : "")).join()).join("|") + JSON.stringify(M.kit);
    if (ch === chaveKit) return;
    if (!chaveKit) { arquibancada(); foco = { x: 50, z: 32 }; }
    chaveKit = ch; if (grupoTimes) cena.remove(grupoTimes); const antes = elenco; elenco = {}; grupoTimes = new T.Group(); jog = {};
    for (const l of [0, 1]) {
      const cor = M.kit[l], k = MB.kitDe ? MB.kitDe(M.S.clubes[M.P.t[l].id]) : null, des = k && k.tipo !== "liso" && k.k1.toLowerCase() === String(cor.f).toLowerCase();
      M.P.t[l].campo.forEach((x, i) => {
        if (x.saiu) return;
        const j = M.S.jogadores[x.id], gk = x.pos === "GOL", id = +x.id || i, nome = j ? MB.apelido(j.n) : "", cg = l ? "#e8862a" : "#d8d43c", chv = [l, x.id, j && j.num, JSON.stringify(cor), gk].join();
        const m = elenco[chv] = antes[chv] || MB.atleta3d.criar({ id, num: j && j.num ? String(j.num) : "", nome: nome.split(" ").pop(), camisa: gk ? { f: cg, b: "#111111" } : des ? { f: cor.f, b: cor.b, tipo: k.tipo, k2: k.k2, k3: k.k3 } : { f: cor.f, b: cor.b }, calcao: gk ? "#15181d" : cor.b, meiao: gk ? cg : cor.f,
          chuteira: ["#151515", "#f1f1f1", "#d8402c", "#2bb8dd", "#e8cf1a"][(id >> 2) % 5], pele: ["#d9a581", "#c48c62", "#9a6845", "#6a4229", "#4d2f1e", "#b87f58"][id % 6], cabelo: CABELOS[id % 4], barba: id % 5 < 2 });
        const g = new T.Group(); m.rotation.y = Math.PI / 2; m.scale.setScalar(ESC); g.add(m);
        const so = mancha(.55); grupoTimes.add(so); grupoTimes.add(g);
        jog[l + "-" + i] = { g, m, so, l, id, nome, gk, s: { x: null, z: 0, y: 0, ang: l ? Math.PI : 0, dei: 0, fase: (id % 10) / 10, amp: 0, fes: 0, chu: 0, cab: 0, dom: 0, pas: 0 } };
        const q = jog[l + "-" + i]; if (gk) q.mao = () => { const a = MB.atleta3d.ponto(m, "maoL", [0, 0, .6]), b = MB.atleta3d.ponto(m, "maoR", [0, 0, .6]), v = new T.Vector3((a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2 + .6); m.updateWorldMatrix(true, false); return v.applyMatrix4(m.matrixWorld); };
      });
    }
    for (const k in antes) if (!elenco[k]) MB.atleta3d.soltar(antes[k]);
    cena.add(grupoTimes);
  }
  // ---------- tocar num jogador: para o jogo e abre as ordens dele (ordem3d.js) ----------
  function quemEsta(ev) {
    if (!cam || !cv._w || !T) return null; const px = ev.offsetX, py = ev.offsetY, p = new T.Vector3(); let m = null, md = 1e9; cam.updateMatrixWorld();
    for (const k in jog) {
      const g = jog[k].g; if (!g.visible) continue; const em = h => { p.set(g.position.x, g.position.y + h, g.position.z).project(cam); return [(p.x + 1) / 2 * cv._w, (1 - p.y) / 2 * cv._h, p.z]; };
      const a = em(2.4), b = em(0); if (a[2] > 1) continue; const alt = Math.abs(b[1] - a[1]), dy = py < a[1] ? a[1] - py : py > b[1] ? py - b[1] : 0, d = Math.hypot(px - (a[0] + b[0]) / 2, dy);
      if (d < Math.max(cv._w < 520 ? 17 : 13, alt * .42) && d < md) { md = d; m = k; }
    }
    return m;
  }
  function falarCom(k) { if (!MB.ordem3d) return; const [l, i] = k.split("-"); MB.ordem3d.abrir(M, +l, +i, cheia ? el : document.body, q => { marcado = q; }); }
  G.quemEsta = quemEsta;
  // toda ordem dada (aqui, no painel Tatica, na postura ou num grito) faz o tecnico gesticular; se a bola esta rolando sem lance, a camera mostra
  function ouvir() {
    const l = M.lado, tm = M.P.t[l]; if (!tm || tm.cmds._ouve) return; const c = tm.cmds;
    Object.defineProperty(c, "_ouve", { value: true }); Object.defineProperty(c, "push", { value: function (...a) { for (const x of a) { const o = MB.ordem3d.doComando(M, l, x); if (o) fala = { l, txt: o.txt, g: o.g, dur: 2.8, espera: 8, seg: null }; } return Array.prototype.push.apply(this, a); } });
  }
  function falar(R, dt) {
    if (!fala || !dt || !estadio) return;
    if (fala.seg == null) { if (R && G.cortes() && (fala.espera -= dt) > 0) return; fala.seg = 0; estadio.gesticular(fala.l, fala.g, fala.dur); }
    else if ((fala.seg += dt) >= fala.dur) { fala = null; corteCam = true; }
  }
  // ---------- impedimento: o bandeirinha daquele lado do campo levanta a bandeira, o juiz apita e a TV mostra ----------
  let bd = null;
  function bandeirar(R, dt) {
    if (bd && (R && R !== bd.R || (bd.u += dt) > 2.5)) { if (bd.corta) corteCam = true; bd = null; }
    if (bd && !bd.apito && bd.u > .45) { bd.apito = true; if (bd.corta && !document.hidden) MB.audio.apito(1); }
    if (!R || R._ban || !estadio) return;
    const imp = R.e.tipo === "impedimento", anul = R.e.tipo === "var" && /impedi(do|mento)/i.test((R.e.txt || "") + " " + (R.e.varTit || "")); if (!imp && !anul) return;
    if (R.t < R.chega + (anul ? .5 / R.k : 0)) return;
    R._ban = true; const i = R.gx ? 1 : 2; estadio.bandeira(i, aoVivoZ()); bd = { R, i, u: 0, corta: imp };
  }
  const aoVivoZ = () => bolaV ? bolaV.y : 32;
  const naBandeira = () => !!(bd && bd.corta && bd.u > .12 && bd.u < 2.4 && !Q && G.cortes() && M.vel !== "rapido");
  const noBanco = R => !!(fala && fala.seg != null && !R && !Q && G.cortes());
  // corte de imagem em fusao (jogada): o quadro anterior some por cima do novo
  function fundirImagem() {
    corteCam = true; if (!rd || !cam || Q) return; const f = capa.fus; rd.render(cena, cam); f.width = cv.width; f.height = cv.height; f.getContext("2d").drawImage(cv, 0, 0); f.classList.remove("some"); void f.offsetWidth; f.classList.add("some");
  }
  // aplica uma postura (ao vivo ou do replay). s: lugar, altura, direcao, deitado (goleiro), corrida, passada, bracos para cima, chute
  function vestir(q, s) {
    q.g.position.set(s.x, s.y, s.z); q.g.rotation.set(s.dei, s.ang, 0); q.so.position.set(s.x, 0.02, s.z); q.so.material.opacity = .3 / (1 + s.y * 2);
    MB.atleta3d.pose(q.m, { amp: s.amp, fase: s.fase, fes: s.fes, chu: s.chu, cab: s.cab, dom: s.dom, pas: s.pas, mov: s.mov, pit: s.pit, rol: s.rol, dei: s.dei, id: q.id, vida: ult / 1000 });
  }
  // nome em cima de quem participa do lance
  const etiqueta = n => { const tx = tela(256, 56, (c, w, h) => { c.font = "700 34px system-ui, sans-serif"; const lw = Math.min(w, c.measureText(n).width + 26); c.fillStyle = "rgba(8,12,18,.8)"; c.beginPath(); c.roundRect ? c.roundRect((w - lw) / 2, 2, lw, h - 4, 12) : c.rect((w - lw) / 2, 2, lw, h - 4); c.fill(); c.fillStyle = "#fff"; c.textAlign = "center"; c.textBaseline = "middle"; c.fillText(n, w / 2, h / 2 + 2, w - 12); });
    const s = new T.Sprite(new T.SpriteMaterial({ map: tx, depthTest: false, transparent: true })); s.scale.set(4.6, 1.01, 1); s.position.y = 3.35; return s; };

  // ---------- diretor de imagem ----------
  // cada lance passa por aqui a cada quadro: que camera esta no ar. Tudo sai do relogio do lance (R.t): por link, os dois veem a mesma ordem.
  const CHUTE = ["gol", "defesa", "trave", "fora", "bloqueio", "var"];
  function dirigir(R) {
    if (R !== vistoR) {   // comecou (ou acabou) um lance
      const ant = vistoR; vistoR = R;
      if (R) {
        fimReplay(true); buf = []; plano = "tv"; R._gol = R.e.tipo === "gol";
        const s = CHUTE.includes(R.e.tipo) && R.bola.find(b => b.t1 === R.fimChute); R._tc = s ? s.t0 : null; R._de = s ? s.de : null;
      } else if (ant && ant._gol && !ant._pulou && G.cortes() && !M.pulando && buf.length > 20) iniciarReplay(ant);
      else plano = "tv";
    }
    if (!R || !G.cortes() || R._tc == null || (R.e.imp || 0) < 2 || (M.vel === "rapido" && !R._gol) || R._pulou) { if (!Q) plano = naBandeira() ? "bandeira" : noBanco(R) ? "banco" : "tv"; return; }
    const d = (R.t - R.chega) * R.k, parada = R.e.origem === "falta" || R.e.origem === "penalti";   // d: segundos depois da bola chegar
    if (R.t < R._tc - (R.e.origem === "falta" ? 0.2 : parada ? 0.45 : 0.3)) plano = "tv";
    else if (R._gol && d > 1) plano = M.vel !== "rapido" && d < 2.1 ? "torcida" : "festa";
    else if (!R._gol && d > 0.8) plano = M.vel !== "rapido" && d < 2.3 && !parada ? "banco" : "tv";   // a reacao de quem perdeu a chance
    else plano = noCampo() ? "tv" : parada || R.e.longe ? "costas" : "gol";   // dentro do campo: a jogada inteira sem trocar de camera
  }
  function iniciarReplay(R) {
    const ini = Math.max(buf[0].t, R._tc - 0.75), fim = Math.min(buf[buf.length - 1].t, R.chega + 0.45);
    if (fim - ini < 0.3) { plano = "tv"; return; }
    Q = { R, buf, t: ini, ini, fim, vel: Math.max(0.42 / R.k, (fim - ini) / (M.vel === "rapido" ? 2.4 : 4.5)), i: 0 }; buf = []; plano = "replay"; vinheta(R.at);
  }
  function fimReplay(seco) { if (!Q) return; const l = Q.R.at; Q = null; plano = "tv"; foco.x = 50; if (!seco) vinheta(l); }
  function vinheta(l) { const c = M.S.clubes[M.P.t[l].id], v = capa.vin; v.style.setProperty("--c1", c.cor1); v.style.setProperty("--c2", c.cor2); v.innerHTML = MB.ui.escudo(c, 72); v.classList.remove("passa"); void v.offsetWidth; v.classList.add("passa"); }
  G.pular = () => { if (vistoR) vistoR._pulou = true; fimReplay(); plano = "tv"; };
  // o relogio do jogo espera a comemoracao e o replay (por link nao: um aparelho nao pode atrasar o outro)
  G.segura = () => !!(G.ligado() && G.cortes() && M && !M.P.sala && !M.pulando && !document.hidden && cv && cv.isConnected && performance.now() - ult < 1000 && (Q || (vistoR && vistoR._gol && !vistoR._pulou)));

  function camera(B, R, dt) {
    const RR = Q ? Q.R : R, gx = RR ? RR.gx : 100, dir = gx ? 1 : -1, X = d => gx - dir * d;
    let fov = 23; const tt = performance.now() / 1000, mao = plano === "tv" ? 0 : 1, qt = Q ? (Q.t - Q.ini) / Math.max(.1, Q.fim - Q.ini) : 0;
    if (plano === "bandeira" && estadio && bd) { const a = estadio.assistente(bd.i), s = bd.i === 1 ? 1 : -1; cam.position.set(a.x + 2.6, 2.1, a.z + s * 7.6); cam.lookAt(a.x - .2, 2.25, a.z); fov = 34; }
    else if (plano === "banco" && estadio && !RR) { const a = estadio.tecnico(fala.l), s = fala.l ? -1 : 1; cam.position.set(a.x + s * 4.2, 2, 5.2); cam.lookAt(a.x + s * .4, 1.7, -4); fov = 30; }
    else if (noCampo() && !Q && (plano === "tv" || !RR)) {   // dentro do campo: na altura dos olhos, acompanha com atraso e nunca vira de lado
      const s = M.lado === 1 ? -1 : 1, e = cam.aspect < 1, longe = e ? 15 : 12.5, bx = cl(B.x, 0, 100), px = cl(bx - s * longe, -5, 105), raso = cl((17 - (s > 0 ? bx : 100 - bx)) / 11, 0, 1), u = corteCam ? 1 : Math.min(1, dt * 3.2), w = corteCam ? 1 : Math.min(1, dt * 4.5);
      campo.x += (px - campo.x) * u; campo.z += (32 + (B.y - 32) * .9 - campo.z) * u; campo.y += ((e ? 5 : 4) + raso * 6.5 - campo.y) * u; campo.ax += (bx + s * 5 - campo.ax) * w; campo.az += (B.y + (32 - B.y) * .12 - campo.az) * w; corteCam = false; foco.x = 50 + cl(bx - 50, -40, 40) * .9;
      cam.position.set(campo.x, campo.y, campo.z); cam.lookAt(campo.ax, .9, campo.az); fov = e ? 52 : 46;
    }
    else if (plano === "tv" || !RR) {   // camera principal: no alto da lateral, gira com a bola; o enquadramento nunca aproxima
      const u = corteCam ? 1 : Math.min(1, dt * 2.4), alvo = 50 + cl(B.x - 50, -40, 40) * 0.9;
      foco.x += (alvo - foco.x) * u; foco.z += (28 + (B.y - 32) * 0.42 - foco.z) * u; corteCam = false;
      cam.position.set(50 + (foco.x - 50) * 0.72, 26, 98); cam.lookAt(foco.x, 0, foco.z);
    } else if (plano === "gol") { cam.position.set(X(-7.2), 2.7, 32 + (RR._de[1] > 32 ? -4.4 : 4.4)); cam.lookAt(X(9), 1.7, lerp(32, RR._de[1], 0.5)); fov = 47; }
    else if (plano === "costas") { const dx = RR._de[0] - gx, dz = RR._de[1] - 32, n = Math.hypot(dx, dz) || 1; cam.position.set(RR._de[0] + dx / n * 8.5, 2.5, RR._de[1] + dz / n * 8.5 + (dz >= 0 ? 2 : -2)); cam.lookAt(gx, 1.5, 32); fov = 36; }
    else if (plano === "festa") { const c = RR._pc || { x: X(5), z: RR.fim && RR.fim[1] > 32 ? 52 : 12 }, f = c.z > 32 ? -1 : 1; cam.position.set(c.x - dir * 4.5, 1.5, c.z + f * 7.5); cam.lookAt(c.x, 1.95, c.z); fov = 35; }
    else if (plano === "torcida") { if (RR.at) { cam.position.set(88 + Math.sin(tt * .5), 5.5, 16); cam.lookAt(117, 8.5, -11); } else { cam.position.set(20 + Math.sin(tt * .5), 5.5, 14); cam.lookAt(14, 8.5, -22); } fov = 30; }
    else if (plano === "banco" && estadio) { const a = estadio.tecnico(RR.at), s = RR.at ? -1 : 1; cam.position.set(a.x + s * 5.2, 1.9, 5.6); cam.lookAt(a.x + s * .5, 1.75, -5); fov = 31; }
    else if (plano === "replay") { const f = RR._de[1] > 32 ? -1 : 1; cam.position.set(X(17 - qt * 3), 1.9, 32 + f * 17); cam.lookAt(X(6.5 - qt * 2), 1.5, 32 + f * 1.5); fov = 31; }
    if (G._olho) fov = G._olho(cam, B) || 30;   // testes
    if (mao && !G._olho) { cam.rotation.x += Math.sin(tt * 1.7) * .004 + Math.sin(tt * 4.3) * .0016; cam.rotation.y += Math.sin(tt * 1.3 + 2) * .005; }   // camera na mao, na beira do campo
    if (cam.aspect < 1) fov = 2 * Math.atan(Math.tan(fov * Math.PI / 360) * (plano === "tv" ? (noCampo() ? 1.3 : 1.7) : 1.45)) * 180 / Math.PI;   // tela em pe: abre o quadro para caber o lance
    if (cam.fov !== fov) { cam.fov = fov; cam.updateProjectionMatrix(); }
    const nc = plano === "tv" && noCampo(); perto.visible = plano !== "tv" || nc; 
    const autor = RR ? RR.at + "-" + M.P.t[RR.at].campo.findIndex(x => x.id === RR.e.jog) : "";
    for (const k in jog) { const g = jog[k].g; jog[k].so.visible = g.visible = plano === "tv" && !nc || Math.hypot(g.position.x - cam.position.x, g.position.z - cam.position.z) > (plano === "replay" && k !== autor ? 9.5 : nc ? 5 : 3.2); }   // ninguem tapa a lente
    const lx = plano === "tv" ? foco.x : RR ? RR.gx - dir * 14 : 50; sol.position.set(lx - 34, 78, 92); sol.target.position.set(lx, 0, 32);
    if (!(M.pausaUsuario || M.congelado)) { ventar(tt); fumacar(tt); }
    if (estadio) { const li = [0, 1].map(l => { const gx2 = l ? 0 : 100, ds = Object.values(jog).filter(q => q.l === 1 - l && q.s.x != null).map(q => Math.abs(gx2 - q.s.x)).sort((a, b) => a - b), d = ds[1] == null ? 20 : ds[1]; return l ? d : 100 - d; }); estadio.quadro(M.pausaUsuario || M.congelado ? 0 : dt, tt, RR && RR._gol && (Q ? Q.t > RR.chega : RR.t > RR.chega) ? RR.at : null, B, li); } papelPicado(RR, tt);
  }

  // ---------- quadro a quadro ----------
  const volta = (de, para) => Math.atan2(Math.sin(para - de), Math.cos(para - de));
  function verReplay(dt, pausa) {   // os quadros guardados, em camera lenta
    if (!pausa) Q.t += dt * Q.vel;
    while (Q.i < Q.buf.length - 2 && Q.buf[Q.i + 1].t <= Q.t) Q.i++;
    const a = Q.buf[Q.i], b = Q.buf[Q.i + 1] || a, u = cl((Q.t - a.t) / Math.max(1e-4, b.t - a.t), 0, 1);
    for (const k in jog) {
      const p = a.j[k], n = b.j[k]; if (!p || !n) continue;
      const s = {}; for (const c in p) s[c] = c === "mov" ? (u < .5 ? p.mov : n.mov) : c === "ang" ? p.ang + volta(p.ang, n.ang) * u : lerp(p[c], n[c], u);
      for (const c of ["chu", "cab", "dom"]) if (!p[c] || !n[c]) s[c] = 0;
      vestir(jog[k], s);
    }
    return { x: lerp(a.b.x, b.b.x, u), y: lerp(a.b.y, b.b.y, u), h: lerp(a.b.h, b.b.h, u) };
  }
  function tamanho() {
    let w, h, x0 = 0, y0 = 0;
    if (cheia) { w = el.clientWidth; h = el.clientHeight; }
    else { const r = el.querySelector("svg.campo2d").getBoundingClientRect(), pr = el.getBoundingClientRect(); w = Math.round(r.width); h = Math.round(r.height); x0 = r.left - pr.left; y0 = r.top - pr.top; }
    if (!w || !h) return false;
    if (cv._w !== w || cv._h !== h || cv._q !== qual || cv._x !== x0 || cv._y !== y0) {
      cv._w = w; cv._h = h; cv._q = qual; cv._x = x0; cv._y = y0;
      rd.setPixelRatio(Math.min(qual, devicePixelRatio || 1)); rd.setSize(w, h, false);
      cv.style.cssText = capa.raiz.style.cssText = `left:${x0}px;top:${y0}px;width:${w}px;height:${h}px`;
      capa.raiz.classList.toggle("pequena", w < 520);
      cam.aspect = w / h; cam.updateProjectionMatrix();
    }
    return true;
  }
  function abracar(R, ag) {
    const c = R._pc, dir = R.gx ? 1 : -1, f = c.z > 32 ? -1 : 1, d = (R.t - R.chega) * R.k - (M.vel === "rapido" ? 1 : 2.1), dono = R.at + "-" + M.P.t[R.at].campo.findIndex(x => x.id === R.e.jog), cx = -dir * 4.5, cz = f * 7.5, n = Math.hypot(cx, cz), fx = cx / n, fz = cz / n;
    if (!R._roda) R._roda = Object.keys(jog).filter(k => k !== dono && jog[k].l === R.at && !jog[k].gk).sort((a, b) => Math.hypot(jog[a].s.x - c.x, jog[a].s.z - c.z) - Math.hypot(jog[b].s.x - c.x, jog[b].s.z - c.z)).slice(0, 4);
    const por = (k, lado, tras, u, amp, giro) => { const q = jog[k], x = c.x - fz * lado - fx * tras, z = c.z + fx * lado - fz * tras, t = ag / 1000 + q.id, olha = Math.atan2(-fz, fx) + giro; vestir(q, { x, z, y: amp > .2 ? 0 : Math.max(0, Math.sin(t * 5.2)) * .22, ang: olha, dei: 0, fase: (ag / 620 + q.id * .37) % 1, amp, fes: amp > .2 ? .25 : .62 + .36 * Math.sin(t * 2.6), chu: 0 }); };
    if (jog[dono]) por(dono, 0, 0, 1, 0, 0);
    // [lado, atras] de cada um; cada um chega um pouco depois do outro
    [[1.25, .5], [-1.3, .45], [2.5, 1.5], [-2.45, 1.6]].forEach(([l, a], i) => { const k = R._roda[i]; if (!k || !jog[k]) return; const u = cl((d - i * .1) / .6, 0, 1), v = 1 - (1 - u) * (1 - u), s = Math.sign(l); por(k, l + s * (1 - v) * 5, a + (1 - v) * 3, v, u < .93 ? .8 : 0, u < .93 ? -s * 1.1 : -s * .5); });
  }
  function quadro(ag) {
    raf = 0;
    const vivo = MB.partida._estado();
    if (!G.ligado() || !rd || !cv.isConnected || vivo !== M || !M.vis) { if (vivo !== M) { desligar(); M = null; } else if (cv && cv.isConnected && rd) raf = requestAnimationFrame(quadro); else if (cheia) telaCheia(false); return; }
    raf = requestAnimationFrame(quadro);
    if (M.parado === "fim" && cheia) telaCheia(false);
    const dt = Math.min(0.05, (ag - (ult || ag)) / 1000), bruto = ag - ult; ult = ag;
    medir(ag, bruto);
    const t0 = performance.now(); if (!tamanho()) return;
    const pausa = !!(M.pausaUsuario || M.congelado), L = MB.lance2d && MB.lance2d.posicoes(), R = L ? MB.lance2d._estado() : null;
    if (MB.ordem3d) ouvir(); falar(R, pausa ? 0 : dt);
    bandeirar(R, pausa ? 0 : dt); dirigir(R);
    if (!bolaV || bolaM !== M) { bolaM = M; corre = MB.corre3d(abre); fala = bd = null; for (const k in jog) jog[k].mv = null; bolaV = MB.bola3d(ESC, abre, (l, seLivre) => { if (seLivre && Q) return false; corteCam = true; vinheta(l); return true; }, corre, fundirImagem); MB.audio.prepararToques && MB.audio.prepararToques(); bolaV.som = t => { if (!Q && !document.hidden && MB.audio.toqueBola) MB.audio.toqueBola(t, plano !== "tv" || noCampo()); }; bolaV.x = (M.visB || { x: 50 }).x; bolaV.y = (M.visB || { y: 32 }).y; }
    const aoVivo = bolaV, dv = pausa ? 0 : dt;
    if (dv) bolaV.abrir(jog, M, R);
    if (bolaV.salta) { bolaV.salta = false; corteCam = true; corre.saltar(jog, M, aoVivo); }
    corre.mover(jog, M, R, dv, ag / 1000, aoVivo);
    if (dv) bolaV.antes(jog, M, R, dv);
    let B = aoVivo, tRede = R && R.redeEm != null ? R.t - R.redeEm : -1, gxRede = R ? R.gx : -1;
    for (const k in jog) {
      const q = jog[k], s = q.s, p = { x: q.base.x + (q.off ? q.off.x : 0), y: q.base.z + (q.off ? q.off.z : 0) };
      if (q.gk && Math.min(Math.abs(p.x), Math.abs(100 - p.x)) < 4) p.y = cl(p.y, Z0 + 2.4, Z1 - 2.4);   // deitado ele ocupa quase 3: nao atravessa a trave
      if (s.x == null) { s.x = p.x; s.z = p.y; }
      const dx = p.x - s.x, dz = p.y - s.z, v = dt ? Math.hypot(dx, dz) / dt : 0; s.x = p.x; s.z = p.y;
      const gk = q.gk, festa = !!(R && R._gol && R.t > R.chega && q.l === R.at && !gk), salto = gk && R && R.fimChute && R.t > R.fimChute - 0.35 && R.t < R.fimChute + 0.55 && q.l !== R.at && R.e.tipo !== "bloqueio";
      if (!pausa && dt) {
        // correndo, olha para onde vai; parado, olha para a bola; goleiro sempre de frente para a bola
        const frente = q.l ? Math.PI : 0, od = q.d && q.d.ang, alvo = salto ? frente : od != null ? od : v > 2.5 && !gk ? Math.atan2(-dz, dx) : Math.atan2(-(aoVivo.y - p.y), aoVivo.x - p.x), g = Math.min(1, dt * 8), meu = bolaV.estado().modo === "dono" && bolaV.estado().k === k;
        if (!(meu && od == null && v <= 2.5)) s.ang += volta(s.ang, alvo) * Math.min(1, dt * (od != null ? q.d.giro : meu ? 5 : 8));   // parado com a bola no pe: nao gira atras dela
        s.amp += (Math.min(1, v / 9) - s.amp) * g; q.vel = (q.vel || 0) + (Math.min(v, 14) - (q.vel || 0)) * g; s.fase += dt * Math.min(2.9, q.vel / (ESC * lerp(MB.atleta3d.passo(false), MB.atleta3d.passo(true), cl((s.amp - .1) / .4, 0, 1))));
        {   // peso: o corpo inclina para onde arranca, freia ou faz a curva
          const vx = dt ? dx / dt : 0, vz = dt ? dz / dt : 0; if (Math.hypot(vx, vz) < 20) { q.avx = (q.avx || 0) + (vx - (q.avx || 0)) * Math.min(1, dt * 14); q.avz = (q.avz || 0) + (vz - (q.avz || 0)) * Math.min(1, dt * 14); q.lvx = (q.lvx || 0) + (q.avx - (q.lvx || 0)) * Math.min(1, dt * 4); q.lvz = (q.lvz || 0) + (q.avz - (q.lvz || 0)) * Math.min(1, dt * 4); }
          const ax = (q.avx || 0) - (q.lvx || 0), az = (q.avz || 0) - (q.lvz || 0), c = Math.cos(s.ang), n = Math.sin(s.ang); s.pit = cl((ax * c - az * n) * .055, -.24, .3); s.rol = cl((ax * n + az * c) * .06, -.28, .28);
        }
        if (!salto) q.lado = 0; else if (!q.lado) q.lado = q.ladoBola || Math.sign(dz);
        s.dei += ((q.lado || 0) * 1.2 - s.dei) * Math.min(1, dt * (salto ? 12 : 5));
        s.fes += ((festa || Math.abs(s.dei) > 0.3 ? 1 : 0) - s.fes) * Math.min(1, dt * 7);
        s.y = festa ? Math.abs(Math.sin(ag / 190 + q.id)) * 0.35 * s.fes * (1 - s.amp) : Math.abs(s.dei) * 0.45; if (s.cab) s.y = Math.max(0, 1 - Math.pow((s.cab - .5) / .42, 2)) * MB.atleta3d.SALTO;
      }
      if (!Q) vestir(q, s);
      const tag = !Q && plano === "tv" && !!(R && R.tags && R.tags[k]);
      if (tag && !q.et && q.nome) { q.et = etiqueta(q.nome); q.g.add(q.et); } else if (!tag && q.et) { q.g.remove(q.et); q.et.material.map.dispose(); q.et.material.dispose(); q.et = null; }
    }
    if (dv) bolaV.depois(jog, M, R, dv);
    if (R && R._gol && R.t > R.chega) { const k = R.at + "-" + M.P.t[R.at].campo.findIndex(x => x.id === R.e.jog), q = jog[k]; if (q) R._pc = { x: q.s.x, z: q.s.z }; }
    if (R && R._gol && R._pc && plano === "festa" && !Q) abracar(R, ag);
    if (R && R._gol && !pausa && R.t <= R.chega + 0.6) { const j = {}; for (const k in jog) j[k] = Object.assign({}, jog[k].s); buf.push({ t: R.t, j, b: { x: bolaV.x, y: bolaV.y, h: bolaV.h } }); }
    if (Q) { const q = Q; B = verReplay(dt, pausa); tRede = q.t - q.R.redeEm; gxRede = q.R.gx; if (q.t >= q.fim) { fimReplay(); B = aoVivo; } }
    B = { x: B.x, y: B.y, h: B.h };
    // bola: tamanho de verdade nas cameras de perto (22 cm para um jogador de 1,80 m); de longe um pouco maior, para dar para seguir
    const eb = plano === "tv" && !noCampo() ? (cv._w < 520 ? 0.4 : 0.32) : 0.29, alt = B.h || 0; bola.scale.setScalar(eb); sombraB.scale.setScalar(eb);
    if (!pausa) { bola.rotation.z -= (B.x - bola.position.x) * 1.4; bola.rotation.x += (B.y - bola.position.z) * 1.4; }
    bola.position.set(B.x, 0.5 * eb + alt, B.y); sombraB.position.set(B.x, 0.06, B.y); sombraB.material.opacity = 0.42 / (1 + alt * 0.25);
    for (const o of redes) { const tt = o.x === gxRede ? tRede : -1; o.rede.scale.x = tt > 0 ? 1 + Math.sin(tt * 16) * Math.exp(-tt * 2.4) * 0.4 : 1; }
    camera(B, R, dt);
    { const q = marcado && jog[marcado]; anel.visible = !!q; if (q) { anel.position.set(q.s.x, .07, q.s.z); const e = 1 + Math.sin(ag / 160) * .07; anel.scale.set(e, e, 1); } }
    letreiro(R, ag); rd.render(cena, cam);
    medida.soma += performance.now() - t0; medida.q++;
  }
  const por = (n, s) => { if (n.textContent !== s) n.textContent = s; };
  function letreiro(R, ag) {
    const saiu = R && R.t >= R.chega, tt = R && !Q && plano !== "torcida" && plano !== "festa" ? (saiu ? R.res : R.abre) || "" : "";
    if (rot.textContent !== tt) { rot.textContent = tt; rot.className = "v3d-rot" + (tt ? " mostra" : "") + (saiu && R.e.tipo === "gol" ? " gol" : ""); }
    capa.rep.classList.toggle("mostra", !!Q); capa.pular.classList.toggle("mostra", !!Q || plano === "torcida" || plano === "festa");
    const RR = Q ? Q.R : plano === "festa" ? R : null, j = RR && M.S.jogadores[RR.e.jog];
    // abertura: quem apita, em duas telas de quatro segundos
    const A = M.arb, ab = !j && plano === "tv" && A ? (M._t3 = M._t3 || ag, Math.floor((ag - M._t3) / 4000)) : 9, telas = A ? [[["Apito", A.arbitro], ["Assistentes", A.a1 + " e " + A.a2]], [["Quarto árbitro", A.quarto], ...(A.var ? [["VAR", A.var + " · AVAR " + A.avar]] : [])]] : [];
    if (!j && !noBanco(R) && telas[ab] && capa.tarja._r !== telas[ab][0][1]) { capa.tarja._r = telas[ab][0][1]; capa.tarja.style.setProperty("--c1", "#ffd60a"); capa.tarja.innerHTML = telas[ab].map(([t, n]) => `<small>${t}</small><b>${MB.esc(n)}</b>`).join(""); }
    capa.tarja.classList.toggle("mostra", !!j || !!telas[ab] || noBanco(R)); capa.tarja.classList.toggle("arb", !j && !noBanco(R));
    if (noBanco(R) && capa.tarja._r !== fala) { capa.tarja._r = fala; const c = M.S.clubes[M.P.t[fala.l].id]; capa.tarja.style.setProperty("--c1", c.cor1); capa.tarja.innerHTML = `<small>TÉCNICO ${MB.ui.escudo(c, 16)} ${MB.esc(c.curto)}</small><b>“${MB.esc(fala.txt)}”</b>`; }
    if (j && capa.tarja._r !== RR) { capa.tarja._r = RR; const c = M.S.clubes[M.P.t[RR.at].id]; capa.tarja.style.setProperty("--c1", c.cor1); capa.tarja.innerHTML = `<small>GOL ${MB.ui.escudo(c, 16)} ${MB.esc(c.curto)}</small><b>${MB.esc(MB.apelido(j.n))}</b>`; }
    if (ag - tLeg < 250) return; tLeg = ag;   // placar e legenda: os mesmos textos da tela da partida
    const t = i => (document.getElementById(i) || {}).textContent || "";
    for (const l of [0, 1]) { por(capa["n" + l], MB.siglaClube(M.S.clubes[M.P.t[l].id])); capa["c" + l].style.background = M.kit[l].f; }
    por(capa.g, `${t("pl0") || 0} – ${t("pl1") || 0}`); por(capa.min, t("relogio"));
    if (cheia) { const d = document.querySelector("#destaque .d-txt"); por(capa.leg, d ? d.textContent.trim().slice(0, 150) : ""); btPausa.textContent = M.pausaUsuario ? "Continuar" : "Pausar"; }
  }
  // aparelho lento: primeiro baixa a nitidez; se ainda assim nao der, volta sozinho ao 2D
  function medir(ag, bruto) {
    if (bruto > 400 || document.hidden) { medida.t0 = ag; medida.n = 0; return; }
    medida.n++;
    if (ag - medida.t0 < 2000) return;
    medida.fps = Math.round(medida.n * 1000 / (ag - medida.t0)); medida.n = 0; medida.t0 = ag;
    medida.lentos = medida.fps < 22 ? medida.lentos + 1 : 0;
    if (medida.lentos >= 2 && qual > 1) { qual = 1; medida.lentos = 0; }
    else if (medida.lentos >= 3 && !G._semCorte) { localStorage.setItem("mb-visao3d", "nao"); desligar(); rotulo(); MB.ui.aviso("A visão 3D ficou lenta neste aparelho. Voltei para o campinho 2D."); }
  }
  G._estado = () => ({ bola: bolaV, jog, cena, cam, rd, plano, replay: Q });   // testes
})();
