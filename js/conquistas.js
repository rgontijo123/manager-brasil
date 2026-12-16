"use strict";
// Conquistas: emocao nas fases decisivas e nos titulos, nivel do tecnico e ranking de treinadores.
//  - S.festa: fila de momentos ({tipo: "fase"|"briga"|"titulo"|"vice"|"acesso", ...}) mostrada ao voltar ao Inicio
//  - S.conq: chaves ja anunciadas (cada momento aparece uma vez)
//  - S.rankTec: { hist: {nome: pontos de temporadas anteriores}, tit: {nome: ["Copa do Brasil 2026", ...]}, pos: {nome: posicao anterior} }
// Carregado depois do app.js: so embrulha funcoes existentes.
(() => {
  const esc = s => MB.esc(String(s == null ? "" : s));
  const pick = a => a[Math.floor(Math.random() * a.length)];
  const nomeComp = id => MB.COMP_NOMES[id] || id;
  const curto = (S, id) => (S.clubes[id] ? S.clubes[id].curto : "?");
  // peso de cada competicao no ranking e no prestigio do titulo
  const PESO = { A: 1, LIB: 1.5, CDB: 1.3, SULA: 1.1, B: 0.6, C: 0.35, NE: 0.6, PAU: 0.5, CAR: 0.5, MIN: 0.45, GAU: 0.45 };
  const TIT = { A: 60, LIB: 80, CDB: 50, SULA: 35, B: 25, C: 12, NE: 18, PAU: 18, CAR: 16, MIN: 14, GAU: 14 };
  const PREST = { A: 12, LIB: 15, CDB: 10, SULA: 7, B: 6, C: 4, NE: 4, PAU: 4, CAR: 4, MIN: 3, GAU: 3 };
  const peso = k => PESO[k] || 0.35, ptsTit = k => TIT[k] || 8, prestTit = k => PREST[k] || 2;
  const ehEstadual = k => (MB.EST_IDS || []).includes(k);

  const prep = S => {
    S.festa = S.festa || []; S.conq = S.conq || {};
    S.rankTec = S.rankTec || { hist: {}, tit: {}, pos: {} };
    S.tecnico.prest = S.tecnico.prest == null ? 50 : S.tecnico.prest;
    S.tecnico.titulos = S.tecnico.titulos || [];
  };
  const tecDe = (S, cid) => cid === S.clubeId ? S.tecnico.nome : (S.clubes[cid] && S.clubes[cid].tecnico && S.clubes[cid].tecnico !== "a definir" ? S.clubes[cid].tecnico : null);

  // ---------- nivel do tecnico ----------
  const NIVEIS = [[0, "Em início de carreira"], [20, "Promissor"], [60, "Respeitado"], [140, "Vencedor"], [260, "Consagrado"], [450, "Lenda do futebol brasileiro"]];
  const pontosCarreira = S => {
    const t = S.tecnico;
    let p = (t.v || 0) * 0.3 + (t.e || 0) * 0.1;
    for (const x of t.titulos) { const k = Object.keys(MB.COMP_NOMES).find(id => x.startsWith(MB.COMP_NOMES[id] + " ")); p += ptsTit(k); }
    return Math.round(p);
  };
  MB.nivelTecnico = S => {
    const p = pontosCarreira(S);
    let i = 0; while (i + 1 < NIVEIS.length && p >= NIVEIS[i + 1][0]) i++;
    const prox = NIVEIS[i + 1];
    return { pts: p, nome: NIVEIS[i][1], prox: prox ? prox[1] : null, falta: prox ? prox[0] - p : 0, pct: prox ? Math.round(100 * (p - NIVEIS[i][0]) / (prox[0] - NIVEIS[i][0])) : 100 };
  };

  // ---------- ranking de treinadores ----------
  // pontos da temporada: vitoria 3, empate 1, pesados pela competicao, mais o titulo; temporadas antigas valem metade a cada ano
  MB.rankingTecnicos = S => {
    prep(S);
    const tab = {};
    const add = (cid, pts) => { const n = tecDe(S, cid); if (!n) return; const c = S.clubes[cid]; if (!["A", "B", "C"].includes(c.div) && cid !== S.clubeId) return; (tab[n] = tab[n] || { nome: n, clube: cid, pts: 0, j: 0, v: 0, e: 0 }).pts += pts; return tab[n]; };
    // todo tecnico das Series A, B e C entra na lista, mesmo antes de jogar
    for (const c of Object.values(S.clubes)) if (["A", "B", "C"].includes(c.div)) add(c.id, 0);
    add(S.clubeId, 0);
    for (const g of Object.values(S.jogos)) {
      if (!g.jogado || g.gm == null || !String(g.data).startsWith(String(S.ano))) continue;
      const w = peso(g.comp);
      let rm = g.gm > g.gv ? "v" : g.gm < g.gv ? "d" : "e";
      if (g.pm != null) rm = g.pm > g.pv ? "v" : "d";
      const rv = rm === "v" ? "d" : rm === "d" ? "v" : "e";
      for (const [cid, r] of [[g.m, rm], [g.v, rv]]) { const x = add(cid, r === "v" ? 3 * w : r === "e" ? w : 0); if (x) { x.j++; if (r === "v") x.v++; if (r === "e") x.e++; } }
    }
    for (const [k, cid] of Object.entries(campeoesAgora(S))) add(cid, ptsTit(k));
    for (const [n, p] of Object.entries(S.rankTec.hist)) { if (!tab[n]) { const cid = Object.keys(S.clubes).map(Number).find(id => tecDe(S, id) === n); if (cid == null) continue; tab[n] = { nome: n, clube: cid, pts: 0, j: 0, v: 0, e: 0 }; } tab[n].pts += p; }
    const ordDiv = { A: 0, B: 1, C: 2 }, repDe = x => S.clubes[x.clube] ? S.clubes[x.clube].rep || 0 : 0;
    const lista = Object.values(tab).sort((a, b) => b.pts - a.pts || b.v - a.v || (ordDiv[S.clubes[a.clube].div] ?? 3) - (ordDiv[S.clubes[b.clube].div] ?? 3) || repDe(b) - repDe(a));
    lista.forEach((x, i) => { x.pos = i + 1; x.ant = S.rankTec.pos[x.nome]; x.titulos = (S.rankTec.tit[x.nome] || []).concat(Object.entries(campeoesAgora(S)).filter(([, cid]) => tecDe(S, cid) === x.nome).map(([k]) => `${nomeComp(k)} ${S.ano}`)); x.pts = Math.round(x.pts); });
    return lista;
  };
  const posNoRanking = S => { const l = MB.rankingTecnicos(S), me = l.find(x => x.nome === S.tecnico.nome); return me ? me.pos : null; };
  const guardarPosicoes = S => { const l = MB.rankingTecnicos(S); S.rankTec.pos = {}; for (const x of l) S.rankTec.pos[x.nome] = x.pos; };

  const SO_FASE = new Set(["BPO", "CQ"]);   // playoff da B e quadrangular da C sao fases de outra competicao, nao titulos
  // campeoes ja definidos na temporada (copas, estaduais, e ligas decididas)
  function campeoesAgora(S) {
    const r = {};
    for (const [k, comp] of Object.entries(S.comps)) if (comp && comp.campeao != null && S.clubes[comp.campeao] && MB.COMP_NOMES[k] && !SO_FASE.has(k)) r[k] = comp.campeao;
    for (const [k, cid] of Object.entries((S.temporada && S.temporada.campeoes) || {})) if (cid != null && S.clubes[cid] && MB.COMP_NOMES[k] && !SO_FASE.has(k)) r[k] = cid;
    for (const div of ["A", "B"]) { const c = ligaDecidida(S, div); if (c != null) r[div] = c; }
    return r;
  }
  // liga de pontos corridos: campeao quando ninguem mais alcanca o lider
  function ligaDecidida(S, div) {
    const comp = S.comps[div];
    if (!comp) return null;
    const t = MB.tabela(S, div);
    if (!t || t.length < 2) return null;
    const falta = {}; for (const g of Object.values(S.jogos)) if (g.comp === div && !g.jogado && g.rodada != null) { falta[g.m] = (falta[g.m] || 0) + 1; falta[g.v] = (falta[g.v] || 0) + 1; }
    const lider = t[0];
    if (t.slice(1).some(x => x.pts + 3 * (falta[x.c] || 0) >= lider.pts)) return null;
    return lider.c;
  }

  // ---------- frases ----------
  const F = {
    torcidaFase: [
      "A torcida esgotou os ingressos em poucas horas. A cidade só fala nisso.",
      "Mosaico preparado, bandeirão novo e caravanas de todo o estado: a torcida promete empurrar o time.",
      "Fila na bilheteria desde a madrugada. Na arquibancada, o grito já está pronto: \"Vamos virar o jogo da vida!\"",
    ],
    diretoriaFase: [
      "A diretoria reuniu o elenco no CT e prometeu premiação especial em caso de título.",
      "O presidente passou no vestiário: \"Confiança total no trabalho. Agora é decisão.\"",
    ],
    jogadorFase: [
      "\"Ninguém chega aqui por acaso. O professor deixou a gente pronto.\"",
      "\"É jogo para ficar na história. Vamos dar a vida em campo.\"",
      "\"O grupo está fechado com o professor. Agora é final.\"",
    ],
    torcidaTitulo: [
      "Carreata pela cidade, buzinaço até de madrugada e a torcida cantando o nome do técnico.",
      "Milhares de torcedores receberam o time no aeroporto. A festa invadiu a madrugada.",
      "A torcida lotou as ruas em volta do estádio. Faixa nova na arquibancada: \"{tec}, o comandante do título!\"",
    ],
    jogadorTitulo: [
      "\"Esse título tem a cara do {tec}. Ele acreditou na gente quando ninguém acreditava.\"",
      "\"O professor mudou a mentalidade do grupo. Essa taça é dele também!\"",
      "\"Vou guardar a medalha para sempre. Que time, que comissão técnica!\"",
    ],
    diretoriaTitulo: [
      "\"É um dia histórico. O {tec} tem o nosso respaldo total para o próximo ano.\"",
      "\"Trabalho sério dá resultado. Parabéns à comissão técnica, aos atletas e à nossa torcida.\"",
    ],
    vice: [
      "A torcida aplaudiu o time mesmo com o vice. O sentimento é de orgulho pela campanha.",
      "Silêncio no vestiário. A diretoria pede cabeça erguida: a campanha foi grande.",
    ],
  };
  const fr = (a, tec) => pick(a).replace(/\{tec\}/g, tec);

  // jogadores que aparecem comemorando: capitao (lideranca), artilheiro e destaque
  const protagonistas = S => {
    const el = MB.elenco(S, S.clubeId).filter(j => j.est && j.est.j > 0);
    if (!el.length) return [];
    const cap = el.slice().sort((a, b) => MB.attr(b, "lider") - MB.attr(a, "lider"))[0];
    const art = el.slice().sort((a, b) => (b.est.g || 0) - (a.est.g || 0))[0];
    const dest = el.filter(j => j.est.j >= 3).sort((a, b) => b.est.notas / b.est.j - a.est.notas / a.est.j)[0];
    const r = [];
    for (const [j, papel] of [[cap, "capitão"], [art, art && art.est.g ? `artilheiro, ${MB.pl(art.est.g, "gol")}` : "goleador"], [dest, "destaque da campanha"]]) if (j && !r.some(x => x.j.id === j.id)) r.push({ j, papel });
    return r.slice(0, 3);
  };

  // ---------- deteccao ----------
  const ja = (S, k) => { if (S.conq[k]) return true; S.conq[k] = 1; return false; };
  function checar(S, ehVirada) {
    prep(S);
    const meu = S.clubeId, c = S.clubes[meu], tec = S.tecnico.nome;
    // proximos jogos decisivos (semifinal e final), uma vez por competicao e fase
    for (const g of Object.values(S.jogos)) {
      if (g.jogado || (g.m !== meu && g.v !== meu) || !g.fase) continue;
      const tipo = /^semi/i.test(g.fase) ? "semi" : /^final/i.test(g.fase) ? "final" : null;
      if (!tipo || ja(S, `fase-${g.comp}-${tipo}-${S.ano}`)) continue;
      const adv = g.m === meu ? g.v : g.m, nc = nomeComp(g.comp);
      const titulo = tipo === "final" ? `${c.curto} na final ${MB.daComp(g.comp)} ${nc}!` : `${c.curto} na semifinal ${MB.daComp(g.comp)} ${nc}`;
      MB.noticia(S, "titulo", tipo === "final" ? `Clima de final: torcida do ${c.curto} faz festa antes da decisão` : `${c.curto} entre os quatro melhores ${MB.daComp(g.comp)} ${nc}`,
        `${fr(F.torcidaFase, tec)} O adversário é o ${curto(S, adv)}.`, { clube: meu });
      MB.mensagem(S, "Diretoria", tipo === "final" ? `Final ${MB.daComp(g.comp)} ${nc}` : `Semifinal ${MB.daComp(g.comp)} ${nc}`,
        `${fr(F.diretoriaFase, tec)} ${tipo === "final" ? "Uma taça muda a história do clube e a sua." : "Estamos a dois jogos de uma final."}`);
      S.festa.push({ tipo, comp: g.comp, adv, titulo, data: S.data });
    }
    // briga pelo titulo da liga na reta final
    const div = c.div;
    if (["A", "B"].includes(div) && S.comps[div]) {
      const t = MB.tabela(S, div), pos = t.findIndex(x => x.c === meu), rest = Object.values(S.jogos).filter(g => g.comp === div && !g.jogado && g.rodada != null && (g.m === meu || g.v === meu)).length;
      if (pos >= 0 && rest > 0 && rest <= 5 && t[0].pts - t[pos].pts <= 3 && !ja(S, `briga-${div}-${S.ano}`)) {
        MB.noticia(S, "titulo", `${c.curto} entra na reta final na briga pelo título`, `A ${MB.pl(rest, "rodada")} do fim, o ${c.curto} está ${pos === 0 ? "na liderança" : `a ${MB.pl(t[0].pts - t[pos].pts, "ponto")} do líder`}. ${fr(F.torcidaFase, tec)}`, { clube: meu });
        S.festa.push({ tipo: "briga", comp: div, titulo: `Reta final: o ${c.curto} briga pelo título!`, rest, dif: t[0].pts - t[pos].pts, data: S.data });
      }
    }
    // titulos e vices
    const camp = campeoesAgora(S);
    for (const [k, cid] of Object.entries(camp)) {
      const chave = `tit-${k}-${S.ano}`;
      if (cid === meu && !ja(S, chave)) registrarTitulo(S, k);
    }
    for (const [k, comp] of Object.entries(S.comps)) if (comp && !SO_FASE.has(k) && MB.COMP_NOMES[k] && comp.vice === meu && comp.campeao != null && !ja(S, `vice-${k}-${S.ano}`)) {
      MB.noticia(S, "titulo", `${c.curto} fica com o vice ${MB.daComp(k)} ${nomeComp(k)}`, fr(F.vice, tec), { clube: meu });
      S.festa.push({ tipo: "vice", comp: k, campeao: comp.campeao, titulo: `Vice-campeão ${MB.daComp(k)} ${nomeComp(k)}`, data: S.data });
    }
    if (!ehVirada) guardarPosicoes(S);
  }

  function registrarTitulo(S, k) {
    const c = S.clubes[S.clubeId], tec = S.tecnico.nome, rotulo = `${nomeComp(k)} ${S.ano}`;
    const posAntes = posNoRanking(S), nivelAntes = MB.nivelTecnico(S).nome;
    if (!S.tecnico.titulos.includes(rotulo)) S.tecnico.titulos.push(rotulo);
    const dp = prestTit(k);
    S.tecnico.prest = MB.clamp(S.tecnico.prest + dp, 0, 100);
    S.confianca = MB.clamp((S.confianca || 50) + (ehEstadual(k) ? 6 : 12), 0, 100);
    for (const j of MB.elenco(S, S.clubeId)) j.moral = MB.clamp(j.moral + 10, 10, 100);
    const prot = protagonistas(S);
    const falas = prot.map(p => ({ id: p.j.id, papel: p.papel, txt: fr(F.jogadorTitulo, tec) }));
    const nivel = MB.nivelTecnico(S);
    MB.noticia(S, "titulo", `É campeão! ${c.curto} conquista ${MB.daComp(k) === "da" ? "a" : "o"} ${nomeComp(k)} ${S.ano}`,
      `${fr(F.torcidaTitulo, tec)} ${prot[0] ? `${MB.apelido(prot[0].j.n)}, ${prot[0].papel}: ${falas[0].txt}` : ""} É o ${S.tecnico.titulos.length}º título de ${tec} na carreira.`, { clube: S.clubeId });
    MB.mensagem(S, "Presidente", `Parabéns pelo título ${MB.daComp(k)} ${nomeComp(k)}!`, `${fr(F.diretoriaTitulo, tec)} Sua confiança com a diretoria subiu e o elenco está em festa.`);
    S.festa.push({ tipo: "titulo", comp: k, titulo: `Campeão ${MB.daComp(k)} ${nomeComp(k)} ${S.ano}!`, falas, torcida: fr(F.torcidaTitulo, tec), diretoria: fr(F.diretoriaTitulo, tec),
      n: S.tecnico.titulos.length, dp, prest: S.tecnico.prest, posAntes, nivelAntes, nivel: nivel.nome, data: S.data });
  }

  // ---------- ganchos ----------
  const depoisOrig = MB.depoisDoMeuJogo;
  MB.depoisDoMeuJogo = (S, g, P) => { const r = depoisOrig(S, g, P); try { checar(S); } catch (e) { console.error("conquistas", e); } return r; };

  const novaOrig = MB.novaTemporada;
  MB.novaTemporada = S => {
    prep(S);
    try {
      checar(S, true);
      // fecha o ranking da temporada: pontos valem metade no ano seguinte; titulos ficam no historico do tecnico
      const l = MB.rankingTecnicos(S), hist = {};
      for (const x of l) hist[x.nome] = x.pts * 0.5;
      for (const [k, cid] of Object.entries(campeoesAgora(S))) { const n = tecDe(S, cid); if (n) (S.rankTec.tit[n] = S.rankTec.tit[n] || []).push(`${nomeComp(k)} ${S.ano}`); }
      S.rankTec.hist = hist;
    } catch (e) { console.error("conquistas virada", e); }
    const divAntes = S.clubes[S.clubeId].div;
    const r = novaOrig(S);
    // jogo.js tambem grava os titulos na virada: sem duplicar
    S.tecnico.titulos = [...new Set(S.tecnico.titulos)];
    const ordem = { A: 0, B: 1, C: 2, D: 3 }, divDepois = S.clubes[S.clubeId].div;
    if (ordem[divDepois] != null && ordem[divAntes] != null && ordem[divDepois] < ordem[divAntes]) {
      const c = S.clubes[S.clubeId];
      S.tecnico.prest = MB.clamp(S.tecnico.prest + 5, 0, 100);
      MB.noticia(S, "titulo", `Acesso! ${c.curto} volta a disputar a Série ${divDepois}`, `${fr(F.torcidaTitulo, S.tecnico.nome)} A subida coroa o trabalho de ${S.tecnico.nome}.`, { clube: S.clubeId });
      S.festa.push({ tipo: "acesso", titulo: `Acesso para a Série ${divDepois}!`, torcida: fr(F.torcidaTitulo, S.tecnico.nome), falas: protagonistas(S).map(p => ({ id: p.j.id, papel: p.papel, txt: fr(F.jogadorTitulo, S.tecnico.nome) })), data: S.data });
    }
    return r;
  };

  // ---------- tela: a festa ----------
  const confete = c => { const cores = [c.cor1 || "#22d47b", c.cor2 || "#fff", "#ffd23c", "#ffffff"]; let h = ""; for (let i = 0; i < 70; i++) h += `<i style="left:${Math.random() * 100}%;background:${cores[i % cores.length]};animation-delay:${(Math.random() * 2.5).toFixed(2)}s;animation-duration:${(2.6 + Math.random() * 2).toFixed(2)}s;transform:rotate(${Math.floor(Math.random() * 360)}deg)"></i>`; return `<div class="fe-confete">${h}</div>`; };
  const TACA = `<svg viewBox="0 0 64 64" class="fe-taca"><defs><linearGradient id="ouro" x1="0" x2="1"><stop offset="0" stop-color="#b8860b"/><stop offset=".5" stop-color="#ffe27a"/><stop offset="1" stop-color="#c9961a"/></linearGradient></defs><path d="M18 6h28v12c0 9-6 16-14 16S18 27 18 18z" fill="url(#ouro)"/><path d="M18 10H8c0 9 5 14 11 14M46 10h10c0 9-5 14-11 14" fill="none" stroke="url(#ouro)" stroke-width="3"/><rect x="29" y="34" width="6" height="10" fill="url(#ouro)"/><path d="M20 50h24l3 8H17z" fill="url(#ouro)"/><rect x="24" y="44" width="16" height="6" rx="1" fill="#7a5a12"/></svg>`;
  function mostrarFesta(S, depois) {
    const f = S.festa.shift();
    if (!f) return depois && depois();
    const c = S.clubes[S.clubeId], tec = S.tecnico.nome, J = id => S.jogadores[id];
    const fala = x => { const j = J(x.id); return j ? `<div class="fe-fala">${MB.avatar(j, c, 52)}<div><b>${esc(MB.apelido(j.n))}</b> <small class="suave">${esc(x.papel)}</small><p>${esc(x.txt)}</p></div></div>` : ""; };
    let html;
    if (f.tipo === "titulo" || f.tipo === "acesso") {
      const pos = posNoRanking(S), niv = MB.nivelTecnico(S);
      html = `<div class="festa" style="--c1:${c.cor1 || "#22d47b"}">${confete(c)}
        <div class="fe-topo">${TACA}<div><div class="fe-chapeu">${f.tipo === "titulo" ? "É campeão!" : "Subiu!"}</div><h2>${esc(f.titulo)}</h2><div class="suave">${MB.ui.escudo(c, 20)} ${esc(c.nome)} · técnico ${esc(tec)}</div></div></div>
        <div class="fe-grade">
          <div class="card"><h3>Os jogadores</h3>${(f.falas || []).map(fala).join("") || '<p class="suave">O elenco invade o campo para comemorar.</p>'}</div>
          <div class="card"><h3>A torcida</h3><p>📣 ${esc(f.torcida || "")}</p>${f.diretoria ? `<h3 style="margin-top:12px">A diretoria</h3><p>🏛 ${esc(f.diretoria)}</p>` : ""}</div>
        </div>
        <div class="card fe-tec"><div class="fe-tec-rosto">${MB.avatarTecnico ? MB.avatarTecnico(S, c, 64) : ""}</div><div class="fe-num"><b>${S.tecnico.titulos.length}</b><span>${S.tecnico.titulos.length === 1 ? "título na carreira" : "títulos na carreira"}</span></div>
          <div class="fe-num"><b>${f.dp ? "+" + f.dp : "+5"}</b><span>prestígio (${Math.round(S.tecnico.prest)}/100)</span></div>
          <div class="fe-num"><b>${pos ? pos + "º" : "—"}</b><span>ranking de técnicos${f.posAntes && pos && f.posAntes > pos ? ` <i class="sobe">▲${f.posAntes - pos}</i>` : ""}</span></div>
          <div class="fe-nivel"><span>Nível</span><b>${esc(niv.nome)}</b>${f.nivelAntes && f.nivelAntes !== niv.nome ? '<i class="sobe">subiu!</i>' : ""}${niv.prox ? `<div class="barra"><i style="width:${niv.pct}%"></i></div><small class="suave">faltam ${niv.falta} pontos para ${esc(niv.prox)}</small>` : ""}</div></div>
        <div style="display:flex;gap:10px;margin-top:12px"><button class="btn grande" id="fe-ok">Comemorar!</button><button class="btn sec" id="fe-rank">Ver ranking de técnicos</button></div></div>`;
    } else if (f.tipo === "vice") {
      html = `<div class="festa vice"><div class="fe-topo"><div class="fe-medalha">🥈</div><div><div class="fe-chapeu">Foi por pouco</div><h2>${esc(f.titulo)}</h2><div class="suave">Campeão: ${esc(curto(S, f.campeao))}</div></div></div>
        <p>${esc(fr(F.vice, tec))}</p><p class="suave peq">A campanha conta no ranking de técnicos. Na próxima, a taça.</p><button class="btn grande" id="fe-ok">Seguir em frente</button></div>`;
    } else {
      const prot = protagonistas(S)[0], adv = f.adv != null ? S.clubes[f.adv] : null;
      html = `<div class="festa decisao" style="--c1:${c.cor1 || "#22d47b"}"><div class="fe-topo"><div class="fe-medalha">${f.tipo === "final" ? "🏆" : f.tipo === "semi" ? "🔥" : "📈"}</div><div><div class="fe-chapeu">${f.tipo === "final" ? "Clima de final" : f.tipo === "semi" ? "Semifinal" : "Reta final"}</div><h2>${esc(f.titulo)}</h2>
          ${adv ? `<div class="fe-vs">${MB.ui.escudo(c, 28)} <b>${esc(c.curto)}</b> x <b>${esc(adv.curto)}</b> ${MB.ui.escudo(adv, 28)}</div>` : f.tipo === "briga" ? `<div class="suave">${f.dif ? `A ${MB.pl(f.dif, "ponto")} do líder` : "Na liderança"}, ${MB.pl(f.rest, "jogo")} pela frente.</div>` : ""}</div></div>
        <div class="fe-grade"><div class="card"><h3>A torcida</h3><p>📣 ${esc(fr(F.torcidaFase, tec))}</p></div>
          <div class="card"><h3>O vestiário</h3>${prot ? fala({ id: prot.j.id, papel: prot.papel, txt: fr(F.jogadorFase, tec) }) : ""}<p class="peq">🏛 ${esc(fr(F.diretoriaFase, tec))}</p></div></div>
        <button class="btn grande" id="fe-ok">Vamos!</button></div>`;
    }
    MB.ui.modal(html, () => mostrarFesta(S, depois));
    document.getElementById("fe-ok").onclick = () => MB.ui.fecharModal();
    const r = document.getElementById("fe-rank");
    if (r) r.onclick = () => { MB.ui.fecharModal(true); MB.app.irPara("treinadores"); };
  }

  // ---------- tela: ranking de tecnicos ----------
  function telaTreinadores() {
    const S = MB.app.S; prep(S);
    const c = S.clubes[S.clubeId], t = S.tecnico, niv = MB.nivelTecnico(S), l = MB.rankingTecnicos(S), eu = l.find(x => x.nome === t.nome);
    const aprov = t.jogos ? Math.round(100 * (3 * t.v + t.e) / (3 * t.jogos)) : 0;
    const seta = x => x.ant == null || x.ant === x.pos ? '<span class="suave">–</span>' : x.ant > x.pos ? `<i class="sobe">▲${x.ant - x.pos}</i>` : `<i class="desce">▼${x.pos - x.ant}</i>`;
    MB.ui.tela(`<h1>Treinadores</h1>
      <div class="tr-grade">
        <div class="card tr-eu"><div class="tr-cab">${MB.avatarTecnico ? MB.avatarTecnico(S, c, 72) : ""}<div><h2>${esc(t.nome)}</h2><div class="suave">${MB.ui.escudo(c, 18)} ${esc(c.curto)}</div><div class="tr-nivel">${esc(niv.nome)}</div></div></div>
          ${niv.prox ? `<div class="barra tr-barra"><i style="width:${niv.pct}%"></i></div><p class="peq suave">${niv.pts} pontos de carreira · faltam ${niv.falta} para <b>${esc(niv.prox)}</b>. Títulos valem mais; vitórias também contam.</p>` : `<p class="peq">${niv.pts} pontos de carreira: o topo.</p>`}
          <div class="tr-nums"><div><b>${eu ? eu.pos + "º" : "—"}</b><span>no ranking</span></div><div><b>${t.titulos.length}</b><span>${t.titulos.length === 1 ? "título" : "títulos"}</span></div><div><b>${Math.round(t.prest)}</b><span>prestígio</span></div><div><b>${aprov}%</b><span>aproveitamento</span></div></div>
          <p class="peq suave">${MB.pl(t.jogos || 0, "jogo")} · ${MB.pl(t.v || 0, "vitória")} · ${MB.pl(t.e || 0, "empate")} · ${MB.pl(t.d || 0, "derrota")}</p>
          <h3 style="margin-top:12px">Sala de troféus</h3>${t.titulos.length ? `<div class="tr-trofeus">${t.titulos.slice().reverse().map(x => `<span>🏆 ${esc(x)}</span>`).join("")}</div>` : '<p class="suave peq">Ainda vazia. Semifinal, final e taça: é para isso que você está aqui.</p>'}
        </div>
        <div class="card"><h3>Ranking de treinadores <small class="suave">· Séries A, B e C · temporada ${S.ano} + metade da anterior</small></h3>
          <table class="tr-rank"><tr><th class="num">#</th><th></th><th>Técnico</th><th>Clube</th><th class="num">Pontos</th><th class="num">Aprov.</th><th>Títulos</th></tr>
          ${l.slice(0, 30).concat(eu && eu.pos > 30 ? [eu] : []).map(x => `<tr class="${x.nome === t.nome ? "meu" : ""}"><td class="num">${x.pos}</td><td>${seta(x)}</td><td>${esc(x.nome)}</td><td>${MB.ui.escudo(S.clubes[x.clube], 16)} ${esc(curto(S, x.clube))}</td><td class="num"><b>${x.pts}</b></td><td class="num">${x.j ? Math.round(100 * (3 * x.v + x.e) / (3 * x.j)) + "%" : "—"}</td><td class="peq">${x.titulos.length ? x.titulos.map(esc).join(", ") : '<span class="suave">—</span>'}</td></tr>`).join("")}</table>
          <p class="peq suave">Vitória vale 3 e empate 1, pesados pela competição (Libertadores 1,5 · Copa do Brasil 1,3 · Série A 1 · Série B 0,6). Título soma bônus: Libertadores 80, Série A 60, Copa do Brasil 50.</p></div>
      </div>`);
  }

  if (MB.app) {
  const irOrig = MB.app.irPara;
  MB.app.irPara = k => {
    if (k === "treinadores") { if (MB.partida.emAndamento()) return MB.ui.aviso("A partida está em andamento."); irOrig("treinadores"); telaTreinadores(); return; }
    irOrig(k);
    const S = MB.app.S;
    if (k === "painel" && S && S.festa && S.festa.length && !MB.partida.emAndamento()) setTimeout(() => mostrarFesta(S), 250);
  };
  // item no menu, em Competicoes
  const menuOrig = MB.app.atualizarMenu;
  MB.app.atualizarMenu = () => {
    menuOrig();
    const tab = document.querySelector('#menu button[data-k="tabelas"]');
    if (!tab || document.querySelector('#menu button[data-k="treinadores"]')) return;
    const b = document.createElement("button");
    b.dataset.k = "treinadores"; b.className = MB.app.atual === "treinadores" ? "ativo" : "";
    b.innerHTML = `<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M8 4h8v5a4 4 0 0 1-8 0z"/><path d="M8 6H5a3 3 0 0 0 3 4M16 6h3a3 3 0 0 1-3 4M12 13v4M8 20h8"/></svg><span>Treinadores</span>`;
    b.onclick = () => MB.app.irPara("treinadores");
    tab.after(b);
  };
  }
  MB.conquistas = { checar, mostrarFesta, telaTreinadores };
})();
