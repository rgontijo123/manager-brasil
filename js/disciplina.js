// Disciplina: cartoes e suspensoes POR COMPETICAO e julgamento das expulsoes (regulamentos 2026).
// Regras (ver PROMPT_DEVS_cartoes.md):
//  - 3 amarelos na mesma competicao = 1 jogo de suspensao automatica, cumprido no proximo jogo DAQUELA competicao;
//  - 2 amarelos no mesmo jogo = expulsao: 1 jogo automatico, nao vai a julgamento e os 2 amarelos nao entram na conta;
//  - vermelho direto = 1 jogo automatico + julgamento (STJD, TJD ou CONMEBOL) 7 a 14 dias depois; o jogo ja cumprido e descontado;
//  - zeramento dos amarelos: estaduais e Copa do Nordeste no inicio do mata-mata; Copa do Brasil ao fim da 2a fase;
//    Libertadores e Sul-Americana no inicio das semifinais; Brasileirao so no fim. Suspensoes pendentes continuam valendo.
// Carregar depois de mundo.js, competicoes.js, estaduais.js, motor.js e jogo.js.
var MB = globalThis.MB = globalThis.MB || {};

(() => {
  const ALIAS = { BPO: "B", CQ: "C" };                 // playoff da Serie B e quadrangular da Serie C fazem parte da serie
  MB.compDisc = c => ALIAS[c] || c;
  // pena de tribunal que sobra no fim do ano (RGC art. 66 / codigo da CONMEBOL): passa para as competicoes da mesma entidade.
  // A suspensao automatica, essa sim, se extingue com o fim da competicao (RGC art. 61 § 2º).
  const ENT = { CBF: ["A", "B", "C", "CDB", "NE"], CONMEBOL: ["LIB", "SULA"] };
  MB.entidadeDisc = c => { c = MB.compDisc(c); for (const k in ENT) if (ENT[k].includes(c)) return k; return null; };
  const NOME_ENT = { CBF: "competições da CBF", CONMEBOL: "competições da CONMEBOL" };
  const nomeComp = c => NOME_ENT[c] || (MB.COMP_CURTO && MB.COMP_CURTO[c]) || (MB.COMP_NOMES && MB.COMP_NOMES[c]) || c;
  MB.nomeCompDisc = nomeComp;
  const fem = c => /^(Série|Copa|Libertadores|Sul-Americana|Recopa|competições)/.test(nomeComp(c));
  const pl = c => NOME_ENT[c] ? "s" : "";
  const na = c => (fem(c) ? "na" + pl(c) + " " : "no ") + nomeComp(c);      // "na Série A", "no Paulistão", "nas competições da CBF"
  const da = c => (fem(c) ? "da" + pl(c) + " " : "do ") + nomeComp(c);
  const ehEst = c => MB.ehEstadual && MB.ehEstadual(c);

  MB.discDe = (j, comp) => {
    j.disc = j.disc || {};
    const k = MB.compDisc(comp);
    return j.disc[k] || (j.disc[k] = { am: 0, susp: 0 });
  };
  MB.suspensoEm = (j, comp) => {
    if (!j.disc) return false;
    if (comp == null) return Object.values(j.disc).some(x => x.susp > 0);
    const x = j.disc[MB.compDisc(comp)], e = MB.entidadeDisc(comp), y = e && j.disc[e];
    return !!(x && x.susp > 0) || !!(y && y.susp > 0);
  };
  // j.susp continua existindo (total de jogos a cumprir em todas as competicoes) para codigo antigo que so le o numero
  MB.syncSusp = j => { j.susp = j.disc ? Object.values(j.disc).reduce((s, x) => s + (x.susp || 0), 0) : 0; };

  // ---- qual competicao vale quando a tela pergunta "pode jogar?" sem dizer: a do proximo jogo do clube ----
  const estadoAtual = () => MB._discS || (MB.app && MB.app.S) || null;
  const cache = new Map();
  MB.compAlvo = (S, clubeId) => {
    if (!S || clubeId == null || !MB.proximoJogoDoClube) return null;
    const k = S.data + "|" + clubeId, c = cache.get(k);
    if (c && c.S === S && !(c.g && c.g.jogado)) return c.comp;
    const g = MB.proximoJogoDoClube(S, clubeId, S.data);
    if (cache.size > 400) cache.clear();
    cache.set(k, { S, g, comp: g ? g.comp : null });
    return g ? g.comp : null;
  };
  // comp: opcional. Sem ela vale a competicao em contexto (partida sendo montada) ou a do proximo jogo do clube.
  MB.disponivel = (j, comp) => {
    if (j.lesao > 0) return false;
    if (!j.disc) return !(j.susp > 0);              // save antigo ainda nao migrado
    let c = typeof comp === "string" ? comp : MB.compCtx;   // .filter(MB.disponivel) passa o indice como 2o argumento
    if (!c) c = MB.compAlvo(estadoAtual(), j.c);
    return !MB.suspensoEm(j, c);
  };

  // ---- migracao de saves antigos (contador unico j.amarelos / j.susp) ----
  MB.migrarDisciplina = S => {
    if (!S || S._discV) return;
    S._discV = 1;
    S.julgamentos = S.julgamentos || [];
    for (const id in S.jogadores) {
      const j = S.jogadores[id];
      if (j.disc) continue;
      if (j.susp > 0 && j.c != null) { const comp = MB.compAlvo(S, j.c); if (comp) MB.discDe(j, comp).susp = j.susp; }
      delete j.amarelos;
      MB.syncSusp(j);
    }
  };

  // ---- partida: contexto da competicao enquanto os times sao montados ----
  const novaOrig = MB.novaPartida;
  MB.novaPartida = function (S, jogo) {
    MB._discS = S; MB.migrarDisciplina(S);
    const ant = MB.compCtx; MB.compCtx = jogo && jogo.comp;
    try { return novaOrig.apply(this, arguments); } finally { MB.compCtx = ant; }
  };

  // ---- julgamento ----
  const TRIBUNAL = c => c === "LIB" || c === "SULA" || c === "CONMEBOL" ? "a Unidade Disciplinar da CONMEBOL"
    : ehEst(c) ? "o TJD-" + ((MB.ESTADUAIS.find(e => e[0] === c) || [])[1] || "") : "o STJD";
  const MOTIVOS = {
    impedir: { txt: "falta para impedir um gol", art: "art. 250 do CBJD", absolve: 0.2, pena: [[1, 70], [2, 30]] },
    violenta: { txt: "jogada violenta", art: "art. 254 do CBJD", absolve: 0.15, pena: [[1, 30], [2, 32], [3, 22], [4, 10], [5, 4], [6, 2]] },
    reclamacao: { txt: "ofensa ao árbitro", art: "art. 258 do CBJD", absolve: 0.2, pena: [[1, 45], [2, 30], [3, 17], [4, 8]] },
    agressao: { txt: "agressão a um adversário", art: "art. 254-A do CBJD", absolve: 0, pena: [[4, 40], [5, 20], [6, 15], [8, 15], [10, 7], [12, 3]] },
  };
  const sortear = pares => { let r = MB.rnd() * pares.reduce((s, p) => s + p[1], 0); for (const p of pares) if ((r -= p[1]) <= 0) return p[0]; return pares[0][0]; };
  const motivoDe = j => {
    const agr = MB.attr ? MB.attr(j, "agres") : 10;
    return sortear([["impedir", 34], ["violenta", 40 + agr], ["reclamacao", 16], ["agressao", 2 + agr * 0.35]]);
  };

  // ---- cartoes de um jogador ao fim da partida (chamado por MB.finalizarPartida) ----
  MB.cartoesDoJogo = (S, g, P, x, j) => {
    MB._discS = S; MB.migrarDisciplina(S);
    const comp = MB.compDisc(g.comp), d = MB.discDe(j, comp);
    const meu = j.c === S.clubeId;
    const rival = S.clubes[g.m === j.c ? g.v : g.m];
    const proxNaComp = () => meu ? MB.jogosDoClube(S, S.clubeId).find(y => !y.jogado && y.id !== g.id && MB.compDisc(y.comp) === comp) : null;
    const quando = y => y ? ` (${S.clubes[y.m].curto} x ${S.clubes[y.v].curto}, ${MB.fmtData(y.data)})` : "";
    if (x.cartao === 1 || (x.expulso && x.vermelho === "direto" && x.tinhaAmarelo)) {
      d.am++;
      if (d.am >= 3) {
        d.am = 0; d.susp++;
        if (meu) MB.mensagem(S, "Departamento de futebol", `${j.n} levou o 3º amarelo`, `${j.n} recebeu o terceiro cartão amarelo ${na(comp)} e cumpre suspensão automática no próximo jogo da competição${quando(proxNaComp())}. Nas outras competições ele está liberado.`);
      }
    }
    if (x.expulso) {
      d.susp++;
      if (x.vermelho !== "direto") {
        if (meu) MB.mensagem(S, "Departamento de futebol", `${j.n} expulso`, `${j.n} foi expulso com dois amarelos contra o ${rival.curto} e cumpre 1 jogo de suspensão automática ${na(comp)}${quando(proxNaComp())}. Expulsão por dois amarelos não vai a julgamento, e esses amarelos não contam para a série de três.`);
      } else {
        const motivo = motivoDe(j), dias = 7 + Math.floor(MB.rnd() * 8);
        S.julgamentos = S.julgamentos || [];
        S.julgamentos.push({ jog: j.id, clube: j.c, comp, data: MB.addDias(S.data, dias), motivo, rival: rival.curto, dataJogo: S.data, ano: S.ano });
        if (meu) MB.mensagem(S, "Departamento jurídico", `${j.n} expulso: vai a julgamento`, `${j.n} levou vermelho direto contra o ${rival.curto} (${MOTIVOS[motivo].txt}). Ele cumpre 1 jogo de suspensão automática ${na(comp)}${quando(proxNaComp())} e será julgado por ${TRIBUNAL(comp)} em ${MB.fmtData(MB.addDias(S.data, dias))}, enquadrado no ${MOTIVOS[motivo].art}. Se a pena for maior, o jogo já cumprido é descontado.`);
      }
    }
    MB.syncSusp(j);
  };

  MB.julgar = S => {
    if (!S.julgamentos || !S.julgamentos.length) return;
    const resta = [];
    for (const t of S.julgamentos) {
      if (t.data > S.data) { resta.push(t); continue; }
      const j = S.jogadores[t.jog];
      if (!j) continue;
      const M = MOTIVOS[t.motivo] || MOTIVOS.violenta;
      const absolvido = MB.chance(M.absolve);
      const pena = absolvido ? 0 : sortear(M.pena);
      // o jogo automatico ja conta; se a competicao acabou antes de ele ser cumprido, a pena inteira fica para o ano seguinte
      const virou = t.ano != null && t.ano < S.ano, ent = MB.entidadeDisc(t.comp);
      const extra = virou && t.autoPendente ? pena : Math.max(0, pena - 1);
      const alvo = virou ? (ent || t.comp) : t.comp;
      if (extra) { const d = MB.discDe(j, alvo); d.susp += extra; d.pena = (d.pena || 0) + extra; MB.syncSusp(j); }
      t.comp = alvo;
      if (t.clube === S.clubeId && j.c === S.clubeId) {
        const trib = TRIBUNAL(t.comp), tribCap = trib.charAt(2).toUpperCase() + trib.slice(3);
        const res = absolvido ? `foi absolvido${virou && t.autoPendente ? "" : ": cumpriu só a suspensão automática"} e está liberado`
          : virou && extra ? `pegou ${pena} ${pena === 1 ? "jogo" : "jogos"} de suspensão. Como a temporada acabou, a pena passa para este ano: fica fora de ${extra} ${extra === 1 ? "jogo" : "jogos"} ${da(t.comp)}`
          : extra ? `pegou ${pena} jogos de suspensão. Como já cumpriu 1 automático, fica fora de mais ${extra} ${extra === 1 ? "jogo" : "jogos"} ${da(t.comp)}`
          : `pegou 1 jogo de suspensão, já cumprido na automática, e está liberado`;
        MB.mensagem(S, "Departamento jurídico", `Julgamento de ${j.n}`, `${tribCap} julgou a expulsão de ${j.n} contra o ${t.rival} (${M.txt}, ${M.art}). Ele ${res}.`);
        if (MB.noticia) MB.noticia(S, "tribunal", `${trib.slice(2)} ${absolvido ? "absolve" : "pune"} ${j.n}`, `${j.n}, do ${S.clubes[S.clubeId].curto}, ${res}.`, { jogador: j.id, clube: S.clubeId });
      }
    }
    S.julgamentos = resta;
  };
  const fimOrig = MB.fimDoDia;
  MB.fimDoDia = S => { fimOrig(S); MB._discS = S; MB.migrarDisciplina(S); MB.julgar(S); };

  // ---- suspensoes cumpridas: so quem nao jogou, so na competicao do jogo ----
  MB.posJogo = (S, g, P) => {
    const comp = MB.compDisc(g.comp);
    for (const tm of P.t) {
      const jogaram = new Set(tm.campo.map(x => x.id));
      for (const j of MB.elenco(S, tm.id)) {
        if (jogaram.has(j.id) || !j.disc) continue;
        const e = MB.entidadeDisc(comp);
        let mudou = false;
        for (const k of [comp, e]) { const d = k && j.disc[k]; if (d && d.susp > 0) { d.susp--; if (d.pena > d.susp) d.pena = d.susp; mudou = true; } }
        if (e && j.disc[e] && !(j.disc[e].susp > 0)) delete j.disc[e];
        if (mudou) MB.syncSusp(j);
      }
    }
  };

  // ---- zeramento dos amarelos na fase certa (as suspensoes pendentes ficam) ----
  const zera = (S, comp, fase) => {
    if (ehEst(comp) || comp === "NE") return /^(Quartas|Semifinal|Final)/.test(fase);   // inicio do mata-mata
    if (comp === "CDB") return !/^[12]ª fase/.test(fase);                              // fim da 2a fase
    if (comp === "LIB" || comp === "SULA") return /^Semifinal/.test(fase);              // inicio das semifinais
    return false;
  };
  const criarOrig = MB.criarConfrontos;
  MB.criarConfrontos = function (S, compId, faseNome) {
    if (zera(S, compId, faseNome)) {
      S.discZerado = S.discZerado || {};
      const k = S.ano + "|" + compId;
      if (!S.discZerado[k]) {
        S.discZerado[k] = faseNome;
        for (const id in S.jogadores) { const d = S.jogadores[id].disc; if (d && d[compId]) d[compId].am = 0; }
      }
    }
    return criarOrig.apply(this, arguments);
  };

  // ---- virada de temporada: competicoes terminaram, contagens e suspensoes automaticas se extinguem (inclusive de quem ficou sem clube) ----
  const novaTempOrig = MB.novaTemporada;
  if (novaTempOrig) MB.novaTemporada = function (S) {
    const n1 = n => `${n} ${n === 1 ? "jogo" : "jogos"}`;
    // antes de zerar: penas de tribunal ainda nao cumpridas e julgamentos marcados passam para o ano seguinte
    const leva = {};
    for (const id in S.jogadores) {
      const j = S.jogadores[id]; if (!j.disc) continue;
      for (const [c, d] of Object.entries(j.disc)) {
        const n = Math.min(d.pena || 0, d.susp || 0); if (!n) continue;
        const k = MB.entidadeDisc(c) || c;          // estadual: vale no estadual do ano que vem (TJD)
        (leva[id] = leva[id] || {})[k] = (leva[id][k] || 0) + n;
      }
    }
    const julg = (S.julgamentos || []).filter(t => S.jogadores[t.jog]).map(t => {
      const j = S.jogadores[t.jog], d = j.disc && j.disc[t.comp];
      return Object.assign({}, t, { autoPendente: t.autoPendente != null ? t.autoPendente : !!(d && d.susp > 0) });
    });
    const r = novaTempOrig.apply(this, arguments);
    for (const id in S.jogadores) { const j = S.jogadores[id]; if (j.disc) { j.disc = {}; MB.syncSusp(j); } }
    for (const id in leva) {
      const j = S.jogadores[id]; if (!j || j.aposentado) continue;
      for (const [k, n] of Object.entries(leva[id])) j.disc[k] = { am: 0, susp: n, pena: n };
      MB.syncSusp(j);
      if (j.c === S.clubeId) MB.mensagem(S, "Departamento jurídico", `${j.n} ainda cumpre suspensão`, `${j.n} terminou a temporada com ${n1(Object.values(leva[id]).reduce((a, b) => a + b, 0))} de suspensão aplicada pelo tribunal. A pena passa para ${S.ano}: ${Object.entries(leva[id]).map(([k, n]) => `${n1(n)} ${na(k)}`).join(" e ")}. As suspensões automáticas e os amarelos zeraram.`);
    }
    S.julgamentos = julg; S.discZerado = {};
    return r;
  };

  // por que o jogador esta fora de um jogo (escalacao e pre-jogo)
  MB.motivoFora = (S, j, g) => {
    if (!j) return "indisponível";
    const comp = g ? g.comp : MB.compAlvo(S, j.c);
    if (j.conv && (!g || (g.data >= j.conv.ini && g.data <= j.conv.fim))) return "convocado pela seleção";
    if (j.lesao > 0) return "lesionado";
    if (comp && MB.suspensoEm(j, comp)) {
      const c = MB.compDisc(comp), d = j.disc && j.disc[c];
      return `suspenso ${d && d.susp > 0 ? na(c) : na(MB.entidadeDisc(comp))}`;
    }
    return "não inscrito";
  };

  // ---- interface ----
  MB.tagsDisciplina = (S, j) => {
    if (!j.disc) return "";
    const alvo = MB.compDisc(MB.compAlvo(S, j.c) || "");
    const susp = Object.entries(j.disc).filter(([, x]) => x.susp > 0);
    let h = susp.map(([c, x]) => `<span class="tag sus" title="Suspenso ${MB.esc(na(c))}: ${x.susp} ${x.susp === 1 ? "jogo" : "jogos"} a cumprir. Nas outras competições pode jogar.">suspenso · ${MB.esc(nomeComp(c))}${x.susp > 1 ? " · " + x.susp + "j" : ""}</span>`).join("");
    const pend = alvo && j.disc[alvo] && j.disc[alvo].am === 2 && !(j.disc[alvo].susp > 0);
    if (pend) h += `<span class="tag pend" title="Pendurado: tem 2 amarelos ${MB.esc(na(alvo))}. O próximo amarelo nessa competição tira ele de um jogo.">pendurado</span>`;
    return h;
  };
  MB.htmlDisciplina = (S, j) => {
    const lin = Object.entries(j.disc || {}).filter(([, x]) => x.am || x.susp);
    const jul = (S.julgamentos || []).filter(t => t.jog === j.id);
    if (!lin.length && !jul.length) return "";
    return `<div class="disc-bloco"><span class="disc-tit">Disciplina</span>${lin.map(([c, x]) => `<div class="disc-lin"><b>${MB.esc(nomeComp(c))}</b>
        <span class="disc-am" title="Amarelos na contagem atual (3 = 1 jogo de suspensão)">${[0, 1, 2].map(i => `<i class="${i < x.am ? "on" : ""}"></i>`).join("")}<small>${x.am}/3</small></span>
        ${x.susp > 0 ? `<span class="tag sus">suspenso · ${x.susp} ${x.susp === 1 ? "jogo" : "jogos"}</span>` : x.am === 2 ? '<span class="tag pend">pendurado</span>' : ""}</div>`).join("")}
      ${jul.map(t => `<div class="disc-lin"><b>Julgamento</b><span class="suave">${MB.esc(TRIBUNAL(t.comp).slice(2))} · ${MB.fmtData(t.data)} · ${MB.esc((MOTIVOS[t.motivo] || {}).txt || "")}</span></div>`).join("")}</div>`;
  };
})();
