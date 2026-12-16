// Rodada 8 (PROMPT_DEVS_rodada8.md): o que o critico tentou fazer e o jogo nao deixava.
//  0  nome do tecnico obrigatorio (e pedido uma vez em saves antigos com "Professor"/"Você")
//  1  disponibilidade na DATA do jogo (lesao que acaba antes, convocacao que termina antes)
//  2  sumula com notas tambem nos jogos da IA (A, B, C, copas, Nordeste e o estadual do usuario)
//  5  diretoria (presidente, mandato, estilo, eleicao) e historia do clube (dados verificados; c.dir/c.hist da base tem prioridade)
//  6  rodada completa nas Tabelas, com sumula clicavel; confrontos de copa clicaveis
//  7  aba Estatisticas (assistencias, notas, goleiros, cartoes, times, publico) e premios (rodada, mes, temporada)
//  8  olheiro: atributos em faixa ate conhecer o jogador, relatorio em 7 a 14 dias, comparar com o seu elenco
//  9  convocacoes de estrangeiros sul-americanos, efeito da volta e Copa do Mundo (2026: grupo C)
//  P2 badge so com Acao/Diretoria, aviso de contratos no Elenco, posicoes descobertas pela formacao,
//     legenda dos grupos continentais, avisar quando a janela abrir, treino com atributos-chave primeiro
// Estado novo: S.r8 = { rel, olh, avisar, vistos, selRod, mes, dir, convSA, volta, wc, premiosAno }
var MB = globalThis.MB = globalThis.MB || {};
(() => {
  const esc = s => MB.esc ? MB.esc(s) : String(s == null ? "" : s);
  const dEntre = (a, b) => Math.round((MB.s2d(b) - MB.s2d(a)) / 86400000);
  const hash = (a, b = 0) => { let h = (Math.imul(a | 0, 2654435761) ^ Math.imul(b | 0, 40503)) >>> 0; h ^= h >>> 13; h = Math.imul(h, 0x5bd1e995) >>> 0; return (h ^ (h >>> 15)) >>> 0; };
  const R8 = S => {
    const r = S.r8 || (S.r8 = {});
    r.rel = r.rel || {}; r.olh = r.olh || []; r.avisar = r.avisar || []; r.vistos = r.vistos || {};
    r.selRod = r.selRod || {}; r.dir = r.dir || {}; r.convSA = r.convSA || {}; r.volta = r.volta || {};
    return r;
  };
  MB.r8 = R8;
  const apel = j => MB.apelido ? MB.apelido(j.n) : j.n;
  const listaE = l => l.length > 1 ? `${l.slice(0, -1).join(", ")} e ${l[l.length - 1]}` : (l[0] || "");
  const plural = (n, s, p) => `${n} ${n === 1 ? s : p}`;
  const nomeAt = k => { const i = Object.keys(MB.AT).indexOf(k); return i >= 0 ? MB.AT_NOMES[i] : k; };
  const chavesPos = p => (MB.ATR_CHAVE && MB.ATR_CHAVE[p]) || (MB.AT_POS && MB.AT_POS[p]) || [];
  const fmtD = d => MB.fmtData ? MB.fmtData(d) : d;
  const nota1 = v => (+v).toFixed(1).replace(".", ",");
  const MESES = ["janeiro", "fevereiro", "março", "abril", "maio", "junho", "julho", "agosto", "setembro", "outubro", "novembro", "dezembro"];

  // =====================================================================
  // 0. nome do tecnico
  // =====================================================================
  MB.nomeTecnicoValido = v => { const n = String(v || "").replace(/\s+/g, " ").trim(); return n.length >= 2 && n.length <= 40 && /\p{L}/u.test(n) ? n : ""; };
  const NOME_GENERICO = n => !n || /^(professor|você|voce|técnico|tecnico)$/i.test(String(n).trim());
  const renomearTecnico = (S, novo) => {
    const velho = S.tecnico.nome;
    S.tecnico.nome = novo;
    const rk = S.rankTec;
    if (rk && velho && velho !== novo) for (const k of ["hist", "tit", "pos"]) if (rk[k] && rk[k][velho] != null) { rk[k][novo] = rk[k][velho]; delete rk[k][velho]; }
  };
  MB.renomearTecnico = renomearTecnico;

  // =====================================================================
  // 1. disponivel na data do jogo
  // =====================================================================
  MB.dispNaData = (S, j, g) => {
    if (!g || !g.data || !S) return MB.disponivel(j);
    const d = Math.max(0, dEntre(S.data, g.data));
    const les = j.lesao, conv = j.conv;
    let r;
    try {
      if (les > 0) j.lesao = les > d ? les - d : 0;
      if (conv) j.conv = undefined;
      r = MB.disponivel(j, g.comp);
    } finally { j.lesao = les; if (conv) j.conv = conv; }
    if (r && conv && g.data >= conv.ini && g.data <= conv.fim) r = false;
    return r;
  };

  // =====================================================================
  // 2. sumula dos jogos da IA (mesmo formato do extras6: g.sum)
  // =====================================================================
  const COMPS_SUM = new Set(["A", "B", "C", "BPO", "CQ", "CDB", "LIB", "SULA", "NE"]);
  const finOrig = MB.finalizarPartida;
  if (finOrig) MB.finalizarPartida = function (S, P) {
    const g = finOrig.apply(this, arguments);
    try {
      const gg = g || P.jogo;
      if (gg && S.clubeId != null) {
        const meu = gg.m === S.clubeId || gg.v === S.clubeId;
        if (!gg.sum && (meu || COMPS_SUM.has(gg.comp) || gg.comp === (MB.estadualDoClube && MB.estadualDoClube(S, S.clubeId))))
          gg.sum = { t: P.t.map(tm => ({ id: tm.id, js: tm.campo.map(x => [x.id, +(+x.nota).toFixed(1), x.pos, x.cartao || 0, x.expulso ? 1 : 0, x.entrou == null ? null : x.entrou]) })),
            gols: P.gols.map(x => [x.min, x.t, x.j, x.a == null ? null : x.a, x.pen ? 1 : 0]) };
        // jogadores enfrentados ficam conhecidos (item 8)
        if (meu) { const r = R8(S); for (const tm of P.t) if (tm.id !== S.clubeId) for (const x of tm.campo) r.vistos[x.id] = 1; }
      }
    } catch (e) { /* sumula e opcional */ }
    return g;
  };

  // =====================================================================
  // 5. diretoria e historia
  // =====================================================================
  // dados verificados em dez/2026 (fontes no PROMPT_DEVS_rodada8.md). Nada de fatos inventados sobre pessoas reais.
  const DIR = {
    9442: { pres: "Harry Massis Júnior", ate: "2026-12-31", eleicao: "2026-12-10", exec: "Rafinha", obs: "Assumiu a presidência depois do impeachment de Julio Casares; mandato até o fim de 2026." },
    8542: { pres: "Leila Pereira", ate: "2027-12-31" },
    4058: { pres: "Luiz Eduardo Baptista (Bap)", ate: "2027-12-31" },
    2727: { pres: "Osmar Stabile", ate: "2026-12-31", eleicao: "2026-11-28", obs: "Presidente interino até a eleição de novembro de 2026." },
    1227: { pres: "Emerson Ferretti", obs: "Preside o clube associativo; o futebol é gerido pela SAF do Grupo City." },
    9475: { pres: "Antônio Carlos Teixeira" },
  };
  const HIST = {
    9442: { fund: "25/01/1930 (refundado em 16/12/1935)",
      tit: [["Mundial de Clubes e Intercontinental", "1992, 1993 e 2005"], ["Libertadores", "1992, 1993 e 2005"], ["Sul-Americana", "2012"], ["Recopa Sul-Americana", "1993 e 1994"],
        ["Campeonato Brasileiro", "1977, 1986, 1991, 2006, 2007 e 2008"], ["Copa do Brasil", "2023"], ["Supercopa do Brasil", "2024"], ["Campeonato Paulista", "22 títulos"]],
      idolos: ["Rogério Ceni", "Raí", "Leônidas da Silva"] },
  };
  const ESTILOS = {
    paciente: ["Paciente", "segura o técnico nas fases ruins: a confiança cai menos com derrotas"],
    exigente: ["Exigente", "cobra resultado rápido: cada derrota pesa mais na confiança"],
    gastador: ["Investidor", "gosta de reforços: aprova pedidos de verba com mais facilidade"],
    austero: ["Austero", "segura as finanças: caixa no vermelho derruba a confiança mais rápido"],
  };
  const PN = ["Carlos", "Roberto", "Marcelo", "Paulo", "Eduardo", "Sérgio", "Fernando", "Ricardo", "Luiz", "Antônio", "José", "Márcio", "Ana", "Cláudia", "Renata", "Flávio", "Gustavo", "Alexandre"];
  const SN = ["Almeida", "Barros", "Campos", "Duarte", "Esteves", "Fonseca", "Guimarães", "Lacerda", "Macedo", "Nogueira", "Pacheco", "Queiroz", "Rezende", "Siqueira", "Teles", "Valente", "Xavier", "Moreira"];
  const nomeFicticio = seed => `${PN[hash(seed, 1) % PN.length]} ${SN[hash(seed, 2) % SN.length]}`;
  // indice da base por id (c.dir / c.hist vindos do db.json)
  let dbIdx = null, dbRef = null;
  const doDb = cid => { const db = MB.app && MB.app.db; if (!db) return {}; if (dbRef !== db) { dbRef = db; dbIdx = new Map(db.clubes.map(x => [x.id, x])); } return dbIdx.get(cid) || {}; };
  MB.diretoriaDe = (S, cid) => {
    const c = S.clubes[cid]; if (!c) return null;
    const r = R8(S), viva = r.dir[cid];
    const base = viva || c.dir || doDb(cid).dir || DIR[cid] || null;
    const estilo = (base && base.estilo) || Object.keys(ESTILOS)[hash(cid, (base && base.pres || "").length + 7) % 4];
    return Object.assign({ estilo, estiloJogo: !(base && base.estilo) }, base || {});
  };
  MB.historiaDe = (S, cid) => { const c = S.clubes[cid]; return (c && c.hist) || doDb(cid).hist || HIST[cid] || null; };
  // titulos conquistados dentro do jogo
  const titulosNoJogo = (S, cid) => {
    const out = [];
    for (const h of S.historico || []) for (const [k, v] of Object.entries(h.campeoes || {})) if (v === cid) out.push(`${MB.COMP_NOMES[k] || k} ${h.ano}`);
    for (const [k, comp] of Object.entries(S.comps || {})) if (comp && comp.campeao === cid && !out.includes(`${MB.COMP_NOMES[k] || k} ${S.ano}`)) out.push(`${MB.COMP_NOMES[k] || k} ${S.ano}`);
    // Copinha (sub-20): titulo do clube, nao do tecnico
    for (const h of S.copinhaHist || []) if (h.campeao === cid) out.push(`Copa São Paulo (base) ${h.ano}`);
    return out;
  };

  // assinatura do presidente nas mensagens da diretoria
  const msgOrig = MB.mensagem;
  MB.mensagem = function (S, de, titulo, texto, acao) {
    try {
      if (S && S.clubeId != null && S.clubes && (de === "Diretoria" || de === "Presidente")) {
        const d = MB.diretoriaDe(S, S.clubeId);
        if (d && d.pres) {
          if (de === "Presidente") de = `Presidente ${d.pres}`;
          else if (texto && !texto.includes(d.pres)) texto = `${String(texto).trim()} — ${d.pres}, presidente.`;
        }
      }
    } catch (e) { /* assinatura e opcional */ }
    return msgOrig.call(this, S, de, titulo, texto, acao);
  };
  // estilo do presidente pesa na confianca
  const confOrig = MB.ajustarConfianca;
  if (confOrig) MB.ajustarConfianca = function (S, g, res) {
    const antes = S.confianca, r = confOrig.apply(this, arguments);
    try {
      const d = MB.diretoriaDe(S, S.clubeId), dl = S.confianca - antes;
      let f = 1;
      if (dl < 0 && d.estilo === "paciente") f = 0.85;
      else if (dl < 0 && d.estilo === "exigente") f = 1.15;
      else if (dl < 0 && d.estilo === "austero" && S.clubes[S.clubeId].caixa < 0) f = 1.1;
      if (f !== 1) S.confianca = MB.clamp(antes + dl * f, 0, 100);
    } catch (e) { /* */ }
    return r;
  };
  // eleicao: novo presidente (ficticio quando o real nao e conhecido)
  const eleicao = (S, cid, d) => {
    const c = S.clubes[cid], r = R8(S);
    const ano = +S.data.slice(0, 4), novo = nomeFicticio(cid * 31 + ano);
    const estilo = Object.keys(ESTILOS)[hash(cid, ano) % 4];
    r.dir[cid] = { pres: novo, ficticio: true, desde: S.data, ate: `${ano + 3}-12-31`, estilo, exec: d.exec || null };
    const meu = cid === S.clubeId;
    MB.noticia(S, "temporada", `${novo} é eleito presidente do ${c.curto}`, `${novo} venceu a eleição do ${c.curto} e assume com mandato até dezembro de ${ano + 3}. Perfil: ${ESTILOS[estilo][0].toLowerCase()} (${ESTILOS[estilo][1]}).${d.pres ? ` Sucede ${d.pres}.` : ""}`);
    if (meu) {
      S.confianca = MB.clamp(Math.round(S.confianca * 0.7 + 50 * 0.3), 0, 100);
      MB.mensagem(S, "Presidente", "Nova gestão no clube", `Fui eleito presidente do ${c.curto}. Quero conhecer seu trabalho de perto: a confiança da diretoria foi recalculada para ${Math.round(S.confianca)}%. Perfil da nova gestão: ${ESTILOS[estilo][0].toLowerCase()}.`);
    }
  };
  const checarEleicoes = S => {
    const ids = new Set(Object.keys(DIR).concat(Object.keys(R8(S).dir)).map(Number));
    for (const c of Object.values(S.clubes)) if (c.dir || doDb(c.id).dir) ids.add(c.id);   // clubes com diretoria na base (data-b9)
    for (const cid of ids) {
      const d = MB.diretoriaDe(S, cid); if (!d || !d.pres) continue;
      const quando = d.eleicao || (d.ate && d.ate < S.data ? S.data : null);
      if (quando && quando <= S.data && !(R8(S).dir[cid] && R8(S).dir[cid].desde >= quando)) eleicao(S, cid, d);
    }
  };
  const htmlDiretoria = (S, cid) => {
    const d = MB.diretoriaDe(S, cid), c = S.clubes[cid], est = ESTILOS[d.estilo];
    const linhas = [];
    linhas.push(`<tr><td>Presidente</td><td>${d.pres ? `<b>${esc(d.pres)}</b>${d.ficticio ? ' <small class="suave">(eleito no jogo)</small>' : ""}` : '<span class="suave">não cadastrado na base</span>'}</td></tr>`);
    if (d.ate || d.eleicao) linhas.push(`<tr><td>Mandato</td><td>${d.ate ? `até ${fmtD(d.ate)}` : ""}${d.eleicao && d.eleicao >= S.data ? `${d.ate ? " · " : ""}eleição em ${fmtD(d.eleicao)}` : ""}</td></tr>`);
    if (d.exec) linhas.push(`<tr><td>Executivo de futebol</td><td>${esc(d.exec)}</td></tr>`);
    linhas.push(`<tr><td>Técnico</td><td>${esc(cid === S.clubeId ? S.tecnico.nome : c.tecnico || "-")}</td></tr>`);
    linhas.push(`<tr><td>Estilo da gestão</td><td><b>${est[0]}</b>${d.estiloJogo && !d.ficticio ? ' <small class="suave">(definido pelo jogo)</small>' : ""} <small class="suave">· ${esc(est[1])}</small></td></tr>`);
    return `<div class="card r8-dir"><h3>Diretoria</h3><table class="peq">${linhas.join("")}</table>${d.obs ? `<p class="peq suave" style="margin:8px 0 0">${esc(d.obs)}</p>` : ""}</div>`;
  };
  const htmlHistoria = (S, cid) => {
    const h = MB.historiaDe(S, cid), nj = titulosNoJogo(S, cid);
    let x = `<div class="card r8-hist"><h3>História</h3>`;
    if (h) {
      if (h.fund) x += `<p class="peq"><b>Fundação:</b> ${esc(h.fund)}</p>`;
      if (h.tit && h.tit.length) x += `<table class="peq">${h.tit.map(([n, a]) => `<tr><td>${MB.ic ? MB.ic("trofeu", 14) : ""} ${esc(n)}</td><td>${esc(a)}</td></tr>`).join("")}</table>`;
      if (h.idolos && h.idolos.length) x += `<p class="peq"><b>Ídolos:</b> ${h.idolos.map(esc).join(", ")}</p>`;
    } else x += '<p class="peq suave">A história deste clube ainda não foi cadastrada na base.</p>';
    x += `<p class="peq"><b>Títulos no jogo:</b> ${nj.length ? nj.map(esc).join(", ") : '<span class="suave">nenhum ainda</span>'}</p></div>`;
    return x;
  };
  MB.htmlDiretoria = htmlDiretoria; MB.htmlHistoria = htmlHistoria;

  // =====================================================================
  // 7. premios (rodada, mes, temporada)
  // =====================================================================
  const GRUPO = { GOL: "G", LD: "LD", ZAG: "Z", LE: "LE", VOL: "M", MC: "M", MEI: "M", PD: "A", PE: "A", ATA: "A" };
  const VAGAS = [["G", 1], ["LD", 1], ["Z", 2], ["LE", 1], ["M", 3], ["A", 3]];
  // escolhe 11 (4-3-3) de uma lista [{id, nota, pos}] ja ordenada
  const montarSelecao = lista => {
    const usados = new Set(), sel = [];
    for (const [gr, n] of VAGAS) {
      let k = 0;
      for (const x of lista) { if (k >= n) break; if (usados.has(x.id) || GRUPO[x.pos] !== gr) continue; usados.add(x.id); sel.push(x); k++; }
    }
    return sel;
  };
  const premiar = (S, j, nome) => { (j.premios = j.premios || []).push({ ano: S.ano, nome }); };
  const golsDe = (g, id) => (g.gols || []).filter(x => x.j === id).length;
  const selecaoDaRodada = (S, comp, n) => {
    const js = Object.values(S.jogos).filter(g => g.comp === comp && g.rodada === n);
    const lista = [];
    for (const g of js) if (g.sum) for (const t of g.sum.t) for (const x of t.js) if (x[5] == null) lista.push({ id: x[0], nota: x[1] + golsDe(g, x[0]) * 0.05, pos: x[2], c: t.id });
    if (lista.length < 30) return;
    lista.sort((a, b) => b.nota - a.nota);
    const sel = montarSelecao(lista).filter(x => S.jogadores[x.id]);
    if (sel.length < 11) return;
    const craque = lista.find(x => S.jogadores[x.id]);
    const nm = x => `${apel(S.jogadores[x.id])} (${S.clubes[x.c] ? S.clubes[x.c].curto : "?"})`;
    const meus = sel.filter(x => x.c === S.clubeId);
    MB.noticia(S, "rodada", `Seleção da ${n}ª rodada ${MB.daComp ? MB.daComp(comp) : "da"} ${MB.COMP_NOMES[comp]}`,
      `Craque da rodada: ${nm(craque)}, nota ${nota1(craque.nota)}. Time da rodada: ${sel.map(nm).join(", ")}.${meus.length ? ` O ${S.clubes[S.clubeId].curto} emplacou ${plural(meus.length, "jogador", "jogadores")}.` : ""}`);
    for (const x of meus) { const j = S.jogadores[x.id]; j.moral = MB.clamp((j.moral || 65) + (x === craque ? 4 : 2), 10, 100); }
  };
  const checarRodadas = S => {
    const c = S.clubes[S.clubeId], comp = c && c.div; if (!["A", "B", "C"].includes(comp)) return;
    const r = R8(S), js = Object.values(S.jogos).filter(g => g.comp === comp && g.rodada != null);
    const completas = [...new Set(js.map(g => g.rodada))].sort((a, b) => a - b).filter(n => js.every(g => g.rodada !== n || g.jogado));
    if (!completas.length) return;
    const k = comp + S.ano, ult = r.selRod[k];
    let ult2 = ult;
    if (ult2 == null) ult2 = r.selRod[k] = completas.length > 1 ? completas[completas.length - 1] : 0;   // save antigo: comeca daqui, sem enxurrada de noticias
    for (const n of completas) if (n > ult2) { selecaoDaRodada(S, comp, n); r.selRod[k] = n; }
  };
  const craqueDoMes = S => {
    const c = S.clubes[S.clubeId], comp = c && c.div; if (!["A", "B", "C"].includes(comp)) return;
    const ini = MB.addDias(S.data, -1).slice(0, 7), mes = +ini.slice(5, 7) - 1;
    const pl = {};
    for (const g of Object.values(S.jogos)) {
      if (g.comp !== comp || !g.jogado || !g.sum || !g.data.startsWith(ini)) continue;
      for (const t of g.sum.t) for (const x of t.js) { const p = pl[x[0]] = pl[x[0]] || { id: x[0], c: t.id, j: 0, n: 0, g: 0 }; p.j++; p.n += x[1]; p.g += golsDe(g, x[0]); }
    }
    const lista = Object.values(pl).filter(p => p.j >= 3 && S.jogadores[p.id]).map(p => Object.assign(p, { m: p.n / p.j + p.g * 0.03 })).sort((a, b) => b.m - a.m);
    if (!lista.length) return;
    const p = lista[0], j = S.jogadores[p.id], nomeP = `Craque do mês (${MESES[mes]}) ${MB.daComp ? MB.daComp(comp) : "da"} ${MB.COMP_NOMES[comp]}`;
    premiar(S, j, nomeP);
    MB.noticia(S, "rodada", `${apel(j)} é o craque de ${MESES[mes]} ${MB.daComp ? MB.daComp(comp) : "da"} ${MB.COMP_NOMES[comp]}`,
      `${j.n} (${S.clubes[p.c].curto}) teve média ${nota1(p.n / p.j)} em ${plural(p.j, "jogo", "jogos")}${p.g ? `, com ${plural(p.g, "gol", "gols")}` : ""}.`);
    if (p.c === S.clubeId) { j.moral = MB.clamp((j.moral || 65) + 6, 10, 100); MB.mensagem(S, "Departamento de futebol", `${apel(j)} é o craque do mês`, `${j.n} foi eleito o craque de ${MESES[mes]}. A moral dele subiu.`); }
  };
  // premios da temporada (chamado antes da virada, enquanto os jogos ainda existem)
  MB.premiosTemporada = S => {
    const r = R8(S); if (r.premiosAno === S.ano) return; r.premiosAno = S.ano;
    const c = S.clubes[S.clubeId], comps = ["A"].concat(c && ["B", "C"].includes(c.div) ? [c.div] : []);
    for (const comp of comps) {
      const pl = {};
      const js = Object.values(S.jogos).filter(g => g.comp === comp && g.jogado);
      for (const g of js) {
        for (const x of g.gols || []) { const p = pl[x.j] = pl[x.j] || { id: x.j, j: 0, n: 0, g: 0, cs: 0, c: null }; p.g++; }
        if (!g.sum) continue;
        g.sum.t.forEach((t, k) => { const sofreu = k === 0 ? g.gv : g.gm; for (const x of t.js) { const p = pl[x[0]] = pl[x[0]] || { id: x[0], j: 0, n: 0, g: 0, cs: 0, c: null }; p.j++; p.n += x[1]; p.c = t.id; p.pos = x[2]; if (x[2] === "GOL" && x[5] == null && sofreu === 0) p.cs++; } });
      }
      const todos = Object.values(pl).filter(p => S.jogadores[p.id]);
      const maxJ = Math.max(0, ...todos.map(p => p.j)); if (maxJ < 8) continue;
      const minJ = Math.max(8, Math.round(maxJ * 0.45));
      const reg = todos.filter(p => p.j >= minJ).map(p => Object.assign(p, { m: p.n / p.j })).sort((a, b) => b.m - a.m);
      if (!reg.length) continue;
      const nomeC = `${MB.daComp ? MB.daComp(comp) : "da"} ${MB.COMP_NOMES[comp]} ${S.ano}`;
      const out = [];
      const dar = (p, tit) => { if (!p) return; const j = S.jogadores[p.id]; premiar(S, j, `${tit} ${nomeC}`); out.push(`${tit}: ${j.n} (${S.clubes[j.c] ? S.clubes[j.c].curto : "sem clube"})`); if (j.c === S.clubeId) { j.moral = MB.clamp((j.moral || 65) + 8, 10, 100); j.valor = Math.round(j.valor * 1.05); } };
      dar(reg.find(p => S.jogadores[p.id].p !== "GOL"), "Craque");
      dar(todos.slice().sort((a, b) => b.g - a.g)[0], "Artilheiro");
      dar(reg.find(p => S.jogadores[p.id].i <= 21), "Revelação");
      const gk = reg.filter(p => p.pos === "GOL").sort((a, b) => b.cs - a.cs || b.m - a.m)[0];
      dar(gk, "Melhor goleiro");
      const sel = montarSelecao(reg.map(p => ({ id: p.id, nota: p.m, pos: S.jogadores[p.id].p })));
      if (gk) { const kg = sel.findIndex(x => x.pos === "GOL"); if (kg >= 0) sel[kg] = { id: gk.id, nota: gk.m, pos: "GOL" }; }   // o melhor goleiro e o goleiro da selecao
      for (const x of sel) premiar(S, S.jogadores[x.id], `Seleção ${nomeC}`);
      MB.noticia(S, "temporada", `Prêmios ${nomeC}`, `${out.join(". ")}. Seleção do campeonato: ${sel.map(x => apel(S.jogadores[x.id])).join(", ")}.`);
      const meus = sel.filter(x => S.jogadores[x.id].c === S.clubeId).map(x => S.jogadores[x.id]);
      if (meus.length) MB.mensagem(S, "Departamento de futebol", `Prêmios ${nomeC}`, `${listaE(meus.map(j => j.n))} ${meus.length > 1 ? "entraram" : "entrou"} na seleção do campeonato.`);
    }
  };

  // =====================================================================
  // 8. olheiro
  // =====================================================================
  MB.conhecido = (S, j) => !!j && (j.c === S.clubeId || !!R8(S).rel[j.id] || !!R8(S).vistos[j.id] || MB.ovr(j) >= 80 || !!j.conv || !!(j.emp && j.emp.dono === S.clubeId));
  MB.faixaAtr = (j, k) => { const v = MB.attr(j, k), off = hash(j.id, Object.keys(MB.AT).indexOf(k) + 3) % 5; let lo = v - off, hi = lo + 4; if (lo < 1) { hi += 1 - lo; lo = 1; } if (hi > 20) { lo -= hi - 20; hi = 20; } return [Math.max(1, lo), hi]; };
  const relatorio = (S, j) => {
    const c = S.clubes[j.c], ch = chavesPos(j.p);
    const meus = MB.elenco(S, S.clubeId).filter(x => x.p === j.p).sort((a, b) => MB.ovr(b) - MB.ovr(a)), tit = meus[0];
    const dif = MB.ovr(j) - (tit ? MB.ovr(tit) : 0), pot = MB.pot(j);
    const potTxt = pot >= 86 ? "pode virar craque" : pot >= 78 ? "tem bastante margem para crescer" : pot >= 70 ? "ainda pode evoluir" : "já está perto do teto";
    const op = !tit ? "Você não tem ninguém de ofício na posição: ele resolveria uma carência." : dif >= 3 ? `Seria titular no lugar de ${apel(tit)}.` : dif >= -2 ? `Brigaria pela posição com ${apel(tit)}.` : `Hoje não melhora o elenco${pot >= 78 && j.i <= 22 ? ", mas é uma aposta para o futuro" : ""}.`;
    const preco = MB.precoPedido && c ? ` O ${c.curto} deve pedir algo perto de ${MB.dinheiro(MB.precoPedido(S, j))}.` : "";
    return `${j.n}, ${j.i} anos, ${MB.POS_NOMES[j.p].toLowerCase()}${c ? ` do ${c.curto}` : " sem clube"}. Nível ${MB.ovr(j)}. Atributos-chave: ${ch.map(k => `${nomeAt(k).toLowerCase()} ${MB.attr(j, k)}`).join(", ")}. Talento: ${potTxt}. ${op}${preco}`;
  };
  const obsOrig = MB.observar;
  if (obsOrig) MB.observar = function (S, id) {
    const on = obsOrig.apply(this, arguments), r = R8(S), j = S.jogadores[id];
    r.olh = r.olh.filter(o => o.id !== id);
    if (on && j && !r.rel[id] && j.c !== S.clubeId) r.olh.push({ id, d: MB.addDias(S.data, 7 + hash(id, +S.data.slice(5, 7)) % 8) });
    return on;
  };
  const entregarRelatorios = S => {
    const r = R8(S), hoje = r.olh.filter(o => o.d <= S.data);
    if (!hoje.length) return;
    r.olh = r.olh.filter(o => o.d > S.data);
    for (const o of hoje) { const j = S.jogadores[o.id]; if (!j) continue; r.rel[o.id] = S.data; MB.mensagem(S, "Olheiro", `Relatório: ${j.n}`, relatorio(S, j)); }
  };

  // =====================================================================
  // 9. selecoes: estrangeiros sul-americanos, volta da Data FIFA, Copa do Mundo
  // =====================================================================
  const SUL = ["Argentina", "Uruguay", "Paraguai", "Colômbia", "Chile", "Equador", "Peru", "Venezuela", "Bolívia"];
  const NOME_PAIS = { Uruguay: "Uruguai" };
  const pais = n => NOME_PAIS[n] || n;
  const convocarSul = (S, jn) => {
    const r = R8(S); if (r.convSA[jn.key]) return; r.convSA[jn.key] = 1;
    const ids = [];
    for (const n of SUL) {
      const js = Object.values(S.jogadores).filter(j => j.nac === n && j.c != null && !(j.lesao > 0) && !j.conv && S.clubes[j.c] && ["A", "B", "C"].includes(S.clubes[j.c].div) && MB.ovr(j) >= 76)
        .sort((a, b) => MB.ovr(b) - MB.ovr(a)).slice(0, 4);
      for (const j of js) { j.conv = { ini: jn.ini, fim: jn.fim }; ids.push(j.id); }
    }
    r.convSA[jn.key] = ids;
    const meus = ids.map(id => S.jogadores[id]).filter(j => j.c === S.clubeId);
    if (meus.length) MB.mensagem(S, "Departamento de futebol", "Estrangeiros convocados", `${listaE(meus.map(j => `${j.n} (${pais(j.nac)})`))} ${meus.length > 1 ? "foram convocados" : "foi convocado"} para a Data FIFA de ${fmtD(jn.ini)} a ${fmtD(jn.fim)} e ${meus.length > 1 ? "desfalcam" : "desfalca"} o time nesse período.`);
  };
  // volta da selecao: viagem cansa, pode lesionar; jogar pela selecao valoriza
  const voltaSelecao = (S, ids, rotulo) => {
    const meus = [];
    for (const id of ids || []) {
      const j = S.jogadores[id]; if (!j) continue;
      j.cond = Math.max(45, (j.cond == null ? 90 : j.cond) - 15);
      j.moral = MB.clamp((j.moral || 65) + 4, 10, 100);
      j.valor = Math.round(j.valor * 1.02);
      let les = false;
      if (!(j.lesao > 0) && MB.rnd() < 0.04) { j.lesao = 4 + Math.floor(MB.rnd() * 10); les = true; }
      if (j.c === S.clubeId) meus.push(`${j.n}${les ? ` (voltou lesionado, ${j.lesao} dias)` : ""}`);
    }
    if (meus.length) MB.mensagem(S, "Preparador físico", `Volta da ${rotulo}`, `${listaE(meus)} ${meus.length > 1 ? "voltaram" : "voltou"} da ${rotulo} com o físico desgastado pela viagem e pelos jogos.`);
  };
  const checarVoltas = S => {
    const r = R8(S), k = S.cmd;
    const ano = +S.data.slice(0, 4);
    for (const jn of MB.janelasFIFA ? MB.janelasFIFA(ano) : []) {
      if (S.data <= jn.fim || r.volta[jn.key] || S.data > MB.addDias(jn.fim, 5)) continue;
      r.volta[jn.key] = 1;
      const ids = ((k && k.conv && k.conv[jn.key] && k.conv[jn.key].ids) || []).concat(Array.isArray(r.convSA[jn.key]) ? r.convSA[jn.key] : []);
      voltaSelecao(S, ids, "Data FIFA");
    }
  };
  // ---- Copa do Mundo (anos de Copa: 2026, 2030...) ----
  const COPA_2026 = { grupo: "C", jogos: [["06-13", "Marrocos", 0.48, 0.28, "no MetLife Stadium"], ["06-19", "Haiti", 0.85, 0.1, ""], ["06-24", "Escócia", 0.55, 0.27, "em Miami"]] };
  // [data, fase, chance de passar, "nos/nas/na", "aos/às/à"]
  const MATA = [["06-29", "16 avos de final", 0.66, "Nos", "aos"], ["07-04", "oitavas de final", 0.6, "Nas", "às"], ["07-10", "quartas de final", 0.55, "Nas", "às"], ["07-14", "semifinal", 0.5, "Na", "à"], ["07-19", "final", 0.5, "Na", "à"]];
  const RIVAIS = [["Japão", "Estados Unidos", "Croácia", "Senegal"], ["Holanda", "Uruguai", "Bélgica", "Colômbia"], ["Alemanha", "Portugal", "Inglaterra"], ["Espanha", "França", "Argentina"], ["Espanha", "França", "Argentina", "Inglaterra"]];
  const CLASSIF = ["Argentina", "Uruguay", "Colômbia", "Equador", "Paraguai"];   // sul-americanos classificados para 2026
  const placar = (pv, pe) => { const u = MB.rnd(); if (u < pv) { const a = 1 + Math.floor(MB.rnd() * 3); return [a, Math.floor(MB.rnd() * a)]; } if (u < pv + pe) { const a = Math.floor(MB.rnd() * 3); return [a, a]; } const b = 1 + Math.floor(MB.rnd() * 2); return [Math.floor(MB.rnd() * b), b]; };
  const copaDoMundo = S => {
    const ano = +S.data.slice(0, 4); if (ano % 4 !== 2) return;
    const r = R8(S), md = S.data.slice(5);
    if (!r.wc || r.wc.ano !== ano) {
      if (md < "05-18" || md > "06-10") return;   // save que ja passou da Copa nao convoca
      // convocacao em meados de maio: a maioria da selecao joga na Europa; da base so os melhores
      const ini = `${ano}-06-01`, fim = `${ano}-07-19`;
      const br = Object.values(S.jogadores).filter(j => j.nac === "Brasil" && j.c != null && !(j.lesao > 0) && S.clubes[j.c] && ["A", "B", "C"].includes(S.clubes[j.c].div) && MB.ovr(j) >= 80).sort((a, b) => MB.ovr(b) - MB.ovr(a)).slice(0, 4);
      const fora = {};
      const est = [];
      for (const n of CLASSIF) {
        const js = Object.values(S.jogadores).filter(j => j.nac === n && j.c != null && !(j.lesao > 0) && S.clubes[j.c] && ["A", "B", "C"].includes(S.clubes[j.c].div) && MB.ovr(j) >= 78).sort((a, b) => MB.ovr(b) - MB.ovr(a)).slice(0, 2);
        // ate onde cada selecao vai (indice em MATA; -1 = fase de grupos)
        const forca = n === "Argentina" ? 0.75 : n === "Uruguay" || n === "Colômbia" ? 0.6 : 0.5;
        let fase = -1; while (fase < MATA.length - 1 && MB.rnd() < forca) fase++;
        fora[n] = fase;
        for (const j of js) { j.conv = { ini, fim: MB.addDias(fase < 0 ? `${ano}-06-27` : `${ano}-${MATA[fase][0]}`, 1) }; est.push(j.id); }
      }
      for (const j of br) j.conv = { ini, fim };
      r.wc = { ano, br: br.map(j => j.id), est, fora, k: 0, pts: 0, fase: "grupos", vivo: true, res: [] };
      const lista = br.map(j => `${j.n} (${S.clubes[j.c].curto})`);
      MB.noticia(S, "temporada", `Convocação para a Copa do Mundo de ${ano}`, `${lista.length ? `Da base brasileira, foram chamados: ${lista.join(", ")}.` : "Nenhum jogador que atua no Brasil foi chamado: a base da seleção joga na Europa."} A Copa vai de 11 de junho a 19 de julho, com 48 seleções.${ano === 2026 ? " O Brasil está no grupo C, com Marrocos, Haiti e Escócia." : ""}`);
      const meus = br.concat(est.map(id => S.jogadores[id])).filter(j => j.c === S.clubeId);
      if (meus.length) MB.mensagem(S, "Departamento de futebol", "Convocados para a Copa do Mundo", `${listaE(meus.map(j => `${j.n} (${pais(j.nac)})`))} ${meus.length > 1 ? "estão" : "está"} na Copa do Mundo e ${meus.length > 1 ? "ficam" : "fica"} fora de 1º de junho até a eliminação da seleção (no máximo até 19 de julho).`);
      return;
    }
    const w = r.wc;
    // volta dos estrangeiros eliminados
    for (const id of w.est) { const j = S.jogadores[id]; if (j && j.conv && S.data >= j.conv.fim && !w["v" + id]) { w["v" + id] = 1; voltaSelecao(S, [id], "Copa do Mundo"); } }
    if (!w.vivo) return;
    const cal = ano === 2026 ? COPA_2026.jogos : [["06-13", "Sérvia", 0.55, 0.27, ""], ["06-19", "Gana", 0.6, 0.25, ""], ["06-24", "Suíça", 0.5, 0.28, ""]];
    const nomes = w.br.map(id => S.jogadores[id]).filter(Boolean);
    const cita = () => { const meus = nomes.filter(j => j.c === S.clubeId); return meus.length ? ` ${meus.map(j => j.n).join(" e ")}, do ${S.clubes[S.clubeId].curto}, ${meus.length > 1 ? "estão" : "está"} no grupo.` : ""; };
    const eliminar = txt => {
      w.vivo = false;
      for (const j of nomes) if (j.conv) j.conv.fim = MB.addDias(S.data, 1);
      MB.noticia(S, "temporada", `Brasil eliminado da Copa do Mundo`, `${txt}${cita()}`);
      w.voltaBR = MB.addDias(S.data, 2);
    };
    if (w.k < cal.length && md >= cal[w.k][0]) {
      const [, adv, pv, pe, onde] = cal[w.k], [a, b] = placar(pv, pe);
      w.pts += a > b ? 3 : a === b ? 1 : 0; w.k++;
      MB.noticia(S, "rodada", `Copa do Mundo: Brasil ${a} x ${b} ${adv}`, `${w.k}ª rodada do grupo${ano === 2026 ? " C" : ""}${onde ? `, ${onde}` : ""}. O Brasil soma ${plural(w.pts, "ponto", "pontos")}.${cita()}`);
      if (w.k === cal.length && (w.pts < 3 || (w.pts === 3 && MB.rnd() < 0.4))) eliminar(`O Brasil caiu na fase de grupos com ${plural(w.pts, "ponto", "pontos")}.`);
      return;
    }
    const m = w.k - cal.length;
    if (m >= 0 && m < MATA.length && md >= MATA[m][0]) {
      const pool = RIVAIS[m], adv = pool[Math.floor(MB.rnd() * pool.length)];
      const ganhou = MB.rnd() < MATA[m][2], pen = MB.rnd() < 0.3;
      const pl = pen ? [1, 1] : ganhou ? [1 + Math.floor(MB.rnd() * 3), 0] : [0, 1 + Math.floor(MB.rnd() * 2)];
      if (!pen && ganhou && MB.rnd() < 0.5) pl[1] = Math.max(0, pl[0] - 1);
      const txtPl = `Brasil ${pl[0]} x ${pl[1]} ${adv}${pen ? ` (${ganhou ? "Brasil" : adv} nos pênaltis)` : ""}`;
      w.k++;
      if (!ganhou) { eliminar(`${MATA[m][3]} ${MATA[m][1]}: ${txtPl}.`); return; }
      if (m === MATA.length - 1) {
        w.vivo = false; w.campeao = true;
        MB.noticia(S, "titulo", `O Brasil é campeão do mundo!`, `Final: ${txtPl}. É o hexacampeonato.${cita()}`);
        for (const j of nomes) { j.moral = MB.clamp((j.moral || 65) + 15, 10, 100); j.valor = Math.round(j.valor * 1.1); premiar(S, j, `Campeão da Copa do Mundo ${ano}`); }
        w.voltaBR = MB.addDias(S.data, 2);
        return;
      }
      MB.noticia(S, "rodada", `Copa do Mundo: ${txtPl}`, `O Brasil avança ${MATA[m + 1][4]} ${MATA[m + 1][1]}.${cita()}`);
    }
  };
  const checarVoltaCopa = S => { const w = R8(S).wc; if (w && w.voltaBR && S.data >= w.voltaBR && !w.voltou) { w.voltou = 1; voltaSelecao(S, w.br, "Copa do Mundo"); } };

  // =====================================================================
  // P2: avisar quando a janela abrir
  // =====================================================================
  MB.avisarJanela = (S, id) => { const r = R8(S), k = r.avisar.indexOf(id); if (k >= 0) r.avisar.splice(k, 1); else r.avisar.push(id); return k < 0; };
  const avisosJanela = S => {
    const md = S.data.slice(5), r = R8(S);
    if ((md !== "01-01" && md !== "07-01") || !r.avisar.length) return;
    const js = r.avisar.map(id => S.jogadores[id]).filter(j => j && j.c !== S.clubeId);
    r.avisar = [];
    if (js.length) MB.mensagem(S, "Departamento de futebol", "A janela abriu: jogadores que você pediu para lembrar", `${js.map(j => `${j.n} (${j.c != null && S.clubes[j.c] ? S.clubes[j.c].curto : "sem clube"}, nível ${MB.ovr(j)})`).join(", ")}. A janela fica aberta até ${md === "01-01" ? "3 de março" : "2 de setembro"}.`);
  };

  // P2: posicoes descobertas conforme a formacao do usuario
  const descOrig = MB.posicoesDescobertas;
  if (descOrig) MB.posicoesDescobertas = (S, lista) => {
    try {
      const c = S.clubes[S.clubeId], f = MB.formPos ? MB.formPos(c.tatica) : null;
      if (!f) return descOrig(S, lista);
      const naForm = {}; for (const p of f) naForm[p] = (naForm[p] || 0) + 1;
      const cnt = {}; for (const j of lista) cnt[j.p] = (cnt[j.p] || 0) + 1;
      const out = [];
      for (const p of MB.POS_ORDEM) {
        const n = naForm[p] || 0; if (!n) continue;
        const min = p === "GOL" ? 2 : n === 1 ? (p === "ATA" ? 2 : 1) : n + 1;
        if ((cnt[p] || 0) < min) out.push(`${MB.POS_NOMES[p].toLowerCase()} (${cnt[p] || 0} de ${min})`);
      }
      return out;
    } catch (e) { return descOrig(S, lista); }
  };

  // =====================================================================
  // ganchos de logica
  // =====================================================================
  const fimOrig = MB.fimDoDia;
  MB.fimDoDia = function (S) {
    try {
      if (S && S.clubeId != null) {
        entregarRelatorios(S);
        checarRodadas(S);
        if (S.data.slice(8) === "01") craqueDoMes(S);
        const ano = +S.data.slice(0, 4);
        if (S.cmd && S.cmd.conv && MB.janelasFIFA) for (const jn of MB.janelasFIFA(ano)) if (S.cmd.conv[jn.key] && !R8(S).convSA[jn.key]) convocarSul(S, jn);
        checarVoltas(S);
        copaDoMundo(S);
        checarVoltaCopa(S);
        avisosJanela(S);
        checarEleicoes(S);
      }
    } catch (e) { console.error("[rodada8]", e); }
    return fimOrig.apply(this, arguments);
  };
  const ntOrig = MB.novaTemporada;
  MB.novaTemporada = function (S) {
    try { MB.premiosTemporada(S); } catch (e) { console.error("[rodada8] premios", e); }
    const r = ntOrig.apply(this, arguments);
    try { const rr = R8(S); rr.olh = rr.olh.filter(o => S.jogadores[o.id]); } catch (e) { /* */ }
    return r;
  };

  // =====================================================================
  // telas (so no navegador)
  // =====================================================================
  if (!MB.telas || !MB.app) return;
  const T = MB.telas, A = MB.app, S_ = () => A.S, C = id => A.S.clubes[id];

  // ---- 0: botao de comecar so com nome; save antigo pede o nome uma vez ----
  const marcarNome = () => {
    const inp = document.getElementById("nome-tec"), ok = document.getElementById("sel-ok2");
    if (!inp) return;
    const v = !!MB.nomeTecnicoValido(inp.value);
    inp.classList.toggle("campo-erro", !v && inp.value.length > 0);
    if (ok) { ok.classList.toggle("sem-nome", !v); ok.title = v ? "" : "Digite seu nome de técnico para começar"; }
  };
  document.addEventListener("input", e => { if (e.target && e.target.id === "nome-tec") marcarNome(); });
  const novoOrig = T.novo;
  T.novo = function () { const r = novoOrig.apply(this, arguments); try { marcarNome(); } catch (e) { /* */ } return r; };
  const pedirNome = s => {
    const atual = s.tecnico.nome;
    MB.ui.modal(`<h2>Qual é o seu nome, técnico?</h2><p class="suave">Este save começou sem nome${atual ? ` (aparece como “${esc(atual)}”)` : ""}. A imprensa, a diretoria e o ranking de treinadores vão usar o nome que você escolher.</p>
      <div style="display:flex;gap:10px;align-items:end;flex-wrap:wrap"><input id="r8-nome" maxlength="40" placeholder="Seu nome de técnico" style="min-width:260px"><button class="btn" id="r8-nome-ok">Salvar nome</button></div><p class="peq txt-desce" id="r8-nome-err"></p>`);
    const inp = document.getElementById("r8-nome"), ok = document.getElementById("r8-nome-ok");
    inp.focus();
    const salvar = () => {
      const n = MB.nomeTecnicoValido(inp.value);
      if (!n) { inp.classList.add("campo-erro"); document.getElementById("r8-nome-err").textContent = "Use de 2 a 40 caracteres, com letras."; return; }
      renomearTecnico(s, n); MB.ui.fecharModal(true); A.salvarAuto && A.salvarAuto(); A.irPara(A.atual || "painel"); MB.ui.aviso(`Pronto, ${n}. Bom trabalho!`);
    };
    ok.onclick = salvar; inp.onkeydown = e => { if (e.key === "Enter") salvar(); };
  };
  const carregarOrig = A.carregar;
  A.carregar = async function () {
    const r = await carregarOrig.apply(this, arguments);
    try { if (A.S && NOME_GENERICO(A.S.tecnico && A.S.tecnico.nome)) setTimeout(() => pedirNome(A.S), 400); } catch (e) { /* */ }
    return r;
  };

  // ---- P2: badge so conta o que pede acao ou vem da diretoria ----
  const menuOrig = A.atualizarMenu;
  A.atualizarMenu = function () {
    const r = menuOrig.apply(this, arguments);
    try {
      if (A.S && MB.catMsg) {
        const b = document.querySelector('#menu button[data-k="caixa"]'), tot = A.S.caixaEntrada.filter(m => !m.lida);
        const imp = tot.filter(m => ["acao", "diretoria"].includes(MB.catMsg(m))).length;
        if (b) { const bd = b.querySelector(".badge"); if (bd) { if (imp) bd.textContent = imp; else bd.remove(); } b.title = tot.length ? `${plural(tot.length, "mensagem não lida", "mensagens não lidas")}${imp ? `, ${imp} importante${imp > 1 ? "s" : ""}` : ""}` : ""; }
      }
    } catch (e) { /* */ }
    return r;
  };

  // ---- 5: cards de diretoria e historia (tela Clube e perfil antes de assumir) ----
  const clubeOrig = T.clube;
  T.clube = function () {
    const r = clubeOrig.apply(this, arguments);
    try {
      const s = S_(), tela = document.getElementById("tela");
      const hist = [...tela.querySelectorAll(".card h3")].find(h => h.textContent.trim() === "Histórico");
      const html = `<div class="grade g2 r8-clube">${htmlDiretoria(s, s.clubeId)}${htmlHistoria(s, s.clubeId)}</div>`;
      if (hist) hist.parentElement.insertAdjacentHTML("beforebegin", html); else tela.insertAdjacentHTML("beforeend", html);
    } catch (e) { console.error("[rodada8] clube", e); }
    return r;
  };
  const perfilOrig = T.perfilClube;
  if (perfilOrig) T.perfilClube = function (id) {
    const h = perfilOrig.apply(this, arguments);
    try {
      const db = A.db.clubes.find(x => x.id === id) || {}, d = db.dir || DIR[id], hi = db.hist || HIST[id];
      if (!d && !hi) return h;
      const bloco = `<div class="sel-diretoria peq">${d && d.pres ? `<div><b>Presidente:</b> ${esc(d.pres)}${d.ate ? ` · mandato até ${fmtD(d.ate)}` : ""}${d.exec ? ` · executivo de futebol: ${esc(d.exec)}` : ""}</div>` : ""}${hi && hi.tit ? `<div><b>Principais títulos:</b> ${hi.tit.slice(0, 5).map(([n, a]) => `${esc(n)} (${esc(a)})`).join("; ")}</div>` : ""}</div>`;
      return h.replace('<h3>Destaques</h3>', `${bloco}<h3>Destaques</h3>`);
    } catch (e) { return h; }
  };

  // ---- 6: rodada completa + confrontos de copa clicaveis; 7: aba Estatisticas ----
  const htmlRodada = (s, comp, n) => {
    const js = Object.values(s.jogos).filter(g => g.comp === comp && g.rodada != null);
    const rods = [...new Set(js.map(g => g.rodada))].sort((a, b) => a - b);
    if (!rods.length) return "";
    if (n == null || !rods.includes(n)) { const jog = js.filter(g => g.jogado).map(g => g.rodada); n = jog.length ? Math.max(...jog) : rods[0]; }
    const i = rods.indexOf(n), lista = js.filter(g => g.rodada === n).sort((a, b) => a.data.localeCompare(b.data) || a.id - b.id);
    const bt = (k, txt) => k == null ? `<button class="btn sec mini" disabled>${txt}</button>` : `<button class="btn sec mini" onclick="MB.telas.r8Rodada('${comp}',${k})">${txt}</button>`;
    return `<div class="card r8-rodada" id="r8-rodada"><div class="r8-rod-cab">${bt(rods[i - 1], "◀")}<h3>${n}ª rodada</h3>${bt(rods[i + 1], "▶")}</div>
      <table class="tab-jogos">${lista.map(g => `<tr class="${g.jogado ? "clicavel" : ""} ${g.m === s.clubeId || g.v === s.clubeId ? "meu" : ""}" ${g.jogado ? `onclick="MB.telas.sumula(${g.id})" title="Ver a súmula"` : ""}>
        <td class="peq suave">${fmtD(g.data)}</td><td class="dir">${esc(C(g.m).curto)} ${MB.ui.escudo(C(g.m), 20)}</td><td class="num placar-c">${g.jogado ? `<b>${g.gm}<i>–</i>${g.gv}</b>` : '<span class="suave">x</span>'}</td><td>${MB.ui.escudo(C(g.v), 20)} ${esc(C(g.v).curto)}</td><td class="num peq suave">${g.publico ? g.publico.toLocaleString("pt-BR") : ""}</td></tr>`).join("")}</table>
      <p class="peq suave">Clique num resultado para ver a súmula com notas, gols e cartões.</p></div>`;
  };
  T.r8Rodada = (comp, n) => { T._r8rod = { comp, n }; const el = document.getElementById("r8-rodada"); if (el) el.outerHTML = htmlRodada(S_(), comp, n); };

  const STAT_COMPS = s => { const c = C(s.clubeId), est = MB.estadualDoClube && MB.estadualDoClube(s, s.clubeId); return ["A", "B", "C", "CDB", "LIB", "SULA"].concat(s.comps.NE && s.comps.NE.clubes.includes(s.clubeId) ? ["NE"] : []).concat(est ? [est] : []).filter(k => s.comps[k]); };
  MB.estatisticasComp = (s, comp) => {
    const js = Object.values(s.jogos).filter(g => g.comp === comp && g.jogado), pl = {}, tm = {};
    const P = (id, c) => pl[id] = pl[id] || { id, c, j: 0, n: 0, g: 0, a: 0, am: 0, vm: 0, cs: 0 };
    let nSum = 0;
    for (const g of js) {
      for (const [cid, gp, gc] of [[g.m, g.gm, g.gv], [g.v, g.gv, g.gm]]) { const t = tm[cid] = tm[cid] || { c: cid, j: 0, gp: 0, gc: 0, pub: 0, nPub: 0 }; t.j++; t.gp += gp; t.gc += gc; }
      if (g.publico && !g.neutro) { tm[g.m].pub += g.publico; tm[g.m].nPub++; }
      if (!g.sum) continue;
      nSum++;
      g.sum.t.forEach((t, k) => { const sofreu = k === 0 ? g.gv : g.gm; for (const x of t.js) { const p = P(x[0], t.id); p.c = t.id; p.j++; p.n += x[1]; p.am += x[3] || 0; p.vm += x[4] || 0; if (x[2] === "GOL" && x[5] == null && sofreu === 0) p.cs++; } });
      for (const x of g.sum.gols) { if (x[3] != null) P(x[3], x[1] === 0 ? g.m : g.v).a++; }
    }
    for (const g of js) for (const x of g.gols || []) P(x.j, x.t === 0 ? g.m : g.v).g++;
    return { js, nSum, pl: Object.values(pl).filter(p => s.jogadores[p.id]), tm: Object.values(tm) };
  };
  const htmlStat = (s, comp) => {
    const st = MB.estatisticasComp(s, comp), nm = p => { const j = s.jogadores[p.id]; return `<td class="clicavel" onclick="MB.telas.jogador(${p.id})">${esc(apel(j))}</td><td>${C(p.c) ? MB.ui.escudo(C(p.c), 18) + " " + esc(C(p.c).curto) : ""}</td>`; };
    const tab = (tit, lista, col, fmt, vazio) => `<div class="card"><h3>${tit}</h3><table class="peq">${lista.length ? lista.map((p, i) => `<tr class="${p.c === s.clubeId ? "meu" : ""}"><td class="num">${i + 1}</td>${nm(p)}${col(p)}</tr>`).join("") : `<tr><td class="suave">${vazio || "Sem dados ainda."}</td></tr>`}</table></div>`;
    const maxJ = Math.max(0, ...st.pl.map(p => p.j)), minJ = Math.max(3, Math.round(maxJ * 0.4));
    const assist = st.pl.filter(p => p.a > 0).sort((a, b) => b.a - a.a || b.g - a.g).slice(0, 10);
    const notas = st.pl.filter(p => p.j >= minJ).sort((a, b) => b.n / b.j - a.n / a.j).slice(0, 10);
    const gols = st.pl.filter(p => p.cs > 0).sort((a, b) => b.cs - a.cs).slice(0, 8);
    const cart = st.pl.filter(p => p.am + p.vm > 0).sort((a, b) => (b.am + b.vm * 2) - (a.am + a.vm * 2)).slice(0, 10);
    const pend = p => { const j = s.jogadores[p.id]; try { const d = j.disc && MB.discDe(j, comp); return d && d.am === 2 ? ' <span class="tag pend">pendurado</span>' : d && d.susp > 0 ? ' <span class="tag sus">suspenso</span>' : ""; } catch (e) { return ""; } };
    const tms = st.tm.filter(t => t.j > 0);
    const tTab = (tit, lista, col) => `<div class="card"><h3>${tit}</h3><table class="peq">${lista.map((t, i) => `<tr class="${t.c === s.clubeId ? "meu" : ""}"><td class="num">${i + 1}</td><td>${MB.ui.escudo(C(t.c), 18)} ${esc(C(t.c).curto)}</td>${col(t)}</tr>`).join("") || '<tr><td class="suave">Sem jogos ainda.</td></tr>'}</table></div>`;
    const opts = STAT_COMPS(s);
    return `<div class="card"><div class="abas mini">${opts.map(k => `<button class="${k === comp ? "ativo" : ""}" onclick="MB.telas._r8sc='${k}';MB.telas.tabelas('STAT')">${esc(MB.COMP_CURTO[k] || MB.COMP_NOMES[k] || k)}</button>`).join("")}</div>
      <p class="peq suave" style="margin:6px 0 0">Notas, assistências, goleiros e cartões contam ${plural(st.nSum, "jogo", "jogos")} com súmula completa, de ${st.js.length} já ${st.js.length === 1 ? "disputado" : "disputados"}. Nota média: mínimo de ${plural(minJ, "jogo", "jogos")}. A artilharia fica na aba Artilharia.</p></div>
      <div class="grade g2">
        ${tab("Assistências", assist, p => `<td class="num"><b>${p.a}</b></td>`, "Nenhuma assistência registrada.")}
        ${tab("Melhores notas", notas, p => `<td class="num">${p.j} j</td><td class="num"><b>${nota1(p.n / p.j)}</b></td>`)}
        ${tab("Goleiros sem sofrer gol", gols, p => `<td class="num"><b>${p.cs}</b></td>`, "Nenhum jogo sem sofrer gol registrado.")}
        ${tab("Cartões", cart, p => `<td class="num">🟨 ${p.am}${p.vm ? ` 🟥 ${p.vm}` : ""}${pend(p)}</td>`, "Nenhum cartão registrado.")}
        ${tTab("Melhor ataque", tms.slice().sort((a, b) => b.gp / b.j - a.gp / a.j).slice(0, 6), t => `<td class="num"><b>${t.gp}</b> gols</td><td class="num suave">${t.j} j</td>`)}
        ${tTab("Melhor defesa", tms.slice().sort((a, b) => a.gc / a.j - b.gc / b.j).slice(0, 6), t => `<td class="num"><b>${t.gc}</b> sofridos</td><td class="num suave">${t.j} j</td>`)}
        ${tTab("Público médio", tms.filter(t => t.nPub).sort((a, b) => b.pub / b.nPub - a.pub / a.nPub).slice(0, 8), t => `<td class="num"><b>${Math.round(t.pub / t.nPub).toLocaleString("pt-BR")}</b></td><td class="num suave">${t.nPub} em casa</td>`)}
      </div>`;
  };
  const tabOrig = T.tabelas;
  T.tabelas = function (aba) {
    const s = S_();
    if (!aba && T._r8statAtivo && T.ultimaAbaTabelas && T.ultimaAbaTabelas.foco === MB.compEmFoco(s)) aba = "STAT";
    if (aba === "STAT") {
      tabOrig.call(this, "ART");
      T._r8statAtivo = true;
      const opts = STAT_COMPS(s), div = C(s.clubeId).div;
      const comp = opts.includes(T._r8sc) ? T._r8sc : opts.includes(div) ? div : opts[0];
      const tela = document.getElementById("tela"), ab = tela.querySelector(".abas");
      if (ab) {
        ab.querySelectorAll("button").forEach(b => b.classList.remove("ativo"));
        ab.insertAdjacentHTML("beforeend", `<button class="ativo" onclick="MB.telas.tabelas('STAT')">Estatísticas</button>`);
        while (ab.nextSibling) ab.nextSibling.remove();
        ab.insertAdjacentHTML("afterend", htmlStat(s, comp));
      }
      return;
    }
    T._r8statAtivo = false;
    const r = tabOrig.apply(this, arguments);
    try {
      const tela = document.getElementById("tela"), ab = tela.querySelector(".abas");
      if (ab) ab.insertAdjacentHTML("beforeend", `<button onclick="MB.telas.tabelas('STAT')">Estatísticas</button>`);
      const at = T.ultimaAbaTabelas && T.ultimaAbaTabelas.aba;
      const efetiva = at === "EXT" || at === "D" ? "A" : at;
      if (["A", "B", "C"].includes(efetiva)) {
        const n = T._r8rod && T._r8rod.comp === efetiva ? T._r8rod.n : null;
        tela.insertAdjacentHTML("beforeend", htmlRodada(s, efetiva, n));
      }
    } catch (e) { console.error("[rodada8] tabelas", e); }
    return r;
  };
  // confrontos de copa: placar clicavel abre a sumula; legenda nos grupos continentais
  const copaOrig = T.htmlCopa;
  T.htmlCopa = function (id) {
    let h = copaOrig.apply(this, arguments);
    try {
      const s = S_(), comp = s.comps[id]; if (!comp) return h;
      for (const f of comp.fases) for (const cf of f.confrontos) for (const gi of cf.jogos) {
        const g = s.jogos[gi]; if (!g || !g.jogado) continue;
        const txt = `${esc(C(g.m).curto)} ${g.gm}x${g.gv} ${esc(C(g.v).curto)}${g.pm != null ? ` (pên. ${g.pm}x${g.pv})` : ""}`;
        h = h.replace(txt, `<a href="#" class="r8-sum" onclick="MB.telas.sumula(${g.id});return false" title="Ver a súmula">${txt}</a>`);
      }
      if (comp.grupos && ["LIB", "SULA"].includes(id)) h += `<div class="legenda" style="margin-top:6px"><span><i class="z-acesso" style="border-left:12px solid"></i>1º e 2º de cada grupo vão às oitavas de final</span></div>`;
    } catch (e) { /* */ }
    return h;
  };

  // ---- 7 e 8: perfil do jogador (premios, faixas do olheiro, observar, avisar, comparar) ----
  const jogOrig = T.jogador;
  T.jogador = function (id) {
    const r = jogOrig.apply(this, arguments);
    try {
      const s = S_(), j = s.jogadores[id]; if (!j) return r;
      const box = document.getElementById("modal-conteudo"), info = box.querySelector(".perfil-info");
      const meu = j.c === s.clubeId, conhece = MB.conhecido(s, j), rr = R8(s);
      if (!meu) {
        // atributos em faixa ate o olheiro ver
        if (!conhece) {
          const mapa = {}; Object.keys(MB.AT).forEach((k, i) => mapa[MB.AT_NOMES[i]] = k);
          box.querySelectorAll(".atrib > div").forEach(d => {
            const k = mapa[(d.querySelector("span") || {}).textContent], b = d.querySelector("b.at");
            if (!k || !b) return;
            const [lo, hi] = MB.faixaAtr(j, k);
            b.textContent = `${lo}–${hi}`; b.className = "at faixa";
          });
          const h3 = [...box.querySelectorAll("h3")].find(h => h.textContent.startsWith("Atributos"));
          const ag = rr.olh.find(o => o.id === id);
          if (h3) h3.insertAdjacentHTML("afterend", `<p class="peq r8-olheiro">Atributos aproximados: seu olheiro ainda não viu ${esc(apel(j))} jogar. ${ag ? `Relatório previsto para ${fmtD(ag.d)}.` : "Clique em <b>Observar</b> para receber o relatório em 7 a 14 dias (ou enfrente o time dele)."}</p>`);
        } else if (rr.rel[id]) {
          const tal = [...box.querySelectorAll(".kpis > div")].find(d => (d.querySelector("span") || {}).textContent === "Talento");
          if (tal && MB.ui.estrelasPot) tal.querySelector("b").innerHTML = MB.ui.estrelasPot(j);
        }
        const obs = MB.observado && MB.observado(s, id), av = rr.avisar.includes(id), janela = MB.janelaAberta(s);
        if (info) info.insertAdjacentHTML("beforeend", `<div class="r8-acoes">
          <button class="btn sec mini ${obs ? "on" : ""}" id="r8-obs">${obs ? "Observando" : "Observar"}</button>
          ${!janela && j.c != null ? `<button class="btn sec mini ${av ? "on" : ""}" id="r8-av">${av ? "Aviso ligado" : "Avisar quando a janela abrir"}</button>` : ""}
          <button class="btn sec mini" id="r8-cmp">Comparar com…</button></div>`);
        const bo = document.getElementById("r8-obs"); if (bo) bo.onclick = () => { MB.observar(s, id); A.salvarAuto && A.salvarAuto(); T.jogador(id); };
        const ba = document.getElementById("r8-av"); if (ba) ba.onclick = () => { const on = MB.avisarJanela(s, id); MB.ui.aviso(on ? "Você recebe um aviso quando a janela abrir." : "Aviso desligado."); T.jogador(id); };
      } else if (info) info.insertAdjacentHTML("beforeend", `<div class="r8-acoes"><button class="btn sec mini" id="r8-cmp">Comparar com…</button></div>`);
      const bc = document.getElementById("r8-cmp"); if (bc) bc.onclick = () => T.r8comparar(id);
      if (j.premios && j.premios.length && info) info.insertAdjacentHTML("beforeend", `<div class="r8-premios"><span class="suave peq">Prêmios</span>${j.premios.slice(-8).reverse().map(p => `<span class="r8-premio">${MB.ic ? MB.ic("trofeu", 13) : ""} ${esc(p.nome)}</span>`).join("")}</div>`);
    } catch (e) { console.error("[rodada8] jogador", e); }
    return r;
  };
  T.r8comparar = (id, outro) => {
    const s = S_(), j = s.jogadores[id];
    const meus = MB.elenco(s, s.clubeId).filter(x => x.id !== id).sort((a, b) => (b.p === j.p) - (a.p === j.p) || MB.ovr(b) - MB.ovr(a));
    const k = outro != null ? s.jogadores[outro] : meus[0];
    if (!k) return;
    const val = (x, at) => { if (x.c === s.clubeId || MB.conhecido(s, x)) return MB.attr(x, at); const [lo, hi] = MB.faixaAtr(x, at); return `${lo}–${hi}`; };
    const num = (x, at) => { const v = val(x, at); return typeof v === "number" ? v : (+v.split("–")[0] + +v.split("–")[1]) / 2; };
    const gk = j.p === "GOL" || k.p === "GOL";
    const ch = chavesPos(j.p), ats = ch.concat(Object.keys(MB.AT).filter(a => !ch.includes(a) && (gk || !["reflexos", "maos", "umx1"].includes(a))));
    const lin = at => { const a = num(j, at), b = num(k, at); return `<tr${ch.includes(at) ? ' class="r8-chave"' : ""}><td class="num ${a > b ? "txt-sobe" : ""}"><b>${val(j, at)}</b></td><td class="cen">${esc(nomeAt(at))}</td><td class="num ${b > a ? "txt-sobe" : ""}"><b>${val(k, at)}</b></td></tr>`; };
    const cab = x => `<div class="r8-cmp-cab"><b>${esc(x.n)}</b><span class="suave peq">${MB.POS_NOMES[x.p]} · ${x.i} anos · nível ${MB.ovr(x)} · ${x.c != null && C(x.c) ? esc(C(x.c).curto) : "sem clube"}</span></div>`;
    MB.ui.modal(`<h2>Comparar jogadores</h2>
      <label class="peq">Comparar ${esc(apel(j))} com <select id="r8-cmp-sel">${meus.map(x => `<option value="${x.id}" ${x.id === k.id ? "selected" : ""}>${x.p} · ${esc(x.n)} (${MB.ovr(x)})</option>`).join("")}</select></label>
      <div class="r8-cmp"><div class="r8-cmp-top">${cab(j)}${cab(k)}</div>
      <table class="r8-cmp-tab">${ats.map(lin).join("")}</table>
      <p class="peq suave">Em destaque, os atributos-chave de ${MB.POS_NOMES[j.p].toLowerCase()}. Faixas (ex.: 11–15) são estimativas até o olheiro ver o jogador.</p></div>
      <div style="margin-top:10px"><button class="btn sec" onclick="MB.telas.jogador(${id})">Voltar ao perfil</button></div>`);
    document.getElementById("r8-cmp-sel").onchange = e => T.r8comparar(id, +e.target.value);
  };

  // ---- P2: aviso de contratos no Elenco ----
  const elencoOrig = T.elenco;
  T.elenco = function (clubeId) {
    const r = elencoOrig.apply(this, arguments);
    try {
      const s = S_(); if (clubeId != null && clubeId !== s.clubeId) return r;
      const fim = MB.elenco(s, s.clubeId).filter(j => !j.emp && MB.anosRestantes && MB.anosRestantes(s, j) <= 0);
      const tela = document.getElementById("tela"), alvo = tela.querySelector(".abas") || tela.querySelector("h1");
      if (fim.length && alvo && !tela.querySelector(".r8-contratos")) alvo.insertAdjacentHTML(alvo.tagName === "H1" ? "afterend" : "beforebegin", `<div class="card alerta-elenco r8-contratos"><b>${plural(fim.length, "contrato termina", "contratos terminam")} em dezembro:</b> ${fim.sort((a, b) => MB.ovr(b) - MB.ovr(a)).map(j => `<a href="#" onclick="MB.telas.jogador(${j.id});return false">${esc(apel(j))}</a>`).join(", ")}. Renove no perfil do jogador ou deixe sair de graça.</div>`);
    } catch (e) { /* */ }
    return r;
  };

  // ---- P2: treino individual com os atributos-chave da posicao primeiro ----
  const treinoOrig = T.treino;
  T.treino = function () {
    const r = treinoOrig.apply(this, arguments);
    try {
      const s = S_();
      document.querySelectorAll("select[data-ind]").forEach(sel => {
        const j = s.jogadores[sel.dataset.ind]; if (!j) return;
        const ch = chavesPos(j.p), ops = [...sel.options];
        const vazio = ops.find(o => !o.value), chave = ops.filter(o => ch.includes(o.value)), resto = ops.filter(o => o.value && !ch.includes(o.value));
        if (!chave.length) return;
        const g1 = document.createElement("optgroup"); g1.label = `Chave para ${j.p}`; chave.forEach(o => g1.appendChild(o));
        const g2 = document.createElement("optgroup"); g2.label = "Outros"; resto.forEach(o => g2.appendChild(o));
        sel.innerHTML = ""; if (vazio) sel.appendChild(vazio); sel.appendChild(g1); sel.appendChild(g2);
      });
    } catch (e) { /* */ }
    return r;
  };
})();
