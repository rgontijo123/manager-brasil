// FASE 3 da concorrencia (PROMPT_DEVS_concorrencia.md), item 13 (data-f9): pre-temporada de janeiro.
// A temporada comeca em 5/jan e os estaduais em 11/jan: uma semana de preparacao, como no futebol brasileiro.
// - foco do treino (fisico, tatico ou equilibrado), que vale ate 10/fev:
//     fisico: elenco cansa 10% menos e chega mais inteiro; tatico: time 4% mais perigoso; equilibrado: metade de cada
// - programacao da semana: so treinos, um jogo-treino (dia 8) ou o Torneio Internacional de Verao (dias 7 e 9, opcional)
// Estado no clube do tecnico: c.preTemp = { ano, foco, plano, torneio }
// Ganchos: MB.criarMundo, MB.novaTemporada, MB.fimDoDia, MB.modTatico (fase2.js) e MB.modCansaco (motor.js, cansar).
(() => {
  const T = MB.telas;
  const meuC = S => S.clubes[S.clubeId];
  const FOCO = {
    fisico: { nome: "Físico", dica: "Carga de academia e corrida. O elenco cansa 10% menos nos jogos até 10 de fevereiro e chega mais inteiro à estreia." },
    tatico: { nome: "Tático", dica: "Treino com bola e posicionamento. O time chega entrosado: cria 4% mais chances até 10 de fevereiro, mas cansa 5% mais." },
    equilibrado: { nome: "Equilibrado", dica: "Metade de cada: 2% mais chances e 5% menos cansaço até 10 de fevereiro." },
  };
  const PLANO = {
    treinos: { nome: "Só treinos", dica: "Semana fechada no CT. Ninguém se cansa antes da estreia." },
    jogo: { nome: "Jogo-treino (dia 8)", dica: "Um amistoso em casa contra um time menor: dá ritmo e uma pequena bilheteria, sem pesar nas pernas." },
    torneio: { nome: "Torneio de Verão (dias 7 e 9)", dica: "Quadrangular em casa contra dois clubes de fora e um brasileiro. Paga cota e bilheteria e pode dar taça, mas são dois jogos a poucos dias da estreia." },
  };
  MB.PRE_FOCO = FOCO; MB.PRE_PLANO = PLANO;
  const dia = (S, md) => `${S.ano}-${md}`;
  const naJanela = S => S.data >= dia(S, "01-01") && S.data <= dia(S, "02-10");

  const primeiroOficial = (S, id) => MB.jogosDoClube(S, id).filter(g => !g.jogado && g.data >= dia(S, "01-01")).map(g => g.data).sort()[0] || dia(S, "12-31");
  const temElenco = id => MB.elenco(MB._preS, id).length >= 16;

  // adversarios do torneio: dois de fora (ligas do exterior, fase1.js) e um brasileiro de outro estado, de nivel parecido
  function convidados(S, c) {
    MB._preS = S;
    const perto = (lst, n) => lst.filter(x => !x.humano && x.id !== c.id && temElenco(x.id))
      .sort((a, b) => Math.abs(a.rep - c.rep) * (0.8 + MB.rnd() * 0.4) - Math.abs(b.rep - c.rep) * (0.8 + MB.rnd() * 0.4)).slice(0, n);
    const fora = perto(Object.values(S.clubes).filter(x => x.liga && x.div === "EXT"), 2);
    // brasileiro de fora do estadual do usuario (o rival de estado ele ja enfrenta na semana seguinte)
    const mesmoEst = new Set();
    for (const id of MB.EST_IDS || []) { const cp = S.comps[id]; if (cp && (cp.clubes || []).includes(c.id)) cp.clubes.forEach(x => mesmoEst.add(x)); }
    const br = perto(Object.values(S.clubes).filter(x => ["A", "B", "C"].includes(x.div) && !mesmoEst.has(x.id)), 3 - fora.length);
    return fora.concat(br).slice(0, 3).map(x => x.id);
  }
  function advJogoTreino(S, c) {
    MB._preS = S;
    const lst = Object.values(S.clubes).filter(x => x.id !== c.id && !x.humano && ["C", "D"].includes(x.div) && x.rep < c.rep && temElenco(x.id));
    return (lst.length ? MB.pick(lst) : MB.pick(Object.values(S.clubes).filter(x => x.id !== c.id && !x.humano && x.div === c.div))).id;
  }

  MB.garantirPre = S => {
    const c = meuC(S);
    if (!c || !S.data || S.data > dia(S, "01-06") || S.data < dia(S, "01-01")) return;
    if (c.preTemp && c.preTemp.ano === S.ano) return;
    const pri = primeiroOficial(S, c.id);
    const pode = { jogo: pri >= dia(S, "01-10"), torneio: pri >= dia(S, "01-11") };
    const conv = pode.torneio ? convidados(S, c) : [];
    if (conv.length < 3) pode.torneio = false;
    c.preTemp = { ano: S.ano, foco: null, plano: null, pode, conv, torneio: null };
    const nomes = conv.map(id => S.clubes[id].curto);
    MB.mensagem(S, "Preparador físico", `Pré-temporada ${S.ano}: defina o foco e a programação`,
      `O elenco se reapresentou. Temos uma semana até a estreia (${MB.fmtData(pri)}). Escolha o foco do treino e a programação da semana até ${MB.fmtData(dia(S, "01-06"))}.`
      + (pode.torneio ? ` Fomos convidados para o Torneio Internacional de Verão, em casa, com ${nomes.slice(0, -1).join(", ")} e ${nomes[nomes.length - 1]}.` : "")
      + " Sem resposta, fica o treino equilibrado e a semana só de treinos.",
      { tipo: "pretemporada", ate: dia(S, "01-06") });
  };

  MB.definirPre = (S, campo, valor) => {
    const c = meuC(S), p = c && c.preTemp;
    if (!p || p.ano !== S.ano) return { msg: "A pré-temporada já acabou." };
    if (campo === "foco") {
      if (!FOCO[valor]) return { msg: "Foco inválido." };
      if (S.data > dia(S, "01-10")) return { msg: "A pré-temporada já acabou." };
      p.foco = valor; return { msg: `Foco do treino: ${FOCO[valor].nome.toLowerCase()}.` };
    }
    if (campo === "plano") {
      if (!PLANO[valor]) return { msg: "Programação inválida." };
      if (p.plano && p.planoFechado) return { msg: "A programação já foi fechada." };
      if (S.data > dia(S, "01-06")) return { msg: "Prazo encerrado: a programação já foi fechada." };
      if (valor !== "treinos" && !p.pode[valor]) return { msg: "Não cabe no calendário deste ano." };
      p.plano = valor; return { msg: `Programação: ${PLANO[valor].nome.toLowerCase()}.` };
    }
    return { msg: "" };
  };

  // fecha a programacao no fim do dia 6 (cria o jogo-treino ou monta o torneio)
  function fecharPlano(S, c, p) {
    p.planoFechado = true;
    if (!p.foco) p.foco = "equilibrado";
    if (!p.plano) p.plano = "treinos";
    const m = S.caixaEntrada.find(x => x.acao && x.acao.tipo === "pretemporada" && !x.acao.feito);
    if (m) { m.acao.feito = true; m.lida = true; }
    if (p.plano === "jogo" && MB.comando) {
      const k = MB.comando(S) || S.cmd;
      if (k && k.amistosos) k.amistosos.push({ data: dia(S, "01-08"), adv: advJogoTreino(S, c), feito: false });
    }
    if (p.plano === "torneio") {
      const [a, b, d] = p.conv;
      p.torneio = { semis: [[c.id, a], [b, d]], res: [], final: null, campeao: null };
    }
  }

  // partida rapida (sem narracao), com penaltis no empate
  function jogar(S, m, v) {
    const g = { id: `ver-${S.ano}-${m}-${v}`, m, v, comp: "AMI", data: S.data, neutro: false };
    const P = MB.novaPartida(S, g, { texto: false }); P.auto = true;
    MB.simularTudo(P);
    let [gm, gv] = P.placar, pen = null;
    if (gm === gv) { const a = MB.rint(3, 5), b = MB.rint(2, 5); pen = MB.rnd() < 0.5 ? [Math.max(a, b + 1), b] : [b, Math.max(a, b + 1)]; if (pen[0] === pen[1]) pen[0]++; }
    const venc = gm > gv || (pen && pen[0] > pen[1]) ? m : v;
    // cansaco de quem jogou pelo clube do usuario (o resto do mundo nao precisa)
    const lado = m === S.clubeId ? 0 : v === S.clubeId ? 1 : -1;
    if (lado >= 0) for (const x of P.t[lado].campo) {   // quem entrou do banco tambem esta em campo (com x.entrou)
      const j = S.jogadores[x.id]; if (!j) continue;
      const mins = x.entrou != null ? Math.max(5, 93 - x.entrou) : x.saiu ? (x.saiuMin || 60) : 93;
      j.fad = MB.clamp((j.fad || 0) + 9 * mins / 93 * MB.modCansacoClube(S, S.clubeId), 0, 45);
      j.moral = MB.clamp((j.moral || 70) + (venc === S.clubeId ? 2 : 0), 0, 100);
    }
    return { m, v, gm, gv, pen, venc, publico: P.publico };
  }
  const txtRes = (S, r) => `${S.clubes[r.m].curto} ${r.gm} x ${r.gv} ${S.clubes[r.v].curto}${r.pen ? ` (${r.pen[0]} x ${r.pen[1]} nos pênaltis)` : ""}`;

  function rodadaTorneio(S, c, p) {
    const t = p.torneio;
    if (!t) return;
    if (!t.res.length && S.data >= dia(S, "01-07")) {
      t.res = t.semis.map(([m, v]) => jogar(S, m, v));
      const meu = t.res[0];
      const renda = Math.round(meu.publico * 20 * 0.5 / 1e4) * 1e4;
      c.caixa += renda; t.renda = renda;
      MB.mensagem(S, "Departamento de futebol", `Torneio de Verão: ${txtRes(S, meu)}`,
        `Semifinais: ${t.res.map(r => txtRes(S, r)).join("; ")}. ${meu.venc === c.id ? "Estamos na final" : "Vamos disputar o terceiro lugar"}, dia 9. Público de ${meu.publico.toLocaleString("pt-BR")} e bilheteria de ${MB.dinheiro(renda)} para o clube.`);
    } else if (t.res.length && !t.final && S.data >= dia(S, "01-09")) {
      const [s1, s2] = t.res, perd = r => (r.venc === r.m ? r.v : r.m);
      const fin = jogar(S, s1.venc, s2.venc), ter = jogar(S, perd(s1), perd(s2));
      t.final = fin; t.terceiro = ter; t.campeao = fin.venc;
      const minha = fin.m === c.id || fin.v === c.id ? fin : ter;
      const cota = 1.5e6 + (t.campeao === c.id ? 2e6 : 0);
      const renda = Math.round(minha.publico * 20 * 0.5 / 1e4) * 1e4;
      c.caixa += cota + renda; t.renda = (t.renda || 0) + renda; t.cota = cota;
      const campeao = S.clubes[t.campeao].curto;
      MB.mensagem(S, "Departamento de futebol", t.campeao === c.id ? `Campeão do Torneio de Verão!` : `Torneio de Verão: ${campeao} campeão`,
        `Final: ${txtRes(S, fin)}. Terceiro lugar: ${txtRes(S, ter)}. O clube recebeu ${MB.dinheiro(cota)} de cota${t.campeao === c.id ? " (com o prêmio de campeão)" : ""} e ${MB.dinheiro(renda)} de bilheteria. Atenção ao cansaço: foram dois jogos na semana da estreia.`);
      MB.noticia(S, "jogo", t.campeao === c.id ? `${c.curto} conquista o Torneio de Verão` : `${campeao} vence o Torneio de Verão`,
        `Na final do quadrangular de pré-temporada, ${txtRes(S, fin)}.`, { clube: c.id });
    }
  }

  // fim da pre-temporada (dia 10): fisico tira parte do cansaco; resumo
  function encerrar(S, c, p) {
    p.fim = true;
    const el = MB.elenco(S, c.id);
    const tira = { fisico: 8, equilibrado: 4, tatico: 0 }[p.foco] || 0;
    if (tira) for (const j of el) j.fad = Math.max(0, (j.fad || 0) - tira);
    MB.mensagem(S, "Preparador físico", "Fim da pré-temporada",
      `Treino ${FOCO[p.foco].nome.toLowerCase()}: ${FOCO[p.foco].dica} ${p.plano === "torneio" ? "O elenco jogou o Torneio de Verão; quem atuou nos dois jogos pode começar o estadual no banco." : p.plano === "jogo" ? "O jogo-treino deu ritmo ao grupo." : "O grupo treinou a semana inteira."}`);
  }

  const fimOrig = MB.fimDoDia;
  MB.fimDoDia = function (S) {
    const r = fimOrig.apply(this, arguments);
    try {
      MB.garantirPre(S);
      const c = meuC(S), p = c && c.preTemp;
      if (p && p.ano === S.ano && !p.fim) {
        if (!p.planoFechado && S.data >= dia(S, "01-06")) fecharPlano(S, c, p);
        if (p.plano === "torneio") rodadaTorneio(S, c, p);
        if (S.data >= dia(S, "01-10")) encerrar(S, c, p);
      }
    } catch (e) { console.error("pretemporada", e); }
    return r;
  };
  const ntOrig = MB.novaTemporada;
  MB.novaTemporada = function (S) { const r = ntOrig.apply(this, arguments); try { MB.garantirPre(S); } catch (e) { console.error("pretemporada", e); } return r; };
  const cmOrig = MB.criarMundo;
  MB.criarMundo = function () { const S = cmOrig.apply(this, arguments); try { if (S && S.clubeId != null) MB.garantirPre(S); } catch (e) { console.error("pretemporada", e); } return S; };

  // ---- efeitos no motor (ate 10/fev, so no clube que fez a pre-temporada) ----
  const focoAtivo = (S, id) => { const c = S.clubes[id], p = c && c.preTemp; return p && p.ano === S.ano && p.planoFechado && naJanela(S) ? p.foco : null; };
  MB.modCansacoClube = (S, id) => ({ fisico: 0.9, tatico: 1.05, equilibrado: 0.95 }[focoAtivo(S, id)] || 1);
  MB.modCansaco = (P, tm) => MB.modCansacoClube(P.S, tm.lado === 0 ? P.jogo.m : P.jogo.v);
  const mtOrig = MB.modTatico;
  MB.modTatico = (P, at) => {
    const base = mtOrig ? mtOrig(P, at) : 1;
    const f = focoAtivo(P.S, at === 0 ? P.jogo.m : P.jogo.v);
    return base * ({ tatico: 1.04, equilibrado: 1.02 }[f] || 1);
  };

  // ---- tela: caixa de entrada ----
  if (!T) return;
  const acaoAnt = T.acaoExtra;
  T.acaoExtra = (s, m) => {
    const prev = acaoAnt ? acaoAnt(s, m) : "";
    if (!m.acao || m.acao.tipo !== "pretemporada") return prev;
    const c = meuC(s), p = c.preTemp;
    if (!p || p.ano !== s.ano) return prev + '<p class="peq suave">Pré-temporada encerrada.</p>';
    const foco = p.foco || "equilibrado", plano = p.plano || "treinos", fechado = p.planoFechado;
    const seg = (campo, op, at, bloq) => `<span class="seg">${Object.entries(op).map(([k, o]) => {
      const off = bloq || (campo === "plano" && k !== "treinos" && !p.pode[k]);
      return `<button class="${k === at ? "ativo" : ""}" ${off ? "disabled" : ""} onclick="MB.telas.preTemp('${campo}','${k}')">${o.nome}</button>`;
    }).join("")}</span>`;
    const conv = p.pode.torneio ? p.conv.map(id => `${MB.esc(s.clubes[id].curto)}${s.clubes[id].liga && MB.LIGAS_EXT && MB.LIGAS_EXT[s.clubes[id].liga] ? ` <span class="suave">(${MB.esc(MB.LIGAS_EXT[s.clubes[id].liga].pais)})</span>` : ""}`).join(", ") : "";
    return prev + `<div class="pre-temp">
      <div class="instr-lin"><span><b>Foco do treino</b></span>${seg("foco", FOCO, foco, p.fim)}</div>
      <p class="peq suave">${FOCO[foco].dica}</p>
      <div class="instr-lin"><span><b>Programação</b></span>${seg("plano", PLANO, plano, fechado)}</div>
      <p class="peq suave">${PLANO[plano].dica}${plano === "torneio" && conv ? ` Convidados: ${conv}.` : ""}${!p.pode.torneio ? " O torneio não cabe no calendário deste ano." : ""}</p>
      ${fechado ? '<p class="peq">Programação fechada.</p>' : `<p class="peq suave">A programação fecha no fim do dia ${MB.fmtData(m.acao.ate)}.</p>`}
      ${!m.lida ? `<div class="msg-acoes"><button class="btn" onclick="MB.telas.preTempOk(${m.id})">Confirmar escolhas</button></div>` : '<p class="peq">Escolhas confirmadas. Dá para mudar até a programação fechar.</p>'}</div>`;
  };
  // responder = escolher qualquer opcao ou confirmar (antes a mensagem so ficava "lida" no dia 6 e o Continuar travava no dia 5)
  const respondida = id => { const m = MB.app.S.caixaEntrada.find(x => x.id === id) || MB.app.S.caixaEntrada.find(x => x.acao && x.acao.tipo === "pretemporada" && !x.acao.feito); if (m) m.lida = true; MB.app.atualizarMenu(); };
  T.preTemp = (campo, valor) => { const r = MB.definirPre(MB.app.S, campo, valor); respondida(); MB.app.salvarAuto(); T.caixa(); MB.ui.aviso(r.msg); };
  T.preTempOk = id => { respondida(id); MB.app.salvarAuto(); T.caixa(); MB.ui.aviso("Pré-temporada confirmada. Pode continuar."); };
})();
