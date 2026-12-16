// FASE 1 da concorrencia (PROMPT_DEVS_concorrencia.md, 09/12/2026): paridade com Browserfoot e Brasfoot.
// Itens deste arquivo: 1) patrocinio negociado  2) estadio (conforto e preco do ingresso)
// Tudo por embrulho de funcoes (estilo do projeto); saves antigos sem os campos novos continuam valendo.
(() => {
  const T = MB.telas;

  // =====================================================================
  // 1) PATROCINIO MASTER NEGOCIADO
  // =====================================================================
  // empresas ficticias (nunca marca real); setor define valor e efeito colateral
  const SETORES = {
    apostas: { nome: "casa de apostas", k: [1.22, 1.32], emp: ["Cravada Apostas", "Arena Palpites", "Chute Certo Bet", "Palpitão Esportes"] },
    banco: { nome: "banco", k: [0.95, 1.05], emp: ["Banco Aurora", "Banco Cerrado", "Banco Atlântico Sul", "Caixa Mútua do Povo"] },
    fintech: { nome: "fintech", k: [1.0, 1.15], emp: ["Trocado Pay", "Moedinha Digital", "Saldo+ Conta", "Bolso Fácil"] },
    saude: { nome: "plano de saúde", k: [0.9, 1.0], emp: ["Vida Plena Saúde", "Cuidar Bem Planos", "Saúde Mais Perto"] },
    construtora: { nome: "construtora", k: [0.88, 1.05], emp: ["Alicerce Construções", "Pedra Fundamental Engenharia", "Viga Mestra"] },
    varejo: { nome: "rede varejista", k: [0.9, 1.1], emp: ["Magazine Bom Preço", "Lojas Pra Já", "Atacadão do Bairro"] },
    montadora: { nome: "montadora", k: [1.05, 1.18], emp: ["Motores Tupã", "Rodante Automóveis", "Veloz Veículos"] },
  };
  const arred = v => Math.max(10e3, Math.round(v / 10e3) * 10e3);
  const meuC = S => S.clubes[S.clubeId];
  // valor de referencia: a formula antiga do jogo (o contrato nao muda a economia media calibrada)
  const recBase = MB.receitaMensal;
  const refPatro = (S, c) => { const b = c.bonusPat; c.bonusPat = 0; const r = recBase(S, c).patrocinio; c.bonusPat = b; return r; };
  const contratoAtivo = (S, c) => c.patro && c.patro.ate >= S.ano;

  MB.receitaMensal = (S, c) => {
    const r = recBase(S, c);
    if (S && c && c.id === S.clubeId && contratoAtivo(S, c)) r.patrocinio = Math.round(c.patro.mensal * (c.bonusPat || 1));
    return r;
  };

  MB.ofertasPatrocinio = (S, c) => {
    const ref = refPatro(S, c), obj = S.temporada && S.temporada.objetivo;
    const setores = MB.shuffle(Object.keys(SETORES)).slice(0, 3);
    if (!setores.includes("apostas") && MB.chance(0.7)) setores[0] = "apostas";   // no Brasil de 2026 quase sempre tem casa de apostas na mesa
    return setores.map((st, i) => {
      const d = SETORES[st], anos = [1, 2, 3][(i + Math.floor(MB.rnd() * 3)) % 3];
      const k = d.k[0] + MB.rnd() * (d.k[1] - d.k[0]);
      const mensal = arred(ref * k * (1 - 0.04 * (anos - 1)));   // contrato longo paga um pouco menos por mes
      const metaPos = obj && obj.pos ? obj.pos : 10;
      return { setor: st, emp: MB.pick(d.emp), anos, mensal, meta: { pos: metaPos, bonus: arred(mensal * (1.5 + MB.rnd())) } };
    }).sort((a, b) => a.mensal - b.mensal);
  };

  MB.oferecerPatrocinio = S => {
    const c = meuC(S);
    if (!c || S.caixaEntrada.some(m => m.acao && m.acao.tipo === "patrocinio" && !m.acao.feito)) return;
    const of = MB.ofertasPatrocinio(S, c);
    MB.mensagem(S, "Departamento de marketing", c.patro ? "Contrato de patrocínio venceu: três propostas na mesa" : "Patrocínio master: três propostas na mesa",
      `Chegaram três propostas para estampar a camisa do ${c.curto}. Escolha uma. Contrato longo dá estabilidade, mas paga um pouco menos por mês; casa de apostas paga mais, mas parte da torcida e da imprensa torce o nariz. Se você não decidir em 15 dias, a diretoria fecha a proposta do meio.`,
      { tipo: "patrocinio", ofertas: of, ate: MB.addDias(S.data, 15) });
  };

  MB.escolherPatrocinio = (S, msgId, idx) => {
    const m = S.caixaEntrada.find(x => x.id === msgId), c = meuC(S);
    if (!m || !m.acao || m.acao.tipo !== "patrocinio" || m.acao.feito) return { msg: "Proposta encerrada." };
    const o = m.acao.ofertas[idx];
    if (!o) return { msg: "Proposta inválida." };
    c.patro = { emp: o.emp, setor: o.setor, mensal: o.mensal, desde: S.ano, ate: S.ano + o.anos - 1, meta: o.meta };
    c.bonusPat = 1;   // renegociacao (pedido a diretoria) vale para o contrato novo
    m.acao.feito = true; m.acao.escolha = idx; m.lida = true; m.resposta = `fechado com ${o.emp}`;
    if (o.setor === "apostas" && MB.aplicarEfeito) MB.aplicarEfeito(S, { torcida: -1 });
    MB.noticia(S, "clube", `${c.curto} fecha patrocínio master com ${o.emp}`,
      `Contrato até dezembro de ${c.patro.ate}, de cerca de ${MB.dinheiro(o.mensal)} por mês, com bônus de ${MB.dinheiro(o.meta.bonus)} se o time terminar entre os ${o.meta.pos} primeiros.${o.setor === "apostas" ? " Parte da torcida criticou a escolha de uma casa de apostas na camisa." : ""}`, { clube: c.id });
    return { msg: `Fechado com ${o.emp}: ${MB.dinheiro(o.mensal)} por mês até ${c.patro.ate}.` };
  };

  // dia a dia: oferta quando nao ha contrato; decisao automatica depois de 15 dias (ou se a mensagem foi descartada)
  const fimDiaOrig = MB.fimDoDia;
  MB.fimDoDia = function (S) {
    const r = fimDiaOrig.apply(this, arguments);
    try {
      const c = meuC(S);
      if (c && S.temporada) {
        const pend = S.caixaEntrada.find(m => m.acao && m.acao.tipo === "patrocinio" && !m.acao.feito);
        if (pend && (pend.acao.ate <= S.data || (pend.lida && !pend.resposta))) {
          const res = MB.escolherPatrocinio(S, pend.id, 1);
          MB.mensagem(S, "Diretoria", "Patrocínio fechado pela diretoria", `Como não houve resposta, a diretoria fechou a proposta do meio. ${res.msg}`);
        } else if (!pend && !contratoAtivo(S, c)) MB.oferecerPatrocinio(S);
        // preco do ingresso pesa todo mes no humor da torcida (senao o caro seria sempre melhor)
        if (S.data.slice(8) === "01" && c.preco && c.preco !== "normal" && MB.aplicarEfeito) MB.aplicarEfeito(S, { torcida: c.preco === "popular" ? 1 : -1 });
      }
    } catch (e) { console.warn("patrocinio", e); }
    return r;
  };

  // fim de temporada: bonus de meta do contrato (antes da virada, com a tabela ainda do ano)
  const novaTempOrig = MB.novaTemporada;
  MB.novaTemporada = function (S) {
    try {
      const c = meuC(S);
      if (c && c.patro && c.patro.ate >= S.ano && c.patro.meta && ["A", "B", "C"].includes(c.div)) {
        const p = MB.tabela(S, c.div).findIndex(x => x.c === c.id) + 1;
        if (p > 0 && p <= c.patro.meta.pos) {
          c.caixa += c.patro.meta.bonus;
          MB.mensagem(S, "Departamento de marketing", `Bônus do patrocinador: ${MB.dinheiro(c.patro.meta.bonus)}`, `O ${c.curto} terminou em ${p}º e bateu a meta do contrato com a ${c.patro.emp}. O bônus já está no caixa.`);
        }
      }
    } catch (e) { console.warn("bonus patrocinio", e); }
    return novaTempOrig.apply(this, arguments);
  };

  // =====================================================================
  // 2) ESTADIO: conforto (obra "Modernizar") e preco do ingresso
  // =====================================================================
  MB.OBRAS.modernizar = { nome: "Modernizar o estádio", meses: 6, pct: 0.05, efeito: "+1 estrela de conforto: +8% de renda por torcedor e um pouco mais de público" };
  const PRECO = {
    popular: { nome: "Popular", publico: 1.12, renda: 0.8, dica: "mais gente, renda menor por torcedor, torcida agradecida" },
    normal: { nome: "Normal", publico: 1, renda: 1, dica: "equilíbrio" },
    caro: { nome: "Caro", publico: 0.85, renda: 1.3, dica: "menos gente, mais renda por torcedor, torcida reclama" },
  };
  MB.PRECO_INGRESSO = PRECO;
  MB.fatorIngresso = c => {
    const conf = (c && c.conforto) || 0, p = PRECO[(c && c.preco) || "normal"] || PRECO.normal;
    return { publico: p.publico * (1 + 0.02 * conf), renda: p.renda * (1 + 0.08 * conf) };
  };
  MB.definirPreco = (S, k) => {
    const c = meuC(S);
    if (!PRECO[k] || c.preco === k) return;
    const ant = c.preco || "normal";
    c.preco = k;
    if (MB.aplicarEfeito && k !== "normal" && ant !== k) MB.aplicarEfeito(S, { torcida: k === "popular" ? 1 : -1 });
  };

  // =====================================================================
  // 5) LIGAS ESTRANGEIRAS (1a divisao de 13 paises, c.liga no db.json), simuladas em modo rapido
  // =====================================================================
  // Simplificacoes (documentadas no spec): todas em ano civil (fev a nov) junto com o calendario brasileiro;
  // liga com mais de 20 clubes joga turno unico; o numero de clubes e o que o banco do CM tem.
  MB.LIGAS_EXT = {
    ING: { nome: "Premier League", pais: "Inglaterra" }, ESP: { nome: "LaLiga", pais: "Espanha" }, ITA: { nome: "Serie A italiana", pais: "Itália" },
    ALE: { nome: "Bundesliga", pais: "Alemanha" }, FRA: { nome: "Ligue 1", pais: "França" }, POR: { nome: "Liga Portugal", pais: "Portugal" },
    HOL: { nome: "Eredivisie", pais: "Holanda" }, TUR: { nome: "Süper Lig", pais: "Turquia" }, ARG: { nome: "Liga Profesional argentina", pais: "Argentina" },
    MEX: { nome: "Liga MX", pais: "México" }, EUA: { nome: "MLS", pais: "Estados Unidos" }, JAP: { nome: "J1 League", pais: "Japão" },
    ARA: { nome: "Saudi Pro League", pais: "Arábia Saudita" },
  };
  for (const [k, l] of Object.entries(MB.LIGAS_EXT)) { MB.COMP_NOMES["L_" + k] = l.nome; if (MB.COMP_CURTO) MB.COMP_CURTO["L_" + k] = l.nome; }
  MB.ehLigaExt = id => typeof id === "string" && id.startsWith("L_");

  const domingos = (ano, n) => {   // n datas espalhadas entre o 1o domingo de fevereiro e o fim de novembro
    let d = `${ano}-02-01`; while (MB.diaSemana(d) !== 0) d = MB.addDias(d, 1);
    const L = []; for (; d <= `${ano}-11-29`; d = MB.addDias(d, 7)) L.push(d);
    return Array.from({ length: n }, (_, i) => L[Math.min(L.length - 1, Math.floor(i * L.length / n))]);
  };
  MB.criarLigasExt = (S, ano) => {
    for (const k of Object.keys(MB.LIGAS_EXT)) {
      const id = "L_" + k;
      const clubes = Object.values(S.clubes).filter(c => c.liga === k).map(c => c.id);
      if (clubes.length < 4) continue;
      let rr = MB.roundRobin(MB.shuffle(clubes.slice()));
      if (clubes.length > 20) rr = rr.slice(0, rr.length / 2);
      const datas = domingos(ano, rr.length);
      const comp = { id, nome: MB.COMP_NOMES[id], tipo: "liga", ext: true, clubes: clubes.slice(), rodadas: [] };
      rr.forEach((jogos, r) => comp.rodadas.push(jogos.map(([m, v]) => MB.novoJogo(S, id, `${r + 1}ª rodada`, datas[r], m, v, { rodada: r + 1 }))));
      S.comps[id] = comp;
    }
  };
  const criarTempOrig = MB.criarTemporada;
  MB.criarTemporada = function (S, ano) {
    const r = criarTempOrig.apply(this, arguments);
    try { MB.criarLigasExt(S, ano); } catch (e) { console.warn("ligas estrangeiras", e); }
    return r;
  };

  // resultado rapido: forca do time (cache por dia), mando de campo e Poisson; artilheiros sorteados pelos atacantes
  let cacheF = { dia: null, v: {} };
  const forca = (S, id) => { if (cacheF.dia !== S.data) cacheF = { dia: S.data, v: {} }; return cacheF.v[id] != null ? cacheF.v[id] : (cacheF.v[id] = MB.forcaTime(S, id) || 50); };
  const poisson = l => { const L = Math.exp(-l); let k = 0, p = 1; do { k++; p *= MB.rnd(); } while (p > L); return k - 1; };
  const PESO_GOL = { ATA: 6, PD: 4, PE: 4, MEI: 3, MC: 1.5, VOL: 0.7, LD: 0.5, LE: 0.5, ZAG: 0.6, GOL: 0 };
  const autor = (S, cid) => {
    // so quem joga (os 14 melhores) e com peso forte para o craque: o artilheiro de uma liga de 38 rodadas faz uns 20 a 30
    const el = MB.elenco(S, cid).filter(j => !j.lesao).sort((a, b) => MB.ovr(b) - MB.ovr(a)).slice(0, 14);
    const w = j => (PESO_GOL[j.p] || 1) * Math.pow(Math.max(1, MB.ovr(j) - 45), 2);
    const tot = el.reduce((s, j) => s + w(j), 0);
    let x = MB.rnd() * tot;
    for (const j of el) { x -= w(j); if (x <= 0) return j; }
    return el[0];
  };
  MB.jogoRapido = (S, g) => {
    const fm = forca(S, g.m) + 2.5, fv = forca(S, g.v), d = (fm - fv) / 10;
    g.gm = poisson(Math.max(0.25, 1.35 * Math.exp(0.45 * d))); g.gv = poisson(Math.max(0.2, 1.1 * Math.exp(-0.45 * d)));
    g.gols = [];
    for (const [cid, n] of [[g.m, g.gm], [g.v, g.gv]]) for (let i = 0; i < n; i++) { const j = autor(S, cid); if (j) g.gols.push({ j: j.id, t: cid === g.m ? 0 : 1, min: MB.rint(1, 90) }); }
    g.jogado = true; g.rapido = true;
  };
  const jogarDiaOrig = MB.jogarDia;
  MB.jogarDia = function (S) {
    for (const id of S.agenda[S.data] || []) {
      const g = S.jogos[id];
      if (!g.jogado && MB.ehLigaExt(g.comp) && g.m !== S.clubeId && g.v !== S.clubeId) MB.jogoRapido(S, g);
    }
    return jogarDiaOrig.apply(this, arguments);
  };

  // virada: campeoes das ligas de fora viram noticia e ficam no historico da temporada
  const novaTempLigas = MB.novaTemporada;
  MB.novaTemporada = function (S) {
    const camp = {};
    try {
      for (const k of Object.keys(MB.LIGAS_EXT)) {
        const id = "L_" + k, comp = S.comps[id];
        if (!comp || !comp.rodadas.flat().every(x => S.jogos[x].jogado)) continue;
        const t = MB.tabela(S, id); if (!t[0]) continue;
        camp[id] = t[0].c;
        MB.noticia(S, "temporada", `${S.clubes[t[0].c].curto} é campeão da ${comp.nome}`, `${S.clubes[t[0].c].nome} fecha a temporada ${S.ano} da ${comp.nome} com ${t[0].pts} pontos, ${t[0].pts - (t[1] ? t[1].pts : 0)} à frente do ${t[1] ? S.clubes[t[1].c].curto : "vice"}.`, { clube: t[0].c });
      }
    } catch (e) { console.warn("campeoes ext", e); }
    const r = novaTempLigas.apply(this, arguments);
    const h = S.historico[S.historico.length - 1];
    if (h && Object.keys(camp).length) h.campeoesExt = camp;
    return r;
  };
  // save antigo (sem ligas de fora): cria as ligas da temporada corrente se os clubes existirem
  MB.garantirLigasExt = S => { if (!Object.keys(S.comps).some(MB.ehLigaExt) && Object.values(S.clubes).some(c => c.liga)) MB.criarLigasExt(S, S.ano); };

  // ---- telas: caixa de entrada (ofertas) e card de financas (patrocinador, conforto, preco) ----
  if (!T) return;   // node (testes de logica): sem telas
  const acaoAnt = T.acaoExtra;
  T.acaoExtra = (s, m) => {
    const prev = acaoAnt ? acaoAnt(s, m) : "";
    if (!m.acao || m.acao.tipo !== "patrocinio") return prev;
    if (m.acao.feito) { const o = m.acao.ofertas[m.acao.escolha]; return prev + `<p class="peq suave">Fechado com ${MB.esc(o ? o.emp : "")}.</p>`; }
    return prev + `<table class="tabela safra"><thead><tr><th>Empresa</th><th>Setor</th><th class="num">Por mês</th><th class="num">Contrato</th><th>Bônus por meta</th><th></th></tr></thead><tbody>${m.acao.ofertas.map((o, i) => `<tr><td><b>${MB.esc(o.emp)}</b></td><td>${SETORES[o.setor].nome}${o.setor === "apostas" ? ' <span class="peq txt-desce" title="Parte da torcida e da imprensa critica">torcida −1</span>' : ""}</td><td class="num">${MB.dinheiro(o.mensal)}</td><td class="num">${o.anos} ${o.anos > 1 ? "anos" : "ano"}</td><td class="peq">${MB.dinheiro(o.meta.bonus)} se terminar entre os ${o.meta.pos} primeiros</td><td class="safra-bt"><button class="btn" onclick="MB.telas.patrocinio(${m.id},${i})">Fechar</button></td></tr>`).join("")}</tbody></table>`;
  };
  T.patrocinio = (id, i) => { const r = MB.escolherPatrocinio(MB.app.S, id, i); MB.app.salvarAuto(); T.caixa(); MB.app.atualizarTopo(); MB.app.atualizarMenu(); MB.ui.aviso(r.msg); };

  const finAnt = T.extraFinancas;
  T.extraFinancas = (s, c) => {
    const prev = finAnt ? finAnt(s, c) : "";
    const est = n => `<span class="estrelas-est">${"★".repeat(n)}<i>${"★".repeat(5 - n)}</i></span>`;
    const pt = c.patro && c.patro.ate >= s.ano ? c.patro : null;
    const preco = c.preco || "normal";
    return prev + `<div class="fin-extra">
      <p class="peq" style="margin:10px 0 4px"><b>Patrocinador master:</b> ${pt ? `${MB.esc(pt.emp)} (${SETORES[pt.setor] ? SETORES[pt.setor].nome : pt.setor}), ${MB.dinheiro(Math.round(pt.mensal * (c.bonusPat || 1)))} por mês até ${pt.ate} · bônus de ${MB.dinheiro(pt.meta.bonus)} se terminar entre os ${pt.meta.pos} primeiros` : '<span class="suave">sem contrato, há propostas na caixa de entrada</span>'}</p>
      <p class="peq" style="margin:4px 0"><b>Conforto do estádio:</b> ${est(c.conforto || 0)} <span class="suave">peça a obra "Modernizar o estádio" à diretoria</span></p>
      <div class="peq" style="margin-top:6px"><b>Preço do ingresso:</b> <span class="seg" id="preco-ing">${Object.entries(PRECO).map(([k, p]) => `<button data-preco="${k}" class="${k === preco ? "ativo" : ""}" title="${p.dica}">${p.nome}</button>`).join("")}</span>
        <span class="suave" id="preco-dica">${PRECO[preco].dica}</span></div></div>`;
  };
  // Tabelas: aba "Exterior" com as ligas de fora (tabela e artilharia)
  const tabOrig = T.tabelas;
  T.tabelas = function (aba) {
    const s = MB.app.S;
    const ligas = Object.keys(s.comps).filter(MB.ehLigaExt);
    if (aba === "LEX" || MB.ehLigaExt(aba)) {
      const id = MB.ehLigaExt(aba) && s.comps[aba] ? aba : (T._ligaExt && s.comps[T._ligaExt] ? T._ligaExt : ligas[0]);
      T._ligaExt = id;
      tabOrig.call(this, "A");   // monta a tela padrao (abas) e troca o corpo
      const abasEl = document.querySelector(".abas");
      if (abasEl) { abasEl.querySelectorAll("button").forEach(b => b.classList.remove("ativo")); }
      const art = (MB.artilheiros(s, id) || []).slice(0, 10);
      const corpo = !id ? '<p class="suave">Sem ligas estrangeiras nesta carreira (comece uma carreira nova para jogar com as 13 ligas de fora).</p>'
        : `<div class="card"><label>Liga <select onchange="MB.telas.tabelas(this.value)">${ligas.map(k => `<option value="${k}" ${k === id ? "selected" : ""}>${MB.esc(MB.COMP_NOMES[k])} (${MB.esc(MB.LIGAS_EXT[k.slice(2)].pais)})</option>`).join("")}</select></label>
          <p class="peq suave" style="margin:6px 0 0">Liga simulada em modo rápido, no ano civil, junto com o calendário brasileiro. Os clubes daqui não jogam a Libertadores, mas compram e vendem jogadores.</p></div>
          <div class="grade" style="grid-template-columns:minmax(0,1.7fr) minmax(0,1fr)"><div class="card"><h3>${MB.esc(MB.COMP_NOMES[id])}</h3>${T.htmlTabela(s, id)}</div>
          <div class="card"><h3>Artilharia</h3>${art.length ? `<table class="peq">${art.map((a, i) => `<tr><td>${i + 1}º</td><td class="clicavel" onclick="MB.telas.jogador(${a.id})">${MB.esc(a.nome)}</td><td>${a.c != null && s.clubes[a.c] ? MB.esc(s.clubes[a.c].curto) : ""}</td><td class="num"><b>${a.n}</b></td></tr>`).join("")}</table>` : '<p class="peq suave">Ainda sem gols.</p>'}</div></div>`;
      const h1 = [...document.querySelectorAll("h1")].find(x => x.textContent === "Tabelas");
      if (abasEl) { while (abasEl.nextSibling) abasEl.nextSibling.remove(); abasEl.insertAdjacentHTML("afterend", corpo); }
      else if (h1) h1.insertAdjacentHTML("afterend", corpo);
      marcarAbaExt(true);
      return;
    }
    const r = tabOrig.apply(this, arguments);
    marcarAbaExt(false);
    return r;
  };
  function marcarAbaExt(ativa) {
    const abasEl = document.querySelector(".abas");
    if (!abasEl || !Object.keys(MB.app.S.comps).some(MB.ehLigaExt) || abasEl.querySelector("[data-lex]")) return;
    abasEl.insertAdjacentHTML("beforeend", `<button data-lex="1" class="${ativa ? "ativo" : ""}" onclick="MB.telas.tabelas('LEX')">Exterior</button>`);
  }

  // os botoes do preco sao ligados depois que a tela do clube monta
  const clubeOrig = T.clube;
  T.clube = function () {
    const r = clubeOrig.apply(this, arguments);
    document.querySelectorAll("[data-preco]").forEach(b => b.onclick = () => {
      MB.definirPreco(MB.app.S, b.dataset.preco); MB.app.salvarAuto();
      document.querySelectorAll("[data-preco]").forEach(x => x.classList.toggle("ativo", x === b));
      const d = document.getElementById("preco-dica"); if (d) d.textContent = PRECO[b.dataset.preco].dica;
    });
    return r;
  };
})();
