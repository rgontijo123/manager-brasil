"use strict";
// Ciclo de vida dos jogadores na virada de temporada (rodada 3, itens 9, 10 e 11):
//  - aposentadoria: decidida em 1o de outubro (anunciada durante a temporada) e efetivada na virada;
//    depende de idade, overall, divisao, minutos e contrato (ninguem para com contrato para o ano seguinte, salvo 40+)
//  - base: "qualidade da base" por clube, 3 a 5 garotos por ano, cauda rara de joias (potencial >= 88);
//    no clube do usuario a safra chega como mensagem do coordenador da base com Promover/Liberar
//  - limpeza: aposentados sem ligacao com o usuario saem do save; elencos da IA acima de 34 liberam os piores
(() => {
  // ---------- qualidade da base (1 a 10) ----------
  const QBASE = {
    4058: 10, 8542: 10, 9442: 9, 5473: 9, 4586: 9, 4092: 9, 1021: 8, 5396: 8, 2727: 8, 1663: 8,  // Fla, Pal, SP, Santos, Gremio, Flu, CAP, Inter, Corinthians, Vasco
    2833: 7, 1016: 7, 1818: 7, 1783: 6, 1227: 6, 2552: 6, 2733: 6, 8948: 6, 4021: 5, 4465: 5,      // Cruzeiro, Galo, Bragantino, Botafogo, Bahia, Vitoria, Coritiba, Ponte, Figueirense, Goias
    8505: 5, 2318: 5, 4132: 5, 660: 5, 1075: 5, 5689: 5, 4647: 5, 9002: 5, 2802: 4, 7408: 4,       // Sport, Ceara, Fortaleza, America-MG, Avai, Juventude, Guarani, Portuguesa, Criciuma, Mirassol
    9589: 9, 1693: 8, 8913: 7, 5394: 8, 8670: 7, 7716: 7, 9259: 7, 1018: 6, 6268: 6, 2660: 6,       // River, Boca, Velez, Ind. del Valle, Penarol, Nacional, Racing, At. Nacional, LDU, Colo-Colo
  };
  MB.qBase = c => {
    if (c.qbase == null) c.qbase = QBASE[c.id] || MB.clamp(Math.round((c.torcida ? Math.log10(c.torcida + 1) : c.rep / 1500) * (c.torcida ? 0.8 : 1)), 2, 5);
    return c.qbase;
  };

  const caDoOvr = o => Math.round((o - 30) / 0.35);
  const normal = () => { let u = 0, v = 0; while (!u) u = MB.rnd(); while (!v) v = MB.rnd(); return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * v); };

  // um garoto da base: overall ~ elenco, potencial pela qualidade da base (com cauda rara de joias)
  MB.garotoBase = (S, c, pos) => {
    const qb = MB.qBase(c);
    const media = MB.avg(MB.elenco(S, c.id).map(j => j.ca)) || 90;
    const j = MB.novoJogador(S, c.id, pos || MB.pick(["ZAG", "MC", "ATA", "VOL", "LD", "LE", "MEI", "GOL", "PD", "PE", "ATA", "MEI"]),
      Math.max(40, media * (0.55 + MB.rnd() * 0.15)), MB.rint(16, 18));
    const ovr = MB.ovr(j);
    const pJoia = qb >= 7 ? 0.004 * (qb - 6) : 0.0004;
    let pot;
    if (MB.chance(pJoia)) { pot = 88 + MB.rint(0, 6); j.joia = 1; }
    else pot = MB.clamp(Math.round(56 + qb * 1.7 + normal() * 6), ovr + 3, 85);
    j.pa = Math.max(j.ca, Math.min(200, caDoOvr(pot)));
    j.base = c.id;
    j.valor = MB.valorMercado(j);
    return j;
  };

  const nomesPos = j => `${j.n} (${j.p}, ${j.i} anos)`;
  const avaliacao = j => { const p = MB.pot(j); return p >= 86 ? "joia rara, pode virar craque" : p >= 78 ? "promissor" : p >= 70 ? "bom potencial" : "para observar"; };

  // safra anual: 3 a 5 garotos (2 nos estrangeiros); Serie D fica de fora
  MB.safraBase = S => {
    for (const c of Object.values(S.clubes)) {
      if (c.div === "D") continue;
      const qb = MB.qBase(c);
      const n = c.div === "EXT" ? 2 : qb >= 8 ? 5 : qb >= 6 ? 4 : 3;
      const novos = [];
      for (let k = 0; k < n; k++) novos.push(MB.garotoBase(S, c, k === 0 && !MB.elenco(S, c.id).some(j => j.p === "GOL" && j.i <= 20) ? "GOL" : null));
      if (c.id === S.clubeId) {
        for (const j of novos) j.safra = 1;
        novos.sort((a, b) => MB.pot(b) - MB.pot(a));
        MB.mensagem(S, "Coordenador da base", `Nova safra da base: ${novos.length} garotos`,
          `Os garotos que sobem do sub-20 este ano: ${novos.map(j => `${nomesPos(j)}: ${avaliacao(j)}`).join("; ")}. Decida quem fica no profissional.`,
          { tipo: "base", jogadores: novos.map(j => j.id) });
      } else if (novos.some(j => j.joia) && c.div !== "EXT") {
        const j = novos.find(x => x.joia);
        MB.noticia(S, "promocao", `${c.curto} sobe joia da base: ${j.n}, ${j.i} anos`, `A base do ${c.curto} aposta alto em ${j.n} (${j.p}), tratado como a maior promessa do clube em anos.`, { jogador: j.id, clube: c.id });
      }
    }
  };

  // resposta do usuario a safra: promover (fica) ou liberar (sai do clube)
  MB.decidirSafra = (S, msgId, jogadorId, promover) => {
    const m = S.caixaEntrada.find(x => x.id === msgId);
    if (!m || !m.acao || m.acao.tipo !== "base") return { msg: "Safra já decidida." };
    const ids = jogadorId == null ? m.acao.jogadores.slice() : [jogadorId];
    const lib = [];
    for (const id of ids) {
      const j = S.jogadores[id];
      if (!j) continue;
      delete j.safra;
      if (!promover && j.c === S.clubeId) { MB.mudarClube(S, j, null); j.livreDesde = S.ano; lib.push(j.n); }
    }
    m.acao.jogadores = m.acao.jogadores.filter(id => !ids.includes(id));
    if (!m.acao.jogadores.length) { m.acao = null; m.lida = true; }
    return { msg: promover ? (ids.length > 1 ? "Garotos promovidos ao profissional." : "Promovido ao profissional.") : `${lib.join(", ")} ${lib.length > 1 ? "foram liberados" : "foi liberado"}.` };
  };

  // ---------- aposentadoria ----------
  const PROB_IDADE = { 33: 0.03, 34: 0.06, 35: 0.12, 36: 0.2, 37: 0.32, 38: 0.45, 39: 0.6 };
  const probAposentar = (S, j) => {
    let p = j.i >= 40 ? 0.85 : PROB_IDADE[j.i] || 0;
    if (!p) return 0;
    const o = MB.ovr(j);
    if (o >= 75 && j.i < 35) return 0;
    p *= o >= 75 ? 0.45 : o >= 70 ? 0.65 : o >= 60 ? 1 : 1.4;
    const c = S.clubes[j.c];
    p *= !c ? 1.2 : c.div === "A" ? 0.8 : c.div === "B" ? 1 : c.div === "C" ? 1.1 : 1.2;
    const jg = j.est ? j.est.j : 0;
    p *= jg <= 5 ? 1.6 : jg >= 25 ? 0.6 : 1;
    return MB.clamp(p, 0, 0.95);
  };
  // 1o de outubro: quem vai parar em dezembro (so com contrato terminando no ano, ou 40+)
  MB.anunciarAposentadorias = S => {
    for (const id in S.jogadores) {
      const j = S.jogadores[id];
      if (j.c == null || j.aposentado || j.vaiParar || j.i < 33) continue;
      const fimContrato = MB.contratoAte ? MB.contratoAte(S, j) <= S.ano : true;
      if (!fimContrato && j.i < 40) continue;
      if (!MB.chance(probAposentar(S, j))) continue;
      j.vaiParar = S.ano;
      const c = S.clubes[j.c], meu = j.c === S.clubeId;
      if (meu || (MB.ovr(j) >= 70 && c && c.div !== "EXT")) {
        MB.noticia(S, "aposentadoria", `${j.n} vai pendurar as chuteiras em dezembro`,
          `Aos ${j.i} anos, ${j.n} anunciou que encerra a carreira ao fim da temporada. O ${c.curto} prepara homenagem e um jogo de despedida.`, { jogador: j.id, clube: j.c });
        if (meu) MB.mensagem(S, "Departamento de futebol", `${j.n} vai se aposentar`, `${j.n} (${j.p}, ${j.i} anos) avisou que para em dezembro. Planeje a reposição para ${S.ano + 1}. Se renovar o contrato dele, ele pode adiar a decisão.`);
      }
    }
  };
  // na virada, ANTES dos contratos (a IA renovaria e o usuario liberaria): efetiva quem anunciou.
  // No clube do usuario, quem teve o contrato renovado depois do anuncio adia a decisao.
  MB.aposentarAnunciados = (S, anoNovo) => {
    const lista = [];
    for (const id in S.jogadores) {
      const j = S.jogadores[id];
      if (!j.vaiParar || j.aposentado) continue;
      if (j.c === S.clubeId && MB.contratoAte && MB.contratoAte(S, j) >= anoNovo && j.i < 40) {
        delete j.vaiParar;
        MB.noticia(S, "aposentadoria", `${j.n} adia a aposentadoria`, `Com o contrato renovado, ${j.n} segue no ${S.clubes[j.c].curto} em ${anoNovo}.`, { jogador: j.id });
        continue;
      }
      if (j.c === S.clubeId) MB.noticia(S, "aposentadoria", `${j.n} se despede e encerra a carreira`, `Aos ${j.i} anos, ${j.n} pendura as chuteiras depois da temporada ${anoNovo - 1}.`, { jogador: j.id });
      if (j.c != null) MB.mudarClube(S, j, null);
      j.aposentado = true; lista.push(j);
    }
    return lista;
  };
  // no laco de evolucao (idade ja incrementada): so o limite absoluto
  MB.deveAposentar = (S, j) => j.i >= 42;

  // ---------- limpeza do mundo ----------
  const ELENCO_MAX_IA = 34;
  MB.enxugarElencosIA = (S, anoNovo) => {
    for (const c of Object.values(S.clubes)) {
      if (c.id === S.clubeId) continue;
      const el = MB.elenco(S, c.id).filter(j => !j.emp);
      if (el.length <= ELENCO_MAX_IA) continue;
      const nota = j => MB.ovr(j) + (j.i <= 21 ? (MB.pot(j) - MB.ovr(j)) * 0.5 : 0) - Math.max(0, j.i - 31) * 2;
      el.sort((a, b) => nota(a) - nota(b));
      for (const j of el.slice(0, el.length - ELENCO_MAX_IA)) { MB.mudarClube(S, j, null); j.livreDesde = anoNovo - 1; }
    }
  };
  // tira do save os aposentados sem ligacao com o usuario e sem referencia em noticias/mensagens
  MB.limparMundo = S => {
    const ref = new Set();
    for (const n of S.noticias || []) if (n.jogador != null) ref.add(+n.jogador);
    for (const m of S.caixaEntrada || []) if (m.acao) { if (m.acao.jogador != null) ref.add(+m.acao.jogador); for (const id of m.acao.jogadores || []) ref.add(+id); }
    for (const id in S.negs || {}) ref.add(+id);
    for (const h of S.historico || []) if (h.artilheiro) ref.add(+h.artilheiro.id);
    let n = 0;
    for (const id in S.jogadores) {
      const j = S.jogadores[id];
      if (!j.aposentado || ref.has(+id)) continue;
      if (j.base === S.clubeId || (j.th || []).some(t => t[1] === S.clubeId)) continue;
      delete S.jogadores[id]; n++;
    }
    return n;
  };
})();
