"use strict";
// CRAQUES DA RODADA (PROMPT_DEVS_escalacao.md): jogo de escalacao com os jogadores da Serie A, dentro da carreira.
// Os pontos saem das partidas que o motor ja simula. Nada aqui muda resultado, dinheiro do clube ou confianca, e nada usa MB.rnd/Math.random.
// Estado em S.craques, criado so quando o jogador abre a tela. Precos e pontos guardados em decimos (inteiros).
// Carregado por ultimo: embrulha finalizarPartida, jogarDia, novaTemporada, montarPerguntas, o menu e algumas telas.
(() => {
  const VAGAS = ["GOL", "LAT", "LAT", "ZAG", "ZAG", "MEI", "MEI", "MEI", "ATA", "ATA", "ATA"];
  const QTD = { GOL: 1, LAT: 2, ZAG: 2, MEI: 3, ATA: 3 };
  const NOMEG = { GOL: "Goleiro", LAT: "Lateral", ZAG: "Zagueiro", MEI: "Meia", ATA: "Atacante" };
  const PLG = { GOL: "Goleiros", LAT: "Laterais", ZAG: "Zagueiros", MEI: "Meias", ATA: "Atacantes" };
  const GR = { GOL: "GOL", ZAG: "ZAG", LD: "LAT", LE: "LAT", ATA: "ATA", PD: "ATA", PE: "ATA" };
  const grupo = j => GR[j.p] || "MEI";
  const INICIO = 1000, MAX_MEU = 3, CAP = 1.5;
  // participantes do computador: nome, jeito de escalar e a frase que explica o jeito
  const RIVAIS = [["Só Medalhão FC", "caro", "compra os mais caros"], ["Planilha do Beto", "mando", "estuda a fase e o mando"], ["Garimpo EC", "custo", "caça jogador barato"],
    ["Tia do Pastel", "fase", "vai em quem está voando"], ["Chuteira Furada", "chute", "escala no chute"], ["Zé do Placar", "fase", "vai em quem está voando"],
    ["Mando de Campo AC", "mando", "estuda a fase e o mando"], ["Cofrinho FC", "custo", "caça jogador barato"], ["Na Raça e no Susto", "chute", "escala no chute"]];
  const LANCES = [["g", "Gol", 80], ["a", "Passe para gol", 50], ["sg", "Jogo sem sofrer gol", 50], ["df", "Defesa", 10], ["ch", "Finalização", 8], ["gs", "Gol sofrido", -10], ["am", "Cartão amarelo", -10], ["vm", "Cartão vermelho", -30]];
  const PLURAL = { g: "gols", a: "passes para gol", df: "defesas", ch: "finalizações", gs: "gols sofridos" };
  const hash = (a, b, c) => { let h = (a * 73856093) ^ (b * 19349663) ^ ((c || 0) * 83492791); h = Math.imul(h ^ (h >>> 13), 1274126177); return ((h ^ (h >>> 16)) >>> 0) / 4294967296; };
  const f1 = v => (v / 10).toFixed(1).replace(".", ",").replace("-", "−");
  const sinal = v => (v > 0 ? "+" : "") + f1(v);
  const esc = t => MB.esc(t);
  const ap = j => MB.apelido(j.n);

  // ---------------- estado ----------------
  const naA = (S, cid) => !!S.comps.A && S.comps.A.clubes.includes(cid);
  const jogosR = (S, r) => (S.comps.A.rodadas[r - 1] || []).map(x => S.jogos[typeof x === "object" ? x.id : x]).filter(Boolean);
  // jogo remarcado para bem depois da rodada nao segura o fechamento dela
  const dentro = (S, r, g) => { const d = jogosR(S, r).map(x => x.data).sort(); return Math.abs(MB.difDias(d[Math.floor(d.length / 2)], g.data)) <= 3; };
  const jogosV = (S, r) => jogosR(S, r).filter(g => dentro(S, r, g));
  const acabou = (S, r) => jogosV(S, r).every(g => g.jogado);
  const comecou = (S, r) => jogosV(S, r).some(g => g.jogado);
  const proxR = (S, de) => { for (let r = de; r <= S.comps.A.rodadas.length; r++) if (!comecou(S, r)) return r; return null; };

  const novo = S => {
    const os = [].concat(...S.comps.A.clubes.map(c => MB.elenco(S, c).map(j => MB.ovr(j)))).sort((a, b) => a - b);
    return { v: 1, ano: S.ano, lo: os[Math.floor(os.length * .1)] || 50, hi: os[os.length - 1] || 90, r: proxR(S, 1), fech: false, p: {}, pop: {},
      eu: { ids: VAGAS.map(() => null), cap: null, din: INICIO, tot: 0, h: [] }, riv: RIVAIS.map(() => ({ ids: [], cap: null, din: INICIO, tot: 0, h: [] })), at: null, ult: null };
  };
  const estado = S => {
    if (!S.comps || !S.comps.A) return null;
    if (!S.craques || S.craques.ano !== S.ano) { const hist = S.craques ? S.craques.hist : null; S.craques = novo(S); if (hist) S.craques.hist = hist; }
    return S.craques;
  };
  const K_ = S => S && S.craques && S.craques.ano === S.ano && S.craques.r ? S.craques : null;

  // p[id] = [preco, soma dos pontos, jogos, [ultimos 5], ultima variacao]
  const precoIni = (K, j) => Math.max(10, Math.round(10 * (2 + 18 * Math.pow(MB.clamp((MB.ovr(j) - K.lo) / Math.max(1, K.hi - K.lo), 0, 1), 1.6))));
  const reg = (K, j) => K.p[j.id] || [precoIni(K, j), 0, 0, [], 0];
  const preco = (K, j) => reg(K, j)[0];
  const esperado = p => 15 + p * .28;      // pontos que justificam o preco
  // fase: media dos ultimos jogos; com poucos jogos, pesa o que o preco diz
  const fase = (K, j, n) => { const x = reg(K, j), u = x[3].slice(-n); return (u.reduce((a, b) => a + b, 0) + 2 * esperado(x[0])) / (u.length + 2); };
  const patrimonio = (S, K, t) => t.din + t.ids.reduce((s, id) => s + (id != null && S.jogadores[id] ? preco(K, S.jogadores[id]) : 0), 0);

  const jogoDe = (S, K, cid) => K.r && jogosR(S, K.r).find(g => g.m === cid || g.v === cid);
  const provaveis = S => {
    const r = new Set();
    for (const c of S.comps.A.clubes) {
      const cl = S.clubes[c]; let xi = [];
      try { xi = c === S.clubeId && (cl.escalacao || []).filter(x => x != null).length === 11 ? cl.escalacao : MB.autoEscalar(S, c); } catch (e) { /* clube sem elenco */ }
      for (const id of xi) if (id != null) r.add(id);
    }
    return r;
  };
  // situacao para a rodada do mercado: [prov | duv | fora, texto]
  const situacao = (S, K, j, prov) => {
    const g = jogoDe(S, K, j.c);
    if (!g) return ["fora", "fora da Série A"];
    if (g.jogado || !dentro(S, K.r, g)) return ["fora", g.jogado ? "já jogou" : "jogo adiado"];
    const ok = MB.dispNaData ? MB.dispNaData(S, j, g) : MB.disponivel(j, "A");
    if (!ok) return ["fora", j.lesao > 0 ? "lesionado" : j.conv ? "na seleção" : "suspenso"];
    return prov.has(j.id) ? ["prov", "provável"] : ["duv", "reserva"];
  };
  const candidatos = S => [].concat(...S.comps.A.clubes.map(c => MB.elenco(S, c)));

  // escala 11 com o dinheiro dado, sempre guardando o minimo para as vagas que faltam
  const montar = (S, K, din, nota, prov, meu) => {
    const d = candidatos(S).filter(j => situacao(S, K, j, prov)[0] === "prov").map(j => ({ j, k: grupo(j), p: preco(K, j), n: nota(j) })).sort((a, b) => b.n - a.n || a.j.id - b.j.id);
    const falta = Object.assign({}, QTD), barato = {}, time = []; let meus = 0;
    for (const k in QTD) barato[k] = d.filter(x => x.k === k).map(x => x.p).sort((a, b) => a - b);
    for (const x of d) {
      if (!falta[x.k] || (meu && x.j.c === S.clubeId && meus >= MAX_MEU)) continue;
      let res = 0; for (const k in falta) { const n = falta[k] - (k === x.k ? 1 : 0); if (n > 0) res += n * (barato[k][Math.min(QTD[k] + 1, barato[k].length - 1)] || 10); }
      if (x.p + res > din) continue;
      time.push(x); din -= x.p; falta[x.k]--; if (x.j.c === S.clubeId) meus++;
    }
    const ids = VAGAS.map(() => null); for (const x of time) ids[VAGAS.findIndex((k, i) => k === x.k && ids[i] == null)] = x.j.id;
    const cap = time.filter(x => !meu || x.j.c !== S.clubeId).sort((a, b) => fase(K, b.j, 5) - fase(K, a.j, 5))[0];
    return { ids, din, cap: cap ? cap.j.id : null };
  };
  const NOTA = (S, K, jeito, sem) => ({
    caro: j => preco(K, j), fase: j => fase(K, j, 4), custo: j => fase(K, j, 5) / Math.sqrt(preco(K, j)),
    mando: j => { const g = jogoDe(S, K, j.c); return fase(K, j, 5) + (g && g.m === j.c ? 15 : 0); }, chute: j => hash(j.id, K.r, sem) * 100,
  })[jeito];

  // porcentagem dos times do pais que tem cada jogador (estimativa pelo nivel, pela fase e pela torcida do clube)
  const popularidade = (S, K, prov) => {
    const L = candidatos(S).map(j => ({ j, k: grupo(j), w: Math.exp(MB.clamp((MB.ovr(j) - K.lo) / Math.max(1, K.hi - K.lo), 0, 1.2) * 3.4 + fase(K, j, 5) * .025 + (S.clubes[j.c].rep || 0) / 9000) * (situacao(S, K, j, prov)[0] === "prov" ? 1 : .06) }));
    const tot = {}; for (const x of L) tot[x.k] = (tot[x.k] || 0) + x.w;
    const r = {}; for (const x of L) { const v = Math.round(100 * Math.min(.86, QTD[x.k] * x.w / tot[x.k])); if (v >= 2) r[x.j.id] = v; }
    return r;
  };
  const guardaCh = (K, v) => Object.defineProperty(K, "_pc", { value: v, configurable: true, writable: true, enumerable: false });   // nao vai para o save
  const pop = (S, K) => { const ch = K.r + "|" + S.data; if (!K.fech && K._pc !== ch) { guardaCh(K, ch); K.pop = popularidade(S, K, provaveis(S)); } return K.pop; };

  // ---------------- rodada ----------------
  // quem saiu da Serie A volta a ser moeda
  const vende = (S, K, t) => t.ids.forEach((id, i) => {
    if (id == null) return; const j = S.jogadores[id];
    if (!j || !naA(S, j.c)) { t.din += j ? preco(K, j) : 20; t.ids[i] = null; if (t.cap === id) t.cap = null; }
  });
  // reforco ou troca de emprego pode deixar o time fora da regra: sai o excedente do clube do tecnico
  const cumpreRegra = (S, K, t) => { let n = 0; t.ids.forEach((id, i) => { const j = id != null && S.jogadores[id]; if (j && j.c === S.clubeId) { if (t.cap === id) t.cap = null; if (++n > MAX_MEU) { t.din += preco(K, j); t.ids[i] = null; } } }); };
  const fechar = (S, K) => {
    if (K.fech) return;
    const prov = provaveis(S);
    K.pop = popularidade(S, K, prov); K.fech = true;
    vende(S, K, K.eu); cumpreRegra(S, K, K.eu);
    RIVAIS.forEach((x, i) => {
      const t = K.riv[i], base = NOTA(S, K, x[1], i + 1), m = Math.max(1, ...candidatos(S).map(j => Math.abs(base(j))));
      Object.assign(t, montar(S, K, patrimonio(S, K, t), j => base(j) / m + hash(j.id, K.r, i + 50) * .12, prov, false));
    });
    K.at = { r: K.r, pt: {}, gols: [] };
  };
  const minutos = x => x.entrou != null ? Math.max(1, 93 - x.entrou) : x.saiu ? (x.saiuMin || 60) : 93;
  const pontuar = (S, P, tm, x) => {
    const l = tm.lado, k = grupo(S.jogadores[x.id]), sof = P.placar[1 - l], r = { n: Math.round(x.nota * 10) };
    const pos = (c, v) => { if (v) r[c] = v; };
    pos("g", P.gols.filter(y => y.t === l && y.j === x.id).length); pos("a", P.gols.filter(y => y.t === l && y.a === x.id).length);
    pos("ch", Math.min(3, Math.max(0, (x.chu || 0) - (r.g || 0))));
    if (k !== "MEI" && k !== "ATA" && minutos(x) >= 60 && !sof) r.sg = 1;
    if (x.pos === "GOL") {
      const ini = x.entrou == null ? -1 : x.entrou, fim = x.saiu ? (x.saiuMin || 60) : 999;
      pos("gs", P.gols.filter(y => y.t !== l && y.min > ini && y.min <= fim).length);
      const gks = tm.campo.filter(y => y.pos === "GOL").sort((a, b) => minutos(b) - minutos(a));
      if (gks[0] === x) pos("df", Math.max(0, P.st.alvo[1 - l] - sof));
    }
    if (x.expulso) r.vm = 1; else if (x.cartao === 1) r.am = 1;
    r.t = soma(r);
    return r;
  };
  const soma = r => (r.n - 60) * 2 + LANCES.reduce((s, [c, , v]) => s + (r[c] || 0) * v, 0);
  const total = (K, t, pt) => Math.round(t.ids.reduce((s, id) => s + (id != null && pt[id] ? pt[id].t * (id === t.cap ? CAP : 1) : 0), 0));
  const registrar = (S, g, P) => {
    const K = K_(S); if (!K) return;
    const vale = g.rodada === K.r && dentro(S, K.r, g);
    if (vale && !K.fech) fechar(S, K);
    for (const tm of P.t) for (const x of tm.campo) {
      const j = S.jogadores[x.id]; if (!j || !Number.isFinite(x.nota)) continue;
      const r = pontuar(S, P, tm, x), q = reg(K, j);
      if (vale) K.at.pt[j.id] = r;
      const np = MB.clamp(q[0] + Math.round(MB.clamp((r.t - esperado(q[0])) * .15, -15, 15)), 10, 300);
      // dentro da rodada, o preco novo so entra quando o mercado reabre
      K.p[j.id] = [vale ? q[0] : np, q[1] + r.t, q[2] + 1, q[3].concat(r.t).slice(-5), np - q[0]];
    }
    if (vale) { for (const y of P.gols) K.at.gols.push([y.j, y.a, y.min, y.per, g.id]); torcida(S, K, g, P); }
    if (K.fech && acabou(S, K.r)) encerrar(S, K);
  };
  const classificacao = K => [{ eu: true, nome: "Você", jeito: "", t: K.eu }].concat(K.riv.map((t, i) => ({ nome: RIVAIS[i][0], jeito: RIVAIS[i][2], t })))
    .map(x => Object.assign(x, { tot: x.t.tot, ult: x.t.h[x.t.h.length - 1] || 0 })).sort((a, b) => b.tot - a.tot || (b.eu ? 1 : 0) - (a.eu ? 1 : 0));
  const encerrar = (S, K) => {
    const pt = K.at.pt, antes = classificacao(K).findIndex(x => x.eu) + 1, pAntes = patrimonio(S, K, K.eu);
    for (const t of [K.eu].concat(K.riv)) { const v = total(K, t, pt); t.tot += v; t.h.push(v); }
    for (const id in pt) K.p[id][0] += K.p[id][4];
    const L = Object.keys(pt).map(id => ({ id: +id, t: pt[id].t, k: S.jogadores[id] ? grupo(S.jogadores[id]) : null })).filter(x => x.k).sort((a, b) => b.t - a.t), sel = [];
    for (const k in QTD) sel.push(...L.filter(x => x.k === k).slice(0, QTD[k]).map(x => x.id));
    const dep = classificacao(K), guarda = {}; for (const id of new Set(sel.concat(K.eu.ids.filter(x => x != null)))) if (pt[id]) guarda[id] = pt[id];
    K.ult = { r: K.r, pt: guarda, ids: K.eu.ids.slice(), cap: K.eu.cap, t: K.eu.h[K.eu.h.length - 1], pos: dep.findIndex(x => x.eu) + 1, ant: K.eu.h.length > 1 ? antes : 0, sel, pat: patrimonio(S, K, K.eu) - pAntes,
      venc: dep.slice().sort((a, b) => b.ult - a.ult)[0].nome, visto: false };
    K.at = null; K.fech = false; K.r = proxR(S, K.r + 1);
    if (!K.r) fimDaLiga(S, K); else vende(S, K, K.eu);
  };
  const fimDaLiga = (S, K) => {
    const c = classificacao(K), p = c.findIndex(x => x.eu) + 1;
    K.fim = { pos: p, campeao: c[0].nome };
    if (K.eu.h.some(v => v)) (K.hist = K.hist || []).push({ ano: S.ano, pos: p, tot: K.eu.tot, mel: Math.max(...K.eu.h) });
  };

  // o pais escala os seus jogadores: poupar um muito escalado vira assunto (so noticia e pergunta)
  const torcida = (S, K, g, P) => {
    const tm = P.t.find(t => t.id === S.clubeId); if (!tm) return;
    K.poup = null;
    const foi = new Set(tm.campo.map(x => x.id));
    const j = MB.elenco(S, S.clubeId).filter(x => (K.pop[x.id] || 0) >= 15 && !foi.has(x.id) && MB.disponivel(x, "A")).sort((a, b) => K.pop[b.id] - K.pop[a.id])[0];
    if (!j) return;
    K.poup = { id: j.id, pct: K.pop[j.id], g: g.id };
    if (K.ultNot && K.r - K.ultNot < 4) return;
    K.ultNot = K.r;
    const N = [[`${ap(j)} fica no banco e derruba times pelo Brasil`, `Escalado em ${K.pop[j.id]}% dos times do Craques da Rodada, ${j.n} não saiu do banco. Nas redes, sobrou para o técnico ${S.tecnico.nome}.`],
      [`Zero ponto: ${ap(j)} é poupado e os palpiteiros reclamam`, `Muita gente tinha ${j.n} no Craques da Rodada (${K.pop[j.id]}% dos times). O técnico ${S.tecnico.nome} preferiu preservar o jogador.`]];
    const t = N[Math.floor(hash(j.id, K.r, 3) * N.length)];
    MB.noticia(S, "torcida", t[0], t[1], { jogador: j.id, clube: S.clubeId });
  };

  MB.craques = { estado, fechar, montar, NOTA, provaveis, patrimonio, classificacao, situacao, pop, LANCES, VAGAS, RIVAIS, grupo, preco, soma, total, fase };

  // ---------------- ganchos da logica ----------------
  const finOrig = MB.finalizarPartida;
  MB.finalizarPartida = function (S, P) {
    const r = finOrig.apply(this, arguments);
    try { const g = P && P.jogo; if (g && g.comp === "A" && g.rodada && !g.desafio && !P.sala && !MB._desafioAtivo && !MB._jogoSel && S.jogos[g.id] === g) registrar(S, g, P); } catch (e) { console.error("craques", e); }
    return r;
  };
  // o mercado fecha antes de o primeiro jogo da rodada comecar
  const diaOrig = MB.jogarDia;
  MB.jogarDia = function (S) {
    try { const K = K_(S); if (K && !K.fech && jogosV(S, K.r).some(g => g.data === S.data && !g.jogado)) fechar(S, K); } catch (e) { console.error("craques", e); }
    return diaOrig.apply(this, arguments);
  };
  const ntOrig = MB.novaTemporada;
  MB.novaTemporada = function (S) { const r = ntOrig.apply(this, arguments); try { if (S.craques) estado(S); } catch (e) { console.error("craques", e); } return r; };
  const pergOrig = MB.montarPerguntas;
  if (pergOrig) MB.montarPerguntas = function (S, ctx) {
    const L = pergOrig.apply(this, arguments);
    try {
      const q = S.craques && S.craques.poup;
      if (q && ctx.tipo === "pos" && ctx.g && ctx.g.id === q.g && L.length > 2 && S.jogadores[q.id]) {
        const n = ap(S.jogadores[q.id]); S.craques.poup = null;
        L[L.length - 1] = { k: "craques", p: `${q.pct}% dos times do Craques da Rodada tinham o ${n}, e ele nem entrou. O que você diz a essa gente?`, op: [
          { t: "Que me perdoem, mas eu escalo o meu time, não o deles.", ef: { imprensa: 1 } }, { t: "Eu também levei zero com ele, se serve de consolo.", ef: { torcida: 2 } }, { t: `O ${n} precisava descansar. Na próxima ele compensa.`, ef: { elenco: 1 } }] };
      }
    } catch (e) { console.error("craques", e); }
    return L;
  };

  // ---------------- telas ----------------
  if (typeof document === "undefined" || !MB.app || !MB.telas) return;
  const S_ = () => MB.app.S, T = MB.telas, U = { aba: "time", ord: "media", cabe: true, busca: "" };
  let tSalva;
  const salvar = () => { clearTimeout(tSalva); tSalva = setTimeout(() => { if (MB.app.S && !MB.partida.emAndamento()) MB.app.salvarAuto(); }, 1500); };
  const rosto = (S, j, t) => MB.avatar(j, S.clubes[j.c], t, { uid: "cr" + t });
  const confr = (S, K, j) => { const g = jogoDe(S, K, j.c); if (!g) return ""; const casa = g.m === j.c; return `${casa ? "x" : "em"} ${esc(S.clubes[casa ? g.v : g.m].curto)}`; };
  const confrCurto = (S, K, j) => { const g = jogoDe(S, K, j.c); if (!g) return ""; const casa = g.m === j.c; return `${casa ? "x" : "@"} ${MB.siglaClube(S.clubes[casa ? g.v : g.m])}`; };
  const fechaEm = (S, K) => { const d = jogosV(S, K.r).filter(g => !g.jogado).map(g => g.data).sort()[0]; return d ? `${MB.DIAS[MB.diaSemana(d)]}, ${MB.fmtData(d).split(" ").slice(0, 2).join(" ")}` : ""; };
  const vale = (K, id, r) => Math.round(r.t * (id === K.cap ? CAP : 1));

  // antes do jogo do tecnico, os jogos do mesmo dia ainda nao podem ser revelados
  const visiveis = (S, K) => {
    const pt = K.at.pt, hoje = (S.agenda[S.data] || []).map(id => S.jogos[id]);
    if (!hoje.some(g => !g.jogado && (g.m === S.clubeId || g.v === S.clubeId))) return pt;
    const r = {}; for (const id in pt) { const j = S.jogadores[id], g = j && jogoDe(S, K, j.c); if (g && g.data < S.data) r[id] = pt[id]; }
    return r;
  };
  const slot = (S, K, i, prov) => {
    const id = K.eu.ids[i], j = id != null && S.jogadores[id];
    if (!j) return `<button class="cr-slot vazio" onclick="MB.craques.vaga(${i})" ${K.fech ? "disabled" : ""}><i class="cr-mais">${K.fech ? "–" : "+"}</i><b>${NOMEG[VAGAS[i]]}</b></button>`;
    const pt = K.fech && K.at ? visiveis(S, K)[id] : null, st = situacao(S, K, j, prov), cap = K.eu.cap === id;
    return `<button class="cr-slot" onclick="MB.craques.vaga(${i})"><span class="cr-rosto">${rosto(S, j, 46)}${cap ? '<em class="cr-cap" title="Capitão">C</em>' : ""}${!K.fech && st[0] !== "prov" ? `<em class="cr-al ${st[0]}" title="${st[1]}">!</em>` : ""}</span><b>${esc(ap(j))}</b>
      <small>${K.fech ? (pt ? `<strong class="${pt.t < 0 ? "neg" : ""}">${f1(vale(K.eu, id, pt))}</strong>` : "a jogar") : `${f1(preco(K, j))} · ${confrCurto(S, K, j)}`}</small></button>`;
  };
  const telaTime = (S, K) => {
    const prov = provaveis(S), n = K.eu.ids.filter(x => x != null).length;
    const probl = K.fech ? [] : K.eu.ids.filter(id => id != null && situacao(S, K, S.jogadores[id], prov)[0] === "fora");
    return `<div class="grade g21 cr-grade"><div>
      <div class="cr-barra"><div><span>${K.fech ? "Parcial" : "Moedas livres"}</span><b>${f1(K.fech ? total(K, K.eu, visiveis(S, K)) : K.eu.din)}</b></div><div><span>Patrimônio</span><b>${f1(patrimonio(S, K, K.eu))}</b></div><div><span>Escalados</span><b>${n}/11</b></div></div>
      <div class="cr-campo">${[[8, 9, 10], [5, 6, 7], [1, 3, 4, 2], [0]].map(l => `<div class="cr-linha">${l.map(i => slot(S, K, i, prov)).join("")}</div>`).join("")}</div>
      ${K.fech ? `<p class="peq suave cr-info">Mercado fechado: a ${K.r}ª rodada está em andamento. Ele reabre depois do último jogo.</p>`
        : `<div class="cr-acoes"><button class="btn ${n ? "sec" : ""}" onclick="MB.craques.auto()">Escalar por mim</button>${n ? `<button class="btn sec" onclick="MB.craques.limpar()">Limpar</button>` : ""}</div>
        ${probl.length ? `<p class="cr-aviso">${probl.length === 1 ? `${esc(ap(S.jogadores[probl[0]]))} não joga esta rodada.` : `${probl.length} jogadores do seu time não jogam esta rodada.`} Toque para trocar.</p>` : ""}
        ${n === 11 && K.eu.cap == null ? `<p class="cr-aviso">Falta o capitão: toque num jogador de outro clube e escolha “Fazer capitão”.</p>` : ""}
        <p class="peq suave cr-info">O mercado fecha ${fechaEm(S, K)}, antes do primeiro jogo. O time fica salvo sozinho. Se você não mexer, ele vale de novo na próxima rodada.</p>`}
    </div><div>${cardMeus(S, K)}${K.fech ? "" : cardGarimpo(S, K, prov)}${cardRegras()}</div></div>`;
  };
  const cardMeus = (S, K) => {
    if (!naA(S, S.clubeId)) return "";
    const p = pop(S, K), L = MB.elenco(S, S.clubeId).filter(j => p[j.id]).sort((a, b) => p[b.id] - p[a.id]).slice(0, 5);
    return `<div class="card"><h3>O Brasil escala os seus jogadores</h3>${L.length ? L.map(j => `<div class="cr-pop clicavel" onclick="MB.telas.jogador(${j.id})"><span>${esc(ap(j))}</span><i><u style="width:${p[j.id]}%"></u></i><b>${p[j.id]}%</b></div>`).join("") : '<p class="peq suave">Ainda ninguém de destaque. Boas atuações mudam isso.</p>'}
      <p class="peq suave cr-rod">Porcentagem dos times que têm cada um nesta rodada. Se você poupar um muito escalado, a torcida comenta.</p></div>`;
  };
  const media = (K, j) => { const r = reg(K, j); return r[2] ? Math.round(r[1] / r[2]) : null; };
  const cardGarimpo = (S, K, prov) => {
    const L = candidatos(S).filter(j => j.c !== S.clubeId && reg(K, j)[2] >= 3 && preco(K, j) <= 90 && situacao(S, K, j, prov)[0] === "prov").sort((a, b) => fase(K, b, 5) - fase(K, a, 5)).slice(0, 5);
    return L.length ? `<div class="card"><h3>Baratos em boa fase</h3>${L.map(j => `<div class="cr-gar clicavel" onclick="MB.telas.jogador(${j.id})"><span class="pos ${j.p}">${j.p}</span><span>${esc(ap(j))}<small class="suave">${esc(S.clubes[j.c].curto)}</small></span><b>${f1(media(K, j))}<small class="suave">média</small></b><b>${f1(preco(K, j))}<small class="suave">moedas</small></b></div>`).join("")}
      <p class="peq suave cr-rod">Serve também para o seu clube: toque no nome para ver a ficha e o preço de verdade.</p></div>` : "";
  };
  const DICA = { sg: "goleiro, zagueiro e lateral, com 60 minutos", gs: "goleiro", df: "goleiro", ch: "sem gol, até 3 por jogo" };
  const cardRegras = () => `<details class="card cr-regras"><summary>Como se ganha ponto</summary><table>${LANCES.map(([k, n, v]) => `<tr><td>${n}${DICA[k] ? ` <small class="suave">${DICA[k]}</small>` : ""}</td><td class="num"><b>${sinal(v)}</b></td></tr>`).join("")}
    <tr><td>Nota da partida</td><td class="num"><b>(nota − 6) × 2</b></td></tr></table><p class="peq suave">O capitão vale 1,5 vez. Do clube que você dirige, só ${MAX_MEU} jogadores, e nenhum pode ser capitão: quem escala o time de verdade é você. Quem vai bem fica mais caro, quem vai mal fica mais barato.</p></details>`;

  const linhaPt = (S, pt, id, cap) => {
    const j = S.jogadores[id]; if (!j) return ""; const r = pt[id], c = S.clubes[j.c];
    const det = r ? [`nota ${f1(r.n)}`].concat(LANCES.filter(([k]) => r[k]).map(([k, n]) => `${r[k] > 1 ? r[k] + " " + PLURAL[k] : n.toLowerCase()}`)).join(" · ") : "não jogou";
    return `<div class="cr-pt"><span class="cr-rosto">${rosto(S, j, 34)}${cap ? '<em class="cr-cap">C</em>' : ""}</span><span><b>${esc(ap(j))}</b> <small class="suave">${c ? esc(c.curto) : ""}</small><small class="suave cr-det">${det}</small></span><strong class="${r && r.t < 0 ? "neg" : ""}">${r ? f1(Math.round(r.t * (cap ? CAP : 1))) : "0"}</strong></div>`;
  };
  const telaRodada = (S, K) => {
    const u = K.ult; if (!u) return `<div class="card"><p>Nenhuma rodada encerrada ainda. Escale o time e continue a carreira: os pontos aparecem aqui depois do último jogo.</p></div>`;
    const meus = u.ids.filter(x => x != null), mov = u.ant ? u.ant - u.pos : 0, v = id => (u.pt[id] || { t: 0 }).t * (id === u.cap ? CAP : 1);
    return `<div class="cr-barra fim"><div><span>${u.r}ª rodada</span><b id="cr-conta" data-v="${u.t}">${f1(u.t)}</b></div><div><span>Na liga</span><b>${u.pos}º ${mov ? `<em class="${mov > 0 ? "txt-sobe" : "txt-desce"}">${mov > 0 ? "▲" : "▼"}${Math.abs(mov)}</em>` : ""}</b></div><div><span>Patrimônio</span><b class="${u.pat < 0 ? "txt-desce" : "txt-sobe"}">${sinal(u.pat)}</b></div></div>
      <div class="grade g2 cr-grade"><div class="card"><h3>Seu time</h3>${meus.length ? meus.sort((a, b) => v(b) - v(a)).map(id => linhaPt(S, u.pt, id, id === u.cap)).join("") : '<p class="suave">Você não escalou ninguém nesta rodada.</p>'}</div>
      <div class="card"><h3>Quem mais pontuou em cada posição</h3>${u.sel.map(id => linhaPt(S, u.pt, id)).join("")}<p class="peq suave cr-rod">Melhor da sua liga na rodada: <b>${esc(u.venc)}</b>.</p></div></div>`;
  };
  const telaLiga = (S, K) => `<div class="card"><h3>Liga dos palpiteiros · ${MB.pl(K.eu.h.length, "rodada")}</h3>${K.fim ? `<p><b>${K.fim.pos === 1 ? "Você é o campeão da liga!" : `Fim da liga: você terminou em ${K.fim.pos}º. Campeão: ${esc(K.fim.campeao)}.`}</b></p>` : ""}
    <div class="cr-liga">${classificacao(K).map((x, i) => `<div class="cr-lg ${x.eu ? "eu" : ""}"><b>${i + 1}º</b><span>${esc(x.eu ? S.tecnico.nome : x.nome)}<small class="suave">${x.eu ? "você" : x.jeito}</small></span><span class="num">${f1(x.ult)}<small class="suave">rodada</small></span><span class="num tot">${f1(x.tot)}<small class="suave">total</small></span></div>`).join("")}</div>
    ${(K.hist || []).length ? `<p class="peq suave">Temporadas anteriores: ${K.hist.map(h => `${h.ano}: ${h.pos}º, ${f1(h.tot)} pontos`).join(" · ")}</p>` : ""}</div>`;

  const contar = () => {
    const el = document.getElementById("cr-conta"); if (!el) return;
    const v = +el.dataset.v, t0 = performance.now();
    const q = () => { if (!el.isConnected) return; const k = Math.min(1, (performance.now() - t0) / 1100); el.textContent = f1(Math.round(v * (1 - Math.pow(1 - k, 3)))); if (k < 1) requestAnimationFrame(q); };
    q();
  };
  const tela = () => {
    const S = S_(), K = estado(S); if (!K) return;
    if (!K.r) { if (U.aba === "time") U.aba = "liga"; } else if (!K.fech) { vende(S, K, K.eu); cumpreRegra(S, K, K.eu); }
    const novoRes = U.aba === "rodada" && K.ult && !K.ult.visto;
    MB.ui.tela(`<div class="cab-tela"><h1>Craques da Rodada</h1><span class="suave">${K.r ? `Brasileirão Série A · ${K.r}ª rodada · mercado ${K.fech ? '<b class="txt-desce">fechado</b>' : '<b class="txt-sobe">aberto</b>'}` : "temporada encerrada"}</span><p class="peq suave cr-vale">Só o Brasileirão Série A conta ponto. Copa do Brasil, estadual, Libertadores e Sul-Americana não entram.</p></div>
      <div class="abas cr-abas">${[["time", "Meu time"], ["rodada", "Última rodada"], ["liga", "Liga"]].filter(([k]) => K.r || k !== "time").map(([k, n]) => `<button class="${U.aba === k ? "ativo" : ""}" onclick="MB.craques.aba('${k}')">${n}${k === "rodada" && K.ult && !K.ult.visto && U.aba !== k ? '<i class="cr-novo"></i>' : ""}</button>`).join("")}</div>
      ${{ time: telaTime, rodada: telaRodada, liga: telaLiga }[U.aba](S, K)}`);
    if (novoRes) { K.ult.visto = true; contar(); const b = document.querySelector('#menu button[data-k="craques"] .badge'); if (b) b.remove(); }
  };
  MB.craques.tela = tela;
  MB.craques.aba = k => { U.aba = k; tela(); };
  const refaz = () => { const y = window.scrollY; tela(); window.scrollTo(0, y); salvar(); };   // redesenha sem voltar ao topo

  // ---- mercado de uma vaga ----
  MB.craques.vaga = i => {
    const S = S_(), K = K_(S); if (!K) return; U.i = i; U.busca = "";
    if (!K.fech) return lista();
    const id = K.eu.ids[i]; if (id == null) return;
    const pt = K.at ? visiveis(S, K) : {}; if (pt[id]) MB.ui.modal(`<h2>${K.r}ª rodada</h2>${linhaPt(S, pt, id, id === K.eu.cap)}`); else T.jogador(id);
  };
  const lista = () => {
    const S = S_(), K = K_(S), i = U.i, k = VAGAS[i], at = K.eu.ids[i], atual = at != null && S.jogadores[at], meu = atual && atual.c === S.clubeId;
    MB.ui.modal(`<h2>${atual ? "Trocar " + NOMEG[k].toLowerCase() : PLG[k]}</h2>
      ${atual ? `<div class="cr-atual"><span class="cr-rosto">${rosto(S, atual, 46)}</span><span><b>${esc(ap(atual))}</b><small class="suave">${esc(S.clubes[atual.c].curto)} · vale ${f1(preco(K, atual))}</small></span><div>${K.eu.cap === at ? '<span class="tag-resp">Capitão</span>' : meu ? '<small class="suave">Do seu clube: não pode ser capitão</small>' : `<button class="btn mini" onclick="MB.craques.capitao(${at})">Fazer capitão</button>`}<button class="btn sec mini" onclick="MB.craques.tirar(${i})">Vender</button></div></div>` : ""}
      <div class="cr-filtros"><input id="cr-busca" placeholder="Nome ou clube" value="${esc(U.busca)}" oninput="MB.craques.filtra(this.value)"><div class="seg">${[["media", "Média"], ["preco", "Preço"], ["pop", "Mais escalados"]].map(([o, n]) => `<button class="${U.ord === o ? "ativo" : ""}" onclick="MB.craques.ordem('${o}')">${n}</button>`).join("")}</div>
      <label><input type="checkbox" ${U.cabe ? "checked" : ""} onchange="MB.craques.cabe(this.checked)"> Só os que eu posso pagar</label></div><div id="cr-lista"></div>`);
    linhas();
  };
  const linhas = () => {
    const S = S_(), K = K_(S), i = U.i, k = VAGAS[i], at = K.eu.ids[i], bolso = K.eu.din + (at != null ? preco(K, S.jogadores[at]) : 0), prov = provaveis(S), p = pop(S, K);
    const ja = new Set(K.eu.ids), nMeus = K.eu.ids.filter((id, x) => id != null && x !== i && S.jogadores[id].c === S.clubeId).length, q = U.busca.trim().toLowerCase();
    const med = j => { const m = media(K, j); return m == null ? -999 : m; };
    const L = candidatos(S).filter(j => grupo(j) === k && !ja.has(j.id) && (!U.cabe || preco(K, j) <= bolso) && (!q || (j.n + " " + S.clubes[j.c].curto).toLowerCase().includes(q)))
      .map(j => ({ j, st: situacao(S, K, j, prov) })).filter(x => q || x.st[0] !== "fora")
      .sort((a, b) => (a.st[0] === "prov" ? 0 : 1) - (b.st[0] === "prov" ? 0 : 1) || (U.ord === "preco" ? 0 : U.ord === "pop" ? (p[b.j.id] || 0) - (p[a.j.id] || 0) : med(b.j) - med(a.j)) || preco(K, b.j) - preco(K, a.j)).slice(0, 50);
    document.getElementById("cr-lista").innerHTML = `<p class="peq suave">Você pode gastar até <b>${f1(bolso)}</b> nesta vaga.</p>` + (L.map(({ j, st }) => {
      const r = reg(K, j), caro = r[0] > bolso, lim = j.c === S.clubeId && nMeus >= MAX_MEU;
      return `<div class="cr-op"><span class="clicavel" title="Ver ficha" onclick="MB.telas.jogador(${j.id})">${MB.ui.escudo(S.clubes[j.c], 26)}</span><span><b>${esc(ap(j))}</b><small class="suave">${confr(S, K, j)} · <i class="cr-st ${st[0]}">${st[1]}</i>${p[j.id] >= 5 ? ` · ${p[j.id]}% escalam` : ""}</small></span>
        <span class="num">${r[2] ? f1(media(K, j)) : "–"}<small class="suave">média</small></span><button class="btn mini" ${caro || lim ? "disabled" : ""} title="${lim ? `No máximo ${MAX_MEU} do clube que você dirige` : caro ? "Faltam moedas" : "Escalar"}" onclick="MB.craques.compra(${j.id})">${f1(r[0])}${r[4] && r[2] ? `<i>${r[4] > 0 ? "▲" : "▼"}</i>` : ""}</button></div>`;
    }).join("") || '<p class="suave">Ninguém com esse filtro.</p>');
  };
  MB.craques.filtra = v => { U.busca = v; linhas(); };
  MB.craques.ordem = o => { U.ord = o; lista(); };
  MB.craques.cabe = v => { U.cabe = v; linhas(); };
  MB.craques.tirar = i => { const S = S_(), K = K_(S), id = K.eu.ids[i]; if (K.fech || id == null) return; K.eu.din += preco(K, S.jogadores[id]); K.eu.ids[i] = null; if (K.eu.cap === id) K.eu.cap = null; MB.ui.fecharModal(true); refaz(); };
  MB.craques.compra = id => {
    const S = S_(), K = K_(S), j = S.jogadores[id], i = U.i, at = K.eu.ids[i];
    if (K.fech || !j || VAGAS[i] !== grupo(j) || K.eu.ids.includes(id)) return;
    const din = K.eu.din + (at != null ? preco(K, S.jogadores[at]) : 0) - preco(K, j);
    if (din < 0) return MB.ui.aviso("Faltam moedas para esse jogador.");
    if (j.c === S.clubeId && K.eu.ids.filter((x, n) => x != null && n !== i && S.jogadores[x].c === S.clubeId).length >= MAX_MEU) return MB.ui.aviso(`No máximo ${MAX_MEU} jogadores do clube que você dirige.`);
    K.eu.din = din; K.eu.ids[i] = id; if (at != null && K.eu.cap === at) K.eu.cap = null;
    MB.ui.fecharModal(true); refaz();
  };
  MB.craques.capitao = id => { const S = S_(), K = K_(S); if (K.fech || !K.eu.ids.includes(id) || S.jogadores[id].c === S.clubeId) return; K.eu.cap = id; MB.ui.fecharModal(true); refaz(); };
  MB.craques.auto = () => { const S = S_(), K = K_(S); if (K.fech) return; Object.assign(K.eu, montar(S, K, patrimonio(S, K, K.eu), NOTA(S, K, "fase"), provaveis(S), true)); refaz(); MB.ui.aviso("Time escalado. Toque em quem quiser trocar."); };
  MB.craques.limpar = () => { const S = S_(), K = K_(S); if (K.fech) return; K.eu.din = patrimonio(S, K, K.eu); K.eu.ids = VAGAS.map(() => null); K.eu.cap = null; refaz(); };

  // ---- menu ----
  const IC = '<svg class="ic" viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M8 3 3 6l2 5 2-1v10h10V10l2 1 2-5-5-3a4 4 0 0 1-8 0Z"/><path d="M12 11.5v5M9.5 14h5"/></svg>';
  const irOrig = MB.app.irPara;
  MB.app.irPara = k => {
    if (k !== "craques") return irOrig(k);
    if (MB.partida.emAndamento()) return MB.ui.aviso("A partida está em andamento.");
    irOrig("craques"); const K = S_().craques; U.aba = K && K.ult && !K.ult.visto ? "rodada" : "time"; tela();
  };
  const menuOrig = MB.app.atualizarMenu;
  MB.app.atualizarMenu = () => {
    menuOrig();
    const ref = document.querySelector('#menu button[data-k="clubes"]') || document.querySelector('#menu button[data-k="tabelas"]');
    if (!ref || document.querySelector('#menu button[data-k="craques"]')) return;
    const b = document.createElement("button"), K = S_() && S_().craques;
    b.dataset.k = "craques"; b.className = MB.app.atual === "craques" ? "ativo" : "";
    b.innerHTML = `${IC}<span>Craques da Rodada</span>${K && K.ult && !K.ult.visto ? '<span class="badge">novo</span>' : ""}`;
    b.onclick = () => MB.app.irPara("craques");
    ref.after(b);
  };

  // ---- resumo no Inicio (so para quem ja joga) ----
  const painelOrig = T.painel;
  T.painel = function () {
    const r = painelOrig.apply(this, arguments);
    try {
      const S = S_(), K = K_(S), alvo = document.querySelector("#tela .grade.g21 .card-dir");
      if (K && alvo) {
        const u = K.ult, pos = classificacao(K).findIndex(x => x.eu) + 1, n = K.eu.ids.filter(x => x != null).length;
        alvo.insertAdjacentHTML("afterend", `<div class="card cr-res clicavel" onclick="MB.app.irPara('craques')"><h3>Craques da Rodada</h3><div><span>${u ? `${u.r}ª rodada: <b>${f1(u.t)} pontos</b> · ${pos}º na liga` : `Sua liga começa na ${K.r}ª rodada`}</span><small class="suave">${K.fech ? `${K.r}ª rodada em andamento` : n < 11 ? `${11 - n === 1 ? "Falta 1" : `Faltam ${11 - n}`} para completar o time` : `Time pronto · fecha ${fechaEm(S, K)}`}</small></div></div>`);
      }
    } catch (e) { console.error("craques", e); }
    return r;
  };
  // ---- ficha e elenco: quantos times do pais tem o jogador ----
  const ganchos = () => {
    if (T._craques) return; T._craques = true;
    const jogOrig = T.jogador, elOrig = T.elenco;
    T.jogador = function (id) {
      const r = jogOrig.apply(this, arguments);
      try {
        const S = S_(), K = K_(S), j = S && S.jogadores[id], kp = document.querySelector("#modal-conteudo .perfil-info .kpis");
        if (K && j && kp && naA(S, j.c)) { const p = pop(S, K)[j.id], m = media(K, j); kp.insertAdjacentHTML("beforebegin", `<div class="peq cr-ficha">Craques da Rodada: <b>${f1(preco(K, j))}</b> moedas${m != null ? ` · média <b>${f1(m)}</b>` : ""}${p ? ` · em <b>${p}%</b> dos times` : ""}</div>`); }
      } catch (e) { console.error("craques", e); }
      return r;
    };
    T.elenco = function (cid) {
      const r = elOrig.apply(this, arguments);
      try {
        const S = S_(), K = K_(S);
        if (K && (!cid || cid === S.clubeId) && naA(S, S.clubeId)) {
          const p = pop(S, K);
          document.querySelectorAll("#tela tr[onclick*='MB.telas.jogador(']").forEach(tr => { const id = +tr.getAttribute("onclick").split("(")[1].split(")")[0], td = tr.children[2]; if (td && p[id] >= 5 && !td.querySelector(".cr-tag")) td.insertAdjacentHTML("beforeend", ` <span class="cr-tag" title="Times do Craques da Rodada que têm ele">${p[id]}% escalam</span>`); });
        }
      } catch (e) { console.error("craques", e); }
      return r;
    };
  };
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", () => setTimeout(ganchos, 0)); else ganchos();

  // ---- parciais durante a partida: aba ao lado de "Estatisticas" ----
  // so conta o que ja aconteceu no relogio da partida na tela; o resto entra no fim (senao entregaria os outros resultados)
  const parcial = (S, K, M) => {
    const rot = M.ticks[Math.min(M.ticks.length - 1, Math.max(0, Math.floor(M.relogio)))] || { min: 0, per: 1 }, foi = y => y[3] < rot.per || (y[3] === rot.per && y[2] <= rot.min);
    const vivos = {}; for (const g of jogosV(S, K.r)) if (g.data <= S.data && (g.jogado || g.id === M.jogo.id)) vivos[g.m] = vivos[g.v] = g;
    const gols = K.at.gols.concat(M.P.gols.map(y => [y.j, y.a, y.min, y.per, M.jogo.id])).filter(foi);
    const L = K.eu.ids.filter(id => id != null).map(id => {
      const j = S.jogadores[id], g = vivos[j.c];
      if (!g) return { j, t: null };
      if (g.data < S.data) return { j, t: K.at.pt[id] ? K.at.pt[id].t : 0, txt: "jogo encerrado" };
      const n = gols.filter(y => y[0] === id).length, a = gols.filter(y => y[1] === id).length, txt = [];
      if (n) txt.push(MB.pl(n, "gol")); if (a) txt.push(a > 1 ? a + " passes para gol" : "passe para gol");
      return { j, t: 80 * n + 50 * a, txt: txt.join(" · ") };
    });
    return { L, soma: Math.round(L.reduce((s, x) => s + (x.t || 0) * (x.j.id === K.eu.cap ? CAP : 1), 0)) };
  };
  const iniOrig = MB.partida.iniciar;
  MB.partida.iniciar = function (S, jogo) {
    const r = iniOrig.apply(this, arguments);
    try {
      const K = K_(S), ab = document.getElementById("ab-lado"), lado = document.querySelector(".painel-lado");
      if (!K || !K.fech || !ab || !lado || jogo.desafio || MB._desafioAtivo || jogo.data !== S.data || !K.eu.ids.some(x => x != null) || !jogosV(S, K.r).some(g => g.data === S.data)) return r;
      const b = document.createElement("button"); b.dataset.p = "craques"; b.textContent = "Craques"; ab.appendChild(b);
      lado.insertAdjacentHTML("beforeend", '<div class="pane oculto" data-pane="craques"><div id="cr-vivo"></div></div>');
      b.onclick = () => { ab.querySelectorAll("button").forEach(x => x.classList.toggle("ativo", x === b)); lado.querySelectorAll(".pane").forEach(x => x.classList.toggle("oculto", x.dataset.pane !== "craques")); };
      let ant = "";
      const t = setInterval(() => {
        const M = MB.partida._estado(), box = document.getElementById("cr-vivo");
        if (!M || !box || M.jogo !== jogo || jogo.jogado || !K.at) return clearInterval(t);
        const p = parcial(S, K, M), ch = JSON.stringify(p.L.map(x => [x.j.id, x.t, x.txt])); if (ch === ant) return; ant = ch;
        b.textContent = `Craques ${f1(p.soma)}`;
        box.innerHTML = `<p class="peq suave">Parcial do seu time, só com gols e passes para gol. O resto entra no fim da rodada.</p>` + p.L.sort((a, c) => (c.t || 0) - (a.t || 0)).map(x => { const cap = x.j.id === K.eu.cap; return `<div class="cr-pt"><span class="cr-rosto">${rosto(S, x.j, 30)}${cap ? '<em class="cr-cap">C</em>' : ""}</span><span><b>${esc(ap(x.j))}</b><small class="suave cr-det">${x.t == null ? "ainda vai jogar" : x.txt || "jogo em andamento"}</small></span><strong>${x.t == null ? "–" : f1(Math.round(x.t * (cap ? CAP : 1)))}</strong></div>`; }).join("");
      }, 700);
    } catch (e) { console.error("craques", e); }
    return r;
  };
})();
