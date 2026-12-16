// PARTIDA AO VIVO POR LINK (PROMPT_DEVS_online.md, etapas 2 e 3): dois tecnicos, dois aparelhos, o mesmo jogo.
// Um aparelho simula (quem criou a sala) e manda cada minuto pronto; o outro recebe e mostra. Os comandos do convidado
// viajam para quem simula. Se quem simula some por 1 minuto, o outro assume dali. Transporte: /api/aovivo (aovivo.mjs no site,
// servidor.py no Wi-Fi), uma caixa de recados por lado, lida a cada ~1,5 s. Nada toca na carreira de ninguem.
(() => {
  if (typeof document === "undefined" || !MB.app) return;
  const L = MB.sala = {}, SITE = "https://gleeful-lokum-7cd3c7.netlify.app/", JB = 99000000;
  const esc = s => MB.esc(String(s == null ? "" : s)), $ = id => document.getElementById(id);
  const noSite = !!(MB.web && MB.web.ativo), noPC = !noSite && ["127.0.0.1", "localhost"].includes(location.hostname);
  const CLUBE = { h: 990001, c: 990002 }, outro = p => p === "h" ? "c" : "h";
  const LIM = L.LIM = { pausa: 120, intervalo: 90, fora: 20000, assume: 60000, frente: 4, emperrado: 150000 };
  let R = null;
  L._sala = () => R;   // testes

  // ---------------- limpeza do que chega ----------------
  // qualquer pessoa pode abrir o link: so passam numeros, textos sem HTML e, fora dos campos de texto, palavras simples
  const TEXTO = new Set(["txt", "t", "s", "som", "grito", "replay", "nome", "n", "varTit", "rot", "tipo", "rotulo", "motivo", "fala", "desc"]);
  const limpar = (v, k, prof = 0) => {
    if (v == null || typeof v === "boolean") return v;
    if (typeof v === "number") return Number.isFinite(v) ? v : 0;
    if (typeof v === "string") return TEXTO.has(k) ? v.replace(/[<>"`]/g, "").slice(0, 600) : /^[\wÀ-ÿ\- ]{0,40}$/.test(v) ? v : null;
    if (prof > 9 || typeof v !== "object") return null;
    if (Array.isArray(v)) return v.slice(0, 900).map(x => limpar(x, k, prof + 1));
    const o = {};
    for (const q of Object.keys(v).slice(0, 400)) if (/^[\w\-]{1,40}$/.test(q) && !["__proto__", "constructor", "prototype"].includes(q)) o[q] = limpar(v[q], q, prof + 1);
    return o;
  };
  L._limpar = limpar;
  const IDS = ["id", "jog", "ass", "entra", "sai", "goleiro", "j", "a"];   // ids sao sempre numeros
  const eventoOk = e => {
    if (!e || typeof e !== "object" || Array.isArray(e)) return null;
    for (const k of IDS) if (e[k] != null && typeof e[k] !== "number") delete e[k];
    e.t = e.t === 1 ? 1 : 0; e.tipo = /^\w{2,20}$/.test(e.tipo) ? e.tipo : "ambiente"; e.txt = String(e.txt || "");
    e.min = +e.min || 0; e.per = e.per === 2 ? 2 : 1; e.imp = +e.imp || 0;
    e.narr = Array.isArray(e.narr) ? e.narr.filter(s => s && typeof s.t === "string").slice(0, 12) : null;
    if (e.placar && !(Array.isArray(e.placar) && e.placar.every(Number.isFinite))) delete e.placar;
    return e;
  };
  const eventos = l => (Array.isArray(l) ? l : []).map(e => eventoOk(limpar(e, "ev"))).filter(Boolean);

  // ---------------- conversa com o servico ----------------
  const ERROS = { inexistente: "Esta sala não existe. Confira o código.", vencida: "Esta sala venceu (vale 24 horas). Peça um link novo.", cheia: "Esta sala já tem dois técnicos.",
    chave: "Você não está mais nesta sala.", tamanho: "Time grande demais para a sala." };
  const pedir = async (base, corpo) => {
    const ctl = new AbortController(), tm = setTimeout(() => ctl.abort(), 12000);
    try {
      const r = await fetch(base + "api/aovivo", { method: "POST", body: JSON.stringify(corpo), signal: ctl.signal }), j = await r.json().catch(() => null);
      if (!r.ok || !j) throw Object.assign(new Error(j && ERROS[j.erro] || "O serviço das salas está fora do ar. Tente de novo daqui a pouco."), { status: r.status, cod: j && j.erro });
      return j;
    } catch (e) { if (e.status) throw e; throw new Error("Sem conexão com o serviço das salas. Confira a internet e tente de novo."); } finally { clearTimeout(tm); }
  };
  const guardar = () => { try { localStorage.setItem("mb-sala", JSON.stringify({ cod: R.cod, chave: R.chave, eu: R.eu, base: R.base, link: R.link, meu: R.cru, dele: R.cruDele, n: R.n, quando: Date.now() })); } catch (e) { } };
  const guardada = () => { try { const g = JSON.parse(localStorage.getItem("mb-sala")); return g && Date.now() - g.quando < 24 * 3600e3 ? g : null; } catch (e) { return null; } };
  const por = (t, o) => R.saida.push(Object.assign({ s: ++R.seq, t }, o));
  const novaSala = o => Object.assign({ sid: Math.random().toString(36).slice(2, 10), seq: 0, saida: [], recebi: 0, sidDele: null, n: 0, pronto: 0, ep: 0, sim: false, fila: [], cmds: [],
    dele: null, env: {}, idade: null, falhas: 0, fase: "lobby", pausa: 0, k: 0, k0: 0 }, o);

  async function pulso() {
    const r = R; if (!r || r.ocupado) return;
    r.ocupado = true; clearTimeout(r.tm);
    try {
      mandarComandos();
      if (r.sim && r.precisaTudo && r.P && r.fase === "jogo" && (r.idade == null || r.idade < 12000)) {
        r.saida = r.saida.filter(m => !["tick", "inicio", "tudo"].includes(m.t)); por("tudo", tudo()); r.precisaTudo = false;
      }
      const M = partidaM();
      const env = { v: 1, sid: r.sid, ack: r.recebi, ackSid: r.sidDele, pronto: r.pronto, n: r.n, fase: r.fase, ep: r.ep, rel: M ? +abs(M).toFixed(2) : null, int: r.int || null,
        pausado: !!(M && M.pausaUsuario && !M.parado), resta: Math.max(0, Math.ceil(LIM.pausa - r.pausa)), msgs: r.saida };
      r.jaPausa = env.pausado;
      const j = await pedir(r.base, { op: "troca", sala: r.cod, chave: r.chave, querTime: r.eu === "h" && !r.dele, env });
      if (R !== r) return;
      r.falhas = 0; r.idade = j.idade;
      if (j.time) receberTime(j.time);
      if (j.env && j.env.v === 1) receber(j.env);
    } catch (e) {
      if (R !== r) return;
      r.falhas++;
      if (!e.status) { /* sem internet: tenta de novo */ }
      if (["chave", "inexistente", "vencida"].includes(e.cod)) return acabou(e.message);
    } finally { r.ocupado = false; }
    if (R !== r || r.saiu) return;
    try { vigiarConexao(); if (r.fase !== "jogo") telaDaSala(); } catch (e) { console.error("sala", e); }
    const Mp = partidaM(), mudou = !!Mp && !!(Mp.pausaUsuario && !Mp.parado) !== r.jaPausa;   // parou ou voltou durante a conversa: avisa ja
    clearTimeout(r.tm); r.tm = setTimeout(pulso, r.falhas ? 3000 : mudou ? 60 : r.fase === "jogo" ? (Mp && Mp.congelado ? 900 : 1300) : 2200);
  }
  // aviso no titulo da aba (e vibracao no celular) para quem foi ao WhatsApp e deixou o jogo atras; some quando ele volta
  const TITULO = document.title; let pisca = null;
  const calar = () => { clearInterval(pisca); pisca = null; document.title = TITULO; };
  function chamar(txt) {
    MB.ui.aviso(txt); try { navigator.vibrate && navigator.vibrate([200, 100, 200]); } catch (e) { }
    if (!document.hidden) return;
    calar(); let k = 0; document.title = txt; pisca = setInterval(() => { document.title = k++ % 2 ? txt : TITULO; }, 1000);
  }
  // voltou para o jogo: confere a sala na hora, sem esperar a proxima volta do relogio
  document.addEventListener("visibilitychange", () => { if (!document.hidden) { calar(); if (R && !R.ocupado) pulso(); } });
  function receberTime(cru) {
    const v = validar(cru); if (!v) return;
    R.dele = v; R.cruDele = cru; guardar();
    if (R.fase !== "jogo") { telaDaSala(true); MB.audio.apito && MB.audio.apito(1); chamar(`${v.tecnico} entrou na sala!`); }
  }
  function receber(env) {
    if (env.sid !== R.sidDele) { R.sidDele = String(env.sid || "").slice(0, 12); R.recebi = 0; }
    if (env.ackSid === R.sid) R.saida = R.saida.filter(m => m.s > env.ack);
    R.env = { pronto: +env.pronto || 0, n: +env.n || 0, fase: env.fase, rel: Number.isFinite(env.rel) ? env.rel : null, int: env.int, pausado: !!env.pausado, resta: Number.isFinite(env.resta) ? MB.clamp(env.resta, 0, LIM.pausa) : null, saiu: !!env.saiu };
    conferirParada();
    const ep = +env.ep || 0;
    if (ep > R.ep && R.fase === "jogo" && env.n === R.n) { R.ep = ep; R.sim = false; R.fila = []; }   // o outro assumiu enquanto eu estava fora: ele manda o jogo inteiro
    for (const m of (Array.isArray(env.msgs) ? env.msgs : [])) {
      if (!m || !(m.s > R.recebi)) continue;
      R.recebi = m.s;
      try { tratar(m); } catch (e) { console.error("sala: recado ruim", e); }
      if (!R) return;
    }
    // os dois prontos: quem criou a sala da a saida
    if (R.eu === "h" && R.fase !== "jogo" && R.dele && R.pronto === R.n + 1 && R.env.pronto === R.n + 1 && !R.env.saiu) comecar();
  }
  function tratar(m) {
    if (m.t === "oi") { if (R.fase === "jogo") { if (!R.sim) assumir(); else R.precisaTudo = true; } else por("estado", { n: R.n }); }   // ele recarregou a pagina
    else if (m.t === "time") timeDele(m);
    else if (m.t === "estado") { if (R.fase !== "jogo") R.n = Math.max(R.n, +m.n || 0); }
    else if (m.t === "pede") { if (R.sim) R.precisaTudo = true; }
    else if (m.t === "inicio" || m.t === "tudo") { if (!(R.fase === "jogo" && m.n === R.n && +m.ep < R.ep)) entrarNoJogo(m); }
    else if (m.t === "tick") {
      if (m.n !== R.n || m.ep !== R.ep || R.sim || R.fase !== "jogo") return;
      const ult = R.fila.length ? R.fila[R.fila.length - 1].k : R.k;
      if (m.k === ult + 1) R.fila.push({ k: m.k, ev: eventos(m.ev), st: limpar(m.st, "st") });
      else if (m.k > ult && !R.pediu) { R.pediu = true; por("pede", {}); }
    } else if (m.t === "cmd") { if (R.sim && m.n === R.n && Array.isArray(m.c)) R.cmds.push(...m.c.slice(0, 20)); }
  }

  // ---------------- os dois times, iguais nos dois aparelhos ----------------
  // o arquivo do desafio + clube de origem (para os videos) e os cobradores
  function exportar(S) {
    const t = MB.exportarDesafio(S), c = S.clubes[S.clubeId], cobr = {};
    const pos = id => { const j = S.jogadores[id]; return j ? t.jogadores.findIndex(x => x.n === j.n && x.ca === j.ca && x.num === j.num) : -1; };
    for (const [k, l] of Object.entries(c.cobr || {})) if (Array.isArray(l)) { const v = l.map(pos).filter(x => x >= 0); if (v.length) cobr[k] = v; }
    t.oid = c.id; t.cobr = cobr; if (MB.videos && MB.videos.paraAmigo) t.tec = MB.videos.paraAmigo(S.tecnico);
    return JSON.parse(JSON.stringify(t));
  }
  function validar(cru) {
    const v = MB.validarDesafio(cru); if (!v.ok) return null;
    const t = v.time; t.oid = Number.isInteger(cru.oid) ? cru.oid : 0; t.cobr = {};
    const tc = cru.tec && typeof cru.tec === "object" ? cru.tec : {}, O = MB.AV_OPCOES, a = tc.ap && typeof tc.ap === "object" ? tc.ap : null;
    t.tec = { vp: typeof tc.vp === "string" && /^[a-z0-9-]{1,20}$/.test(tc.vp) ? tc.vp : null, ap: a && Number.isInteger(a.pele) && Number.isInteger(a.corCab) && O.pele[a.pele] && O.corCab[a.corCab] ? { pele: a.pele, corCab: a.corCab, cab: (O.cab.find(x => x[0] === a.cab) || O.cab[0])[0], barba: (O.barba.find(x => x[0] === a.barba) || O.barba[0])[0], oculos: (O.oculos.find(x => x[0] === a.oculos) || O.oculos[0])[0] } : null };
    for (const [k, l] of Object.entries(cru.cobr && typeof cru.cobr === "object" ? cru.cobr : {})) if (/^\w{2,12}$/.test(k) && Array.isArray(l)) t.cobr[k] = l.filter(x => Number.isInteger(x) && x >= 0 && x < t.jogadores.length).slice(0, 8);
    return t;
  }
  function montarMundo() {
    const S = MB.criarMundo(MB.app.db, 1021, R.meu.tecnico), modelo = Object.values(S.jogadores)[0], zero = {};
    for (const [k, v] of Object.entries(modelo.est || {})) zero[k] = typeof v === "number" ? 0 : Array.isArray(v) ? [] : v;
    S.clubes[S.clubeId].humano = false;
    for (const p of ["h", "c"]) {
      const t = JSON.parse(JSON.stringify(p === R.eu ? R.meu : R.dele)), G = CLUBE[p], b = JB + (p === "h" ? 0 : 1000), ids = t.jogadores.map((_, k) => b + k);
      t.jogadores.forEach((j, k) => { S.jogadores[ids[k]] = Object.assign(j, { id: ids[k], c: G, cond: 100, moral: 75, lesao: 0, susp: 0, est: JSON.parse(JSON.stringify(zero)), valor: 0, sal: 0 }); });
      const ordens = {}; for (const [k, o] of Object.entries(t.ordens)) { delete o.marcar; ordens[ids[+k]] = o; }
      const cobr = {}; for (const [k, l] of Object.entries(t.cobr)) cobr[k] = l.map(x => ids[x]);
      S.clubes[G] = { id: G, oid: t.oid, nome: t.clube.nome, curto: t.clube.curto, div: "AMI", pais: "Amigo", rep: t.clube.rep, cor1: t.clube.cor1, cor2: t.clube.cor2, estadio: t.clube.estadio || "Campo do amigo", cap: t.clube.cap, tecnico: t.tecnico, tec: t.tec,
        hist: [], caixa: 0, humano: true, desafio: true, tatica: MB.taticaPadrao(t.tatica), ordens, cobr, torcida: 50, fEco: 1,
        escalacao: t.escalacao.length === 11 ? t.escalacao.map(k => ids[k]) : null, kitEd: t.clube.kit && t.clube.kit.length >= 3 ? t.clube.kit : undefined };
      S.porClube[G] = ids;
    }
    for (const G of Object.values(CLUBE)) if (!S.clubes[G].escalacao) S.clubes[G].escalacao = MB.autoEscalar(S, G);
    S.clubeId = CLUBE[R.eu]; S.tecnico.nome = R.meu.tecnico; Object.assign(S.tecnico, R.rosto || {});
    S.agenda = Object.assign({}, S.agenda, { [S.data]: [] });   // sem plantao de outros jogos
    return S;
  }
  function montarJogo(S) {
    const m = R.n % 2 ? "h" : "c", d = R.dele;   // o mando troca a cada revanche
    const g = { id: "aovivo-" + R.cod + "-" + R.n, m: CLUBE[m], v: CLUBE[outro(m)], comp: "AMI", fase: "Partida ao vivo", data: S.data, neutro: false, desafio: d.chave,
      dz: { tecnico: d.tecnico, clube: d.clube.curto, cor1: d.clube.cor1, cor2: d.clube.cor2 } };
    S.jogos[g.id] = g; return g;
  }

  // ---------------- a partida ----------------
  const partidaM = () => { const M = MB.partida._estado(); return M && M.P.sala ? M : null; };
  const abs = M => R.k0 + M.relogio;
  const FORA = ["S", "jogo", "ev", "sala", "retoma"];
  const foto = P => {   // tudo o que o motor guarda da partida, menos o mundo e a lista de lances
    const o = {}; for (const k of Object.keys(P)) if (!FORA.includes(k)) o[k] = P[k];
    o.t = P.t.map(tm => { const c = Object.assign({}, tm); delete c.cmds; return c; });
    o.cond = {}; for (const tm of P.t) for (const id of tm.campo.map(x => x.id).concat(tm.reservas)) { const j = P.S.jogadores[id]; if (j) o.cond[id] = +(+j.cond).toFixed(2); }
    return JSON.parse(JSON.stringify(o));
  };
  function aplicar(P, st) {
    if (!st || !Array.isArray(st.t) || st.t.length !== 2) return;
    for (const [k, v] of Object.entries(st)) if (k !== "t" && k !== "cond" && !FORA.includes(k)) P[k] = v;
    st.t.forEach((n, i) => {
      const tm = P.t[i], meus = new Set(P.S.porClube[tm.id]), velhos = new Map(tm.campo.map(x => [x.id, x]));
      for (const [k, v] of Object.entries(n)) if (!["campo", "cmds", "id", "lado", "nome"].includes(k)) tm[k] = v;
      if (Array.isArray(n.campo)) tm.campo = n.campo.filter(x => x && meus.has(x.id)).map(x => Object.assign(velhos.get(x.id) || {}, x));
      for (const k of ["reservas", "relacionados"]) if (Array.isArray(tm[k])) tm[k] = tm[k].filter(id => meus.has(id));
    });
    for (const [id, v] of Object.entries(st.cond || {})) if (P.S.jogadores[id] && +id >= JB) P.S.jogadores[id].cond = MB.clamp(+v || 0, 0, 100);
  }
  const semRuido = e => { const o = {}; for (const [k, v] of Object.entries(e)) if (k[0] !== "_" && k !== "tick") o[k] = v; return o; };
  const tudo = () => ({ n: R.n, ep: R.ep, k: R.k, st: foto(R.P), ev: R.P.ev.map(e => { const o = semRuido(e); delete o.narr; delete o.replay; return o; }) });

  function comecar() { R.n++; R.ep = R.n * 1000; R.sim = true; R.k = R.k0 = 0; preparar(); jogar(null); }
  function soltarPartida() { if (!partidaM()) return; R.trocando = true; try { MB.partida.abandonar(); } finally { R.trocando = false; } MB.ui.fecharModal(true); }
  function entrarNoJogo(m) {
    soltarPartida(); MB.ui.fecharModal(true);
    R.n = +m.n || 1; R.ep = +m.ep || 0; R.sim = false; R.k = R.k0 = +m.k || 0; preparar();
    jogar({ st: limpar(m.st, "st"), ev: eventos(m.ev), meio: m.t === "tudo" });
  }
  function preparar() {
    Object.assign(R, { fila: [], cmds: [], int: null, volteiEm: 0, pausa: 0, precisaTudo: false, placar: null, avisouPausa: false, parei: 0, parouOutro: false, tParado: 0, ultVig: 0, motivo: null, pediu: false, fase: "jogo" });
    R.saida = R.saida.filter(x => x.t !== "tick" && x.t !== "tudo");
  }
  function jogar(entrada) {
    if (!R.real) { R.real = { S: MB.app.S, auto: MB.app.salvarAuto, salvar: MB.app.salvar }; MB.app.salvarAuto = () => { }; MB.app.salvar = async () => { }; }
    const S = montarMundo(), g = montarJogo(S);
    MB.app.S = S; R.entrada = entrada;
    document.body.classList.remove("on-convite"); document.body.classList.add("sala-vivo");
    guardar();
    MB.partida.iniciar(S, g);
    clearInterval(R.vig); R.vig = setInterval(vigiar, 500);
    clearTimeout(R.tm); R.tm = setTimeout(pulso, 50);
  }
  const novaOrig = MB.novaPartida;
  MB.novaPartida = function (S, jogo) {
    const P = novaOrig.apply(this, arguments);
    if (!R || !jogo || !String(jogo.id).startsWith("aovivo-")) return P;
    P.sala = true; R.P = P;
    const e = R.entrada; R.entrada = null;
    if (!e) { por("inicio", { n: R.n, ep: R.ep, k: 0, st: foto(P), ev: P.ev.map(semRuido) }); return P; }
    aplicar(P, e.st); P.ev = e.ev; P.ev.forEach((x, i) => { x.seq = i; });
    if (e.meio) {
      R.int = P.periodo === 2 ? "depois" : null;
      P.retoma = { n: P.ev.length, tick: { min: P.min, per: P.periodo }, ev: { tipo: "ambiente", t: 0, imp: 0, txt: "Conexão refeita: a partida segue daqui.", min: P.min, per: P.periodo, tick: 0, rot: P.min + "'", seq: -1, placar: P.placar.slice() } };
    }
    return P;
  };
  const simOrig = MB.simularMinuto;
  MB.simularMinuto = function (P) {
    if (!P || !P.sala || !R || P !== R.P) return simOrig.apply(this, arguments);
    if (R.fila.length) {   // minuto que veio pronto
      const f = R.fila.shift(); R.k = f.k; aplicar(P, f.st);
      for (const e of f.ev) { e.seq = P.ev.length; P.ev.push(e); }
      return;
    }
    if (!R.sim || P.fim) return;
    const dele = P.t[ladoDe(P, outro(R.eu))];
    for (const c of R.cmds.splice(0)) comandoDele(P, dele, c);
    // machucado que o outro tecnico nao trocou (demorou ou caiu): entra o melhor reserva
    for (const x of dele.campo) if (x.precisaSair && !x.saiu) {
      x.esperaTroca = (x.esperaTroca || 0) + 1;
      if ((x.esperaTroca > 5 || R.env.saiu || R.idade > LIM.fora) && dele.reservas.length) {
        x.precisaSair = false;
        dele.cmds.push({ tipo: "sub", sai: x.id, entra: dele.reservas.slice().sort((a, b) => MB.forcaEm(P.S.jogadores[b], x.pos) - MB.forcaEm(P.S.jogadores[a], x.pos))[0] });
      }
    }
    const n0 = P.ev.length;
    simOrig.apply(this, arguments);
    R.k++;
    if (R.saida.filter(m => m.t === "tick").length >= 14) R.precisaTudo = true;   // o outro esta fora: quando voltar, recebe o jogo inteiro de uma vez
    if (!R.precisaTudo) por("tick", { n: R.n, ep: R.ep, k: R.k, ev: P.ev.slice(n0).map(semRuido), st: foto(P) });
  };
  const ladoDe = (P, p) => P.t[0].id === CLUBE[p] ? 0 : 1;
  // ordens do convidado: so as que o jogo conhece, com jogadores do proprio time
  const tem = (o, k) => Object.prototype.hasOwnProperty.call(o, k);
  function comandoDele(P, tm, c) {
    if (!c || typeof c !== "object") return;
    const campo = id => tm.campo.some(x => x.id === id && !x.saiu), op = (T, k, v) => tem(T, k) && tem(T[k].op, v);
    if (c.tipo === "sub" && campo(c.sai) && tm.reservas.includes(c.entra)) tm.cmds.push({ tipo: "sub", sai: c.sai, entra: c.entra, intervalo: !!c.intervalo && P.periodo === 2 && P.min <= 52 });
    else if (c.tipo === "estilo" && ["of", "eq", "def"].includes(c.estilo)) tm.cmds.push({ tipo: "estilo", estilo: c.estilo });
    else if (c.tipo === "ins" && c.ins && typeof c.ins === "object") { const i = {}; for (const [k, v] of Object.entries(c.ins)) if (op(MB.INSTRUCOES, k, v)) i[k] = v; if (Object.keys(i).length) tm.cmds.push({ tipo: "ins", ins: i }); }
    else if (c.tipo === "form" && tem(MB.FORMACOES, c.form)) {
      const m = {}; let ok = !!c.mapa && typeof c.mapa === "object";
      if (ok) for (const [k, v] of Object.entries(c.mapa)) { if (!/^\d{1,2}$/.test(k) || (v != null && !campo(v))) ok = false; else m[k] = v; }
      tm.cmds.push({ tipo: "form", form: c.form, mapa: ok ? m : undefined });
    } else if (c.tipo === "troca" && campo(c.a) && campo(c.b)) tm.cmds.push({ tipo: "troca", a: c.a, b: c.b });
    else if (c.tipo === "ordem" && campo(c.id) && c.ord && typeof c.ord === "object") {
      const o = {}; for (const [k, v] of Object.entries(c.ord)) if (op(MB.ORDENS, k, v)) o[k] = v;
      if (P.t[1 - tm.lado].campo.some(x => x.id === c.ord.marcar)) o.marcar = c.ord.marcar;
      tm.cmds.push({ tipo: "ordem", id: c.id, ord: o });
    } else if (c.tipo === "grito" && tem(MB.GRITOS, c.g)) MB.gritar(P, tm.lado, c.g);
  }
  L._comandoDele = comandoDele;
  function mandarComandos() {
    if (R.sim || R.fase !== "jogo" || !R.P || R.P.fim) return;
    const tm = R.P.t[ladoDe(R.P, R.eu)]; if (tm.cmds.length) por("cmd", { n: R.n, c: tm.cmds.splice(0) });
  }
  // notas finais: a mesma conta nos dois aparelhos, sem sorteio
  const finOrig = MB.finalizarPartida;
  MB.finalizarPartida = function (S, P) {
    if (!P || !P.sala) return finOrig.apply(this, arguments);
    const r = MB.rnd; MB.rnd = () => 0.5;
    try { return finOrig.apply(this, arguments); } finally { MB.rnd = r; if (R) R.placar = P.jogo.m === CLUBE[R.eu] ? [P.jogo.gm, P.jogo.gv] : [P.jogo.gv, P.jogo.gm]; }   // [meu, dele]
  };

  // um tecnico parou: o jogo para nos dois aparelhos (relogio, bonecos, bola, lances e videos leem M.congelado) ate ele voltar.
  // Seguranca: sem sinal dele, ou depois do tempo de parada, o jogo segue sozinho.
  function conferirParada() {
    const M = partidaM(); if (!R || !M) return;
    const e = R.env, vale = R.fase === "jogo" && !M.P.fim && !M.parado && e.pausado && !e.saiu && e.n === R.n && e.fase === "jogo" && R.idade != null && R.idade < LIM.fora && R.falhas < 3 && R.tParado < LIM.pausa + 15;
    if (vale !== R.parouOutro) {
      R.parouOutro = vale;
      if (!M.parado && !M.P.fim) {
        MB.audio.apito && MB.audio.apito(1);
        if (vale) chamar(`${R.dele.tecnico} parou o jogo para mexer no time.`); else if (!e.saiu) chamar(M.pausaUsuario ? `${R.dele.tecnico} voltou. O jogo segue quando você continuar.` : `${R.dele.tecnico} voltou: o jogo segue!`);
      }
    }
    const semLance = !(MB.lance2d && MB.lance2d.segura());
    M.congelado = vale ? "parada" : M.rodando && semLance && R.motivo && performance.now() - R.motivoEm > 1500 ? "espera" : null;
    document.body.classList.toggle("sala-parado", vale);
  }

  // ---- ganchos do relogio (partida.js) ----
  L.minuto = M => R ? abs(M) : M.relogio;   // o mesmo nos dois aparelhos (quem recarregou comeca do meio)
  L.pode = () => !!R && (R.fila.length > 0 || R.sim);
  L.espera = M => {
    if (!R || M.P !== R.P) return false;
    if (R.parouOutro) { R.motivo = null; R.parei = 0; return true; }
    let txt = null; const agora = performance.now(), nome = R.dele.tecnico;
    if (!R.sim && !M.P.fim && M.relogio >= M.ticks.length - 1 - 0.05 && !R.fila.length) txt = R.falhas ? "Sem internet. Tentando de novo…" : "Esperando os próximos lances…";
    else if (R.idade != null && R.idade < LIM.fora && !R.env.saiu && !R.falhas && R.env.n === R.n && R.env.fase === "jogo") {
      if (R.int === "depois" && R.env.int && R.env.int !== "depois" && agora - R.volteiEm < (LIM.intervalo + 10) * 1000) txt = `${nome} ainda está no vestiário.`;
      else if (R.env.rel != null && abs(M) - R.env.rel > LIM.frente) {
        R.parei = R.parei || agora;
        if (agora - R.parei < LIM.emperrado) txt = R.env.pausado ? `${nome} parou o jogo para mexer no time.` : `Esperando ${nome}…`;
      } else R.parei = 0;
    }
    if (txt !== R.motivo) { R.motivo = txt; R.motivoEm = agora; }
    return !!txt;
  };
  // a cada meio segundo: tempo de parada, intervalo e o aviso no alto
  function vigiar() {
    const M = partidaM(); if (!R || !M) { if (R) clearInterval(R.vig); faixa(null); document.body.classList.remove("sala-parado"); return; }
    const agora = performance.now(), passou = R.ultVig ? Math.min(3, (agora - R.ultVig) / 1000) : 0.5; R.ultVig = agora;
    if (R.parouOutro) R.tParado += passou;
    conferirParada();
    if (!!(M.pausaUsuario && !M.parado) !== R.jaPausa && !R.ocupado) pulso();   // parei ou voltei: o outro fica sabendo na hora
    if (M.parado === "intervalo") {
      if (R.int !== "no") { R.int = "no"; R.intDesde = agora; }
      const s = LIM.intervalo - (agora - R.intDesde) / 1000;
      if (s <= 0) MB.ui.fecharModal();
      const b = $("i-volta"); if (b && s > 0) b.dataset.resta = Math.ceil(s) + " s";
    } else if (R.int === "no") { R.int = "depois"; R.volteiEm = agora; }
    if (M.pausaUsuario && !M.parado) {
      R.pausa += passou;
      if (R.pausa >= LIM.pausa) {
        if (!R.avisouPausa) { R.avisouPausa = true; MB.ui.aviso("Acabou o seu tempo de parada: o jogo segue."); }
        M.pausaUsuario = false; if (!MB.audio.falando) { M.ultimo = agora; M.rodando = true; }
        const b = $("b-pausa"); if (b) { b.innerHTML = MB.ic("pausa", 16); b.classList.remove("pausado"); }
      }
    }
    const ok = $("pj-ok"); if (ok && ok.textContent !== "Continuar") ok.textContent = "Continuar";
    if (M.parado === "fim") return faixa(null);
    const nome = R.dele.tecnico;
    if (M.pausaUsuario && !M.parado) faixa(`Jogo parado por você. Restam ${Math.max(0, Math.ceil(LIM.pausa - R.pausa))} s de parada.`);
    else if (R.parouOutro) faixa(`${nome} parou o jogo para mexer no time.${R.env.resta ? ` Volta em até ${R.env.resta} s.` : ""}`);
    else if (M.rodando && R.motivo && agora - R.motivoEm > 1500) faixa(R.motivo);
    else if (R.falhas > 1) faixa("Sem internet. Tentando de novo…");
    else if (R.env.saiu) faixa(`${nome} saiu. O time dele segue com as últimas ordens.`);
    else if (R.idade > LIM.fora) faixa(`${nome} está sem sinal. O time dele segue com as últimas ordens.`);
    else faixa(null);
  }
  function faixa(t) {
    let f = $("sala-faixa");
    if (!t) { if (f) f.remove(); return; }
    if (!f) { f = document.createElement("div"); f.id = "sala-faixa"; f.setAttribute("role", "status"); document.body.appendChild(f); }
    if (f.textContent !== t) f.textContent = t;
  }
  // quem simula sumiu, saiu ou recarregou a pagina: este aparelho continua o jogo de onde parou
  function assumir() {
    R.sim = true; R.ep++; R.cmds = []; R.precisaTudo = true;
    // os minutos ja recebidos e ainda nao mostrados valem: entram antes de simular
    while (R.fila.length) { const f = R.fila.shift(); R.adiante = (R.adiante || []).concat(f); }
    R.fila = R.adiante || []; R.adiante = null;
  }
  function vigiarConexao() {
    if (R.fase !== "jogo" || R.sim || !R.P || R.P.fim || R.falhas) return;
    const ult = R.fila[R.fila.length - 1]; if (ult && ult.st && ult.st.fim) return;
    if (R.env.saiu || R.idade > LIM.assume) assumir();
  }

  // ---------------- telas ----------------
  const palco = html => { document.body.classList.add("on-convite"); MB.ui.tela(`<div class="on-tela">${html}</div>`); if (R) R._html = null; };
  // a capa do jogo espera a lista de saves e pode chegar atrasada: com um convite aberto (aqui ou no online.js), ela nao entra por cima
  // (nem por cima da partida de quem recarregou a pagina e voltou ao jogo)
  const telaUi = MB.ui.tela;
  MB.ui.tela = function (h) { if ((document.body.classList.contains("on-convite") || (R && MB.partida.emAndamento())) && /^\s*<div class="capa/.test(h)) return; return telaUi.apply(this, arguments); };
  const camisa = t => `<span class="on-cam" style="background:${t.clube.cor1};border-color:${t.clube.cor2}"></span>`;
  const forca = t => Math.round(MB.avg(t.jogadores.map(j => MB.ovr(j)).sort((a, b) => b - a).slice(0, 11)));
  const tentar = async (b, f) => { b.disabled = true; try { await f(); } catch (e) { MB.ui.aviso(e.message); } if (b.isConnected) b.disabled = false; };
  const urlDe = r => r.link + "?sala=" + r.cod;

  function telaDaSala(novo) {
    if (!R || R.fase === "jogo") return;
    const d = R.dele, eu = R.meu, on = R.idade != null && R.idade < LIM.fora, p = R.placar, eup = R.pronto === R.n + 1;
    const est = !d ? "" : R.env.saiu ? `${d.tecnico} saiu da sala.` : !on ? `${d.tecnico} não está com a sala aberta agora. Mande uma mensagem para ele voltar ao link.` : R.env.fase === "jogo" ? `${d.tecnico} ainda está vendo o fim do jogo.` : R.env.pronto === R.n + 1 ? `${d.tecnico} está pronto.` : `${d.tecnico} ainda não está pronto.`;
    const convitePronto = `${eu.tecnico} chamou você para uma partida ao vivo no Manager Brasil: ${urlDe(R)}`;
    const html = !d ? `<h1>Sala criada</h1><p class="suave">Agora mande o link para o seu amigo. Vocês dois vão jogar esta partida.</p>
        <div class="card">${R.qr ? `<div class="sala-qr">${R.qr}</div>` : ""}<label>Link da sala<input id="sl-url" readonly class="on-url" value="${esc(urlDe(R))}"></label>
        <div class="on-bts"><button class="btn" id="sl-copiar">Copiar link</button>${R.wifi ? "" : `<a class="btn sec" target="_blank" rel="noopener" href="https://wa.me/?text=${encodeURIComponent(convitePronto)}">Mandar no WhatsApp</a>`}</div>
        <p class="peq suave">Código da sala: <b class="sala-cod">${esc(R.cod)}</b>. ${R.wifi ? "Este link só funciona em aparelhos no mesmo Wi-Fi deste PC." : "Vale 24 horas."} Pode ir ao WhatsApp e voltar: quando o seu amigo entrar, o jogo apita e avisa aqui. Os dois apertam <b>Estou pronto</b> e a bola rola.</p></div>
        <div class="on-bts"><button class="btn sec" id="sl-sair">Fechar a sala</button></div>`
      : `${p ? `<h1>${p[0] > p[1] ? "Você venceu!" : p[0] === p[1] ? "Tudo igual" : esc(d.clube.curto) + " levou essa"}</h1><p class="on-placar">${esc(eu.clube.curto)} <b>${p[0]} x ${p[1]}</b> ${esc(d.clube.curto)}</p>` : `<h1>Partida ao vivo</h1>`}
        <div class="sala-duelo"><div>${camisa(eu)}<b>${esc(eu.clube.curto)}</b><small>${esc(eu.tecnico)} · força ${forca(eu)}</small></div><i>×</i><div>${camisa(d)}<b>${esc(d.clube.curto)}</b><small>${esc(d.tecnico)} · força ${forca(d)}</small></div></div>
        <p class="suave">Mando de campo: <b>${esc((((R.n + 1) % 2 ? "h" : "c") === R.eu ? eu : d).clube.curto)}</b>. Cada técnico tem ${LIM.pausa / 60} minutos de parada por jogo.</p>
        <p id="sl-est" role="status">${esc(est)}</p>
        <div class="on-bts"><button class="btn grande" id="sl-pronto" ${eup || R.env.saiu ? "disabled" : ""}>${eup ? `Esperando ${esc(d.tecnico)}…` : p ? "Revanche" : "Estou pronto"}</button><button class="btn sec" id="sl-sair">Sair da sala</button></div>`;
    if (R._html === html && !novo) return;
    const y = scrollY;
    palco(html + '<div class="card sala-time" id="sl-meu"></div>'); R._html = html; meuTime();
    if (!novo) scrollTo(0, y);   // o estado do amigo mudou enquanto eu escalava: a tela nao pula
    if ($("sl-copiar")) $("sl-copiar").onclick = async () => { try { await navigator.clipboard.writeText(urlDe(R)); } catch (e) { $("sl-url").select(); document.execCommand("copy"); } MB.ui.aviso("Link copiado."); };
    if ($("sl-pronto")) $("sl-pronto").onclick = () => { R.pronto = R.n + 1; R.sel = null; por("time", { esc: R.cru.escalacao, tat: R.cru.tatica }); telaDaSala(); scrollTo(0, 0); pulso(); };
    $("sl-sair").onclick = () => sair();
  }
  // ---- o meu time, na propria sala: ver e mexer antes do "Estou pronto". Vale so para esta sala; a carreira nao muda. ----
  // Tocar num jogador e depois no outro troca os dois. O time novo viaja junto com o "pronto" (recado "time").
  const posDe = () => MB.formPos(R.cru.tatica), jogDe = k => Object.assign({ cond: 100, moral: 75 }, R.meu.jogadores[k]);
  const valor = (j, pos) => Math.round(MB.ovr(j) * MB.encaixe(j, pos));
  function melhores(pool, pos) {   // goleiro primeiro; depois quem e da posicao; por fim, o que sobrar
    const xi = pos.map(() => null), livres = new Set(pool), ordem = pos.map((_, i) => i).sort((a, b) => (pos[b] === "GOL") - (pos[a] === "GOL"));
    for (const minimo of [0.9, 0]) for (const i of ordem) if (xi[i] == null) {
      const l = [...livres].filter(k => MB.encaixe(jogDe(k), pos[i]) >= minimo).sort((a, b) => valor(jogDe(b), pos[i]) - valor(jogDe(a), pos[i]));
      if (l.length) { xi[i] = l[0]; livres.delete(l[0]); }
    }
    return xi;
  }
  const escOk = (e, n) => Array.isArray(e) && e.length === 11 && new Set(e).size === 11 && e.every(k => Number.isInteger(k) && k >= 0 && k < n);
  function mudarTime(esc, tat) {
    if (esc) R.cru.escalacao = esc;
    if (tat) R.cru.tatica = Object.assign({}, R.cru.tatica, tat);
    R.meu = validar(R.cru); R.sel = null; guardar(); meuTime();
  }
  function timeDele(m) {
    if (!R.dele || !R.cruDele) return;
    const cru = Object.assign({}, R.cruDele), tat = limpar(m.tat, "tat");
    if (escOk(m.esc, R.dele.jogadores.length)) cru.escalacao = m.esc;
    if (tat && typeof tat === "object" && !Array.isArray(tat) && tem(MB.FORMACOES, tat.form || "4-3-3")) cru.tatica = tat;
    const v = validar(cru); if (v) { R.dele = v; R.cruDele = cru; guardar(); }
  }
  function meuTime() {
    const cx = $("sl-meu"); if (!cx || !R) return;
    const pos = posDe(), n = R.meu.jogadores.length, todos = R.meu.jogadores.map((_, k) => k);
    if (!escOk(R.cru.escalacao, n)) { R.cru.escalacao = melhores(todos, pos); R.meu = validar(R.cru); }
    const xi = R.cru.escalacao, t = R.cru.tatica || {}, coord = MB.formCoord(t), preso = R.pronto === R.n + 1, sel = preso ? null : R.sel, kit = { id: CLUBE[R.eu], cor1: R.meu.clube.cor1, cor2: R.meu.clube.cor2, kitEd: R.meu.clube.kit || undefined };
    const vaga = sel == null ? -1 : xi.indexOf(sel), alvo = vaga >= 0 ? pos[vaga] : null, nome = k => esc(MB.apelido(R.meu.jogadores[k].n));
    const rosto = k => { try { return MB.avatar(jogDe(k), kit, 34); } catch (e) { return `<b>${R.meu.jogadores[k].num || ""}</b>`; } };
    const banco = todos.filter(k => !xi.includes(k)).sort((a, b) => alvo ? valor(jogDe(b), alvo) - valor(jogDe(a), alvo) : MB.POS_ORDEM.indexOf(R.meu.jogadores[a].p) - MB.POS_ORDEM.indexOf(R.meu.jogadores[b].p) || MB.ovr(R.meu.jogadores[b]) - MB.ovr(R.meu.jogadores[a]));
    const dica = preso ? "Time fechado. Para trocar alguém, toque em Mexer no time." : sel == null ? "Para trocar, toque em um jogador e depois em quem entra no lugar dele." : vaga >= 0 ? `Quem entra no lugar de ${nome(sel)}? Toque em um reserva, ou em outro titular para trocarem de posição.` : `Toque no titular que sai para ${nome(sel)} entrar.`;
    cx.classList.toggle("preso", preso);
    cx.innerHTML = `<div class="sl-cab"><h3>O seu time</h3><span>Força <b>${Math.round(MB.avg(xi.map((k, i) => valor(jogDe(k), pos[i]))))}</b></span>${preso ? '<button class="btn sec" id="sl-mexer">Mexer no time</button>' : '<button class="btn sec" id="sl-auto">Escalar os melhores</button>'}</div>
      <div class="sl-ops"><label>Formação<select id="sl-form-t" ${preso ? "disabled" : ""}>${t.custom && t.custom.pos ? '<option value="">A sua, personalizada</option>' : ""}${Object.keys(MB.FORMACOES).map(f => `<option ${!(t.custom && t.custom.pos) && f === (t.form || "4-3-3") ? "selected" : ""}>${f}</option>`).join("")}</select></label>
        <div class="sl-estilo" role="group" aria-label="Postura">${Object.entries(MB.ESTILOS).map(([k, v]) => `<button data-sle="${k}" aria-pressed="${(t.estilo || "eq") === k}" ${preso ? "disabled" : ""}>${v}</button>`).join("")}</div></div>
      <p class="sl-dica" role="status">${dica}</p>
      <div class="campo sl-campo"><div class="area cima"></div><div class="area baixo"></div>${xi.map((k, i) => { const j = jogDe(k), [x, y] = coord[i] || [50, 50], fora = MB.encaixe(j, pos[i]) < 0.9;
        return `<button class="slot ${sel === k ? "sel" : ""}" data-slj="${k}" ${preso ? "disabled" : ""} style="left:${x}%;bottom:${5 + y * 0.88}%" title="${esc(j.n)}${fora ? " (fora de posição)" : ""}"><span class="ci">${rosto(k)}</span><span class="nm">${nome(k)}</span><span class="enc ${fora ? "fora" : ""}">${pos[i]} ${valor(j, pos[i])}${fora ? " ⚠" : ""}</span></button>`; }).join("")}</div>
      <h4>${alvo ? `Reservas para ${alvo}, os melhores primeiro` : "Reservas"}</h4>
      <div class="sl-banco">${banco.map(k => { const j = R.meu.jogadores[k]; return `<button data-slj="${k}" class="${sel === k ? "sel" : ""}" ${preso ? "disabled" : ""}><i>${j.p}</i><b>${nome(k)}</b><em class="${alvo && MB.encaixe(j, alvo) < 0.9 ? "fora" : ""}">${alvo ? valor(j, alvo) : MB.ovr(j)}</em></button>`; }).join("")}</div>
      <p class="peq suave">Estas mudanças valem só nesta sala. A sua carreira continua igual.</p>`;
    if ($("sl-mexer")) $("sl-mexer").onclick = () => { R.pronto = R.n; telaDaSala(); pulso(); };
    if ($("sl-auto")) $("sl-auto").onclick = () => { mudarTime(melhores(todos, pos)); MB.ui.aviso("Os melhores de cada posição estão em campo."); };
    $("sl-form-t").onchange = e => { const f = e.target.value; if (!f) return; const l = melhores(xi, MB.FORMACOES[f]); mudarTime(l, { form: f, custom: undefined }); };
    cx.querySelectorAll("[data-sle]").forEach(b => b.onclick = () => mudarTime(null, { estilo: b.dataset.sle }));
    cx.querySelectorAll("[data-slj]").forEach(b => b.onclick = () => {
      const k = +b.dataset.slj, a = R.sel;
      if (a == null || a === k || (!xi.includes(a) && !xi.includes(k))) { R.sel = a === k ? null : k; return meuTime(); }
      const novo = xi.slice(), ia = novo.indexOf(a), ik = novo.indexOf(k);
      if (ia >= 0) novo[ia] = k; if (ik >= 0) novo[ik] = a;
      mudarTime(novo);
    });
  }
  function sair() {
    const r = R; if (!r) return;
    r.saiu = true;
    pedir(r.base, { op: "troca", sala: r.cod, chave: r.chave, env: { v: 1, sid: r.sid, ack: r.recebi, ackSid: r.sidDele, saiu: true, n: r.n, ep: r.ep, fase: "fora", msgs: r.saida } }).catch(() => { });
    localStorage.removeItem("mb-sala"); acabou();
  }
  function acabou(msg) {
    const r = R; if (!r) return;
    clearTimeout(r.tm); clearInterval(r.vig); soltarPartida();
    if (msg) localStorage.removeItem("mb-sala");
    R = null; faixa(null); MB.ui.fecharModal(true);
    if (r.real) { MB.app.S = r.real.S; MB.app.salvarAuto = r.real.auto; MB.app.salvar = r.real.salvar; }
    document.body.classList.remove("on-convite", "sala-vivo", "sala-parado");
    if (new URLSearchParams(location.search).has("sala")) history.replaceState(null, "", location.pathname);
    MB.app.atual = null; MB.app.atualizarMenu();
    if (MB.app.S) { MB.app.atualizarTopo && MB.app.atualizarTopo(); MB.app.irPara("desafios"); } else MB.telas.inicio();
    if (msg) MB.ui.aviso(msg);
  }
  L.sair = sair;
  const irOrig = MB.app.irPara;
  MB.app.irPara = k => {
    if (!R) return irOrig(k);
    if (R.trocando) return;
    if (R.fase === "jogo" && !MB.partida.emAndamento()) { R.fase = "fim"; R.P = null; clearInterval(R.vig); faixa(null); document.body.classList.remove("sala-vivo", "sala-parado"); telaDaSala(true); pulso(); return; }
    MB.ui.aviso(R.fase === "jogo" ? "A partida está em andamento." : "Saia da sala para voltar à carreira.");
  };
  // "Sair" no meio do jogo: aqui nao existe simular o resto
  document.addEventListener("click", e => {
    if (!R || R.fase !== "jogo" || !e.target.closest || !e.target.closest("#b-sair")) return;
    e.stopPropagation(); e.preventDefault();
    MB.ui.modal(`<h2>Sair da partida?</h2><p>${esc(R.dele.tecnico)} continua jogando contra o seu time, com as suas últimas ordens. O jogo não para enquanto esta janela está aberta.</p>
      <div class="on-bts"><button class="btn" id="sl-fica">Continuar jogando</button><button class="btn sec" id="sl-vai">Sair da partida</button></div>`);
    $("sl-fica").onclick = () => MB.ui.fecharModal(); $("sl-vai").onclick = () => { MB.ui.fecharModal(true); sair(); };
  }, true);

  // ---- criar ----
  const rostoDe = S => ({ ap: S.tecnico.ap || null, vp: S.tecnico.vp });
  const rostoLocal = () => { let ap = null; try { ap = JSON.parse(localStorage.getItem("mb-rosto")); } catch (e) { } return { ap, vp: localStorage.getItem("mb-tec-vp") || undefined }; };
  async function criar(S, wifi) {
    const longe = noPC && !wifi && !L._local, base = longe ? SITE : location.origin + "/"; let link = longe ? SITE : location.origin + location.pathname, qr = null;
    if (wifi) {
      const d = await fetch("/api/rede?ligar=1").then(r => r.json()).catch(() => null);
      if (!d || !d.url) throw new Error("Não encontrei a rede de casa neste PC. Confira se ele está no Wi-Fi ou no cabo.");
      link = d.url;
    }
    const cru = exportar(S), meu = validar(cru); if (!meu) throw new Error("O seu time precisa de pelo menos 16 jogadores.");
    const j = await pedir(base, { op: "criar", time: cru });
    if (wifi) { const q = await fetch("/api/rede?sala=" + j.sala).then(r => r.json()).catch(() => null); qr = q && q.svg; }
    R = novaSala({ cod: j.sala, chave: j.chave, eu: "h", base, link, qr, wifi: !!wifi, cru, meu, rosto: rostoDe(S) });
    guardar(); telaDaSala(true); pulso();
  }
  L.criar = criar;
  function card() {
    const g = guardada();
    return `<div class="card on-card sala-card"><h3>Jogar junto, ao vivo</h3>
      <p class="suave"><b>Você joga e vê a partida inteira</b>, junto com o seu amigo: cada um no seu aparelho, mandando no seu time. Crie a sala, mande o link no WhatsApp e espere ele entrar.${noPC ? " Pela internet, o link funciona para qualquer pessoa, em qualquer lugar." : ""} A sua carreira não muda.</p>
      <div class="on-bts"><button class="btn" id="sl-criar">${noPC ? "Criar sala pela internet" : "Criar sala e chamar um amigo"}</button>${noPC ? '<button class="btn sec" id="sl-wifi">Criar sala só no Wi-Fi de casa</button>' : ""}${g ? `<button class="btn sec" id="sl-voltar">Voltar à sala ${esc(g.cod)}</button>` : ""}</div>
      <form id="sl-form" class="sala-cod-form"><label>Recebeu um código?<input id="sl-cod" maxlength="6" autocomplete="off" autocapitalize="characters" placeholder="Código"></label><button class="btn sec">Entrar</button></form></div>`;
  }
  const telaOrig = MB.telaDesafios;
  MB.telaDesafios = function () {
    telaOrig.apply(this, arguments);
    const topo = document.querySelector(".on-card") || document.querySelector(".dz-topo"); if (!topo || document.querySelector(".sala-card")) return;
    topo.insertAdjacentHTML("beforebegin", card());
    $("sl-criar").onclick = e => tentar(e.currentTarget, () => criar(MB.app.S, false));
    if ($("sl-wifi")) $("sl-wifi").onclick = e => tentar(e.currentTarget, () => criar(MB.app.S, true));
    if ($("sl-voltar")) $("sl-voltar").onclick = () => voltar(guardada());
    $("sl-form").onsubmit = e => { e.preventDefault(); const c = $("sl-cod").value.trim().toUpperCase(); if (!/^[A-Z0-9]{6}$/.test(c)) return MB.ui.aviso("O código tem 6 letras e números."); convite(c, true); };
  };
  // recarregou a pagina (ou caiu) no meio: volta para o mesmo lugar
  function voltar(g) {
    const meu = g && validar(g.meu); if (!meu) return false;
    R = novaSala({ cod: g.cod, chave: g.chave, eu: g.eu === "h" ? "h" : "c", base: g.base, link: g.link, cru: g.meu, meu, cruDele: g.dele, dele: g.dele ? validar(g.dele) : null, n: +g.n || 0, rosto: MB.app.S ? rostoDe(MB.app.S) : rostoLocal() });
    por("oi", {}); telaDaSala(true); pulso(); return true;
  }
  L.voltar = () => voltar(guardada());

  // ---- entrar ----
  async function convite(cod, daCarreira) {
    const g = guardada(); if (g && g.cod === cod && voltar(g)) return;
    palco('<h1>Partida ao vivo</h1><p class="suave">Procurando a sala…</p>');
    const fora = () => { document.body.classList.remove("on-convite"); history.replaceState(null, "", location.pathname); MB.app.atual = null; if (daCarreira) MB.app.irPara("desafios"); else { MB.app.atualizarMenu(); MB.telas.inicio(); } };
    // codigo digitado no PC: procura no site e, se nao achar, no proprio PC
    const bases = noPC && daCarreira ? [SITE, location.origin + "/"] : [location.origin + "/"]; let v = null, usa = null, erro = null;
    for (const b of bases) if (!v) try { v = await pedir(b, { op: "ver", sala: cod }); usa = b; } catch (e) { erro = erro && erro.cod ? erro : e; }
    if (v && v.cheia) { v = null; erro = new Error(ERROS.cheia); }
    if (!v) {
      palco(`<h1>Não deu para entrar</h1><p>${esc(erro.message)}</p><div class="on-bts"><button class="btn" id="sl-dn">Tentar de novo</button><button class="btn sec" id="sl-ini">Ir para o jogo</button></div>`);
      $("sl-dn").onclick = () => convite(cod, daCarreira); $("sl-ini").onclick = fora; return;
    }
    // no celular ligado ao PC de casa os saves sao do dono do PC: o convidado escolhe um clube pronto
    let car = []; if (noSite || noPC) try { car = await (await fetch("/api/saves")).json(); } catch (e) { }
    car.sort((a, b) => b.quando - a.quando); const vis = new Set(); car = car.filter(s => { const k = s.meta.clube + "|" + s.meta.tecnico; return s.meta.clube && !vis.has(k) && vis.add(k); }).slice(0, 6);
    const db = MB.app.db, cor = c => /^#[0-9a-f]{3,8}$/i.test(c || "") ? c : "#444";
    const grupos = [["A", "Série A"], ["B", "Série B"], ["C", "Série C"]].map(([d, n]) => `<optgroup label="${n}">${db.clubes.filter(c => c.div === d).sort((a, b) => a.curto.localeCompare(b.curto, "pt")).map(c => `<option value="c${c.id}">${esc(c.curto)}</option>`).join("")}</optgroup>`).join("");
    palco(`<div class="on-adv"><span class="on-cam" style="background:${cor(v.cor1)};border-color:${cor(v.cor2)}"></span><div><small>${esc(v.tecnico)} chamou você para jogar ao vivo</small><h1>${esc(v.curto)}</h1></div></div>
      <div class="card"><label>Seu nome de técnico<input id="sl-nome" maxlength="40" autocomplete="nickname" value="${esc(localStorage.getItem("mb-nome") || "")}" placeholder="O seu amigo vê este nome"></label>
      <label>Com qual time você joga?<select id="sl-time">${daCarreira && MB.app.S ? `<option value="x">${esc(MB.app.S.clubes[MB.app.S.clubeId].curto)} (a sua carreira)</option>` : car.length ? `<optgroup label="Suas carreiras">${car.map((s, k) => `<option value="s${k}">${esc(s.meta.clube)} (${esc(s.meta.tecnico || "")})</option>`).join("")}</optgroup>` : ""}${grupos}</select></label>
      <div class="on-bts"><button class="btn grande" id="sl-ent">Entrar na sala</button><button class="btn sec" id="sl-nao">Agora não</button></div><p class="peq suave">Nenhuma carreira muda. O seu amigo recebe só o seu nome de técnico e o seu time.</p></div>`);
    $("sl-nao").onclick = fora;
    $("sl-ent").onclick = e => tentar(e.currentTarget, async () => {
      const cn = $("sl-nome"), nome = MB.nomeTecnicoValido ? MB.nomeTecnicoValido(cn.value) : cn.value.trim();
      if (!nome) { cn.classList.add("campo-erro"); cn.focus(); throw new Error("Digite o seu nome de técnico (de 2 a 40 letras)."); }
      localStorage.setItem("mb-nome", nome); await new Promise(r => setTimeout(r, 30));
      const op = $("sl-time").value;
      const S = op === "x" ? MB.app.S : op[0] === "s" ? await carreira(car[+op.slice(1)].slot) : MB.criarMundo(db, +op.slice(1), nome);
      if (op[0] === "c") Object.assign(S.tecnico, rostoLocal());
      const cru = exportar(S); cru.tecnico = nome;
      const meu = validar(cru); if (!meu) throw new Error("Esse time tem poucos jogadores. Escolha outro.");
      const j = await pedir(usa, { op: "entrar", sala: cod, time: cru }), dele = validar(j.time);
      if (!dele) throw new Error("O time do seu amigo veio com defeito. Peça uma sala nova.");
      R = novaSala({ cod, chave: j.chave, eu: "c", base: usa, link: location.origin + location.pathname, cru, meu, cruDele: j.time, dele, rosto: op[0] === "c" ? rostoLocal() : rostoDe(S) });
      guardar(); telaDaSala(true); pulso();
    });
  }
  L.convite = convite;
  async function carreira(slot) {   // abre so para copiar o time: nada volta para o save
    const sv = MB.app.salvar, au = MB.app.salvarAuto, ir = MB.app.irPara, S0 = MB.app.S; MB.app.salvar = async () => { }; MB.app.salvarAuto = () => { }; MB.app.irPara = () => { };
    try { await MB.app.carregar(slot); return MB.app.S; } finally { MB.app.salvar = sv; MB.app.salvarAuto = au; MB.app.irPara = ir; MB.app.S = S0; }
  }
  const iniOrig = MB.app.iniciar;
  MB.app.iniciar = async () => {
    await iniOrig();
    const c = (new URLSearchParams(location.search).get("sala") || "").trim().toUpperCase();
    if (/^[A-Z0-9]{6}$/.test(c)) convite(c);
  };
  // voltou para a aba: conversa na hora
  document.addEventListener("visibilitychange", () => { if (!document.hidden && R && !R.saiu) pulso(); });
})();
