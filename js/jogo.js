// Nucleo do jogo: criar mundo, avancar dias, temporada, financas, transferencias
var MB = globalThis.MB = globalThis.MB || {};

const COR_2025 = 2727; // Corinthians, campeao da Copa do Brasil 2025 (vaga na Libertadores 2026)

MB.criarMundo = (db, clubeId, nomeTecnico) => {
  const S = { versao: 1, ano: db.ano, data: `${db.ano}-01-05`, clubeId, tecnico: { nome: nomeTecnico || "Você", jogos: 0, v: 0, e: 0, d: 0, titulos: [] },
    clubes: {}, jogadores: {}, porClube: {}, proxId: 1, noticias: [], caixaEntrada: [], historico: [], confianca: 60, jornal: {} };
  const formas = Object.keys(MB.FORMACOES);
  for (const c of db.clubes) {
    S.clubes[c.id] = Object.assign({}, c, { caixa: MB.caixaInicial(c), escalacao: null, humano: c.id === clubeId,
      tatica: { form: MB.weighted([[5, "4-3-3"], [4, "4-2-3-1"], [3, "4-4-2"], [1, "4-1-2-1-2"], [1, "3-5-2"], [.5, "5-3-2"]]), estilo: "eq" } });
  }
  for (const j of db.jogadores) { const k = Object.assign({}, j); delete k.h; MB.prepararJogador(k); if (j.sal) k.sal = Math.round(j.sal * MB.ECO_S(MB.ovr(k)) / 1000) * 1000; S.jogadores[k.id] = k; S.proxId = Math.max(S.proxId, k.id + 1); }
  MB.reindexar(S);
  for (const c of Object.values(S.clubes)) if (c.div !== "D") MB.completarElenco(S, c.id);
  const user = S.clubes[clubeId];
  user.tatica.form = "4-3-3";
  S.treino = { foco: "equilibrado", int: "normal", ind: {} };
  for (const j of MB.elenco(S, clubeId)) j.ovrIni = MB.ovr(j);
  // vagas continentais 2026 (pela classificacao do Brasileirao 2025)
  // (pos_ant dos 4 promovidos e a posicao na Serie B: o Coritiba, campeao da B, empatava com o Flamengo como "1o")
  const A = Object.values(S.clubes).filter(c => c.div === "A").sort((a, b) => (a.pos_ant || 99) - (b.pos_ant || 99)).map(c => c.id);
  let lib, sula, pre = [];
  // vagas reais de 2026 (Conmebol): Fla, Pal, Cruzeiro, Mirassol, Flu e Corinthians (Copa do Brasil) direto nos grupos;
  // Botafogo e Bahia na pre-Libertadores; Sul-Americana: Sao Paulo, Gremio, Bragantino, Atletico-MG, Santos e Vasco
  const REAL = { lib: [4058, 8542, 2833, 7408, 4092, 2727], pre: [1783, 1227], sula: [9442, 4586, 1818, 1016, 5473, 1663] };
  if (db.ano === 2026 && REAL.lib.concat(REAL.pre, REAL.sula).every(id => S.clubes[id] && S.clubes[id].div === "A")) {
    lib = REAL.lib.concat(REAL.pre); pre = REAL.pre.slice(); sula = REAL.sula.slice();
  } else {
    lib = A.slice(0, 7);
    if (S.clubes[COR_2025] && !lib.includes(COR_2025)) lib.push(COR_2025); else lib.push(A[7]);
    sula = A.filter(c => !lib.includes(c)).slice(0, 6);
    pre = lib.slice(5, 7);
  }
  const cont = MB.montarContinentais(S, lib, sula, pre);
  MB.criarTemporada(S, db.ano, cont);
  if (MB.prepararPre) MB.prepararPre(S);
  S.temporada.objetivo = MB.objetivo(S, clubeId);
  MB.noticia(S, "chegada", `${S.tecnico.nome} é o novo técnico do ${user.curto}`,
    `A diretoria do ${user.curto} anunciou a contratação de ${S.tecnico.nome} para a temporada ${db.ano}. Meta da diretoria: ${S.temporada.objetivo.texto}.`);
  MB.mensagem(S, "Diretoria", `Bem-vindo ao ${user.curto}!`, `Seja bem-vindo. Nossa meta para ${db.ano}: ${S.temporada.objetivo.texto}. Você tem ${MB.dinheiro(user.caixa)} em caixa para reforços. A janela de transferências fica aberta até 3 de março.`);
  return S;
};

MB.objetivo = (S, cid) => {
  const c = S.clubes[cid];
  const pares = Object.values(S.clubes).filter(x => x.div === c.div).sort((a, b) => MB.forcaTime(S, b.id) - MB.forcaTime(S, a.id)).map(x => x.id);
  const rank = pares.indexOf(cid) + 1;
  if (c.div === "A") {
    if (rank <= 3) return { texto: "brigar pelo título do Brasileirão", pos: 4, div: "A" };
    if (rank <= 7) return { texto: "terminar no G-6 e voltar à Libertadores", pos: 6, div: "A" };
    if (rank <= 13) return { texto: "vaga na Sul-Americana", pos: 12, div: "A" };
    return { texto: "fugir do rebaixamento", pos: 16, div: "A" };
  }
  if (rank <= 6) return { texto: `conseguir o acesso`, pos: 4, div: c.div };
  return { texto: `fazer campanha segura na Série ${c.div}`, pos: 14, div: c.div };
};

MB.noticia = (S, tipo, titulo, texto, extra = {}) => {
  S.noticias.unshift(Object.assign({ id: (S.proxNot = (S.proxNot || 0) + 1), data: S.data, tipo, titulo, texto }, extra));
  if (S.noticias.length > 400) S.noticias.length = 400;   // rodada8 item 11: guarda a temporada (era 200)
};
MB.mensagem = (S, de, titulo, texto, acao) => {
  S.caixaEntrada.unshift({ id: (S.proxMsg = (S.proxMsg || 0) + 1), data: S.data, de, titulo, texto, acao: acao || null, lida: false });
  if (S.caixaEntrada.length > 80) S.caixaEntrada.length = 80;
};

MB.janelaAberta = S => {
  const md = S.data.slice(5);
  return (md >= "01-01" && md <= "03-03") || (md >= "07-01" && md <= "09-02");
};

// ---------- avanco do tempo ----------
// joga todas as partidas do dia que nao sao do usuario
MB.jogarDia = (S, excetoUsuario = true) => {
  const ids = (S.agenda[S.data] || []).filter(id => !S.jogos[id].jogado);
  const res = [];
  for (const id of ids) {
    const g = S.jogos[id];
    if (excetoUsuario && (g.m === S.clubeId || g.v === S.clubeId)) continue;
    const P = MB.novaPartida(S, g, { texto: false });
    P.auto = true;
    MB.simularTudo(P);
    MB.finalizarPartida(S, P);
    MB.posJogo(S, g, P);
    res.push(g);
  }
  return res;
};

// depois de cada partida: suspensoes cumpridas, condicao de quem nao jogou
MB.posJogo = (S, g, P) => {
  for (const tm of P.t) {
    const jogaram = new Set(tm.campo.map(x => x.id));
    for (const j of MB.elenco(S, tm.id)) if (!jogaram.has(j.id) && j.susp > 0 && !(P.suspensosAgora || []).includes(j.id)) j.susp--;
  }
};

MB.fimDoDia = S => {
  for (const id in S.jogadores) {
    const j = S.jogadores[id];
    if (j.c == null) continue;
    const f = j.a[MB.AT.folego] || 10;
    const it = j.c === S.clubeId && S.treino ? MB.INTENSIDADE[S.treino.int].cond : 0;
    // fadiga acumulada (carga de jogos): baixa o teto da condicao e some devagar
    j.fad = Math.max(0, (j.fad || 0) - 1.0);
    j.cond = Math.min(100 - j.fad * 0.55, j.cond + 4 + f * 0.22 + it);
    if (j.lesao > 0) {
      j.lesao--;
      if (j.lesao === 0 && j.c === S.clubeId) {
        MB.mensagem(S, "Departamento médico", `${j.n} está liberado`, `${j.n} se recuperou da lesão e já pode ser escalado. A condição física dele é de ${Math.round(j.cond)}%.`);
        MB.noticia(S, "dm", `${j.n} é liberado pelo departamento médico`, `Recuperado, ${j.n} volta a ficar à disposição do ${S.clubes[S.clubeId].curto}.`, { jogador: j.id, clube: S.clubeId });
      }
    }
  }
  const amanha = MB.addDias(S.data, 1);
  if (amanha.slice(8) === "01") MB.financasMes(S);
  if (amanha.slice(5) === "10-01" && MB.avisoContratos) MB.avisoContratos(S);
  if (amanha.slice(5) === "10-01" && MB.anunciarAposentadorias) MB.anunciarAposentadorias(S);
  S.data = amanha;
  if (MB.devolverEmprestimos) MB.devolverEmprestimos(S);
  if (MB.janelaAberta(S)) { MB.mercadoIA(S); if (MB.livresIA) MB.livresIA(S); }
};

// ---------- treino e evolucao (todo mes) ----------
MB.FOCOS = {
  equilibrado: { nome: "Equilibrado", at: [] },
  fisico: { nome: "Físico", at: ["veloc", "folego", "forca"] },
  tecnico: { nome: "Técnica e passe", at: ["passe", "drible", "tecnica", "cruz", "visao"] },
  finalizacao: { nome: "Finalização", at: ["final", "longe", "cabec", "penalti", "falta"] },
  defesa: { nome: "Marcação", at: ["marc", "desarme", "posic", "cabec", "antec"] },
  tatico: { nome: "Tático", at: ["decis", "antec", "visao", "semBola", "posic"] },
};
MB.INTENSIDADE = { leve: { nome: "Leve", ganho: 0.75, cond: 3, les: 0 }, normal: { nome: "Normal", ganho: 1, cond: 0, les: 0.004 }, forte: { nome: "Forte", ganho: 1.25, cond: -3, les: 0.02 } };
const FISICOS = ["veloc", "folego", "forca"];
const MENTAIS = ["decis", "antec", "posic", "lider", "consist", "decisivo", "visao"];
MB.evoluirMes = S => {
  const tr = S.treino || (S.treino = { foco: "equilibrado", int: "normal", ind: {} });
  for (const id in S.jogadores) {
    const j = S.jogadores[id];
    if (j.c == null) continue;
    const meu = j.c === S.clubeId;
    const c = S.clubes[j.c];
    if (meu) j.antA = MB.attrs(j);
    const intens = meu ? MB.INTENSIDADE[tr.int] : MB.INTENSIDADE.normal;
    const qual = 0.8 + Math.min(0.4, (c.rep || 3000) / 25000);      // estrutura do clube
    const jogos = j.est.j - (j._jm || 0); j._jm = j.est.j;
    const minutos = 0.7 + Math.min(5, jogos) * 0.11;                 // quem joga evolui mais
    const gap = Math.max(0, j.pa - j.ca), idade = j.i;
    let g;
    if (idade <= 21) g = gap * 0.045; else if (idade <= 24) g = gap * 0.032; else if (idade <= 28) g = gap * 0.016;
    else if (idade <= 30) g = -0.08; else g = -(0.27 + (idade - 31) * 0.13);
    if (g > 0) g *= minutos * qual * intens.ganho * (0.5 + MB.rnd());
    else g *= 0.6 + MB.rnd() * 0.8;
    j.ca = MB.clamp(j.ca + g, 20, 200);
    // atributos individuais: fisico cai com a idade, mental amadurece, treino puxa o foco
    j.d = j.d || new Array(26).fill(0);
    const add = (k, v) => { const i = MB.AT[k]; j.d[i] = MB.clamp(j.d[i] + v, -9, 6); };
    if (idade >= 29) for (const k of FISICOS) add(k, -(idade - 28) * 0.022 * (0.5 + MB.rnd()) * (k === "veloc" ? 1.3 : 1));
    if (idade >= 23 && idade <= 33) for (const k of MENTAIS) if (MB.chance(0.5)) add(k, 0.035 * MB.rnd() * minutos);
    const foco = meu ? MB.FOCOS[tr.foco].at : [];
    const jovem = idade <= 23 ? 1.4 : idade <= 29 ? 1 : 0.55;
    for (const k of foco) add(k, 0.06 * MB.rnd() * jovem * intens.ganho);
    const ind = meu && tr.ind[j.id];
    if (ind) add(ind, 0.11 * (0.5 + MB.rnd()) * jovem * intens.ganho);
    if (meu && j.p === "GOL") for (const k of ["reflexos", "maos", "umx1"]) add(k, 0.03 * MB.rnd() * jovem);
    if (meu && intens.les && MB.chance(intens.les * (MB.modLesao ? MB.modLesao(S, j.c) : 1)) && !j.lesao) {
      j.lesao = MB.rint(5, 21);
      MB.mensagem(S, "Departamento médico", `${j.n} se lesionou no treino`, `${j.n} sentiu uma lesão durante a atividade e deve ficar ${j.lesao} dias fora (volta por volta de ${MB.fmtData(MB.addDias(S.data, j.lesao))}). Treinos fortes aumentam o risco.`);
      MB.noticia(S, "dm", `${j.n} se machuca no treino`, `${j.n} sentiu uma lesão na atividade do ${S.clubes[S.clubeId].curto} e deve ficar ${j.lesao} dias fora.`, { jogador: j.id, clube: S.clubeId });
    }
    j.valor = MB.valorMercado(j);
  }
};

MB.financasMes = S => {
  MB.evoluirMes(S);
  const folhas = MB.folhas ? MB.folhas(S) : {};
  for (const c of Object.values(S.clubes)) {
    if (c.div === "D") continue;
    const folha = folhas[c.id] != null ? folhas[c.id] : MB.sum(MB.elenco(S, c.id).map(j => j.sal));
    const receita = folha * (0.92 + c.rep / 12000) + Math.pow(c.rep / 1000, 3) * 12000;
    c.caixa += Math.round(receita - folha);
    if (c.id === S.clubeId) {
      c.ultMes = { folha, receita: Math.round(receita) };
    }
  }
};

// proxima data em que ha jogos
MB.proximaDataComJogos = S => {
  const ds = Object.keys(S.agenda).filter(d => d >= S.data && S.agenda[d].some(id => !S.jogos[id].jogado)).sort();
  return ds[0] || null;
};

MB.temporadaAcabou = S => !Object.values(S.jogos).some(g => !g.jogado) && ["CDB", "LIB", "SULA"].concat(MB.EST_IDS || [], MB.EXTRA_IDS || []).every(k => !S.comps[k] || S.comps[k].campeao != null);

// avanca ate o proximo jogo do usuario (ou evento). Retorna {tipo:'jogo', jogo} | {tipo:'fim'} | {tipo:'parada', motivo}
MB.avancar = (S, maxDias = 60) => {
  for (let k = 0; k < maxDias; k++) {
    const hoje = (S.agenda[S.data] || []).map(id => S.jogos[id]).filter(g => !g.jogado);
    const meu = hoje.find(g => g.m === S.clubeId || g.v === S.clubeId);
    const px = MB.proximoJogoDoClube(S, S.clubeId, S.data);
    if (px && px.data <= MB.addDias(S.data, 3)) MB.imprensaPreJogo(S, px);
    if (px && px.data <= MB.addDias(S.data, 5) && MB.promoverJogo) MB.promoverJogo(S, px);
    // grandes jogos dos outros clubes, dois dias antes
    let nOut = 0;
    for (const id of S.agenda[MB.addDias(S.data, 2)] || []) {
      const og = S.jogos[id];
      if (nOut >= 1 || og.m === S.clubeId || og.v === S.clubeId || og.jogado || MB.rnd() < 0.5) continue;
      if (MB.imprensaPreJogo(S, og, true)) nOut++;
    }
    if (hoje.length) {
      const jogados = MB.jogarDia(S, true);
      MB.imprensaDia(S, jogados);
    }
    if (meu) return { tipo: "jogo", jogo: meu };
    const novas = MB.atualizarCopas(S);
    MB.imprensaCopas(S, novas);
    if (MB.temporadaAcabou(S)) return { tipo: "fim" };
    const msgsAntes = S.caixaEntrada.filter(m => !m.lida && m.acao).length;
    MB.fimDoDia(S);
    if (S.caixaEntrada.filter(m => !m.lida && m.acao).length > msgsAntes) return { tipo: "parada", motivo: "Você tem uma mensagem aguardando resposta." };
    if (!MB.proximaDataComJogos(S) && !MB.temporadaAcabou(S)) { const n = MB.atualizarCopas(S); MB.imprensaCopas(S, n); }
  }
  return { tipo: "parada", motivo: "" };
};

// depois do jogo do usuario
// avisos do departamento medico e de suspensao depois do jogo do usuario
MB.avisosPosJogo = (S, g, P) => {
  const tm = P.t.find(t => t.id === S.clubeId);
  if (!tm) return;
  const meus = MB.jogosDoClube(S, S.clubeId).filter(x => !x.jogado && x.id !== g.id);
  for (const x of tm.campo) {
    const j = S.jogadores[x.id];
    if (!j) continue;
    if (x.lesionado && j.lesao > 0) {
      const volta = MB.addDias(S.data, j.lesao);
      const perde = meus.filter(y => y.data < volta).length;
      const grav = j.lesao <= 7 ? "lesão leve" : j.lesao <= 21 ? "lesão muscular" : "lesão grave";
      MB.mensagem(S, "Departamento médico", `${j.n} se lesionou`, `${j.n} sofreu uma ${grav} contra o ${S.clubes[g.m === S.clubeId ? g.v : g.m].curto} e fica cerca de ${j.lesao} dias fora. Previsão de volta: ${MB.fmtData(volta)}. Deve perder ${perde} ${perde === 1 ? "jogo" : "jogos"}.`);
      MB.noticia(S, "dm", `${j.n} sofre ${grav} e desfalca o ${S.clubes[S.clubeId].curto}`, `O departamento médico estima ${j.lesao} dias de recuperação. ${perde ? `Ele deve perder ${perde} ${perde === 1 ? "jogo" : "jogos"}.` : "Ele não deve perder jogos."}`, { jogador: j.id, clube: S.clubeId });
    }
    // suspensoes e julgamentos: avisos em disciplina.js (MB.cartoesDoJogo / MB.julgar)
  }
  // fadiga: avisa quem esta no limite (risco de lesao)
  const cansados = MB.elenco(S, S.clubeId).filter(j => (j.fad || 0) > 26 && !j.lesao).sort((a, b) => b.fad - a.fad).slice(0, 4);
  if (cansados.length && (!S.ultAvisoFad || S.ultAvisoFad <= MB.addDias(S.data, -10))) {
    S.ultAvisoFad = S.data;
    MB.mensagem(S, "Preparador físico", "Jogadores com desgaste alto", `${cansados.map(j => j.n).join(", ")} ${cansados.length > 1 ? "estão" : "está"} com carga alta de jogos e risco maior de lesão. Sugiro poupar no próximo jogo.`);
  }
};

MB.depoisDoMeuJogo = (S, g, P) => {
  MB.posJogo(S, g, P);
  MB.avisosPosJogo(S, g, P);
  const meu = g.m === S.clubeId ? 0 : 1;
  const gp = meu === 0 ? g.gm : g.gv, gc = meu === 0 ? g.gv : g.gm;
  let res = gp > gc ? "v" : gp < gc ? "d" : "e";
  if (g.pm != null) res = (meu === 0 ? g.pm > g.pv : g.pv > g.pm) ? "v" : "d";
  S.tecnico.jogos++; S.tecnico[res]++;
  if (MB.ajustarConfianca) MB.ajustarConfianca(S, g, res);
  else { const peso = { A: 1, B: 1, C: 1, CDB: 1.3, LIB: 1.5, SULA: 1.1 }[g.comp] || 1; S.confianca = MB.clamp(S.confianca + peso * (res === "v" ? 3 : res === "e" ? -0.5 : -3.5), 0, 100); }
  MB.imprensaMeuJogo(S, g, P, res);
  if (MB.entrevistasJogadores) MB.entrevistasJogadores(S, g, P, res);
  if (MB.posPromocao) MB.posPromocao(S, g, res);
  MB.imprensaCopas(S, MB.atualizarCopas(S));      // sem isso, a fase seguinte e a eliminacao nao viravam noticia
  // so passa o dia se nao houver outro jogo do usuario hoje
  const outro = (S.agenda[S.data] || []).some(id => !S.jogos[id].jogado && (S.jogos[id].m === S.clubeId || S.jogos[id].v === S.clubeId));
  if (!outro) MB.fimDoDia(S);
  // ultimato: depois do 1o turno da liga, campanha longe da meta encerra o trabalho
  const cdiv = S.clubes[S.clubeId].div, obj = S.temporada.objetivo;
  if (S.ultimato && g.comp === cdiv && obj) {
    const t = MB.tabela(S, cdiv), pos = t.findIndex(x => x.c === S.clubeId) + 1;
    if (t[pos - 1] && t[pos - 1].j >= Math.floor((t.length - 1)) && pos > obj.pos + 3) {
      MB.mensagem(S, "Diretoria", "Fim do ultimato", `O primeiro turno terminou com o ${S.clubes[S.clubeId].curto} em ${pos}º, longe da meta (${obj.texto}). A diretoria encerra o seu trabalho.`);
      return "demitido";
    }
    if (t[pos - 1] && t[pos - 1].j >= t.length - 1) S.ultimato = null;      // passou pelo turno: ultimato encerrado
  }
  if (S.confianca <= (S.ultimato ? 20 : 8)) return "demitido";
  return res;
};

// ---------- mercado ----------
MB.precoPedido = (S, j) => {
  const c = S.clubes[j.c];
  const titular = MB.elenco(S, j.c).sort((a, b) => MB.ovr(b) - MB.ovr(a)).slice(0, 14).some(x => x.id === j.id);
  return Math.round(j.valor * (titular ? 1.35 : 1.05) * (c && c.div === "EXT" ? 1.1 : 1) / 1e4) * 1e4;
};

MB.proposta = (S, jogadorId, valor, salario, anos = 3) => {
  const j = S.jogadores[jogadorId], meu = S.clubes[S.clubeId], dono = S.clubes[j.c];
  if (!MB.janelaAberta(S)) return { ok: false, msg: "A janela de transferências está fechada." };
  if (j.c === S.clubeId) return { ok: false, msg: "Ele já é seu jogador." };
  if (j.emp) return { ok: false, msg: `${MB.apelido(j.n)} está emprestado ao ${dono.curto}; o dono é o ${S.clubes[j.emp.dono].curto}.` };
  if (valor > meu.caixa) return { ok: false, msg: "Não há dinheiro em caixa para essa proposta." };
  if (MB.elenco(S, S.clubeId).length >= 40) return { ok: false, msg: "Elenco cheio (máximo 40)." };
  const pedido = MB.precoPedido(S, j);
  if (valor < pedido * 0.92) return { ok: false, msg: `O ${dono.curto} recusou. Pedem algo perto de ${MB.dinheiro(pedido)}.`, pedido };
  const atrativo = meu.rep / Math.max(1, dono.rep);
  const salMin = j.sal * (atrativo >= 1 ? 1.05 : 1.25 / Math.max(0.5, atrativo));
  if (salario < salMin) return { ok: false, msg: `Clube aceitou, mas ${MB.apelido(j.n)} quer salário de pelo menos ${MB.dinheiro(Math.ceil(salMin / 1000) * 1000)}/mês.`, salMin };
  meu.caixa -= valor; dono.caixa += valor;
  MB.mudarClube(S, j, S.clubeId);
  j.sal = Math.round(salario / 1000) * 1000; j.moral = 85; j.contrato = S.ano + Math.max(1, Math.min(5, anos));
  MB.noticia(S, "transferencia", `${meu.curto} acerta a contratação de ${j.n}`,
    `O ${meu.curto} pagou ${MB.dinheiro(valor)} ao ${dono.curto} por ${j.n} (${MB.POS_NOMES[j.p].toLowerCase()}, ${j.i} anos).`, { jogador: j.id, clube: S.clubeId });
  return { ok: true, msg: `Negócio fechado! ${j.n} é reforço do ${meu.curto}.` };
};

MB.mudarClube = (S, j, novo) => {
  const ant = j.c;
  if (S.porClube[ant]) S.porClube[ant] = S.porClube[ant].filter(id => id !== j.id);
  j.c = novo;
  if (novo != null) (S.porClube[novo] = S.porClube[novo] || []).push(j.id);
  for (const cid of [ant, novo]) if (cid != null && S.clubes[cid] && S.clubes[cid].escalacao) S.clubes[cid].escalacao = S.clubes[cid].escalacao.filter(x => x !== j.id);
};

MB.venderJogador = (S, msgId, aceitar) => {
  const m = S.caixaEntrada.find(x => x.id === msgId);
  if (!m || !m.acao) return;
  const { jogador, clube, valor } = m.acao;
  m.lida = true; m.acao = null;
  const j = S.jogadores[jogador];
  if (!aceitar || !j || j.c !== S.clubeId) { m.texto += " (Proposta recusada.)"; if (j) j.moral = MB.clamp(j.moral - 5, 10, 100); return; }
  S.clubes[S.clubeId].caixa += valor; S.clubes[clube].caixa -= valor;
  MB.mudarClube(S, j, clube);
  m.texto += " (Venda aceita.)";
  MB.noticia(S, "transferencia", `${S.clubes[clube].curto} contrata ${j.n}`, `O ${S.clubes[S.clubeId].curto} vendeu ${j.n} por ${MB.dinheiro(valor)}.`, { jogador: j.id, clube: S.clubeId });
  MB.completarElenco(S, S.clubeId);
};

// movimentacao da IA durante a janela
MB.mercadoIA = S => {
  if (MB.chance(0.09)) {
    // proposta por um jogador do usuario
    const meus = MB.elenco(S, S.clubeId).filter(j => MB.ovr(j) >= 62 && !j.emp);
    if (meus.length && !S.caixaEntrada.some(m => m.acao && !m.lida)) {
      const j = MB.weighted(meus.map(x => [x.valor, x]));
      const comprador = MB.pick(Object.values(S.clubes).filter(c => c.id !== S.clubeId && c.rep >= S.clubes[S.clubeId].rep * 0.8 && c.div !== "D" && c.caixa > j.valor));
      if (comprador) {
        const valor = Math.round(j.valor * (0.85 + MB.rnd() * 0.5) / 1e5) * 1e5;
        MB.mensagem(S, MB.nomeComPais(comprador), `Proposta por ${j.n}`, `O ${MB.nomeComPais(comprador)} oferece ${MB.dinheiro(valor)} por ${j.n}.`, { tipo: "venda", jogador: j.id, clube: comprador.id, valor });
      }
    }
  }
  if (MB.chance(0.35)) {
    // transferencia entre clubes da IA
    const comprador = MB.pick(Object.values(S.clubes).filter(c => c.id !== S.clubeId && c.div !== "D"));
    const nivel = MB.avg(MB.elenco(S, comprador.id).map(MB.ovr).sort((x, y) => y - x).slice(0, 11)) - 3;
    const alvo = MB.pick(Object.values(S.jogadores).filter(j => j.c != null && !j.emp && j.c !== S.clubeId && j.c !== comprador.id && S.clubes[j.c] && S.clubes[j.c].rep < comprador.rep * 1.1
      && j.valor < comprador.caixa * 0.5 && MB.ovr(j) > nivel && !(MB.bloqueioIA && MB.bloqueioIA(S, j, comprador.id))));   // transferencias.js: estrela/idolo nao vai para rival
    if (alvo) {
      const de = S.clubes[alvo.c];
      const fat = MB.fatoresPreco ? MB.fatoresPreco(S, alvo, comprador.id).mult : 1;   // mesmo contexto de preco que vale para o usuario
      const valor = Math.round(alvo.valor * fat * (1 + MB.rnd() * 0.3) / 1e5) * 1e5;
      comprador.caixa -= valor; de.caixa += valor;
      MB.mudarClube(S, alvo, comprador.id);
      MB.completarElenco(S, de.id);
      // rodada8 item 11: toda transferencia que envolve Serie A ou B vira noticia, com valor e contrato; entra no "vai e vem" da semana
      if (!alvo.contrato || alvo.contrato <= S.ano) alvo.contrato = S.ano + MB.weighted([[2, 2], [3, 3], [2, 4], [1, 5]]);
      const AB = ["A", "B"].includes(comprador.div) || ["A", "B"].includes(de.div);
      if (AB || MB.ovr(alvo) >= 70) {
        MB.noticia(S, "transferencia", `${comprador.curto} anuncia ${alvo.n}`,
          `${alvo.n} (${alvo.p}, ${alvo.i} anos) deixa o ${de.curto} e assina com o ${comprador.curto} até dezembro de ${alvo.contrato}. Valor da negociação: ${MB.dinheiro(valor)}.`, { jogador: alvo.id });
        (S.vaiVem = S.vaiVem || []).push({ d: S.data, j: alvo.id, de: de.id, para: comprador.id, v: valor });
      }
    }
  }
  // rodada8 item 11: sondagens (rumores que podem nao se concretizar)
  if (MB.chance(0.12)) {
    const grandes = Object.values(S.clubes).filter(c => c.id !== S.clubeId && ["A"].includes(c.div) && c.caixa > 0);
    const comprador = MB.pick(grandes);
    if (comprador) {
      const alvo = MB.pick(Object.values(S.jogadores).filter(j => j.c != null && !j.emp && j.c !== comprador.id && S.clubes[j.c] && ["A", "B"].includes(S.clubes[j.c].div) && MB.ovr(j) >= 70 && j.valor < comprador.caixa));
      if (alvo) {
        const de = S.clubes[alvo.c];
        MB.noticia(S, "transferencia", MB.pick([`${comprador.curto} sonda ${alvo.n}`, `Mercado: ${comprador.curto} de olho em ${alvo.n}`, `${alvo.n} na mira do ${comprador.curto}`]),
          MB.pick([`O ${comprador.curto} fez uma consulta ao ${de.curto} sobre ${alvo.n}. Por enquanto, não há proposta oficial.`,
            `Segundo a imprensa, o ${comprador.curto} avalia uma proposta por ${alvo.n}, do ${de.curto}. O jogador é avaliado em ${MB.dinheiro(alvo.valor)}.`,
            `${alvo.n} agrada à comissão técnica do ${comprador.curto}. O ${de.curto} só aceita negociar por um valor perto de ${MB.dinheiro(Math.round(alvo.valor * 1.3 / 1e5) * 1e5)}.`]), { jogador: alvo.id, rumor: true });
      }
    }
  }
};

// ---------- virada de temporada ----------
MB.novaTemporada = S => {
  const cl = MB.classificacao(S);
  const ano = S.ano;
  const T = S.temporada;
  const campeoes = { A: cl.campeoes.A, B: cl.campeoes.B, C: cl.campeoes.C, CDB: S.comps.CDB.campeao, LIB: S.comps.LIB.campeao, SULA: S.comps.SULA.campeao };
  for (const id of MB.EST_IDS || []) if (S.comps[id] && S.comps[id].campeao != null) campeoes[id] = S.comps[id].campeao;
  const minhaPos = MB.tabela(S, S.clubes[S.clubeId].div).findIndex(x => x.c === S.clubeId) + 1;
  S.historico.push({ ano, campeoes, minhaPos, div: S.clubes[S.clubeId].div, artilheiro: MB.artilheiros(S, "A")[0] || null });
  for (const k in campeoes) if (campeoes[k] === S.clubeId) S.tecnico.titulos.push(`${MB.COMP_NOMES[k]} ${ano}`);
  // premios
  const premio = { A: 48e6, B: 6e6, C: 2e6, CDB: 78e6, LIB: 120e6, SULA: 35e6, PAU: 5e6, CAR: 3e6, MIN: 2.5e6, GAU: 2.5e6 };
  for (const k in campeoes) if (campeoes[k] != null && S.clubes[campeoes[k]]) S.clubes[campeoes[k]].caixa += premio[k] || 1e6;
  // sobe e desce
  const setDiv = (ids, div) => ids.forEach(id => { const c = S.clubes[id]; c.pos_ant = MB.tabela(S, c.div).findIndex(x => x.c === id) + 1; c.div = div; });
  for (const id of S.comps.A.clubes) S.clubes[id].pos_ant = MB.tabela(S, "A").findIndex(x => x.c === id) + 1;
  setDiv(cl.caemB, "B"); setDiv(cl.sobemA, "A"); setDiv(cl.caemC, "C"); setDiv(cl.sobemB, "B"); setDiv(cl.caemD, "D");
  const dClubs = Object.values(S.clubes).filter(c => c.div === "D").sort((a, b) => b.rep * (0.6 + MB.rnd()) - a.rep * (0.6 + MB.rnd()));
  const sobemD = dClubs.filter(c => !cl.caemD.includes(c.id)).slice(0, 4).map(c => c.id);
  sobemD.forEach(id => { S.clubes[id].div = "C"; MB.completarElenco(S, id); });
  if (MB.registrarTemporadas) MB.registrarTemporadas(S, ano);
  if (MB.aposentarAnunciados) MB.aposentarAnunciados(S, ano + 1);
  if (MB.contratosNovaTemporada) MB.contratosNovaTemporada(S, ano + 1);
  // evolucao dos jogadores
  for (const id in S.jogadores) {
    const j = S.jogadores[id];
    if (j.c == null) continue;
    j.i++;
    if (j.c === S.clubeId) j.ovrIni = MB.ovr(j);
    j.est = { j: 0, g: 0, a: 0, notas: 0, am: 0, vm: 0 };
    j.amarelos = 0; j.susp = 0; j.disc = {};          // cartoes e suspensoes zeram com o fim das competicoes
    j.valor = MB.valorMercado(j);
    if (MB.deveAposentar ? MB.deveAposentar(S, j, ano + 1) : (j.i >= 39 || (j.i >= 35 && MB.chance((j.i - 34) * 0.18)))) {
      const clube = j.c;
      if (clube === S.clubeId && MB.ovr(j) >= 70) MB.noticia(S, "aposentadoria", `${j.n} anuncia aposentadoria`, `Aos ${j.i} anos, ${j.n} pendura as chuteiras.`, { jogador: j.id });
      MB.mudarClube(S, j, null);
      j.aposentado = true;
    }
  }
  if (MB.safraBase) MB.safraBase(S);   // garotos da base (ciclo.js)
  if (MB.enxugarElencosIA) MB.enxugarElencosIA(S, ano + 1);
  for (const c of Object.values(S.clubes)) {
    if (c.div === "D") continue;
    if (!MB.safraBase) for (let k = 0; k < 2; k++) MB.novoJogador(S, c.id, MB.pick(["ZAG", "MC", "ATA", "VOL", "LD", "LE", "MEI", "GOL", "PD", "PE"]),
      Math.max(40, MB.avg(MB.elenco(S, c.id).map(j => j.ca)) * (0.55 + MB.rnd() * 0.15)), MB.rint(16, 18)).base = c.id;
    MB.completarElenco(S, c.id);
    c.escalacao = null;
  }
  if (MB.limparMundo) MB.limparMundo(S);
  // continentais
  // os 2 ultimos brasileiros classificados pelo Brasileirao jogam a pre-Libertadores (como Botafogo e Bahia em 2026)
  const cont = MB.montarContinentais(S, cl.lib, cl.sula, MB.preDaClassificacao(S, cl.lib));
  S.ano = ano + 1;
  S.data = `${S.ano}-01-05`;
  MB.criarTemporada(S, S.ano, cont);
  if (MB.prepararPre) MB.prepararPre(S);
  S.temporada.objetivo = MB.objetivo(S, S.clubeId);
  if (!MB.aplicarBalanco) S.confianca = MB.clamp(S.confianca + 10, 0, 100);
  MB.noticia(S, "temporada", `Começa a temporada ${S.ano}`, `Meta da diretoria do ${S.clubes[S.clubeId].curto}: ${S.temporada.objetivo.texto}.`);
};

MB.artilheiros = (S, comp) => {
  const cont = {};
  for (const g of Object.values(S.jogos)) if (g.jogado && g.comp === comp && g.gols) for (const x of g.gols) cont[x.j] = (cont[x.j] || 0) + 1;
  return Object.entries(cont).sort((a, b) => b[1] - a[1]).slice(0, 15).map(([id, n]) => ({ id: +id, n, nome: S.jogadores[id] ? S.jogadores[id].n : "?", c: S.jogadores[id] ? S.jogadores[id].c : null }));
};
