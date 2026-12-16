// Rodada 6 (06/12/2026): regras novas que nao cabem num arquivo so.
// - classicos de verdade e manchetes sem repeticao (item 9)
// - caixa de entrada: relatorio semanal do DM e da preparacao fisica, categorias (item 4)
// - emprestimos: emprestado continua visivel, pedir retorno, lista de emprestimo com propostas (itens 14 e 15)
// - formacao que encaixa no elenco (item 7)
// - elencos inchados: IA empresta o excedente; diretor sugere ao usuario (item 8)
// - lista de observados (item 10)
(() => {
  const nomeJ = j => MB.apelido ? MB.apelido(j.n) : j.n;
  const arred = v => v >= 1e6 ? Math.round(v / 1e5) * 1e5 : Math.round(v / 1e4) * 1e4;

  // ---------------- classicos ----------------
  // pares de rivais (ids do banco). Nome do classico quando ele tem um nome consagrado.
  const RIV = [
    [4058, 4092, "Fla-Flu"], [4058, 1663, "Clássico dos Milhões"], [4058, 1783, "clássico"], [4092, 1663, "Clássico dos Gigantes"],
    [4092, 1783, "Clássico Vovô"], [1663, 1783, "Clássico da Amizade"],
    [2727, 8542, "Derby"], [2727, 9442, "Majestoso"], [2727, 5473, "Clássico Alvinegro"], [8542, 9442, "Choque-Rei"],
    [8542, 5473, "Clássico da Saudade"], [9442, 5473, "San-São"], [8948, 4647, "Dérbi Campineiro"],
    [4586, 5396, "Gre-Nal"], [5689, 2309, "Ca-Ju"], [1016, 2833, "Clássico Mineiro"], [660, 1016, "clássico"], [660, 2833, "clássico"],
    [1021, 2733, "Atletiba"], [1227, 2552, "Ba-Vi"], [8505, 7792, "Clássico dos Clássicos"], [8505, 5731, "Clássico das Multidões"],
    [7792, 5731, "Clássico das Emoções"], [2318, 4132, "Clássico-Rei"], [9475, 8642, "Re-Pa"], [4465, 2654, "Clássico Goiano"],
    [4465, 1007, "clássico"], [1007, 2654, "clássico"], [1075, 4021, "Clássico da Ilha"], [2077, 2087, "Clássico das Multidões"],
    [56, 663, "Clássico-Rei"],
  ];
  const mapa = {};
  for (const [a, b, n] of RIV) { mapa[a + "-" + b] = n; mapa[b + "-" + a] = n; }
  // null se nao e classico; senao o nome ("Fla-Flu") ou "clássico"
  MB.classico = (a, b) => mapa[a + "-" + b] || null;
  MB.rivais = id => RIV.filter(r => r[0] === id || r[1] === id).map(r => r[0] === id ? r[1] : r[0]);

  // manchete sem repetir o mesmo modelo em 14 dias: modelos = [[chave, texto]]
  MB.manchete = (S, modelos) => {
    S.manchUsadas = S.manchUsadas || {};
    const lim = MB.addDias(S.data, -14);
    const livres = modelos.filter(([k]) => !S.manchUsadas[k] || S.manchUsadas[k] < lim);
    const [k, t] = MB.pick(livres.length ? livres : modelos);
    S.manchUsadas[k] = S.data;
    return t;
  };

  // ---------------- caixa de entrada ----------------
  // avisos de rotina viram um relatorio semanal (segunda-feira)
  const ROTINA = (de, tit) => (de === "Departamento médico" && / está liberado$/.test(tit)) || (de === "Preparador físico" && /desgaste alto/.test(tit));
  const msgOrig = MB.mensagem;
  MB.mensagem = (S, de, titulo, texto, acao) => {
    if (!acao && S && S.clubeId != null && ROTINA(de, titulo)) {
      (S.relSem = S.relSem || []).push({ de, titulo, texto, data: S.data });
      return;
    }
    return msgOrig(S, de, titulo, texto, acao);
  };
  MB.relatorioSemanal = (S, forcar) => {
    const itens = S.relSem || [];
    const dm = MB.elenco(S, S.clubeId).filter(j => j.lesao > 0).sort((a, b) => b.lesao - a.lesao);
    const cans = MB.elenco(S, S.clubeId).filter(j => (j.fad || 0) > 22 && !j.lesao).sort((a, b) => b.fad - a.fad).slice(0, 6);
    if (!itens.length && !forcar) return;
    const lib = itens.filter(x => /liberado/.test(x.titulo)).map(x => x.titulo.replace(/ está liberado$/, ""));
    const partes = [];
    if (lib.length) partes.push(`Liberados pelo DM: ${lib.join(", ")}.`);
    partes.push(dm.length ? `No departamento médico: ${dm.map(j => `${j.n} (volta em cerca de ${j.lesao} ${j.lesao === 1 ? "dia" : "dias"})`).join(", ")}.` : "Ninguém no departamento médico.");
    if (cans.length) partes.push(`Carga alta de jogos, com risco maior de lesão: ${cans.map(j => j.n).join(", ")}. Sugestão: poupar no próximo jogo.`);
    msgOrig(S, "Departamento médico e físico", `Relatório semanal: ${dm.length ? MB.pl(dm.length, "lesionado") : "elenco sem lesões"}${cans.length ? ", " + MB.pl(cans.length, "jogador") + " em desgaste" : ""}`, partes.join(" "));
    S.relSem = [];
  };
  const fimOrig = MB.fimDoDia;
  MB.fimDoDia = S => {
    const r = fimOrig(S);
    if (S.relSem && S.relSem.length && new Date(S.data + "T12:00:00Z").getUTCDay() === 1) MB.relatorioSemanal(S);
    return r;
  };
  // categoria da mensagem para as abas
  MB.catMsg = m => {
    if (m.acao && !m.lida) return "acao";
    const de = (m.de || "").toLowerCase(), t = (m.titulo || "").toLowerCase();
    if (m.acao && /venda|emp|neg/.test(m.acao.tipo || "")) return "mercado";
    if (/diretoria|presidente|conselho|diretor/.test(de)) return "diretoria";
    if (/proposta|empréstimo|transfer|contrat|janela/.test(t)) return "mercado";
    if (/médico|físico|preparador|jurídico|futebol|base|auxiliar/.test(de)) return "time";
    return "mercado";
  };

  // ---------------- emprestimos ----------------
  MB.emprestados = S => Object.values(S.jogadores).filter(j => j.emp && j.emp.dono === S.clubeId && j.c !== S.clubeId);
  // clube que receberia o jogador por emprestimo (onde ele seja titular)
  MB.ofertaEmprestimo = (S, j, ate) => {
    const meu = S.clubes[S.clubeId];
    const fim = ate === "meio" ? `${S.ano}-06-30` : (S.temporada.fim || `${S.ano}-12-15`);
    const nivel = MB.ovr(j);
    const destinos = Object.values(S.clubes).filter(c => c.id !== S.clubeId && ["A", "B", "C"].includes(c.div) && MB.elenco(S, c.id).length < 36 && c.rep <= meu.rep * 1.05)
      .map(c => { const el = MB.elenco(S, c.id).filter(x => x.p === j.p || (x.alt || []).includes(j.p)).map(MB.ovr).sort((a, b) => b - a);
        const titular = el.length < 2 || nivel >= el[Math.min(1, el.length - 1)] - 1;
        return { c, titular, nota: (titular ? 100 : 0) + c.rep / 100 }; })
      .filter(x => x.titular).sort((a, b) => b.nota - a.nota);
    if (!destinos.length) return null;
    return { dest: MB.pick(destinos.slice(0, 4)).c, fim, pct: MB.clamp(0.5 + (nivel - 60) * 0.02, 0.4, 1) };
  };
  // fecha o emprestimo com uma oferta ja escolhida (proposta da caixa ou "emprestar ja")
  MB.fecharEmprestimoSaida = (S, j, of) => {
    const meu = S.clubes[S.clubeId], dest = of.dest;
    j.emp = { dono: S.clubeId, ate: of.fim, pct: of.pct, desde: S.data, jIni: (j.est && j.est.j) || 0 };
    MB.mudarClube(S, j, dest.id);
    (S.emprestimos = S.emprestimos || []).push(j.id);
    delete j.aVenda; delete j.aEmp;
    if (S.clubes[S.clubeId].escalacao) S.clubes[S.clubeId].escalacao = S.clubes[S.clubeId].escalacao.map(x => x === j.id ? null : x);
    MB.noticia(S, "transferencia", `${j.n} é emprestado ao ${dest.curto}`, `O ${meu.curto} emprestou ${j.n} ao ${dest.curto} até ${MB.fmtData(of.fim)}. O ${dest.curto} paga ${Math.round(of.pct * 100)}% do salário.`, { jogador: j.id, clube: S.clubeId });
    return { ok: true, msg: `${nomeJ(j)} foi emprestado ao ${dest.curto} até ${MB.fmtData(of.fim)}. Eles pagam ${Math.round(of.pct * 100)}% do salário. Se foi engano, use "Pedir retorno" na ficha dele.` };
  };
  MB.emprestarSaida = (S, id, ate, of) => {
    const j = S.jogadores[id];
    if (!j || j.c !== S.clubeId || j.emp) return { ok: false, msg: "Jogador não disponível para empréstimo." };
    if (!MB.janelaAberta(S)) return { ok: false, msg: "A janela de transferências está fechada. Coloque-o na lista de empréstimo: as propostas chegam quando a janela abrir." };
    const fim = ate === "meio" ? `${S.ano}-06-30` : (S.temporada.fim || `${S.ano}-12-15`);
    if (fim <= MB.addDias(S.data, 20)) return { ok: false, msg: "Prazo curto demais: escolha até o fim da temporada." };
    of = of || MB.ofertaEmprestimo(S, j, ate);
    if (!of) return { ok: false, msg: `Nenhum clube se interessou em ${nomeJ(j)} por empréstimo agora. Tente a lista de empréstimo ou a de transferências.` };
    return MB.fecharEmprestimoSaida(S, j, of);
  };
  // lista de emprestimo: as propostas chegam na caixa
  MB.listarEmprestimo = (S, id, ate) => {
    const j = S.jogadores[id];
    if (!j || j.c !== S.clubeId || j.emp) return { ok: false, msg: "Só dá para listar jogadores do seu elenco." };
    if (ate === null) { delete j.aEmp; return { ok: true, msg: `${nomeJ(j)} saiu da lista de empréstimo.` }; }
    j.aEmp = { ate: ate || "fim", desde: S.data };
    return { ok: true, msg: `${nomeJ(j)} está na lista de empréstimo. ${MB.janelaAberta(S) ? "As propostas chegam na caixa de entrada." : "As propostas chegam quando a janela abrir."}` };
  };
  // regra do retorno antecipado
  MB.avaliarRetorno = (S, j) => {
    if (!j || !j.emp || j.emp.dono !== S.clubeId || j.c === S.clubeId) return { ok: false, msg: "Esse jogador não está emprestado por você." };
    const novo = S.clubes[j.c];
    const jogosLa = ((j.est && j.est.j) || 0) - (j.emp.jIni || 0);
    const engano = j.emp.desde && (S.data <= MB.addDias(j.emp.desde, 7) || jogosLa <= 0) && S.data <= MB.addDias(j.emp.desde, 30);
    if (engano) return { ok: true, gratis: true, custo: 0, msg: `Acordo desfeito sem custo: ${nomeJ(j)} ainda não estreou pelo ${novo.curto}.` };
    if (!MB.janelaAberta(S)) return { ok: false, msg: `O ${novo.curto} só aceita conversar sobre a volta com a janela aberta.` };
    const rank = MB.elenco(S, novo.id).sort((a, b) => MB.ovr(b) - MB.ovr(a)).findIndex(x => x.id === j.id);
    if (rank >= 0 && rank < 11) {
      const meses = Math.max(1, Math.round((new Date(j.emp.ate) - new Date(S.data)) / (30 * 86400e3)));
      const custo = arred(j.sal * j.emp.pct * meses * 0.6 + j.valor * 0.03);
      if (jogosLa >= 15) return { ok: false, msg: `O ${novo.curto} recusa: ${nomeJ(j)} é titular absoluto lá (${MB.pl(jogosLa, "jogo")}) e o contrato de empréstimo vai até ${MB.fmtData(j.emp.ate)}.` };
      return { ok: true, custo, msg: `${nomeJ(j)} é titular no ${novo.curto}. Eles liberam a volta mediante compensação de ${MB.dinheiro(custo)}.` };
    }
    return { ok: true, custo: 0, msg: `${nomeJ(j)} quase não joga no ${novo.curto}: eles liberam a volta sem custo.` };
  };
  MB.pedirRetorno = (S, id, aceitaCusto) => {
    const j = S.jogadores[id], av = MB.avaliarRetorno(S, j);
    if (!av.ok) return av;
    const meu = S.clubes[S.clubeId], novo = S.clubes[j.c];
    if (av.custo > 0 && !aceitaCusto) return Object.assign({ precisaConfirmar: true }, av);
    if (av.custo > meu.caixa) return { ok: false, msg: `Falta caixa para a compensação (${MB.dinheiro(av.custo)}).` };
    const titularLa = av.custo > 0;
    meu.caixa -= av.custo; novo.caixa += av.custo;
    delete j.emp;
    S.emprestimos = (S.emprestimos || []).filter(x => x !== j.id);
    MB.mudarClube(S, j, S.clubeId);
    if (j.sat != null && !av.gratis) j.sat = MB.clamp(j.sat + (titularLa ? -10 : 6), 0, 100);
    MB.mensagem(S, "Departamento de futebol", `${j.n} volta de empréstimo`, av.gratis ? `O acordo com o ${novo.curto} foi desfeito. ${j.n} já está de volta e pode ser escalado.` : `${j.n} encerrou o empréstimo com o ${novo.curto} antes do prazo${av.custo ? `, com compensação de ${MB.dinheiro(av.custo)}` : ""}. Ele já pode ser escalado.${titularLa ? " Ele era titular lá e não gostou muito de voltar." : " Ele estava sem espaço lá e gostou de voltar."}`);
    MB.noticia(S, "transferencia", `${j.n} volta ao ${meu.curto} antes do fim do empréstimo`, `O ${meu.curto} pediu e o ${novo.curto} liberou ${j.n}${av.custo ? `, mediante compensação de ${MB.dinheiro(av.custo)}` : ""}.`, { jogador: j.id, clube: S.clubeId });
    return { ok: true, msg: `${nomeJ(j)} está de volta${av.custo ? ` (compensação de ${MB.dinheiro(av.custo)})` : ""}.` };
  };
  // propostas de emprestimo para quem esta na lista (todo dia de janela aberta)
  const mercOrig = MB.mercadoIA;
  MB.mercadoIA = S => {
    mercOrig(S);
    const pend = S.caixaEntrada.filter(m => m.acao && m.acao.tipo === "empSaida" && !m.lida);
    if (pend.length >= 3) return;
    const lista = MB.elenco(S, S.clubeId).filter(j => j.aEmp && !j.emp && !pend.some(m => m.acao.jogador === j.id) && !(j.aEmp.espera && j.aEmp.espera > S.data));
    if (!lista.length || !MB.chance(Math.min(0.3, 0.07 * lista.length))) return;
    const j = MB.pick(lista), of = MB.ofertaEmprestimo(S, j, j.aEmp.ate);
    if (!of) return;
    MB.mensagem(S, MB.nomeComPais ? MB.nomeComPais(of.dest) : of.dest.curto, `Proposta de empréstimo por ${j.n}`,
      `O ${of.dest.curto} quer ${j.n} emprestado até ${MB.fmtData(of.fim)} e paga ${Math.round(of.pct * 100)}% do salário (${MB.dinheiro(j.sal * of.pct)} por mês). Lá ele deve ser titular.`,
      { tipo: "empSaida", jogador: j.id, clube: of.dest.id, fim: of.fim, pct: of.pct });
  };
  MB.responderEmpSaida = (S, msgId, aceitar) => {
    const m = S.caixaEntrada.find(x => x.id === msgId);
    if (!m || !m.acao || m.acao.tipo !== "empSaida" || m.lida) return { ok: false, msg: "Proposta encerrada." };
    m.lida = true;
    const j = S.jogadores[m.acao.jogador], dest = S.clubes[m.acao.clube];
    if (!aceitar) { m.resposta = "recusada"; if (j && j.aEmp) j.aEmp.espera = MB.addDias(S.data, 14); return { ok: true, msg: `Proposta do ${dest.curto} recusada. ${nomeJ(j)} continua na lista.` }; }
    if (!j || j.c !== S.clubeId || j.emp) return { ok: false, msg: "O jogador não está mais disponível." };
    if (!MB.janelaAberta(S)) return { ok: false, msg: "A janela fechou." };
    m.resposta = "aceita";
    return MB.fecharEmprestimoSaida(S, j, { dest, fim: m.acao.fim, pct: m.acao.pct });
  };

  // ---------------- formacao que encaixa no elenco ----------------
  MB.FORM_TESTE = ["4-3-3", "4-4-2", "4-2-3-1", "4-1-2-1-2", "3-5-2"];
  MB.nivelFormacao = (S, cid, form) => {
    const c = S.clubes[cid], antes = c.tatica;
    c.tatica = Object.assign({}, MB.taticaPadrao(antes), { form }); delete c.tatica.custom;
    const xi = MB.autoEscalar(S, cid), pos = MB.formPos(c.tatica);
    c.tatica = antes;
    const v = MB.avg(xi.map((id, i) => id != null && S.jogadores[id] ? MB.forcaEm(S.jogadores[id], pos[i]) : 0));
    const improv = xi.filter((id, i) => id != null && MB.encaixe(S.jogadores[id], pos[i]) < 0.9).length;
    return { form, v, improv, xi };
  };
  MB.melhorFormacao = (S, cid) => MB.FORM_TESTE.map(f => MB.nivelFormacao(S, cid, f)).sort((a, b) => b.v - a.v);

  // ---------------- elencos inchados ----------------
  // IA: acima de 34, empresta os excedentes (piores, mais velhos e sem jogos) para clubes menores
  MB.enxugarIA = (S, alvo = 32) => {
    const destinos = Object.values(S.clubes).filter(c => ["C", "D", "E"].includes(c.div) && c.pais === "Brasil");
    if (!destinos.length) return 0;
    const fim = (S.temporada && S.temporada.fim) || `${S.ano}-12-15`;
    let n = 0;
    for (const c of Object.values(S.clubes)) {
      if (c.id === S.clubeId || !["A", "B"].includes(c.div)) continue;
      const el = MB.elenco(S, c.id).filter(j => !j.emp);
      if (el.length <= 34) continue;
      const nGol = el.filter(j => j.p === "GOL").length;
      const ordem = el.slice().sort((a, b) => (MB.ovr(a) - a.est.j * 0.3 - (a.i <= 20 ? 3 : 0)) - (MB.ovr(b) - b.est.j * 0.3 - (b.i <= 20 ? 3 : 0)));
      let sobra = el.length - alvo, golFora = 0;
      for (const j of ordem) {
        if (sobra <= 0) break;
        if (j.p === "GOL" && nGol - golFora <= 3) continue;
        const d = MB.pick(destinos.filter(x => MB.elenco(S, x.id).length < 32)) || MB.pick(destinos);
        j.emp = { dono: c.id, ate: fim, pct: 0.5, desde: S.data, jIni: j.est.j };
        MB.mudarClube(S, j, d.id);
        (S.emprestimos = S.emprestimos || []).push(j.id);
        if (j.p === "GOL") golFora++;
        sobra--; n++;
      }
      if (c.escalacao) c.escalacao = null;
    }
    return n;
  };
  // usuario: o diretor sugere quem emprestar (mensagem com acao)
  MB.sugerirEnxugar = S => {
    const el = MB.elenco(S, S.clubeId).filter(j => !j.emp);
    if (el.length <= 34) return;
    const xi = new Set(MB.autoEscalar(S, S.clubeId));
    const cnt = {}; for (const j of el) cnt[j.p] = (cnt[j.p] || 0) + 1;
    const minimo = { GOL: 3, ZAG: 4, LD: 2, LE: 2, VOL: 3, MC: 3, MEI: 2, PD: 1, PE: 1, ATA: 3 };
    const cands = el.filter(j => !xi.has(j.id)).sort((a, b) => (MB.ovr(a) - (a.i <= 20 ? 4 : 0)) - (MB.ovr(b) - (b.i <= 20 ? 4 : 0)));
    const sug = [];
    for (const j of cands) {
      if (sug.length >= el.length - 30) break;
      if ((cnt[j.p] || 0) <= (minimo[j.p] || 2)) continue;
      cnt[j.p]--; sug.push(j.id);
    }
    if (!sug.length) return;
    const nomes = sug.map(id => S.jogadores[id]).map(j => `${j.n} (${j.p}, ${j.i})`);
    MB.mensagem(S, "Diretor de futebol", `Elenco com ${el.length} jogadores: sugiro emprestar ${sug.length}`,
      `Temos ${el.length} atletas, e o ideal é trabalhar com 30 a 32. Muita gente vai passar o ano sem jogar, e a folha pesa. Sugiro colocar na lista de empréstimo: ${nomes.join(", ")}. Com a lista, as propostas chegam aqui na caixa e você decide cada uma.`,
      { tipo: "enxugar", jogadores: sug });
  };
  MB.decidirEnxugar = (S, msgId, jid, listar) => {
    const m = S.caixaEntrada.find(x => x.id === msgId);
    if (!m || !m.acao || m.acao.tipo !== "enxugar") return { msg: "Sugestão encerrada." };
    const ids = jid == null ? m.acao.jogadores.slice() : [jid];
    const msgs = [];
    for (const id of ids) { if (listar) msgs.push(MB.listarEmprestimo(S, id, "fim").msg); m.acao.jogadores = m.acao.jogadores.filter(x => x !== id); }
    if (!m.acao.jogadores.length) m.lida = true;
    return { msg: listar ? (ids.length === 1 ? msgs[0] : `${MB.pl(ids.length, "jogador")} na lista de empréstimo.`) : "Ok, ele fica." };
  };
  // mundo novo e virada de temporada
  const criarOrig = MB.criarMundo;
  MB.criarMundo = (...a) => {
    const S = criarOrig(...a); MB.limparNomes(S); MB.enxugarIA(S);
    const u = S.clubes[S.clubeId], best = MB.melhorFormacao(S, S.clubeId)[0];
    if (best && best.v - MB.nivelFormacao(S, S.clubeId, u.tatica.form).v >= 1) u.tatica.form = best.form;
    u.formRevista = true;
    MB.sugerirEnxugar(S); S.r6 = 1; return S;
  };
  const novaOrig = MB.novaTemporada;
  MB.novaTemporada = S => { const r = novaOrig(S); MB.enxugarIA(S); MB.sugerirEnxugar(S); return r; };
  // save antigo
  MB.migrarR6 = S => { MB.limparNomes(S); if (S.r6) return; S.r6 = 1; MB.enxugarIA(S); };
  // nomes do banco com espaco sobrando ("Thalys ", "Piero  Guzmán"): limpa no mundo novo e ao carregar o save
  MB.limparNomes = S => { let n = 0; for (const j of Object.values(S.jogadores)) if (typeof j.n === "string") { const c = j.n.trim().replace(/\s+/g, " "); if (c !== j.n) { j.n = c; n++; } } return n; };
  // texto de noticia e mensagem sem ponto duplo ("Barcelona G.. Valor"); reticencias ficam
  const semPontoDuplo = t => typeof t === "string" ? t.replace(/([^.])\.\.(?!\.)/g, "$1.") : t;
  const notOrig = MB.noticia;
  const fixT = t => MB.artigos ? MB.artigos(semPontoDuplo(t)) : semPontoDuplo(t);
  MB.noticia = (S, tipo, titulo, texto, ...r) => notOrig(S, tipo, fixT(titulo), fixT(texto), ...r);
  const msgOrig8 = MB.mensagem;
  MB.mensagem = (S, de, titulo, texto, ...r) => msgOrig8(S, de, fixT(titulo), fixT(texto), ...r);
  // telas e modais (MB.ui vem do telas.js, carregado depois): artigo feminino em tudo que aparece
  if (typeof document !== "undefined") document.addEventListener("DOMContentLoaded", () => {
    const U = MB.ui; if (!U || U._artigos) return; U._artigos = true;
    for (const k of ["tela", "modal", "aviso"]) { const o = U[k]; if (o) U[k] = (h, ...r) => o(MB.artigos(h), ...r); }
  });
  // diretor de futebol volta ao assunto todo mes enquanto o elenco do usuario estiver inchado e sem sugestao aberta
  const fimOrig2 = MB.fimDoDia;
  MB.fimDoDia = S => {
    const r = fimOrig2(S);
    if (S.data && S.data.slice(8) === "01" && !S.caixaEntrada.some(m => m.acao && m.acao.tipo === "enxugar" && !m.lida)) MB.sugerirEnxugar(S);
    // rodada8 item 11: "Vai e vem do mercado" toda segunda, com as transferencias da semana (Series A e B)
    if (S.vaiVem && S.vaiVem.length && new Date(S.data + "T12:00:00Z").getUTCDay() === 1) {
      const lista = S.vaiVem.filter(x => S.jogadores[x.j] && S.clubes[x.de] && S.clubes[x.para]);
      S.vaiVem = [];
      if (lista.length >= 2) {
        lista.sort((a, b) => b.v - a.v);
        const total = lista.reduce((t, x) => t + x.v, 0);
        const linhas = lista.slice(0, 12).map(x => `${S.jogadores[x.j].n} (${S.clubes[x.de].curto} → ${S.clubes[x.para].curto}, ${MB.dinheiro(x.v)})`);
        MB.noticia(S, "transferencia", `Vai e vem do mercado: ${MB.pl(lista.length, "negócio")} na semana`,
          `A maior: ${linhas[0]}. Também: ${linhas.slice(1).join("; ")}${lista.length > 12 ? "; e outras" : ""}. Total movimentado: ${MB.dinheiro(total)}.`);
      }
    }
    return r;
  };

  // ---------------- treino de nova posicao (P2, treino) ----------------
  // meses de treino para aprender a posicao: jovem aprende mais rapido; posicao "vizinha" (encaixe alto) tambem
  MB.mesesNovaPos = (j, p) => Math.max(2, Math.round((j.i <= 21 ? 3 : j.i <= 26 ? 4 : 6) * (MB.encaixe(j, p) >= 0.85 ? 0.75 : 1.25)));
  const evoOrig = MB.evoluirMes;
  MB.evoluirMes = S => {
    evoOrig(S);
    const tr = S.treino; if (!tr || !tr.pos) return;
    tr.posProg = tr.posProg || {};
    for (const id in tr.pos) {
      const j = S.jogadores[id], p = tr.pos[id];
      if (!j || j.c !== S.clubeId || j.p === p || (j.alt || []).includes(p)) { delete tr.pos[id]; delete tr.posProg[id]; continue; }
      tr.posProg[id] = (tr.posProg[id] || 0) + 1;
      if (tr.posProg[id] >= MB.mesesNovaPos(j, p)) {
        j.alt = (j.alt || []).concat(p); delete tr.pos[id]; delete tr.posProg[id];
        MB.mensagem(S, "Comissão técnica", `${j.n} já joga de ${p}`, `Depois de semanas de treino específico, ${j.n} aprendeu a função de ${MB.POS_NOMES[p].toLowerCase()}. Ele passa a render quase como titular de ofício nessa posição.`);
      }
    }
  };

  // ---------------- sumula dos jogos do usuario (P2, Jogos) ----------------
  const finOrig = MB.finalizarPartida;
  if (finOrig) MB.finalizarPartida = (S, P) => {
    const g = finOrig(S, P);
    try {
      const gg = g || P.jogo || P.g;
      if (gg && (gg.m === S.clubeId || gg.v === S.clubeId)) {
        gg.sum = { t: P.t.map(tm => ({ id: tm.id, js: tm.campo.map(x => [x.id, +(+x.nota).toFixed(1), x.pos, x.cartao || 0, x.expulso ? 1 : 0, x.entrou == null ? null : x.entrou]) })),
          gols: P.gols.map(x => [x.min, x.t, x.j, x.a == null ? null : x.a, x.pen ? 1 : 0]) };
      }
    } catch (e) { /* sumula e opcional */ }
    return g;
  };

  // ---------------- historico mensal das financas (grafico na tela Clube) ----------------
  const finMes = MB.financasMes;
  MB.financasMes = S => {
    const r = finMes(S);
    const c = S.clubes[S.clubeId];
    (S.finHist = S.finHist || []).push({ d: S.data.slice(0, 7), caixa: Math.round(c.caixa), rec: c.ultMes ? c.ultMes.receita : 0, folha: c.ultMes ? c.ultMes.folha : 0 });
    if (S.finHist.length > 24) S.finHist.splice(0, S.finHist.length - 24);
    return r;
  };

  // ---------------- observados ----------------
  MB.observar = (S, id) => {
    S.observados = S.observados || [];
    const k = S.observados.indexOf(id);
    if (k >= 0) S.observados.splice(k, 1); else S.observados.push(id);
    return k < 0;
  };
  MB.observado = (S, id) => (S.observados || []).includes(id);

  // ---------------- atributos-chave por posicao ----------------
  MB.AT_POS = {
    GOL: ["reflexos", "maos", "umx1", "posic"], ZAG: ["marc", "desarme", "cabec", "posic", "forca"], LD: ["veloc", "cruz", "desarme", "folego"],
    LE: ["veloc", "cruz", "desarme", "folego"], VOL: ["desarme", "marc", "passe", "posic"], MC: ["passe", "visao", "folego", "tecnica"],
    MEI: ["passe", "visao", "drible", "tecnica", "longe"], PD: ["veloc", "drible", "cruz", "final"], PE: ["veloc", "drible", "cruz", "final"],
    ATA: ["final", "cabec", "semBola", "antec"],
  };
  const media = j => j.est && j.est.j ? j.est.notas / j.est.j : null;
  const ult = j => (j.ult || []).slice(-5);
  const mediaUlt = j => { const u = ult(j).map(Number).filter(x => !isNaN(x)); return u.length ? MB.avg(u) : null; };
  MB.mediaUlt = mediaUlt;
  // por que ele e titular (linha do auxiliar) e concorrentes da posicao
  MB.porqueTitular = (S, c, j, pos) => {
    const xi = new Set(c.escalacao || []);
    const conc = MB.elenco(S, S.clubeId).filter(x => x.id !== j.id && MB.encaixe(x, pos) >= 0.9)
      .sort((a, b) => MB.forcaEm(b, pos) - MB.forcaEm(a, pos)).slice(0, 3);
    const fj = MB.forcaEm(j, pos), enc = MB.encaixe(j, pos);
    let txt;
    const melhor = conc.find(x => !xi.has(x.id) && MB.disponivel(x) && MB.forcaEm(x, pos) > fj + 1.5);
    if (!MB.disponivel(j)) txt = `${nomeJ(j)} não pode jogar (${j.lesao > 0 ? "lesão" : "suspensão"}): troque antes do jogo.`;
    else if (!conc.length) txt = `Titular por falta de opção: no elenco, só ele ${enc >= 0.9 ? "joga" : "pode improvisar"} de ${pos}.`;
    else if (melhor) {
      const motivo = melhor.i >= 34 ? `poupado: ${melhor.i} anos` : (melhor.fad || 0) > 20 ? "desgaste alto" : melhor.cond < 80 ? `físico em ${Math.round(melhor.cond)}%` : null;
      txt = `${nomeJ(melhor)} renderia mais aqui (+${Math.round(MB.forcaEm(melhor, pos) - fj)})${motivo ? `, mas está ${motivo}` : ""}.`;
    } else {
      const mu = mediaUlt(j), outros = conc.map(mediaUlt).filter(x => x != null);
      if (mu != null && outros.length && mu >= Math.max(...outros)) txt = `Melhor nota da posição nos últimos jogos (${mu.toFixed(1).replace(".", ",")}). Merece seguir.`;
      else txt = `É a melhor opção para ${pos} hoje (nível ${Math.round(fj)} na posição).`;
    }
    if (enc < 0.9) txt += ` Atenção: ele está improvisado de ${pos} e rende ${Math.round(fj)} (na posição dele, ${j.p}, renderia ${Math.round(MB.forcaEm(j, j.p))}).`;
    return { txt, conc };
  };
  MB.mediaNota = media;
})();
