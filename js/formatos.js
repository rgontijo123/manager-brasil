"use strict";
// Formatos reais das competicoes nacionais (rodada 3, itens 2 e 8):
//  - Serie B: 1o e 2o sobem direto; playoff 3o x 6o e 4o x 5o em ida e volta, empate no agregado favorece a melhor campanha
//  - Serie C: 1a fase em turno unico (19 rodadas); os 8 primeiros em dois quadrangulares (ida e volta);
//    os 2 primeiros de cada grupo sobem; final entre os lideres dos grupos; os 4 ultimos da 1a fase caem
//  - Copa do Nordeste: 16 clubes do Nordeste, 2 grupos de 8 (cada um enfrenta os 8 do outro grupo), 4 de cada grupo nas
//    quartas (jogo unico na casa da melhor campanha), semifinal e final em ida e volta; jogos as tercas, de fevereiro a maio
// Carregar depois de competicoes.js e estaduais.js.
(() => {
  // clube estrangeiro com o pais (ex.: "Tigre (Argentina)"), para nao confundir com apelidos de clubes brasileiros
  MB.nomeComPais = c => c.pais && c.pais !== "Brasil" ? `${c.curto} (${c.pais})` : c.curto;
  MB.EXTRA_IDS = ["BPO", "CQ"];
  Object.assign(MB.COMP_NOMES, { BPO: "Série B · playoff de acesso", CQ: "Série C · quadrangulares", NE: "Copa do Nordeste" });
  Object.assign(MB.COMP_CURTO, { BPO: "Playoff da B", CQ: "Quadrangular da C", NE: "Copa do Nordeste" });
  MB.ZONAS.B = [[1, 2, "z-acesso", "Acesso direto à Série A"], [3, 6, "z-prelib", "Playoff de acesso (3º x 6º, 4º x 5º)"], [17, 20, "z-reb", "Rebaixamento"]];
  MB.ZONAS.C = [[1, 8, "z-acesso", "Quadrangulares de acesso"], [17, 20, "z-reb", "Rebaixamento"]];
  MB.ZONAS.NE = [[1, 4, "z-lib", "Quartas de final"]];

  // ---------- Copa do Nordeste (registrada como os estaduais: telas, imprensa e historico ja tratam) ----------
  const UF_NE = ["BA", "PE", "CE", "AL", "RN", "PB", "SE", "PI", "MA"];
  if (MB.EST_IDS && !MB.EST_IDS.includes("NE")) MB.EST_IDS.push("NE");
  const tercas = ano => { let d = `${ano}-02-01`; while (MB.diaSemana(d) !== 2) d = MB.addDias(d, 1); const ds = []; for (let k = 0; k < 16; k++) ds.push(MB.addDias(d, 7 * k)); return ds; };

  const criarNordeste = S => {
    const ord = c => "ABCDE".indexOf(c.div) * 1e5 - c.rep;
    const cand = Object.values(S.clubes).filter(c => c.pais === "Brasil" && "ABCDE".includes(c.div) && UF_NE.includes(MB.ufDoClube(c))).sort((a, b) => ord(a) - ord(b));
    const escolhidos = [];
    for (const uf of UF_NE) { const c = cand.find(x => MB.ufDoClube(x) === uf); if (c) escolhidos.push(c.id); }   // todo estado tem ao menos um
    for (const c of cand) { if (escolhidos.length >= 16) break; if (!escolhidos.includes(c.id)) escolhidos.push(c.id); }
    if (escolhidos.length < 16) return;
    const T = tercas(S.ano || +Object.values(S.jogos)[0].data.slice(0, 4));
    const porForca = escolhidos.slice().sort((a, b) => S.clubes[b].rep - S.clubes[a].rep);
    const G = [[], []];
    porForca.forEach((c, i) => G[(i % 4 === 0 || i % 4 === 3) ? 0 : 1].push(c));      // potes em zigue-zague
    MB.shuffle(G[0]); MB.shuffle(G[1]);
    const pares = [];
    for (let k = 0; k < 8; k++) pares.push(G[0].map((c, i) => [c, G[1][(i + k) % 8]]));
    const rodadas = MB.distribuirMando(pares, escolhidos);
    const comp = { id: "NE", nome: MB.COMP_NOMES.NE, tipo: "estadual", uf: "NE", fmt: "nordeste", clubes: escolhidos, rodadas: [], fases: [],
      grupos: G.map((cl, g) => ({ nome: "AB"[g], clubes: cl })), nClass: 4,
      regra: "16 clubes do Nordeste em 2 grupos de 8. Cada clube enfrenta os 8 do outro grupo, em turno único. Os 4 primeiros de cada grupo vão às quartas (1º A x 4º B, 2º A x 3º B...), em jogo único na casa da melhor campanha; semifinal e final em ida e volta. Empate: pênaltis.",
      datas: { quartas: [T[9]], semi: [T[11], T[12]], final: [T[14], T[15]] } };
    rodadas.forEach((js, r) => comp.rodadas.push(js.map(([m, v]) => MB.novoJogo(S, "NE", `${r + 1}ª rodada`, T[r], m, v, { rodada: r + 1 }))));
    S.comps.NE = comp;
  };

  // ---------- Serie C: turno unico ----------
  const refazerSerieC = (S, D) => {
    const comp = S.comps.C;
    if (!comp) return;
    for (const id of [].concat(...comp.rodadas)) {
      const g = S.jogos[id];
      S.agenda[g.data] = (S.agenda[g.data] || []).filter(x => x !== id);
      delete S.jogos[id];
    }
    const rr = MB.distribuirMando(MB.roundRobin(MB.shuffle(comp.clubes.slice())).slice(0, 19), comp.clubes);
    comp.rodadas = rr.map((js, r) => js.map(([m, v]) => MB.novoJogo(S, "C", `${r + 1}ª rodada`, (D.ligaC || D.liga)[r], m, v, { rodada: r + 1 })));
    comp.turnoUnico = true;
    comp.datasQ = (D.ligaC || D.liga).slice(19, 25);
    comp.datasFinal = (D.ligaC || D.liga).slice(25, 27);
  };

  const criarTemporadaOrig = MB.criarTemporada;
  MB.criarTemporada = (S, ano, qual) => {
    criarTemporadaOrig(S, ano, qual);
    const D = MB.datasTemporada(ano);
    refazerSerieC(S, D);
    S.temporada.datasPlayoffB = D.playoffB || [MB.addDias(D.liga[37], 3), MB.addDias(D.liga[37], 7)];
    if (MB.EST_IDS && MB.EST_IDS.includes("NE")) { const anoAnt = S.ano; S.ano = ano; criarNordeste(S); S.ano = anoAnt; }
  };

  // ---------- fases finais da B e da C ----------
  const ligaAcabou = (S, id) => S.comps[id] && [].concat(...S.comps[id].rodadas).every(g => S.jogos[g].jogado);
  const RODADAS_GRUPO = [[[0, 1], [2, 3]], [[3, 0], [1, 2]], [[0, 2], [3, 1]], [[2, 0], [1, 3]], [[1, 0], [3, 2]], [[0, 3], [2, 1]]];

  const atualizarFormatos = S => {
    const novos = [];
    // Serie B: playoff
    if (S.comps.B && !S.comps.BPO && ligaAcabou(S, "B") && S.temporada.datasPlayoffB) {
      const t = MB.tabela(S, "B").map(x => x.c);
      const fase = MB.criarConfrontos(S, "BPO", "Playoff de acesso", [[t[5], t[2]], [t[4], t[3]]], S.temporada.datasPlayoffB);
      // sem penaltis: empate no agregado classifica a melhor campanha (o 2o jogo nao leva a marca de "volta")
      for (const cf of fase.confrontos) { const v = S.jogos[cf.jogos[1]]; delete v.volta; v.vantagem = cf.b; v.fase = "Playoff de acesso (volta)"; }
      S.comps.BPO = { id: "BPO", nome: MB.COMP_NOMES.BPO, tipo: "mata", clubes: [t[2], t[3], t[4], t[5]], fases: [fase], diretos: [t[0], t[1]] };
      if (MB.noticia) MB.noticia(S, "sorteio", "Série B: definidos os confrontos do playoff de acesso", `${S.clubes[t[5]].curto} x ${S.clubes[t[2]].curto} e ${S.clubes[t[4]].curto} x ${S.clubes[t[3]].curto}, em ida e volta. A melhor campanha decide em casa e avança com empate no agregado. ${S.clubes[t[0]].curto} e ${S.clubes[t[1]].curto} já subiram direto.`, { clube: S.clubeId });
    }
    const bpo = S.comps.BPO;
    if (bpo && !bpo.campeao && bpo.fases[0].confrontos.every(cf => cf.jogos.every(id => S.jogos[id].jogado))) {
      for (const cf of bpo.fases[0].confrontos) {
        let ga = 0, gb = 0;
        for (const id of cf.jogos) { const g = S.jogos[id]; if (g.m === cf.a) { ga += g.gm; gb += g.gv; } else { ga += g.gv; gb += g.gm; } }
        cf.agregado = [ga, gb]; cf.vencedor = ga > gb ? cf.a : cf.b;
      }
      bpo.vencedores = bpo.fases[0].confrontos.map(cf => cf.vencedor);
      bpo.campeao = bpo.vencedores[0];   // marca a competicao como encerrada
      if (MB.noticia) MB.noticia(S, "titulo", `${bpo.vencedores.map(c => S.clubes[c].curto).join(" e ")} conquistam o acesso no playoff da Série B`,
        `Junto com ${bpo.diretos.map(c => S.clubes[c].curto).join(" e ")}, que subiram direto, eles jogam a Série A em ${S.ano + 1}.`, { clube: S.clubeId });
    }
    // Serie C: quadrangulares e final
    const C = S.comps.C;
    if (C && C.turnoUnico && !S.comps.CQ && ligaAcabou(S, "C")) {
      const t = MB.tabela(S, "C").map(x => x.c);
      const grupos = [[t[0], t[3], t[4], t[7]], [t[1], t[2], t[5], t[6]]].map((cl, k) => {
        const nome = "AB"[k], jogos = [];
        RODADAS_GRUPO.forEach((r, i) => r.forEach(([x, y]) => jogos.push(MB.novoJogo(S, "CQ", `Grupo ${nome} · ${i + 1}ª rodada`, C.datasQ[i], cl[x], cl[y], { grupo: nome }))));
        return { nome, clubes: cl, jogos };
      });
      S.comps.CQ = { id: "CQ", nome: MB.COMP_NOMES.CQ, tipo: "mata", clubes: t.slice(0, 8), grupos, fases: [], classif: t };
      if (MB.noticia) MB.noticia(S, "sorteio", "Série C: definidos os quadrangulares de acesso", `Grupo A: ${grupos[0].clubes.map(c => S.clubes[c].curto).join(", ")}. Grupo B: ${grupos[1].clubes.map(c => S.clubes[c].curto).join(", ")}. Os 2 primeiros de cada grupo sobem para a Série B.`, { clube: S.clubeId });
    }
    const cq = S.comps.CQ;
    if (cq && !cq.fases.length && [].concat(...cq.grupos.map(g => g.jogos)).every(id => S.jogos[id].jogado)) {
      const fin = cq.grupos.map(g => { const r = MB.tabela(S, "CQ", g.clubes, g.jogos).map(x => x.c); g.final = r; return r; });
      cq.acesso = [fin[0][0], fin[0][1], fin[1][0], fin[1][1]];
      const [x, y] = [fin[0][0], fin[1][0]].sort((a, b) => cq.classif.indexOf(b) - cq.classif.indexOf(a));   // volta na casa da melhor campanha
      cq.fases.push(MB.criarConfrontos(S, "CQ", "Final", [[x, y]], C.datasFinal));
      if (MB.noticia) MB.noticia(S, "titulo", `${cq.acesso.map(c => S.clubes[c].curto).join(", ")} sobem para a Série B`,
        `Os dois primeiros de cada quadrangular garantem o acesso. ${S.clubes[x].curto} e ${S.clubes[y].curto} decidem o título da Série C.`, { clube: S.clubeId });
    } else if (cq && cq.fases.length && !cq.campeao) {
      const cf = cq.fases[0].confrontos[0];
      if (cf.vencedor || MB.decidirConfronto(S, cf)) { cq.campeao = cf.vencedor; cq.vice = cf.a === cf.vencedor ? cf.b : cf.a; S.temporada.campeoes.C = cq.campeao; if (MB.noticia) MB.noticia(S, "titulo", `${S.clubes[cq.campeao].curto} é campeão da Série C ${S.ano}!`, `O ${S.clubes[cq.campeao].curto} supera o ${S.clubes[cq.vice].curto} na final.`, { clube: cq.campeao }); }
    }
    return novos;
  };

  // a Copa do Nordeste usa o avanco dos estaduais; so a 1a fase (grupos de 8) e propria
  // data livre para os dois clubes a partir de "de" (folga de um dia entre jogos)
  const diaLivre = (S, g, de) => {
    let d = de;
    for (let k = 0; k < 40; k++, d = MB.addDias(d, 1))
      if (![g.m, g.v].some(c => Object.values(S.jogos).some(x => x.id !== g.id && (x.m === c || x.v === c) && Math.abs(MB.difDias(x.data, d)) < 2))) return d;
    return de;
  };
  // carreira comecada antes da correcao: jogo do mata-mata criado com data que ja passou nunca era jogado
  const resgatarNordeste = S => {
    const comp = S.comps.NE;
    if (!comp || comp.campeao) return;
    // jogo do grupo adiado para depois das quartas: volta para um dia livre antes delas
    const lim = MB.addDias(comp.datas.quartas[0], -1);
    if (!comp.fases.length) for (const id of [].concat(...comp.rodadas)) {
      const g = S.jogos[id];
      if (g.jogado || g.data <= lim) continue;
      const d = diaLivre(S, g, MB.addDias(S.data, 3));
      if (d < lim) MB.remarcarJogo(S, id, d);
    }
    for (const f of comp.fases) for (const cf of f.confrontos) cf.jogos.forEach((id, i) => {
      const g = S.jogos[id];
      if (!g || g.jogado || g.data >= S.data) return;
      const ida = i ? S.jogos[cf.jogos[0]] : null, cedo = MB.addDias(S.data, 2);
      MB.remarcarJogo(S, id, diaLivre(S, g, ida && MB.addDias(ida.data, 5) > cedo ? MB.addDias(ida.data, 5) : cedo));
    });
  };
  const atualizarNordeste = S => {
    const comp = S.comps.NE;
    if (!comp || comp.fases.length || ![].concat(...comp.rodadas).every(g => S.jogos[g].jogado)) return [];
    const t = MB.tabela(S, "NE").map(x => x.c);
    comp.classif = t;
    const g = comp.grupos.map(gr => t.filter(c => gr.clubes.includes(c)));
    const um = (x, y) => t.indexOf(x) < t.indexOf(y) ? [x, y] : [y, x];   // jogo unico na casa da melhor campanha
    comp.fases.push(MB.criarConfrontos(S, "NE", "Quartas de final", [um(g[0][0], g[1][3]), um(g[1][0], g[0][3]), um(g[0][1], g[1][2]), um(g[1][1], g[0][2])], comp.datas.quartas));
    return [["NE", "Quartas de final"]];
  };

  const atualizarCopasOrig = MB.atualizarCopas;
  MB.atualizarCopas = S => {
    const ne = atualizarNordeste(S);
    const r = ne.concat(atualizarCopasOrig(S), atualizarFormatos(S));
    resgatarNordeste(S);
    return r;
  };

  // acesso: 2 diretos + 2 do playoff (B); 2 de cada quadrangular (C). Sem as fases finais, cai no G-4 antigo.
  const classificacaoOrig = MB.classificacao;
  MB.classificacao = S => {
    const r = classificacaoOrig(S);
    const bpo = S.comps.BPO, cq = S.comps.CQ;
    if (bpo && bpo.vencedores) r.sobemA = bpo.diretos.concat(bpo.vencedores);
    if (cq && cq.acesso) r.sobemB = cq.acesso.slice();
    if (cq && cq.campeao != null) r.campeoes.C = cq.campeao;
    return r;
  };
})();
