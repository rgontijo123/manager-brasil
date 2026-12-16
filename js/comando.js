// Comando do tecnico (PROMPT_DEVS_comando.md, 06/12/2026)
// - planos taticos prontos, taticas A/B, cobradores de bola parada e capitao
// - treino: sugestao do auxiliar e treino da semana para o proximo jogo
// - pedidos a diretoria (verba, patrocinio, obras, comissao tecnica, meta, contrato, amistoso)
// - liga e tribunais (adiamento por convocacao, recurso e efeito suspensivo, audio do VAR, estadio, inscricao continental)
// - convocacoes da selecao nas datas FIFA
// Carregado depois de coletiva.js e antes de app.js: embrulha funcoes que ja existem, sem reescrever.
var MB = globalThis.MB = globalThis.MB || {};

(() => {
  const meuC = S => S.clubes[S.clubeId];
  const nomeJ = j => (MB.apelido ? MB.apelido(j.n) : j.n);
  const arred = v => Math.max(100e3, Math.round(v / 100e3) * 100e3);
  const estado = () => MB._discS || (MB.app && MB.app.S) || null;
  const diasEntre = (a, b) => Math.round((MB.s2d(b) - MB.s2d(a)) / 864e5);
  const receitaAno = (S, c) => { const r = MB.receitaMensal(S, c); return 12 * (r.tv + r.patrocinio + r.socio); };
  const fEco = c => c.fEco || 1;

  // ======================================================================
  // estado e migracao
  // ======================================================================
  MB.comando = S => {
    const k = S.cmd || (S.cmd = {});
    k.pedidos = k.pedidos || [];      // {id, area: "dir"|"liga", tipo, dados, data, resp}
    k.recusas = k.recusas || {};      // tipo -> data em que pode pedir de novo
    k.comissao = k.comissao || {};    // fisico, goleiros, analista, olheiro: true
    k.obras = k.obras || [];          // {tipo, fim, custo}
    k.recursos = k.recursos || [];    // penas que cabem recurso ao Pleno
    k.var = k.var || {};              // jogoId -> true (ja pediu o audio)
    k.insc = k.insc || {};            // LIB/SULA -> {ids, trocas}
    k.conv = k.conv || {};            // "ano-janela" -> {ini, fim, ids}
    k.amistosos = k.amistosos || [];  // {data, adv, feito}
    k.hist = k.hist || [];            // historico de pedidos respondidos (para as telas)
    if (!k.perfil) k.perfil = MB.rnd() < 0.5 ? "pe" : "amb";
    const c = meuC(S);
    c.cobr = c.cobr || {};
    if (S.tecnico && !S.tecnico.contrato) S.tecnico.contrato = { ate: S.ano + 1, sal: arred(Math.pow(c.rep / 1000, 2) * 9e3 * fEco(c)) };
    return k;
  };
  let nPed = 0;
  const novoId = S => (S.cmd.prox = (S.cmd.prox || 0) + 1) + "-" + (++nPed);

  // ======================================================================
  // planos taticos
  // ======================================================================
  MB.PLANOS = [
    { k: "padrao", nome: "Padrão do time", d: "Equilibrado, sem riscos", t: { estilo: "eq", pressao: "media", linha: "media", passe: "misto", ritmo: "normal", largura: "normal", contra: "nao", catimba: "nao" } },
    { k: "fora", nome: "Jogar fora de casa", d: "Linha baixa e saída rápida", t: { estilo: "def", pressao: "media", linha: "baixa", passe: "direto", ritmo: "normal", largura: "normal", contra: "sim", catimba: "nao" } },
    { k: "pressao", nome: "Pressão total", d: "Sufoca o rival, mas cansa e deixa espaço nas costas", t: { estilo: "of", pressao: "alta", linha: "alta", passe: "curto", ritmo: "rapido", largura: "aberto", contra: "nao", catimba: "nao" } },
    { k: "segurar", nome: "Segurar o resultado", d: "Fecha o time e gasta o tempo (rende cartão)", t: { estilo: "def", pressao: "baixa", linha: "baixa", passe: "misto", ritmo: "lento", largura: "fechado", contra: "sim", catimba: "sim" } },
    { k: "toque", nome: "Toque de bola", d: "Posse, paciência e passe curto", t: { estilo: "eq", pressao: "media", linha: "media", passe: "curto", ritmo: "lento", largura: "normal", contra: "nao", catimba: "nao" } },
    { k: "contra", nome: "Contra-ataque", d: "Rende com atacantes rápidos", t: { estilo: "def", pressao: "media", linha: "baixa", passe: "direto", ritmo: "rapido", largura: "aberto", contra: "sim", catimba: "nao" } },
  ];
  const CHAVES = () => ["estilo"].concat(Object.keys(MB.INSTRUCOES));
  MB.planoDe = t => { const T = MB.taticaPadrao(t); return MB.PLANOS.find(p => CHAVES().every(k => p.t[k] === T[k])) || null; };
  MB.aplicarPlano = (c, k) => { const p = MB.PLANOS.find(x => x.k === k); if (p) Object.assign(c.tatica, p.t); return p; };

  // ======================================================================
  // taticas A e B
  // ======================================================================
  const copia = o => JSON.parse(JSON.stringify(o == null ? null : o));
  MB.salvarTaticaAB = (S, slot) => {
    const c = meuC(S);
    c.taticas = c.taticas || {};
    c.taticas[slot] = { tatica: copia(c.tatica), escalacao: (c.escalacao || MB.autoEscalar(S, S.clubeId)).slice(), banco: copia(c.banco || null), ordens: copia(c.ordens || {}), cobr: copia(c.cobr || {}) };
  };
  MB.carregarTaticaAB = (S, slot) => {
    const c = meuC(S), t = c.taticas && c.taticas[slot];
    if (!t) return null;
    c.tatica = copia(t.tatica);
    const ok = id => S.jogadores[id] && S.jogadores[id].c === S.clubeId && MB.disponivel(S.jogadores[id]);
    const form = MB.formPos(c.tatica), esc = t.escalacao.map(id => (ok(id) ? id : null));
    const faltou = [];
    esc.forEach((id, i) => {
      if (id != null) return;
      const cand = MB.elenco(S, S.clubeId).filter(j => MB.disponivel(j) && !esc.includes(j.id)).sort((a, b) => MB.forcaEm(b, form[i]) - MB.forcaEm(a, form[i]))[0];
      esc[i] = cand ? cand.id : null;
      if (t.escalacao[i] != null && S.jogadores[t.escalacao[i]]) faltou.push(nomeJ(S.jogadores[t.escalacao[i]]));
    });
    c.escalacao = esc;
    const banco = (t.banco || []).filter(id => ok(id) && !esc.includes(id));
    c.banco = banco.length >= 7 ? banco : MB.bancoAuto(S, S.clubeId, esc);
    c.ordens = copia(t.ordens || {});
    if (t.cobr) c.cobr = copia(t.cobr);
    return { faltou };
  };

  // ======================================================================
  // cobradores e capitao
  // ======================================================================
  MB.sugestaoCobradores = (S, ids) => {
    const js = ids.map(id => S.jogadores[id]).filter(Boolean), linha = js.filter(j => j.p !== "GOL");
    const top = (lst, f) => lst.slice().sort((a, b) => f(b) - f(a)).slice(0, 2).map(j => j.id);
    const A = (j, k) => MB.attr(j, k);
    return {
      cap: top(js, j => A(j, "lider") * 2 + Math.min(j.i, 34) / 2 + A(j, "consist") + MB.ovr(j) / 8),
      pen: top(linha, j => A(j, "penalti") * 2 + A(j, "final") + A(j, "decisivo") / 2),
      falta: top(linha, j => A(j, "falta") * 2 + A(j, "longe") + A(j, "tecnica") / 2),
      esc: top(linha, j => A(j, "cruz") * 2 + A(j, "passe") + A(j, "tecnica") / 2),
    };
  };
  // usado pelo motor e pelo desenho: o cobrador escolhido, se estiver em campo (senao o 2o; senao o que o auxiliar indica entre os que
  // estao jogando). Vale para os dois times: ate 15/12, sem escolha na tela Batedores, o batedor era sorteado e o centroavante ia bater escanteio.
  const NOTA_COBR = { esc: (A, j) => A(j, "cruz") * 2 + A(j, "passe") + A(j, "tecnica") / 2, falta: (A, j) => A(j, "falta") * 2 + A(j, "longe") + A(j, "tecnica") / 2 };
  MB.cobrador = (P, tm, tipo, excluir) => {
    const lst = tm.humano ? ((P.S.clubes[tm.id].cobr || {})[tipo]) || [] : [];
    for (const id of lst) { const x = tm.campo.find(y => y.id === id && !y.saiu && y.id !== excluir); if (x) return x; }
    const f = NOTA_COBR[tipo]; if (!f) return null;
    let m = null, mv = -1;
    for (const y of tm.campo) { const j = !y.saiu && y.id !== excluir && y.pos !== "GOL" && P.S.jogadores[y.id]; if (!j) continue; const v = f(MB.attr, j) - (tipo === "esc" && (y.pos === "ATA" || y.pos === "ZAG") ? 12 : 0); if (v > mv) { mv = v; m = y; } }   // centroavante e zagueiro sao os alvos na area: so batem se forem muito melhores
    return m;
  };

  // ======================================================================
  // modificadores de jogo (motor.js chama)
  // ======================================================================
  const treinoDo = (P, tm) => { const tj = tm.humano && P.S.cmd && P.S.cmd.treinoJogo; return tj && tj.jogoId === P.jogo.id ? tj.foco : null; };
  MB.modChance = (P, at, origem) => {
    let m = 1;
    const atk = P.t[at], def = P.t[1 - at], fa = treinoDo(P, atk), fd = treinoDo(P, def);
    if (fa === "final") m *= 1.04;
    if (fa === "bola" && (origem === "falta" || origem === "escanteio")) m *= 1.06;
    if (fd === "marcacao") m *= 0.95;
    if (atk.humano && P.S.cmd && P.S.cmd.comissao.analista) m *= 1.02;
    return m;
  };
  MB.modBolaParada = (P, at) => (treinoDo(P, P.t[at]) === "bola" ? 1.06 : 1);
  MB.modLesao = (S, cid) => (cid === S.clubeId && S.cmd && S.cmd.comissao.fisico ? 0.85 : 1);

  // partida: capitao, recuperacao, estadio trocado
  const novaOrig = MB.novaPartida;
  MB.novaPartida = function (S, jogo) {
    if (!S || !jogo) return novaOrig.apply(this, arguments);
    const k = MB.comando(S), c = meuC(S), meu = jogo.m === S.clubeId || jogo.v === S.clubeId;
    const tj = k.treinoJogo;
    if (meu && tj && tj.jogoId === jogo.id && tj.foco === "recuperacao" && !tj.aplicado) {
      tj.aplicado = true;
      for (const j of MB.elenco(S, S.clubeId)) j.cond = Math.min(100, (j.cond == null ? 100 : j.cond) + 8);
    }
    // jogo levado para outro estadio: troca estadio e capacidade so durante a montagem
    const casa = S.clubes[jogo.m], troca = jogo.estadioAlt;
    const antes = troca ? { estadio: casa.estadio, cap: casa.cap } : null;
    if (troca) { casa.estadio = troca.estadio; casa.cap = troca.cap; }
    let P;
    try { P = novaOrig.apply(this, arguments); } finally { if (antes) Object.assign(casa, antes); }
    if (meu && P && P.t) {
      const tm = P.t.find(t => t.id === S.clubeId);
      const cap = (c.cobr.cap || []).map(id => tm.campo.find(x => x.id === id)).find(Boolean);
      if (cap) { tm.capitao = cap.id; for (const x of tm.campo) if (x !== cap) x.dia = (x.dia || 0) + 0.022; }
      if (troca && P.t[0]) P.t[0].mand = !!P.t[0].mand;   // mando continua; so o publico muda
    }
    return P;
  };
  const finOrig = MB.finalizarPartida;
  MB.finalizarPartida = function (S, P) {
    const r = finOrig.apply(this, arguments);
    if (S.cmd && S.cmd.treinoJogo && P && P.jogo && S.cmd.treinoJogo.jogoId === P.jogo.id) S.cmd.treinoJogo = null;
    return r;
  };

  // ======================================================================
  // treino: sugestao do auxiliar
  // ======================================================================
  const CHAVE_POS = { GOL: ["reflexos", "maos", "umx1", "posic"], ZAG: ["marc", "desarme", "cabec", "posic"], LD: ["veloc", "cruz", "desarme", "folego"], LE: ["veloc", "cruz", "desarme", "folego"],
    VOL: ["desarme", "marc", "passe", "posic"], MC: ["passe", "visao", "folego", "tecnica"], MEI: ["passe", "visao", "drible", "tecnica"], PD: ["drible", "veloc", "cruz", "final"], PE: ["drible", "veloc", "cruz", "final"],
    ATA: ["final", "cabec", "semBola", "veloc"] };
  MB.sugestaoTreino = S => {
    const r = {};
    for (const j of MB.elenco(S, S.clubeId)) {
      const ch = CHAVE_POS[j.p] || CHAVE_POS.MC;
      if (j.i >= 31) { r[j.id] = j.p === "GOL" ? "reflexos" : "folego"; continue; }
      r[j.id] = ch.slice().sort((a, b) => MB.attr(j, a) - MB.attr(j, b))[0];   // o mais fraco entre os que importam
    }
    return r;
  };

  // ======================================================================
  // diretoria
  // ======================================================================
  MB.COMISSAO = {
    fisico: { nome: "Preparador físico", efeito: "15% menos lesões no elenco", custo: 70e3 },
    goleiros: { nome: "Preparador de goleiros", efeito: "goleiros até 30 anos evoluem mais rápido", custo: 45e3 },
    analista: { nome: "Analista de desempenho", efeito: "estuda o adversário: +2% de aproveitamento nas chances", custo: 55e3 },
    olheiro: { nome: "Olheiro", efeito: "relatório mensal com 3 nomes para a posição mais carente", custo: 40e3 },
  };
  const custoCom = (c, k) => arred(MB.COMISSAO[k].custo * Math.min(1.6, fEco(c)) * (c.div === "A" ? 1 : 0.6));
  MB.OBRAS = {
    ct: { nome: "Modernizar o CT", meses: 6, pct: 0.04, efeito: "+1 estrela no CT: o elenco evolui 8% mais rápido" },
    base: { nome: "Investir na base", meses: 6, pct: 0.03, efeito: "+1 estrela na base: safras melhores de garotos" },
    estadio: { nome: "Ampliar o estádio", meses: 12, pct: 0.12, efeito: "+12% de lugares" },
  };
  MB.custoObra = (S, tipo) => arred(receitaAno(S, meuC(S)) * MB.OBRAS[tipo].pct);

  const jogosLiga = S => { const c = meuC(S); return MB.jogosDoClube(S, S.clubeId).filter(g => g.comp === c.div && g.jogado).length; };
  const posLiga = S => { const c = meuC(S); if (!["A", "B", "C"].includes(c.div) || !MB.tabela) return null; const t = MB.tabela(S, c.div); const p = t.findIndex(x => x.c === S.clubeId); return p >= 0 && t[0] && t[0].j >= 3 ? p + 1 : null; };
  const janelaAberta = S => { const m = +S.data.slice(5, 7), d = +S.data.slice(8, 10); return m <= 2 || (m === 3 && d <= 5) || (m === 7 && d >= 10) || (m === 8 && d <= 15); };
  MB.metaEmDia = S => { const p = posLiga(S), o = S.temporada && S.temporada.objetivo; return p == null || !o || p <= o.pos; };

  // o que pode ser pedido agora (com motivo quando nao pode)
  MB.pedidosDiretoria = S => {
    const k = MB.comando(S), c = meuC(S), ra = receitaAno(S, c), obj = S.temporada && S.temporada.objetivo;
    const emAnalise = k.pedidos.some(p => p.area === "dir");
    const bloq = t => (k.recusas[t] && k.recusas[t] > S.data ? `Recusado há pouco; dá para pedir de novo em ${MB.fmtData(k.recusas[t])}.` : null);
    const L = [];
    L.push({ tipo: "verba", nome: "Verba para reforços", desc: "A diretoria busca um aporte de parceiros para contratar. A cobrança por resultado aumenta.", ops: [0.04, 0.08, 0.15].map(f => ({ v: arred(ra * f), rot: MB.dinheiro(arred(ra * f)) })), bloq: bloq("verba") });
    L.push({ tipo: "patrocinio", nome: "Renegociar o patrocínio", desc: "Com a campanha boa, o clube tenta um contrato maior com o patrocinador master.", bloq: bloq("patrocinio") || ((c.bonusPat || 1) >= 1.3 ? "O patrocínio já foi renegociado ao máximo nesta fase." : null) });
    for (const [t, o] of Object.entries(MB.OBRAS)) {
      const andamento = k.obras.find(x => x.tipo === t);
      const nivel = { ct: c.ctBonus, base: c.baseBonus, modernizar: c.conforto }[t] || 0, teto = t === "modernizar" ? 5 : 2;   // fase1: modernizar vai ate 5 estrelas
      const max = t === "estadio" ? (c.div !== "A" ? "Só para clube da Série A." : null) : nivel >= teto ? "Já está no nível máximo de investimento." : null;
      L.push({ tipo: "obra_" + t, nome: o.nome, desc: `${o.efeito}. Obra de ${o.meses} meses, custo de ${MB.dinheiro(MB.custoObra(S, t))}.`, bloq: andamento ? `Obra em andamento, termina em ${MB.fmtData(andamento.fim)}.` : max || bloq("obra_" + t) });
    }
    for (const [t, o] of Object.entries(MB.COMISSAO))
      if (!k.comissao[t]) L.push({ tipo: "com_" + t, nome: `Contratar ${o.nome.toLowerCase()}`, desc: `${o.efeito.charAt(0).toUpperCase() + o.efeito.slice(1)}. Salário de ${MB.dinheiro(custoCom(c, t))} por mês.`, bloq: bloq("com_" + t) });
    const rodadas = jogosLiga(S);
    L.push({ tipo: "meta", nome: "Rever a meta da temporada", desc: obj ? `Meta atual: ${obj.texto}. Só até a 10ª rodada da liga, e só se o elenco não for para isso.` : "", bloq: k.metaRevista === S.ano ? "A meta já foi revista nesta temporada." : rodadas > 10 ? "Passou da 10ª rodada da liga." : bloq("meta") });
    L.push({ tipo: "contrato", nome: "Renovar o meu contrato", desc: `Contrato até dezembro de ${S.tecnico.contrato.ate}, salário de ${MB.dinheiro(S.tecnico.contrato.sal)} por mês. A diretoria só renova com a confiança alta e a meta em dia.`, bloq: S.tecnico.contrato.ate > S.ano + 1 ? "Você já tem contrato longo." : bloq("contrato") });
    L.push({ tipo: "amistoso", nome: "Marcar um amistoso", desc: "Ritmo de jogo para quem está sem minutos, numa semana sem partidas. Rende uma pequena bilheteria.", bloq: k.amistosos.some(a => !a.feito) ? "Já há um amistoso marcado." : bloq("amistoso") });
    for (const x of L) if (!x.bloq && emAnalise) x.bloq = "Há um pedido em análise. A diretoria responde um de cada vez.";
    return L;
  };

  MB.pedirDiretoria = (S, tipo, dados = {}) => {
    const k = MB.comando(S);
    const it = MB.pedidosDiretoria(S).find(x => x.tipo === tipo);
    if (!it) return { ok: false, msg: "Pedido indisponível." };
    if (it.bloq) return { ok: false, msg: it.bloq };
    // comissao e amistoso respondem rapido; o resto leva de 2 a 7 dias
    const dias = tipo === "amistoso" || tipo.startsWith("com_") ? 2 : MB.rint(2, 7);
    k.pedidos.push({ id: novoId(S), area: "dir", tipo, dados, data: S.data, resp: MB.addDias(S.data, dias), nome: it.nome + (dados.rot ? ` (${dados.rot})` : "") });
    return { ok: true, msg: `Pedido enviado à diretoria: ${it.nome.toLowerCase()}. A resposta chega até ${MB.fmtData(MB.addDias(S.data, dias))}.` };
  };
  MB.dispensarComissao = (S, t) => { const k = MB.comando(S); if (!k.comissao[t]) return; delete k.comissao[t]; MB.mensagem(S, "Diretoria", `${MB.COMISSAO[t].nome} dispensado`, `A diretoria acertou a saída do ${MB.COMISSAO[t].nome.toLowerCase()}. O salário sai da folha a partir deste mês.`); };

  const FALA = { pe: "A diretoria, conhecida pelo pé no chão,", amb: "A diretoria, que quer ver o clube grande,", };
  function responderDiretoria(S, p) {
    const k = S.cmd, c = meuC(S), conf = S.confianca, amb = k.perfil === "amb", obj = S.temporada && S.temporada.objetivo;
    let ok = false, txt = "", noticia = null;
    const recusa = (t, dias = 30) => { k.recusas[p.tipo] = MB.addDias(S.data, dias); txt = t; };
    if (p.tipo === "verba") {
      const v = p.dados.v, ra = receitaAno(S, c), f = v / Math.max(1, ra);
      const pr = MB.clamp(0.35 + (conf - 50) / 100 + (amb ? 0.15 : -0.05) + (janelaAberta(S) ? 0.1 : -0.05) - f * 2 + (c.caixa > v * 2 ? 0.1 : c.caixa < 0 ? -0.25 : -0.05), 0.03, 0.9);
      if (MB.chance(pr)) {
        ok = true; c.caixa += v; S.confianca = MB.clamp(conf - 2, 0, 100);
        txt = `${FALA[k.perfil]} conseguiu um aporte de ${MB.dinheiro(v)} com parceiros. O dinheiro já está no caixa. O presidente avisa: agora a cobrança por resultado é maior.`;
        noticia = [`${c.curto} ganha reforço no caixa para contratar`, `Diretoria do ${c.curto} libera ${MB.dinheiro(v)} para reforços a pedido de ${S.tecnico.nome}.`];
      } else recusa(conf < 45 ? `O presidente ouviu o pedido, mas disse que, com a confiança no trabalho baixa, não vai buscar dinheiro agora. "Primeiro os resultados."` : c.caixa < 0 ? `Com o caixa no vermelho, não há como buscar aporte. A diretoria pede que você venda antes de contratar.` : `Não houve acordo com os parceiros pelo valor pedido. Tente um valor menor ou volte a falar depois de alguma venda.`);
    } else if (p.tipo === "patrocinio") {
      const pos = posLiga(S), bem = pos != null && obj ? pos <= obj.pos : true;
      const pr = MB.clamp(0.3 + (conf - 50) / 100 + (bem ? 0.2 : -0.15) + (S.torcida - 50) / 200, 0.05, 0.85);
      if (MB.chance(pr)) {
        const ant = c.bonusPat || 1, novo = Math.min(1.3, ant + 0.08 + MB.rnd() * 0.04);
        c.bonusPat = novo; ok = true;
        const r = MB.receitaMensal(S, c).patrocinio;
        txt = `O patrocinador master aceitou rever o contrato: o patrocínio sobe ${Math.round((novo / ant - 1) * 100)}%, para cerca de ${MB.dinheiro(r)} por mês.`;
        noticia = [`${c.curto} renova com o patrocinador e ganha mais`, `Com a boa fase, o ${c.curto} melhora o contrato do patrocínio master.`];
        k.recusas.patrocinio = MB.addDias(S.data, 120);
      } else recusa(bem ? "O patrocinador quer esperar o fim do turno antes de mexer no contrato." : "Com a campanha abaixo da meta, o patrocinador não quis conversar agora.", 60);
    } else if (p.tipo.startsWith("obra_")) {
      const t = p.tipo.slice(5), o = MB.OBRAS[t], custo = MB.custoObra(S, t);
      const pr = MB.clamp(0.5 + (conf - 50) / 100 + (amb ? 0.1 : 0) + (c.caixa > custo * 2 ? 0.2 : c.caixa > custo * 1.2 ? 0 : -0.45), 0.03, 0.92);
      if (MB.chance(pr)) {
        ok = true; c.caixa -= custo;
        const fim = MB.addDias(S.data, o.meses * 30);
        k.obras.push({ tipo: t, fim, custo });
        txt = `Aprovado: ${o.nome.toLowerCase()}. Investimento de ${MB.dinheiro(custo)}, já descontado do caixa. A obra termina por volta de ${MB.fmtData(fim)}.`;
        noticia = [`${c.curto} anuncia obra: ${o.nome.toLowerCase()}`, `O ${c.curto} investe ${MB.dinheiro(custo)}. ${o.efeito.charAt(0).toUpperCase() + o.efeito.slice(1)}.`];
      } else recusa(c.caixa < custo * 1.2 ? `O caixa não comporta ${MB.dinheiro(custo)} agora. A obra fica para quando as contas melhorarem.` : "O conselho deliberativo adiou a votação da obra. Volte a falar em um mês.", 45);
    } else if (p.tipo.startsWith("com_")) {
      const t = p.tipo.slice(4), o = MB.COMISSAO[t], custo = custoCom(c, t);
      if (c.caixa > custo * 6 || (c.caixa > 0 && MB.chance(0.6))) {
        ok = true; k.comissao[t] = true;
        txt = `Contratado o ${o.nome.toLowerCase()}, com salário de ${MB.dinheiro(custo)} por mês. Efeito: ${o.efeito}.`;
      } else recusa(`Com o caixa como está, a diretoria não quer aumentar a folha agora.`);
    } else if (p.tipo === "meta") {
      const nova = MB.objetivo(S, S.clubeId), atual = obj;
      if (atual && nova.pos > atual.pos && nova.div === atual.div) {
        ok = true; S.temporada.objetivo = nova; k.metaRevista = S.ano; S.confianca = MB.clamp(conf - 5, 0, 100);
        txt = `A diretoria analisou o elenco e concordou: a nova meta é ${nova.texto}. Mas o pedido pegou mal no conselho (confiança −5).`;
      } else { recusa(`A diretoria entende que o elenco é para ${atual ? atual.texto : "a meta atual"}. A meta continua a mesma.`, 9999); k.metaRevista = S.ano; }
    } else if (p.tipo === "contrato") {
      if (conf >= 70 && MB.metaEmDia(S)) {
        ok = true; const ct = S.tecnico.contrato; ct.ate += 1; ct.sal = arred(ct.sal * 1.2); S.confianca = MB.clamp(conf + 3, 0, 100);
        txt = `Renovado! Novo contrato até dezembro de ${ct.ate}, com salário de ${MB.dinheiro(ct.sal)} por mês. O presidente diz que confia no projeto.`;
        noticia = [`${c.curto} renova com ${S.tecnico.nome}`, `${S.tecnico.nome} ganha contrato até ${ct.ate}.`];
      } else recusa(conf < 70 ? `A diretoria prefere esperar: a confiança no trabalho está em ${Math.round(conf)}%. "Vamos conversar no fim da temporada."` : "Com a meta atrasada na tabela, a diretoria não quer renovar agora.", 60);
    } else if (p.tipo === "amistoso") {
      const data = dataAmistoso(S);
      if (data) {
        const adv = advAmistoso(S);
        ok = true; k.amistosos.push({ data, adv: adv.id, feito: false });
        txt = `Amistoso marcado: ${c.curto} x ${adv.curto}, em ${MB.fmtData(data)}, no ${c.estadio || "estádio do clube"}. Use para dar ritmo a quem está sem jogar.`;
      } else recusa("Não há semana livre nos próximos 40 dias. O calendário está cheio.", 20);
    }
    k.hist.unshift({ nome: p.nome, data: S.data, ok, txt });
    k.hist.length = Math.min(k.hist.length, 30);
    MB.mensagem(S, "Diretoria", `${ok ? "Pedido aprovado" : "Pedido recusado"}: ${p.nome.toLowerCase()}`, txt);
    if (noticia && MB.noticia) MB.noticia(S, "chegada", noticia[0], noticia[1], { clube: S.clubeId });
  }

  // amistoso: primeira data sem jogo do clube 3 dias antes e depois, a partir de depois de amanha
  function dataAmistoso(S) {
    const jogos = MB.jogosDoClube(S, S.clubeId).filter(g => !g.jogado).map(g => g.data);
    for (let d = 3; d <= 40; d++) {
      const x = MB.addDias(S.data, d);
      if (jogos.every(g => Math.abs(diasEntre(g, x)) > 3)) return x;
    }
    return null;
  }
  function advAmistoso(S) {
    const c = meuC(S);
    const lst = Object.values(S.clubes).filter(x => x.id !== c.id && ["B", "C", "D"].includes(x.div) && x.rep < c.rep && MB.elenco(S, x.id).length >= 16);
    return MB.pick(lst.length ? lst : Object.values(S.clubes).filter(x => x.id !== c.id && x.div === c.div));
  }
  function jogarAmistoso(S, a) {
    a.feito = true;
    const c = meuC(S), adv = S.clubes[a.adv];
    try {
      const g = { id: "ami-" + S.data, m: S.clubeId, v: a.adv, comp: "AMI", data: S.data, neutro: false };
      const P = MB.novaPartida(S, g, { texto: false }); P.auto = true;
      MB.simularTudo(P);
      const tm = P.t[0], jogaram = tm.campo.map(x => S.jogadores[x.id]).filter(Boolean);
      for (const j of jogaram) { j.moral = MB.clamp((j.moral || 70) + 2, 0, 100); j.fad = Math.max(0, (j.fad || 0) - 2); }
      const renda = arred(P.publico * 25 * fEco(c) * 0.5);
      c.caixa += renda;
      const ruins = jogaram.filter(j => (j.est && j.est.j || 0) < 3).map(nomeJ).slice(0, 5);
      MB.mensagem(S, "Departamento de futebol", `Amistoso: ${c.curto} ${P.placar[0]} x ${P.placar[1]} ${adv.curto}`,
        `O amistoso contra o ${adv.curto} terminou ${P.placar[0]} a ${P.placar[1]}, com ${P.publico.toLocaleString("pt-BR")} torcedores e renda de ${MB.dinheiro(renda)}. ${ruins.length ? `Ganharam ritmo: ${ruins.join(", ")}.` : "O time titular ganhou ritmo."} Quem jogou ficou com a moral um pouco maior.`);
    } catch (e) {
      MB.mensagem(S, "Departamento de futebol", "Amistoso cancelado", `O amistoso contra o ${adv ? adv.curto : "adversário"} foi cancelado por problemas no gramado.`);
    }
  }

  // ======================================================================
  // convocacoes (datas FIFA)
  // ======================================================================
  const JANELAS = [["03-23", "03-31"], ["09-21", "09-29"], ["10-05", "10-13"], ["11-09", "11-17"]];
  MB.janelasFIFA = ano => JANELAS.map(([a, b], i) => ({ key: ano + "-" + i, ini: `${ano}-${a}`, fim: `${ano}-${b}` }));
  function convocar(S, jn) {
    const k = S.cmd;
    const br = Object.values(S.jogadores).filter(j => j.c != null && j.nac === "Brasil" && !(j.lesao > 0)).sort((a, b) => MB.ovr(b) - MB.ovr(a)).slice(0, 26);
    const ids = br.filter(j => MB.ovr(j) >= 80 && S.clubes[j.c] && ["A", "B", "C"].includes(S.clubes[j.c].div)).map(j => j.id);
    for (const id of ids) S.jogadores[id].conv = { ini: jn.ini, fim: jn.fim };
    k.conv[jn.key] = { ini: jn.ini, fim: jn.fim, ids };
    const meus = ids.filter(id => S.jogadores[id].c === S.clubeId);
    if (meus.length) {
      const jogos = MB.jogosDoClube(S, S.clubeId).filter(g => !g.jogado && g.data >= jn.ini && g.data <= jn.fim);
      MB.mensagem(S, "Departamento de futebol", `Convocação da Seleção: ${meus.length} ${meus.length === 1 ? "jogador" : "jogadores"}`,
        `A CBF convocou ${meus.map(id => S.jogadores[id].n).join(", ")} para a Data FIFA de ${MB.fmtData(jn.ini)} a ${MB.fmtData(jn.fim)}. ${jogos.length ? `O clube tem ${jogos.length} ${jogos.length === 1 ? "jogo" : "jogos"} nesse período (${jogos.map(g => `${S.clubes[g.m].curto} x ${S.clubes[g.v].curto}`).join(", ")}). Se faltar gente importante, peça o adiamento em Liga e tribunais.` : "O clube não joga nesse período."}`);
      if (MB.noticia) MB.noticia(S, "chegada", `Seleção convoca ${meus.length > 1 ? meus.length + " jogadores" : nomeJ(S.jogadores[meus[0]])} do ${meuC(S).curto}`, `A lista para a Data FIFA tem ${ids.length} ${ids.length === 1 ? "nome" : "nomes"} de clubes brasileiros.`, { clube: S.clubeId });
    }
  }
  const convocado = (S, j) => j.conv && S && S.data >= j.conv.ini && S.data <= j.conv.fim;

  // ======================================================================
  // inscricao nas copas continentais
  // ======================================================================
  const CONT = ["LIB", "SULA"];
  const jogaComp = (S, comp) => MB.jogosDoClube(S, S.clubeId).some(g => g.comp === comp);
  const estreou = (S, comp) => MB.jogosDoClube(S, S.clubeId).some(g => g.comp === comp && g.jogado);
  MB.inscricao = (S, comp) => {
    const k = MB.comando(S);
    if (!jogaComp(S, comp)) return null;
    if (!k.insc[comp] || k.insc[comp].ano !== S.ano) k.insc[comp] = { ano: S.ano, ids: MB.elenco(S, S.clubeId).map(j => j.id).slice(0, 50), trocas: 3 };
    return k.insc[comp];
  };
  MB.inscrever = (S, comp, id, sim) => {
    const L = MB.inscricao(S, comp); if (!L) return { ok: false, msg: "O clube não disputa essa competição." };
    if (!sim) { L.ids = L.ids.filter(x => x !== id); return { ok: true, msg: `${nomeJ(S.jogadores[id])} saiu da lista. A vaga fica livre.` }; }
    if (L.ids.includes(id)) return { ok: true, msg: "Já inscrito." };
    if (L.ids.length >= 50) return { ok: false, msg: "A lista já tem 50 nomes. Retire alguém antes." };
    if (estreou(S, comp)) { if (L.trocas <= 0) return { ok: false, msg: "As 3 trocas permitidas depois da estreia já foram usadas." }; L.trocas--; }
    L.ids.push(id);
    return { ok: true, msg: `${nomeJ(S.jogadores[id])} inscrito ${comp === "LIB" ? "na Libertadores" : "na Sul-Americana"}.${estreou(S, comp) ? ` Restam ${L.trocas} trocas.` : ""}` };
  };
  const naLista = (S, j, comp) => { const L = S.cmd && S.cmd.insc && S.cmd.insc[comp]; return !L || L.ano !== S.ano || L.ids.includes(j.id); };

  // disponivel: convocado na Data FIFA e nao inscrito na copa continental tambem nao jogam
  const dispOrig = MB.disponivel;
  MB.disponivel = function (j, comp) {
    if (!dispOrig.apply(this, arguments)) return false;
    const S = estado();
    if (!S || !j) return true;
    if (convocado(S, j)) return false;
    if (j.c === S.clubeId && S.cmd && S.cmd.insc) {
      let c = typeof comp === "string" ? comp : MB.compCtx;
      if (!c && MB.compAlvo) c = MB.compAlvo(S, j.c);
      if (CONT.includes(c) && !naLista(S, j, c)) return false;
    }
    return true;
  };

  // ======================================================================
  // liga e tribunais
  // ======================================================================
  // recursos: depois de cada julgamento com pena extra para jogador do usuario
  const julgarOrig = MB.julgar;
  MB.julgar = S => {
    const vence = (S.julgamentos || []).filter(t => t.data <= S.data && t.clube === S.clubeId);
    const antes = vence.map(t => { const j = S.jogadores[t.jog]; return j ? MB.discDe(j, t.comp).susp : 0; });
    julgarOrig(S);
    if (!vence.length) return;
    const k = MB.comando(S);
    vence.forEach((t, i) => {
      const j = S.jogadores[t.jog]; if (!j) return;
      const extra = MB.discDe(j, t.comp).susp - antes[i];
      if (extra > 0) k.recursos.push({ id: novoId(S), jog: t.jog, comp: t.comp, extra, ate: MB.addDias(S.data, 3), rival: t.rival });
    });
  };

  MB.pedidosLiga = S => {
    const k = MB.comando(S), c = meuC(S), L = [];
    const pend = tipo => k.pedidos.some(p => p.area === "liga" && p.tipo === tipo.split(":")[0] && p.chave === tipo);
    const proximos = MB.jogosDoClube(S, S.clubeId).filter(g => !g.jogado && g.data > S.data);
    // adiamento: convocados titulares ou jogo continental a menos de 48 h
    for (const g of proximos.filter(g => diasEntre(S.data, g.data) >= 2 && diasEntre(S.data, g.data) <= 45 && !CONT.includes(g.comp) && !g.adiado)) {
      const titulares = new Set(c.escalacao || []);
      const conv = MB.elenco(S, S.clubeId).filter(j => j.conv && g.data >= j.conv.ini && g.data <= j.conv.fim);
      const convTit = conv.filter(j => titulares.has(j.id) || MB.ovr(j) >= 80);
      const cont = proximos.find(x => x !== g && CONT.includes(x.comp) && Math.abs(diasEntre(x.data, g.data)) <= 2);
      if (convTit.length >= 2 || cont) {
        const motivo = convTit.length >= 2 ? `${convTit.length} titulares convocados (${convTit.map(nomeJ).join(", ")})` : `jogo da ${cont.comp === "LIB" ? "Libertadores" : "Sul-Americana"} em ${MB.fmtData(cont.data)}, menos de 48 horas de diferença`;
        L.push({ tipo: "adiar", chave: "adiar:" + g.id, g, nome: `Adiar ${S.clubes[g.m].curto} x ${S.clubes[g.v].curto} (${MB.fmtData(g.data)})`, desc: `Motivo: ${motivo}.`, pend: pend("adiar:" + g.id) });
      }
    }
    // recursos
    for (const r of k.recursos.filter(r => r.ate >= S.data && !r.pedido)) {
      const j = S.jogadores[r.jog]; if (!j) continue;
      L.push({ tipo: "recurso", chave: "recurso:" + r.id, r, nome: `Recorrer da pena de ${nomeJ(j)}`, desc: `${r.extra} ${r.extra === 1 ? "jogo" : "jogos"} a mais${MB.nomeCompDisc ? " (" + MB.nomeCompDisc(r.comp) + ")" : ""}, pela expulsão contra o ${r.rival}. Prazo: ${MB.fmtData(r.ate)}. Com efeito suspensivo, ele joga até o recurso ser julgado.` });
    }
    // audio do VAR: jogo dos ultimos 3 dias sem vitoria
    for (const g of MB.jogosDoClube(S, S.clubeId).filter(g => g.jogado && g.comp !== "AMI" && diasEntre(g.data, S.data) <= 3 && !k.var[g.id])) {
      const meus = g.m === S.clubeId ? g.gm : g.gv, deles = g.m === S.clubeId ? g.gv : g.gm;
      if (meus > deles) continue;
      // so cabe pedir se o VAR decidiu algum lance contra o seu time (var.js guarda em g.var)
      const contra = (g.var || []).filter(r => r.lado < 0);
      if (!contra.length) continue;
      const lc = contra[contra.length - 1];
      L.push({ tipo: "var", chave: "var:" + g.id, g, nome: `Pedir o áudio do VAR: ${S.clubes[g.m].curto} ${g.gm} x ${g.gv} ${S.clubes[g.v].curto}`, desc: `O lance: ${lc.motivo} aos ${lc.min}'. A comissão de arbitragem divulga o áudio. Se admitir erro, a torcida e a imprensa ficam do seu lado; se não, a imprensa critica a reclamação.`, pend: pend("var:" + g.id) });
    }
    // mudar o estadio de um jogo em casa grande
    const alt = estadioMaior(S);
    if (alt) for (const g of proximos.filter(g => g.m === S.clubeId && !g.neutro && !g.estadioAlt && diasEntre(S.data, g.data) >= 4 && diasEntre(S.data, g.data) <= 30 && grandeJogo(S, g)).slice(0, 3))
      L.push({ tipo: "estadio", chave: "estadio:" + g.id, g, alt, nome: `Levar ${c.curto} x ${S.clubes[g.v].curto} (${MB.fmtData(g.data)}) para o ${alt.estadio}`, desc: `${alt.estadio} tem ${alt.cap.toLocaleString("pt-BR")} lugares, contra ${(c.cap || 0).toLocaleString("pt-BR")} do ${c.estadio}. Aluguel de ${MB.dinheiro(aluguel(c))}; a bilheteria tende a ser bem maior.`, pend: pend("estadio:" + g.id) });
    return L;
  };
  const aluguel = c => arred(350e3 * fEco(c));
  const grandeJogo = (S, g) => { const v = S.clubes[g.v]; return v.rep >= 5000 || (MB.classico && MB.classico(g.m, g.v)) || ["CDB", "LIB", "SULA"].includes(g.comp); };
  function estadioMaior(S) {
    const c = meuC(S), uf = MB.ufDoClube && MB.ufDoClube(c);
    if (!uf) return null;
    const lst = Object.values(S.clubes).filter(x => x.id !== c.id && x.cap > (c.cap || 0) * 1.25 && MB.ufDoClube(x) === uf && x.estadio && x.estadio !== c.estadio).sort((a, b) => b.cap - a.cap);
    return lst[0] ? { estadio: lst[0].estadio, cap: lst[0].cap, dono: lst[0].id } : null;
  }

  MB.pedirLiga = (S, chave, efeito) => {
    const k = MB.comando(S);
    const it = MB.pedidosLiga(S).find(x => x.chave === chave);
    if (!it) return { ok: false, msg: "Pedido indisponível." };
    if (it.pend) return { ok: false, msg: "Esse pedido já está em análise." };
    let resp, quem;
    if (it.tipo === "adiar") { resp = MB.addDias(S.data, Math.min(3, Math.max(1, diasEntre(S.data, it.g.data) - 1))); quem = ["A", "B", "C", "CDB"].includes(it.g.comp) ? "a CBF" : "a federação"; }
    else if (it.tipo === "recurso") { it.r.pedido = true; it.r.efeito = !!efeito; resp = MB.addDias(S.data, efeito ? 2 : 10); quem = "o Pleno do STJD"; }
    else if (it.tipo === "var") { k.var[it.g.id] = true; resp = MB.addDias(S.data, 1); quem = "a comissão de arbitragem da CBF"; }
    else if (it.tipo === "estadio") { resp = MB.addDias(S.data, 2); quem = "a federação"; }
    k.pedidos.push({ id: novoId(S), area: "liga", tipo: it.tipo, chave, dados: { g: it.g && it.g.id, r: it.r && it.r.id, alt: it.alt, efeito: !!efeito }, data: S.data, resp, nome: it.nome });
    if (it.tipo === "adiar" && MB.noticia) MB.noticia(S, "chegada", `${meuC(S).curto} pede adiamento do jogo contra o ${S.clubes[it.g.m === S.clubeId ? it.g.v : it.g.m].curto}`, `${it.desc} O pedido está com ${quem}.`, { clube: S.clubeId });
    return { ok: true, msg: `Pedido enviado: ${quem} responde até ${MB.fmtData(resp)}.` };
  };

  function responderLiga(S, p) {
    const k = S.cmd, c = meuC(S);
    let ok = false, txt = "", titulo = p.nome;
    if (p.tipo === "adiar") {
      const g = S.jogos[p.dados.g];
      if (!g || g.jogado) return;
      const nova = MB.chance(0.6) ? novaData(S, g) : null;
      if (nova) {
        ok = true;
        const velha = g.data;
        S.agenda[velha] = (S.agenda[velha] || []).filter(id => id !== g.id);
        (S.agenda[nova] = S.agenda[nova] || []).push(g.id);
        g.data = nova; g.adiado = velha;
        txt = `Pedido aceito. ${S.clubes[g.m].curto} x ${S.clubes[g.v].curto} passou de ${MB.fmtData(velha)} para ${MB.fmtDataLonga(nova)}.`;
        if (MB.noticia) MB.noticia(S, "chegada", `Jogo entre ${S.clubes[g.m].curto} e ${S.clubes[g.v].curto} é adiado`, txt, { clube: S.clubeId });
      } else txt = `Pedido negado: o jogo ${S.clubes[g.m].curto} x ${S.clubes[g.v].curto} fica mantido para ${MB.fmtData(g.data)}. "O regulamento não prevê adiamento por esse motivo."`;
    } else if (p.tipo === "recurso") {
      const r = k.recursos.find(x => x.id === p.dados.r), j = r && S.jogadores[r.jog];
      if (!r || !j) return;
      const d = MB.discDe(j, r.comp);
      if (p.dados.efeito && !r.efeitoDecidido) {
        // primeira resposta: o efeito suspensivo
        r.efeitoDecidido = true;
        if (MB.chance(0.45)) {
          r.congelado = Math.min(r.extra, d.susp); d.susp -= r.congelado; MB.syncSusp(j);
          ok = true; titulo = `Efeito suspensivo para ${nomeJ(j)}`;
          txt = `O presidente do STJD concedeu efeito suspensivo: ${j.n} está liberado até o julgamento do recurso no Pleno, previsto para ${MB.fmtData(MB.addDias(S.data, 10))}.`;
        } else { titulo = `Efeito suspensivo negado`; txt = `O STJD negou o efeito suspensivo: ${j.n} cumpre a pena enquanto o recurso não é julgado (${MB.fmtData(MB.addDias(S.data, 10))}).`; }
        k.pedidos.push({ id: novoId(S), area: "liga", tipo: "recurso", chave: p.chave + ":pleno", dados: { r: r.id, efeito: false }, data: S.data, resp: MB.addDias(S.data, 10), nome: `Recurso de ${nomeJ(j)} no Pleno` });
        MB.mensagem(S, "Departamento jurídico", titulo, txt);
        k.hist.unshift({ nome: titulo, data: S.data, ok, txt });
        return;
      }
      const x = MB.rnd(), anula = x < 0.05, reduz = !anula && x < 0.35;
      const nova = anula ? 0 : reduz ? Math.max(0, r.extra - 1) : r.extra;
      if (r.congelado) { const devolve = Math.max(0, r.congelado - (r.extra - nova)); d.susp += devolve; }
      else d.susp = Math.max(0, d.susp - Math.min(r.extra - nova, d.susp));
      MB.syncSusp(j);
      ok = nova < r.extra;
      if (!ok) MB.aplicarEfeito && MB.aplicarEfeito(S, { imprensa: -2 });
      titulo = `Pleno do STJD julga o recurso de ${nomeJ(j)}`;
      txt = anula ? `Recurso aceito: a pena foi anulada. ${j.n} está liberado.` : reduz ? `Recurso aceito em parte: a pena caiu 1 jogo.${d.susp ? ` Ainda falta cumprir ${d.susp}.` : " Ele está liberado."}` : `Recurso negado: a pena foi mantida.${d.susp ? ` ${j.n} ainda cumpre ${d.susp} ${d.susp === 1 ? "jogo" : "jogos"}.` : ""}`;
      if (MB.noticia) MB.noticia(S, "tribunal", `STJD ${anula ? "anula" : reduz ? "reduz" : "mantém"} pena de ${j.n}`, txt, { jogador: j.id, clube: S.clubeId });
    } else if (p.tipo === "var") {
      const g = S.jogos[p.dados.g];
      // lance que mexe no placar (gol anulado, penalti cancelado) tem mais chance de erro admitido
      const contra = g && (g.var || []).filter(r => r.lado < 0), lc = contra && contra[contra.length - 1];
      const grave = lc && ["gol", "penalti", "faltaArea", "impedimento"].includes(lc.tipo);
      const lanceTxt = lc ? `no lance dos ${lc.min}' (${lc.motivo}${lc.jog && S.jogadores[lc.jog] ? ", " + S.jogadores[lc.jog].n : ""})` : "num lance capital";
      if (MB.chance(grave ? 0.5 : 0.35)) {
        ok = true; MB.aplicarEfeito && MB.aplicarEfeito(S, { torcida: 3, imprensa: 2 });
        txt = `A CBF divulgou o áudio do VAR e a comissão de arbitragem admitiu o erro ${lanceTxt}. O árbitro foi afastado por duas rodadas. A torcida e a imprensa ficaram do seu lado.`;
        if (MB.noticia && g) MB.noticia(S, "repercussao", `CBF admite erro da arbitragem em ${S.clubes[g.m].curto} x ${S.clubes[g.v].curto}`, txt, { clube: S.clubeId });
      } else { MB.aplicarEfeito && MB.aplicarEfeito(S, { imprensa: -1 }); txt = `A CBF divulgou o áudio do VAR ${lanceTxt.replace(/^no /, "do ").replace(/^num /, "de um ")}. A comissão de arbitragem manteve a decisão. Parte da imprensa achou a reclamação exagerada.`; }
    } else if (p.tipo === "estadio") {
      const g = S.jogos[p.dados.g];
      if (!g || g.jogado) return;
      if (MB.chance(0.8)) {
        ok = true; g.estadioAlt = { estadio: p.dados.alt.estadio, cap: p.dados.alt.cap }; c.caixa -= aluguel(c);
        txt = `A federação aprovou: ${c.curto} x ${S.clubes[g.v].curto} será no ${p.dados.alt.estadio}, em ${MB.fmtData(g.data)}. Aluguel de ${MB.dinheiro(aluguel(c))} já pago.`;
        if (MB.noticia) MB.noticia(S, "promocao", `${c.curto} leva jogo para o ${p.dados.alt.estadio}`, `A diretoria espera casa cheia contra o ${S.clubes[g.v].curto}.`, { clube: S.clubeId });
      } else txt = `Pedido negado: o ${p.dados.alt.estadio} já tem evento marcado na data.`;
    }
    MB.mensagem(S, p.tipo === "recurso" ? "Departamento jurídico" : "Liga e federação", titulo, txt);
    k.hist.unshift({ nome: titulo, data: S.data, ok, txt });
    k.hist.length = Math.min(k.hist.length, 30);
  }
  // nova data: primeiro dia (de preferencia quarta ou quinta) sem jogo dos dois clubes 2 dias antes e depois
  function novaData(S, g) {
    const conv = Object.values(S.cmd.conv).find(w => g.data >= w.ini && g.data <= w.fim);
    const base = conv ? MB.addDias(conv.fim, 1) : MB.addDias(g.data, 3);
    const agenda = id => MB.jogosDoClube(S, id).filter(x => x.id !== g.id && !x.jogado).map(x => x.data);
    const ocupado = agenda(g.m).concat(agenda(g.v));
    let reserva = null;
    for (let d = 0; d <= 60; d++) {
      const x = MB.addDias(base, d);
      if (ocupado.some(o => Math.abs(diasEntre(o, x)) <= 2)) continue;
      if ([3, 4].includes(MB.diaSemana(x))) return x;
      reserva = reserva || x;
    }
    return reserva;
  }

  // ======================================================================
  // dia a dia e mes a mes
  // ======================================================================
  const fimOrig = MB.fimDoDia;
  MB.fimDoDia = S => {
    fimOrig(S);
    const k = MB.comando(S);
    // respostas
    const vencidos = k.pedidos.filter(p => p.resp <= S.data);
    k.pedidos = k.pedidos.filter(p => p.resp > S.data);
    for (const p of vencidos) (p.area === "dir" ? responderDiretoria : responderLiga)(S, p);
    // obras
    for (const o of k.obras.filter(o => o.fim <= S.data)) {
      const c = meuC(S);
      if (o.tipo === "ct") c.ctBonus = (c.ctBonus || 0) + 1;
      if (o.tipo === "base") c.baseBonus = (c.baseBonus || 0) + 1;
      if (o.tipo === "estadio") c.cap = Math.round((c.cap || 10000) * 1.12 / 100) * 100;
      if (o.tipo === "modernizar") c.conforto = Math.min(5, (c.conforto || 0) + 1);   // fase1: conforto do estadio
      MB.mensagem(S, "Diretoria", `Obra concluída: ${MB.OBRAS[o.tipo].nome.toLowerCase()}`, `Ficou pronta a obra (${MB.OBRAS[o.tipo].efeito}).${o.tipo === "estadio" ? ` O ${c.estadio} agora tem ${c.cap.toLocaleString("pt-BR")} lugares.` : ""}`);
    }
    k.obras = k.obras.filter(o => o.fim > S.data);
    // convocacoes: anunciadas 12 dias antes da Data FIFA
    for (const jn of MB.janelasFIFA(+S.data.slice(0, 4)))
      if (!k.conv[jn.key] && S.data >= MB.addDias(jn.ini, -12) && S.data <= jn.fim) convocar(S, jn);
    // amistosos
    for (const a of k.amistosos.filter(a => !a.feito && a.data <= S.data)) jogarAmistoso(S, a);
    k.amistosos = k.amistosos.filter(a => !a.feito || diasEntre(a.data, S.data) < 30);
    // recursos vencidos saem da lista
    k.recursos = k.recursos.filter(r => r.pedido ? k.pedidos.some(p => p.dados && p.dados.r === r.id) : r.ate >= S.data);
  };

  // mes: salarios da comissao, preparador de goleiros, olheiro
  const finMesOrig = MB.financasMes;
  MB.financasMes = S => {
    finMesOrig(S);
    const k = MB.comando(S), c = meuC(S);
    let custo = 0;
    for (const t in k.comissao) custo += custoCom(c, t);
    if (custo) { c.caixa -= custo; if (c.ultMes) c.ultMes.comissao = custo; }
    if (k.comissao.goleiros) for (const j of MB.elenco(S, S.clubeId).filter(j => j.p === "GOL" && j.i <= 30))
      if (MB.chance(0.3)) { const at = MB.pick(["reflexos", "maos", "umx1"]), ix = MB.AT[at]; if (j.a && j.a[ix] < 20) j.a[ix]++; }
    if (k.comissao.olheiro) relatorioOlheiro(S);
  };
  function relatorioOlheiro(S) {
    const c = meuC(S), el = MB.elenco(S, S.clubeId);
    const pos = MB.POS_ORDEM.map(p => { const v = el.filter(j => j.p === p).map(j => MB.ovr(j)).sort((a, b) => b - a); return { p, v: v.length ? (v[0] + (v[1] || v[0] - 10)) / 2 : 0 }; }).sort((a, b) => a.v - b.v)[0];
    const alvo = Object.values(S.jogadores).filter(j => j.c != null && j.c !== S.clubeId && j.p === pos.p && MB.ovr(j) >= pos.v + 3 && j.i <= 30 && (j.valor || 0) <= Math.max(1e6, c.caixa * 0.6) && S.clubes[j.c] && S.clubes[j.c].div !== "EXT")
      .sort((a, b) => (MB.ovr(b) / Math.max(1, b.valor || 1) ** 0.25) - (MB.ovr(a) / Math.max(1, a.valor || 1) ** 0.25)).slice(0, 3);
    if (!alvo.length) return;
    const k = MB.comando(S); k.olheiroIds = alvo.map(j => j.id).concat(k.olheiroIds || []).slice(0, 15);
    MB.mensagem(S, "Olheiro", `Relatório do mês: ${MB.POS_NOMES[pos.p].toLowerCase()}`, `A posição mais carente do elenco é ${MB.POS_NOMES[pos.p].toLowerCase()}. Indicações: ${alvo.map(j => `${j.n} (${j.i} anos, ${S.clubes[j.c].curto}, nível ${MB.ovr(j)}, cerca de ${MB.dinheiro(j.valor || 0)})`).join("; ")}. Procure no Mercado.`);
  }
  // CT: o elenco do usuario evolui mais rapido
  const evoOrig = MB.evoluirMes;
  MB.evoluirMes = S => {
    const c = meuC(S), b = c.ctBonus || 0, tr = S.treino;
    if (!b || !tr || !MB.INTENSIDADE[tr.int]) return evoOrig(S);
    const orig = tr.int;
    MB.INTENSIDADE._ct = Object.assign({}, MB.INTENSIDADE[orig], { ganho: MB.INTENSIDADE[orig].ganho * (1 + 0.08 * b) });
    tr.int = "_ct";
    try { return evoOrig(S); } finally { tr.int = orig; delete MB.INTENSIDADE._ct; }
  };
  if (MB.qBase) { const qOrig = MB.qBase; MB.qBase = c => qOrig(c) + 2 * (c.baseBonus || 0); }
  const recOrig = MB.receitaMensal;
  MB.receitaMensal = (S, c) => { const r = recOrig(S, c); if (c.bonusPat) r.patrocinio = Math.round(r.patrocinio * c.bonusPat); return r; };
  // nova temporada: contrato do tecnico, listas de inscricao
  const novaTempOrig = MB.novaTemporada;
  MB.novaTemporada = function (S) {
    const r = novaTempOrig.apply(this, arguments);
    const k = MB.comando(S);
    k.insc = {}; k.treinoJogo = null;
    for (const j of Object.values(S.jogadores)) if (j.conv) delete j.conv;
    if (S.tecnico.contrato && S.tecnico.contrato.ate < S.ano) {
      S.tecnico.contrato.ate = S.ano; MB.mensagem(S, "Diretoria", "Contrato renovado por um ano", `Seu contrato venceu e a diretoria renovou automaticamente até dezembro de ${S.ano}, com o mesmo salário.`);
    }
    return r;
  };

  // ======================================================================
  // contratacao do usuario: a noticia conta que foi pedido do tecnico
  // ======================================================================
  MB.indicacaoTecnico = (S, j) => {
    const k = MB.comando(S), tec = S.tecnico.nome, c = meuC(S), pos = MB.POS_NOMES[j.p].toLowerCase();
    const el = MB.elenco(S, S.clubeId).filter(x => x.id !== j.id && x.p === j.p).sort((a, b) => MB.ovr(b) - MB.ovr(a));
    const carencia = el.length < 2 || MB.ovr(j) > (el[0] ? MB.ovr(el[0]) : 0);
    const doOlheiro = (k.olheiroIds || []).includes(j.id);
    const fala = MB.pick(carencia
      ? [`"É um jogador que eu queria há tempo. Vai nos dar outra opção como ${pos}", disse ${tec}.`, `"Precisávamos de alguém com essas características. Pedi e a diretoria foi atrás", explicou ${tec}.`, `"Ele chega para brigar por posição desde o primeiro treino", afirmou ${tec}.`]
      : [`"Elenco forte se faz com concorrência. Ele vai somar", disse ${tec}.`, `"Conheço bem o futebol dele. Vai nos ajudar ao longo da temporada", afirmou ${tec}.`]);
    const pedido = doOlheiro
      ? `O nome foi indicado pelo departamento de análise e aprovado por ${tec}, que pediu a contratação à diretoria.`
      : MB.pick([`A contratação foi um pedido do técnico ${tec}, que via ${carencia ? "carência" : "a necessidade de mais opções"} na posição.`,
        `${j.n} foi indicação de ${tec}: o técnico pediu o reforço e a diretoria do ${c.curto} foi buscar.`,
        `Segundo a diretoria, o nome partiu do técnico ${tec}, que acompanhava ${nomeJ(j)} há algum tempo.`]);
    return `${pedido} ${fala}`;
  };
  const notOrig = MB.noticia;
  MB.noticia = (S, tipo, titulo, texto, extra = {}) => {
    try {
      const j = extra.jogador != null && S.jogadores ? S.jogadores[extra.jogador] : null;
      if (tipo === "transferencia" && j && j.c === S.clubeId && extra.clube === S.clubeId && S.tecnico
        && /acerta a contratação|acerta o empréstimo|que estava livre/.test(titulo)) {
        texto = `${texto} ${MB.indicacaoTecnico(S, j)}`;
        j.pedidoTec = S.data;
      }
    } catch (e) { /* noticia segue sem o complemento */ }
    return notOrig(S, tipo, titulo, texto, extra);
  };

  // ======================================================================
  // INTERFACE (so no navegador)
  // ======================================================================
  if (typeof document === "undefined" || !MB.telas) return;
  const T = MB.telas, U = MB.ui, ic = MB.ic, esc = MB.esc;
  const S_ = () => MB.app.S;
  const salvar = () => MB.app.salvarAuto && MB.app.salvarAuto();

  // ---------------- Tatica ----------------
  const tatOrig = T.tatica;
  T.tatica = function () {
    const r = tatOrig.apply(this, arguments);
    try { enfeitarTatica(); } catch (e) { console.error(e); }
    return r;
  };
  function dicaAuxiliar(s, c) {
    const g = MB.proximoJogoDoClube(s, s.clubeId, s.data);
    if (!g) return null;
    const advId = g.m === s.clubeId ? g.v : g.m, adv = s.clubes[advId], fora = g.v === s.clubeId && !g.neutro;
    const dif = MB.forcaTime(s, s.clubeId) - MB.forcaTime(s, advId);
    const atk = MB.elenco(s, s.clubeId).filter(j => ["ATA", "PD", "PE"].includes(j.p)).sort((a, b) => MB.ovr(b) - MB.ovr(a)).slice(0, 3);
    const rapidos = atk.length && MB.avg(atk.map(j => MB.attr(j, "veloc"))) >= 14;
    let plano, porque;
    if (dif <= -4) { plano = rapidos ? "contra" : "fora"; porque = `o ${adv.curto} é mais forte (${Math.round(-dif)} de nível acima)${rapidos ? " e os nossos atacantes são rápidos" : ""}`; }
    else if (dif >= 5 && !fora) { plano = "pressao"; porque = `somos bem mais fortes em casa`; }
    else if (fora && dif < 2) { plano = "fora"; porque = `jogo fora contra um time do mesmo nível`; }
    else { const meio = MB.elenco(s, s.clubeId).filter(j => ["MC", "MEI", "VOL"].includes(j.p)).sort((a, b) => MB.ovr(b) - MB.ovr(a)).slice(0, 3); plano = meio.length && MB.avg(meio.map(j => MB.attr(j, "passe"))) >= 14 ? "toque" : "padrao"; porque = plano === "toque" ? "o nosso meio-campo passa bem a bola" : "os times se equivalem"; }
    const eles = MB.elenco(s, advId).sort((a, b) => MB.ovr(b) - MB.ovr(a)), craque = eles.find(j => j.p !== "GOL"), gol = eles[0] && eles[0].p === "GOL" ? eles[0] : null;   // goleiro nao se marca
    return { plano, txt: `${fora ? "Fora" : "Em casa"} contra o ${adv.curto}: ${porque}. Sugestão: ${MB.PLANOS.find(p => p.k === plano).nome}.${craque ? ` Cuidado com ${nomeJ(craque)} (nível ${MB.ovr(craque)}); vale uma marcação individual.` : ""}${gol ? ` O goleiro ${nomeJ(gol)} (nível ${MB.ovr(gol)}) é o melhor deles: capriche na finalização, chute de longe não basta.` : ""}` };
  }
  function enfeitarTatica() {
    const s = S_(), c = meuC(s), k = MB.comando(s);
    const grade = document.querySelector(".grade.gtat");
    if (!grade || document.querySelector(".planos")) return;
    const atual = MB.planoDe(c.tatica), dica = dicaAuxiliar(s, c);
    const ab = ["A", "B"].map(x => { const t = c.taticas && c.taticas[x]; return `<span class="tab-ab"><button class="btn sec mini ${t ? "" : "vazia"}" data-ab="${x}" title="${t ? `Carregar a tática ${x}: ${t.tatica.custom ? "personalizada" : t.tatica.form}, ${(MB.planoDe(t.tatica) || { nome: "personalizado" }).nome.toLowerCase()}` : "Tática " + x + " ainda vazia: salve a atual"}">Tática ${x}</button><button class="btn ghost mini" data-salvar-ab="${x}" title="Salvar a tática atual como ${x}">${ic("disco", 14)}</button></span>`; }).join("");
    grade.insertAdjacentHTML("beforebegin", `
      ${dica ? `<div class="card dica-aux">${ic("apito", 18)}<p><b>Auxiliar:</b> ${esc(dica.txt)}</p>${!atual || atual.k !== dica.plano ? `<button class="btn mini" data-plano="${dica.plano}">Aplicar sugestão</button>` : `<span class="tag">aplicado</span>`}</div>` : ""}
      <div class="planos" role="group" aria-label="Planos táticos prontos">${MB.PLANOS.map((p, i) => `<button class="plano ${atual && atual.k === p.k ? "ativo" : ""}" data-plano="${p.k}" title="Atalho: tecla ${i + 1}"><b>${p.nome}</b><small>${p.d}</small></button>`).join("")}
        <div class="planos-ab">${!atual ? '<span class="tag">Personalizado</span>' : ""}${ab}</div></div>`);
    // coluna direita: instrucoes primeiro
    const cards = [...grade.children[1].querySelectorAll(":scope > .card")];
    const instr = cards.find(x => /Instruções para o time/.test(x.querySelector("h3") ? x.querySelector("h3").textContent : ""));
    if (instr) grade.children[1].insertBefore(instr, grade.children[1].firstChild);
    // bola parada e capitao
    const ids = c.escalacao.filter(Boolean).concat((c.banco || []).filter(Boolean));
    const sug = MB.sugestaoCobradores(s, c.escalacao.filter(Boolean));
    const opts = (tipo, ord) => { const sel = (c.cobr[tipo] || [])[ord]; return `<select data-cobr="${tipo}" data-ord="${ord}"><option value="">Auxiliar escolhe</option>${ids.map(id => s.jogadores[id]).filter(Boolean).map(j => `<option value="${j.id}" ${sel === j.id ? "selected" : ""}>${esc(nomeJ(j))} · ${j.p}${(sug[tipo] || [])[0] === j.id ? " ★" : ""}</option>`).join("")}</select>`; };
    const linha = (tipo, nome) => `<div class="cobr-lin"><span>${nome}</span>${opts(tipo, 0)}${opts(tipo, 1)}</div>`;
    const bp = `<div class="card bola-parada"><h3>Bola parada e capitão</h3>
      <div class="cobr-cab"><span></span><small>1ª opção</small><small>2ª opção</small></div>
      ${linha("cap", "Capitão")}${linha("pen", "Pênaltis")}${linha("falta", "Faltas")}${linha("esc", "Escanteios")}
      <div class="linha-ctrl" style="margin:10px 0 0"><button class="btn sec mini" id="cobr-sug">Sugestão do auxiliar</button><small class="suave">★ = indicado pelo auxiliar. O capitão em campo dá um pouco mais de moral ao time.</small></div></div>`;
    if (instr) instr.insertAdjacentHTML("afterend", bp);
    // braçadeira no campinho
    const cap = (c.cobr.cap || [])[0];
    if (cap != null) { const i = c.escalacao.indexOf(cap), sl = document.querySelector(`.slot[data-slot="${i}"] .ci`); if (sl) sl.insertAdjacentHTML("beforeend", '<span class="ci-cap" title="Capitão">C</span>'); }
    // eventos
    document.querySelectorAll("[data-plano]").forEach(b => b.onclick = () => { const p = MB.aplicarPlano(c, b.dataset.plano); salvar(); T.tatica(); U.aviso(`Plano "${p.nome}" aplicado: mentalidade e instruções ajustadas.`); });
    document.querySelectorAll("[data-ab]").forEach(b => b.onclick = () => {
      const x = b.dataset.ab;
      if (!(c.taticas && c.taticas[x])) { MB.salvarTaticaAB(s, x); salvar(); T.tatica(); return U.aviso(`Tática atual salva como ${x}.`); }
      const r = MB.carregarTaticaAB(s, x); salvar(); T.tatica();
      U.aviso(`Tática ${x} carregada.${r && r.faltou.length ? ` Indisponíveis, trocados pelo auxiliar: ${r.faltou.join(", ")}.` : ""}`);
    });
    document.querySelectorAll("[data-salvar-ab]").forEach(b => b.onclick = () => { MB.salvarTaticaAB(s, b.dataset.salvarAb); salvar(); T.tatica(); U.aviso(`Tática atual salva como ${b.dataset.salvarAb}.`); });
    document.querySelectorAll("[data-cobr]").forEach(x => x.onchange = () => {
      const t = x.dataset.cobr, o = +x.dataset.ord, l = (c.cobr[t] || []).slice();
      l[o] = x.value ? +x.value : null; c.cobr[t] = l.filter((v, i) => v != null || i === 0).map(v => v == null ? null : v);
      if (c.cobr[t][0] == null && c.cobr[t][1] == null) delete c.cobr[t];
      salvar(); if (t === "cap") T.tatica();
    });
    const sb = document.getElementById("cobr-sug");
    if (sb) sb.onclick = () => { c.cobr = MB.sugestaoCobradores(s, c.escalacao.filter(Boolean)); salvar(); T.tatica(); U.aviso("Capitão e cobradores escolhidos pelo auxiliar."); };
    // instrucoes mudadas a mao: o plano ativo pode deixar de valer
    document.querySelectorAll("[data-ins]").forEach(b => b.addEventListener("click", () => setTimeout(atualizarPlanos, 0)));
    const te = document.getElementById("t-est"); if (te) te.addEventListener("change", () => setTimeout(atualizarPlanos, 0));
  }
  function atualizarPlanos() {
    const c = meuC(S_()), at = MB.planoDe(c.tatica);
    document.querySelectorAll(".plano[data-plano]").forEach(b => b.classList.toggle("ativo", !!at && b.dataset.plano === at.k));
    const ab = document.querySelector(".planos-ab"), tag = ab && ab.querySelector(".tag");
    if (ab && !at && !tag) ab.insertAdjacentHTML("afterbegin", '<span class="tag">Personalizado</span>');
    if (tag && at) tag.remove();
  }
  // atalhos 1-6 na Tatica
  document.addEventListener("keydown", e => {
    if (!MB.app || MB.app.atual !== "tatica" || /INPUT|SELECT|TEXTAREA/.test(e.target.tagName) || e.ctrlKey || e.altKey || e.metaKey) return;
    if (document.querySelector(".modal-fundo, .modal")) return;
    const n = +e.key; if (n >= 1 && n <= MB.PLANOS.length) { const b = document.querySelector(`.plano[data-plano="${MB.PLANOS[n - 1].k}"]`); if (b) b.click(); }
  });

  // ---------------- painel tatico da partida: planos e taticas A/B ----------------
  new MutationObserver(() => {
    const box = document.querySelector(".tv-instr");
    if (!box || box.dataset.planos) return;
    box.dataset.planos = "1";
    const s = S_(), c = s && meuC(s);
    const ab = c && c.taticas ? ["A", "B"].filter(x => c.taticas[x]) : [];
    box.insertAdjacentHTML("beforebegin", `<div class="tv-planos"><span class="rot">Plano pronto</span><div class="seg">${MB.PLANOS.map(p => `<button data-tvplano="${p.k}" title="${esc(p.d)}">${p.nome}</button>`).join("")}</div>${ab.length ? `<span class="rot" style="margin-left:8px">Tática salva</span><div class="seg">${ab.map(x => `<button data-tvab="${x}" title="Mentalidade, instruções e formação da tática ${x}. Trocas de jogador você faz no banco.">Tática ${x}</button>`).join("")}</div>` : ""}</div>`);
    const clicar = sel => { const b = document.querySelector(sel); if (b && !b.classList.contains("ativo")) b.click(); };
    const aplicar = t => {
      clicar(`[data-est="${t.estilo}"]`);
      for (const k of Object.keys(MB.INSTRUCOES)) if (t[k]) clicar(`[data-mins="${k}"][data-v="${t[k]}"]`);
    };
    document.querySelectorAll("[data-tvplano]").forEach(b => b.onclick = () => {
      const p = MB.PLANOS.find(x => x.k === b.dataset.tvplano); aplicar(p.t);
      document.querySelectorAll("[data-tvplano]").forEach(x => x.classList.toggle("ativo", x === b));
      U.aviso(`Plano "${p.nome}": vale quando você voltar ao jogo.`);
    });
    document.querySelectorAll("[data-tvab]").forEach(b => b.onclick = () => {
      const t = c.taticas[b.dataset.tvab].tatica; aplicar(MB.taticaPadrao(t));
      if (!t.custom) clicar(`[data-form="${t.form}"]`);
      U.aviso(`Tática ${b.dataset.tvab}: mentalidade, instruções${t.custom ? "" : " e formação"} ajustadas. Para trocar jogadores, use o banco.`);
    });
  }).observe(document.body, { childList: true, subtree: true });

  // ---------------- Treino ----------------
  const treinoOrig = T.treino;
  T.treino = function () {
    const r = treinoOrig.apply(this, arguments);
    try { enfeitarTreino(); } catch (e) { console.error(e); }
    return r;
  };
  const FOCO_JOGO = {
    bola: { nome: "Bola parada", d: "+6% nas chances de gol de falta e escanteio" },
    marcacao: { nome: "Marcar o adversário", d: "−5% nas chances do adversário" },
    final: { nome: "Finalização", d: "+4% de aproveitamento nas chances" },
    recuperacao: { nome: "Recuperação", d: "+8 de condição física no dia do jogo" },
  };
  function enfeitarTreino() {
    const s = S_(), k = MB.comando(s), h1 = document.querySelector("#conteudo h1, main h1, h1");
    if (document.querySelector(".semana-jogo")) return;
    const g = MB.proximoJogoDoClube(s, s.clubeId, s.data);
    const tj = k.treinoJogo && g && k.treinoJogo.jogoId === g.id ? k.treinoJogo.foco : null;
    // calendario cheio: outro jogo ate 3 dias antes ou depois
    const cheio = g && MB.jogosDoClube(s, s.clubeId).some(x => x.id !== g.id && Math.abs(diasEntre(x.data, g.data)) <= 3);
    const adv = g ? s.clubes[g.m === s.clubeId ? g.v : g.m] : null;
    const grade = document.querySelector(".grade.g2");
    if (grade && g) grade.insertAdjacentHTML("afterend", `<div class="card semana-jogo"><h3>Semana de jogo</h3>
      <p class="peq suave">Treino específico para <b>${esc(s.clubes[g.m].curto)} x ${esc(s.clubes[g.v].curto)}</b> (${MB.fmtData(g.data)}). Vale só para esse jogo.${cheio ? ` <b class="txt-alerta">Calendário cheio: o auxiliar sugere Recuperação.</b>` : ""}</p>
      <div class="seg">${Object.entries(FOCO_JOGO).map(([f, o]) => `<button data-fjogo="${f}" class="${tj === f ? "ativo" : ""}${cheio && f === "recuperacao" && !tj ? " sugerido" : ""}" title="${esc(o.d)}">${o.nome}</button>`).join("")}<button data-fjogo="" class="${tj ? "" : "ativo"}">Nenhum</button></div>
      <p class="peq" id="fjogo-ef">${tj ? FOCO_JOGO[tj].d + "." : "Sem treino específico."}</p></div>`);
    document.querySelectorAll("[data-fjogo]").forEach(b => b.onclick = () => {
      const f = b.dataset.fjogo;
      k.treinoJogo = f ? { jogoId: g.id, foco: f } : null; salvar();
      document.querySelectorAll("[data-fjogo]").forEach(x => x.classList.toggle("ativo", x === b));
      document.getElementById("fjogo-ef").textContent = f ? FOCO_JOGO[f].d + "." : "Sem treino específico.";
    });
    // sugestao do auxiliar no treino individual
    const ev = [...document.querySelectorAll(".card h3")].find(x => /Evolução individual/.test(x.textContent));
    if (ev) {
      ev.insertAdjacentHTML("afterend", `<div class="linha-ctrl treino-acoes"><button class="btn sec mini" id="tr-sug">${ic("apito", 14)}Sugestão do auxiliar</button><button class="btn ghost mini" id="tr-limpa">Limpar todos</button><small class="suave">O auxiliar escolhe o ponto mais fraco que importa na posição; acima de 31 anos, o físico.</small></div>`);
      document.getElementById("tr-sug").onclick = () => {
        const sug = MB.sugestaoTreino(s), tr = s.treino;
        const muda = Object.keys(sug).filter(id => tr.ind[id] !== sug[id]).length;
        U.modal(`<h2>Sugestão do auxiliar</h2><p>${Object.keys(sug).length} jogadores, <b>${muda}</b> ${muda === 1 ? "mudança" : "mudanças"} no treino individual.</p>
          <div style="max-height:320px;overflow:auto"><table class="peq">${Object.entries(sug).map(([id, at]) => { const j = s.jogadores[id]; return `<tr><td><span class="pos ${j.p}">${j.p}</span></td><td>${esc(j.n)}</td><td>${MB.AT_NOMES[MB.AT[at]]}${tr.ind[id] && tr.ind[id] !== at ? ` <small class="suave">(era ${MB.AT_NOMES[MB.AT[tr.ind[id]]]})</small>` : ""}</td></tr>`; }).join("")}</table></div>
          <div style="display:flex;gap:10px;margin-top:14px"><button class="btn" id="tr-ok">Aplicar</button><button class="btn sec" onclick="MB.ui.fecharModal()">Cancelar</button></div>`);
        document.getElementById("tr-ok").onclick = () => { tr.ind = sug; salvar(); U.fecharModal(); T.treino(); U.aviso(`Treino individual de ${Object.keys(sug).length} jogadores definido pelo auxiliar.`); };
      };
      document.getElementById("tr-limpa").onclick = () => { s.treino.ind = {}; salvar(); T.treino(); U.aviso("Treino individual limpo."); };
    }
    void h1;
  }

  // ---------------- Clube: estrelas com as obras ----------------
  if (T.cardEstrutura) {
    const ceOrig = T.cardEstrutura;
    T.cardEstrutura = (s, c) => ceOrig(s, c.ctBonus ? Object.assign(Object.create(c), { rep: c.rep + 1100 * c.ctBonus }) : c);
  }

  // ---------------- tela Diretoria ----------------
  T.diretoria = () => {
    const s = S_(), k = MB.comando(s), c = meuC(s), obj = s.temporada && s.temporada.objetivo, ct = s.tecnico.contrato;
    const L = MB.pedidosDiretoria(s), pend = k.pedidos.filter(p => p.area === "dir");
    const card = it => `<div class="pedido ${it.bloq ? "bloq" : ""}"><div><b>${esc(it.nome)}</b><p class="peq suave">${esc(it.desc)}</p>${it.bloq ? `<p class="peq txt-alerta">${esc(it.bloq)}</p>` : ""}</div>
      <div class="pedido-acao">${it.ops ? `<select data-op="${it.tipo}">${it.ops.map((o, i) => `<option value="${i}">${o.rot}</option>`).join("")}</select>` : ""}<button class="btn mini" data-pedir="${it.tipo}" ${it.bloq ? "disabled" : ""}>Pedir</button></div></div>`;
    const grupos = [["Dinheiro", L.filter(x => ["verba", "patrocinio"].includes(x.tipo))], ["Estrutura", L.filter(x => x.tipo.startsWith("obra_"))], ["Comissão técnica", L.filter(x => x.tipo.startsWith("com_"))], ["Trabalho", L.filter(x => ["meta", "contrato", "amistoso"].includes(x.tipo))]];
    const com = Object.keys(k.comissao);
    U.tela(`<div class="cab-tela"><h1>Diretoria</h1><div class="suave">Perfil: <b>${k.perfil === "amb" ? "ambiciosa" : "pé no chão"}</b> · ${k.perfil === "amb" ? "aceita gastar, mas cobra título" : "prefere caixa saudável e base"}</div></div>
      <div class="grade g3 dir-resumo">
        <div class="card"><h3>Meta</h3><p><b>${esc(obj ? obj.texto.charAt(0).toUpperCase() + obj.texto.slice(1) : "—")}</b></p><p class="peq suave">${posLiga(s) ? `Hoje: ${posLiga(s)}º na liga. ${MB.metaEmDia(s) ? "Meta em dia." : "Abaixo da meta."}` : "A liga ainda não começou."}</p></div>
        <div class="card"><h3>Seu contrato</h3><p><b>Até dezembro de ${ct.ate}</b></p><p class="peq suave">Salário de ${MB.dinheiro(ct.sal)} por mês · confiança ${Math.round(s.confianca)}%</p></div>
        <div class="card"><h3>Comissão e obras</h3>${com.length ? com.map(t => `<div class="com-lin"><span>${MB.COMISSAO[t].nome}</span><button class="btn ghost mini" data-dispensa="${t}">Dispensar</button></div>`).join("") : '<p class="peq suave">Sem comissão extra.</p>'}${k.obras.map(o => `<p class="peq">${MB.OBRAS[o.tipo].nome}: pronta em ${MB.fmtData(o.fim)}</p>`).join("")}</div>
      </div>
      ${pend.length ? `<div class="card em-analise">${ic("data", 18)}<b>Em análise:</b> ${pend.map(p => `${esc(p.nome)} (resposta até ${MB.fmtData(p.resp)})`).join("; ")}</div>` : ""}
      ${grupos.map(([n, l]) => l.length ? `<div class="card"><h3>${n}</h3><div class="pedidos">${l.map(card).join("")}</div></div>` : "").join("")}
      ${k.hist.filter(h => !/STJD|VAR|Adiar|estádio|Recurso|recurso|Efeito/.test(h.nome)).length ? `<div class="card"><h3>Respostas recentes</h3>${k.hist.filter(h => !/STJD|VAR|Adiar|estádio|Recurso|recurso|Efeito/.test(h.nome)).slice(0, 8).map(h => `<div class="hist-lin"><span class="tag ${h.ok ? "ok" : "nao"}">${h.ok ? "aprovado" : "recusado"}</span><b>${esc(h.nome)}</b> <small class="suave">${MB.fmtData(h.data)}</small><p class="peq suave">${esc(h.txt)}</p></div>`).join("")}</div>` : ""}`);
    document.querySelectorAll("[data-pedir]").forEach(b => b.onclick = () => {
      const t = b.dataset.pedir, it = L.find(x => x.tipo === t), sel = document.querySelector(`[data-op="${t}"]`);
      const r = MB.pedirDiretoria(s, t, it.ops ? it.ops[+sel.value] : {});
      salvar(); U.aviso(r.msg); T.diretoria();
    });
    document.querySelectorAll("[data-dispensa]").forEach(b => b.onclick = () => { MB.dispensarComissao(s, b.dataset.dispensa); salvar(); T.diretoria(); });
  };

  // ---------------- tela Liga e tribunais ----------------
  T.liga = () => {
    const s = S_(), k = MB.comando(s), c = meuC(s), L = MB.pedidosLiga(s), pend = k.pedidos.filter(p => p.area === "liga");
    const conv = MB.elenco(s, s.clubeId).filter(j => j.conv && j.conv.fim >= s.data);
    const prox = MB.janelasFIFA(+s.data.slice(0, 4)).concat(MB.janelasFIFA(+s.data.slice(0, 4) + 1)).find(w => w.fim >= s.data);
    const card = it => `<div class="pedido ${it.pend ? "bloq" : ""}"><div><b>${esc(it.nome)}</b><p class="peq suave">${esc(it.desc)}</p>${it.pend ? '<p class="peq txt-alerta">Em análise.</p>' : ""}</div>
      <div class="pedido-acao">${it.tipo === "recurso" ? `<button class="btn mini" data-liga="${it.chave}" data-ef="1">Recorrer com efeito suspensivo</button><button class="btn sec mini" data-liga="${it.chave}">Só recorrer</button>` : `<button class="btn mini" data-liga="${it.chave}" ${it.pend ? "disabled" : ""}>Pedir</button>`}</div></div>`;
    const conts = CONT.filter(x => jogaComp(s, x));
    U.tela(`<div class="cab-tela"><h1>Liga e tribunais</h1><div class="suave">Pedidos à CBF, à federação, ao STJD e à CONMEBOL</div></div>
      <div class="grade g2">
        <div class="card"><h3>Data FIFA e convocações</h3>${prox ? `<p>Próxima Data FIFA: <b>${MB.fmtData(prox.ini)} a ${MB.fmtData(prox.fim)}</b>. A convocação sai 12 dias antes.</p>` : ""}
          ${conv.length ? `<p class="peq">Convocados: ${conv.map(j => `<b>${esc(nomeJ(j))}</b>`).join(", ")} (fora de ${MB.fmtData(conv[0].conv.ini)} a ${MB.fmtData(conv[0].conv.fim)}).</p>` : '<p class="peq suave">Nenhum jogador do clube convocado.</p>'}</div>
        <div class="card"><h3>Em análise</h3>${pend.length ? pend.map(p => `<p class="peq">${esc(p.nome)} · resposta até ${MB.fmtData(p.resp)}</p>`).join("") : '<p class="peq suave">Nada em análise.</p>'}</div>
      </div>
      <div class="card"><h3>Pedidos possíveis agora</h3>${L.length ? `<div class="pedidos">${L.map(card).join("")}</div>` : `<p class="suave peq">Nenhum pedido cabe agora. Aparecem aqui: <b>adiamento</b> (2 ou mais titulares convocados, ou jogo de Libertadores/Sul-Americana a menos de 48 horas), <b>recurso</b> ao STJD depois de uma pena, <b>áudio do VAR</b> até 3 dias depois de um jogo sem vitória em que o VAR decidiu um lance contra você e <b>troca de estádio</b> em jogo grande em casa.</p>`}</div>
      ${conts.map(comp => { const Li = MB.inscricao(s, comp), el = MB.elenco(s, s.clubeId), fora = el.filter(j => !Li.ids.includes(j.id)), dentro = el.filter(j => Li.ids.includes(j.id)); return `<div class="card"><h3>Inscritos ${comp === "LIB" ? "na Libertadores" : "na Sul-Americana"} <span class="tag">${Li.ids.length}/50</span>${estreou(s, comp) ? ` <span class="tag">${Li.trocas} trocas</span>` : ""}</h3>
        <p class="peq suave">Pelo regulamento da CONMEBOL, só joga quem está na lista. Antes da estreia a lista é livre; depois, são 3 trocas.</p>
        ${fora.length ? `<p class="peq"><b>Fora da lista (não podem jogar):</b></p><div class="insc">${fora.map(j => `<span class="chip">${esc(nomeJ(j))} <small>${j.p}</small><button class="btn mini" data-insc="${comp}:${j.id}:1">Inscrever</button></span>`).join("")}</div>` : '<p class="peq">Todo o elenco está inscrito.</p>'}
        <details><summary class="peq">Ver inscritos (${dentro.length})</summary><div class="insc">${dentro.map(j => `<span class="chip">${esc(nomeJ(j))} <small>${j.p}</small><button class="btn ghost mini" data-insc="${comp}:${j.id}:0" title="Tirar da lista">×</button></span>`).join("")}</div></details></div>`; }).join("")}
      ${k.hist.filter(h => /STJD|VAR|Adiar|estádio|Recurso|recurso|Efeito|Levar|adia/.test(h.nome)).length ? `<div class="card"><h3>Respostas recentes</h3>${k.hist.filter(h => /STJD|VAR|Adiar|estádio|Recurso|recurso|Efeito|Levar|adia/.test(h.nome)).slice(0, 8).map(h => `<div class="hist-lin"><span class="tag ${h.ok ? "ok" : "nao"}">${h.ok ? "aceito" : "negado"}</span><b>${esc(h.nome)}</b> <small class="suave">${MB.fmtData(h.data)}</small><p class="peq suave">${esc(h.txt)}</p></div>`).join("")}</div>` : ""}`);
    document.querySelectorAll("[data-liga]").forEach(b => b.onclick = () => { const r = MB.pedirLiga(s, b.dataset.liga, !!b.dataset.ef); salvar(); U.aviso(r.msg); T.liga(); });
    document.querySelectorAll("[data-insc]").forEach(b => b.onclick = () => { const [comp, id, sim] = b.dataset.insc.split(":"); const r = MB.inscrever(s, comp, +id, sim === "1"); salvar(); U.aviso(r.msg); T.liga(); });
  };

  // icones novos
  Object.assign(MB.ICONES, {
    diretoria: '<path d="M3 21h18M5 21V9l7-5 7 5v12"/><path d="M9 21v-6h6v6M9 11h.01M15 11h.01"/>',
    liga: '<path d="M12 3v18M5 7h14M7 7l-3 7a3 3 0 0 0 6 0L7 7Zm10 0-3 7a3 3 0 0 0 6 0l-3-7ZM8 21h8"/>',
  });
})();
