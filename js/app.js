// Aplicacao: carregar dados, navegacao, salvar/carregar, avancar o tempo
var MB = globalThis.MB = globalThis.MB || {};

MB.app = (() => {
  const A = { S: null, db: null, atual: null };
  // menu em secoes: [titulo da secao, [[chave, rotulo, icone]]]
  const MENU = [
    [null, [["painel", "Início", "inicio"], ["caixa", "Mensagens", "caixa"], ["noticias", "Notícias", "noticias"]]],
    ["Time", [["elenco", "Elenco", "elenco"], ["tatica", "Tática", "tatica"], ["treino", "Treino", "treino"]]],
    ["Competições", [["jogos", "Jogos", "jogos"], ["tabelas", "Tabelas", "tabelas"], ["clubes", "Clubes", "clubes"]]],
    ["Gestão", [["mercado", "Mercado", "mercado"], ["clube", "Clube", "clube"], ["diretoria", "Diretoria", "diretoria"], ["liga", "Liga e tribunais", "liga"]]]];

  A.iniciar = async () => {
    MB.ui.tela('<div class="capa"><h1>Manager <b>Brasil</b></h1><p class="suave">Carregando o banco de dados…</p></div>');
    A.db = await (await fetch("dados/db.json")).json();
    A.atualizarMenu();
    MB.telas.inicio();
  };

  A.atualizarMenu = () => {
    const nav = document.getElementById("menu");
    if (!A.S) { nav.innerHTML = ""; return; }
    const novas = A.S.caixaEntrada.filter(m => !m.lida).length;
    nav.innerHTML = `<button class="continuar" onclick="MB.app.continuar()"><span>Continuar</span>${MB.ic("play", 16)}</button>` +
      MENU.map(([sec, itens]) => `<div class="menu-sec">${sec ? `<div class="menu-tit">${sec}</div>` : ""}${itens.map(([k, n, ic]) =>
        `<button data-k="${k}" class="${A.atual === k ? "ativo" : ""}" onclick="MB.app.irPara('${k}')">${MB.ic(ic)}<span>${n}</span>${k === "caixa" && novas ? `<span class="badge">${novas}</span>` : ""}</button>`).join("")}</div>`).join("");
    A.atualizarTopo();
  };
  A.menuAtivo = k => { A.atual = k; document.querySelectorAll("#menu button[data-k]").forEach(b => b.classList.toggle("ativo", b.dataset.k === k)); };

  A.atualizarTopo = () => {
    const s = A.S;
    if (!s) { document.getElementById("topo-clube").innerHTML = ""; document.getElementById("topo-info").innerHTML = ""; return; }
    const c = s.clubes[s.clubeId];
    // destaque = a primeira cor "de verdade" do uniforme (nem branco nem preto); topo neutro com a faixa nas cores do clube
    const kit = MB.kitDe ? MB.kitDe(c) : null, viva = kit && kit.cores.find(x => !/^#(fff|ffffff|111|111111|000|000000)$/i.test(x));
    document.documentElement.style.setProperty("--clube", viva || (c.cor1 && c.cor1 !== "#ffffff" && c.cor1.toLowerCase() !== "#fff" ? c.cor1 : (c.cor2 || "#22d47b")));
    if (MB.faixaClube) document.documentElement.style.setProperty("--faixa-clube", MB.faixaClube(c));
    document.getElementById("topo-clube").innerHTML = `${MB.ui.escudo(c, 34)}<span>${MB.esc(c.curto)}</span><i class="faixa-topo" title="Cores do ${MB.esc(c.curto)}"></i>`;
    const ini = s.tecnico.nome.split(" ").filter(Boolean).map(x => x[0]).slice(0, 2).join("").toUpperCase();
    document.getElementById("topo-info").innerHTML = `<span class="pill">${MB.ic("data", 15)}${MB.fmtDataLonga(s.data)}</span><span class="pill">${MB.ic("caixaR", 15)}<b>${MB.dinheiro(c.caixa)}</b></span><button class="pill pill-btn" onclick="MB.telas.menuJogo()" title="Salvar o jogo ou voltar ao início">${MB.ic("disco", 15)}Salvar</button><span class="tecnico clicavel" onclick="MB.telas.trocarRosto()" title="Trocar o rosto do técnico"><i class="rosto">${MB.avatarTecnico ? MB.avatarTecnico(s, c, 34) : MB.esc(ini)}</i><span>${MB.esc(s.tecnico.nome)}<small>técnico</small></span></span>`;
  };

  A.irPara = k => {
    if (MB.partida.emAndamento()) return MB.ui.aviso("A partida está em andamento.");
    A.atual = k;
    if (MB.telas) MB.telas._perfil = null;
    A.atualizarMenu();
    const f = { painel: MB.telas.painel, elenco: () => MB.telas.elenco(), tatica: MB.telas.tatica, treino: MB.telas.treino, jogos: MB.telas.jogos, tabelas: () => MB.telas.tabelas(),
      mercado: () => MB.telas.mercado(), noticias: MB.telas.noticias, caixa: MB.telas.caixa, clube: MB.telas.clube, diretoria: MB.telas.diretoria, liga: MB.telas.liga, clubes: () => MB.telas.clubes() }[k];
    f && f();
  };

  A.comecar = clubeId => {
    // nome do tecnico e obrigatorio (rodada 8, item 0): sem nome, nao comeca
    const campoNome = document.getElementById("nome-tec");
    const nome = MB.nomeTecnicoValido ? MB.nomeTecnicoValido(campoNome && campoNome.value) : ((campoNome && campoNome.value.trim()) || "");
    if (!nome) { MB.ui.aviso("Digite o seu nome de técnico para começar (de 2 a 40 letras)."); if (campoNome) { campoNome.classList.add("campo-erro"); campoNome.focus(); } return; }
    localStorage.setItem("mb-nome", nome);
    MB.ui.fecharModal(true);
    A.S = MB.criarMundo(A.db, clubeId, nome);
    const rosto = MB.telas.rostoSalvo && MB.telas.rostoSalvo();
    if (rosto) A.S.tecnico.ap = rosto;
    // cada carreira tem o seu save automatico: um jogo novo nunca apaga outro
    const limpo = t => t.normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/[^A-Za-z0-9]+/g, "-").replace(/^-|-$/g, "").slice(0, 24) || "x";
    const d = new Date(), p2 = n => String(n).padStart(2, "0");
    A.S.slotAuto = `auto_${limpo(A.S.clubes[clubeId].curto)}_${limpo(nome)}_${d.getFullYear()}${p2(d.getMonth() + 1)}${p2(d.getDate())}-${p2(d.getHours())}${p2(d.getMinutes())}${p2(d.getSeconds())}`;
    A.salvarAuto();
    A.irPara("painel");
  };

  A.novoClube = clubeId => {
    const s = A.S;
    s.clubes[s.clubeId].humano = false;
    s.clubeId = clubeId; s.clubes[clubeId].humano = true; s.clubes[clubeId].escalacao = null;
    s.confianca = 55;
    s.temporada.objetivo = MB.objetivo(s, clubeId);
    MB.noticia(s, "chegada", `${s.tecnico.nome} é anunciado no ${s.clubes[clubeId].curto}`, `Depois da saída do antigo clube, ${s.tecnico.nome} assume o ${s.clubes[clubeId].curto}.`);
    A.salvarAuto(); A.irPara("painel");
  };

  A.demitido = () => { A.atual = null; A.atualizarMenu(); MB.telas.demitido(); };

  // ---- avancar ----
  A.continuar = () => {
    if (MB.partida.emAndamento()) return;
    const s = A.S;
    if (s.caixaEntrada.some(m => m.acao && !m.lida)) { MB.ui.aviso("Responda a mensagem marcada “Aguarda resposta” na caixa de entrada antes de continuar."); return A.irPara("caixa"); }
    const r = MB.avancar(s);
    A.atualizarMenu();
    if (r.tipo === "jogo") { A.atual = null; A.atualizarMenu(); return MB.telas.preJogo(r.jogo); }
    if (r.tipo === "fim") { A.atual = null; A.atualizarMenu(); return MB.telas.fimTemporada(); }
    A.salvarAuto();
    if (r.motivo) MB.ui.aviso(r.motivo);
    A.irPara(r.motivo ? "caixa" : "painel");
  };

  // ---- salvar / carregar ----
  const serializar = () => {
    const s = A.S;
    const copia = Object.assign({}, s);
    delete copia.porClube;
    copia.meta = { clube: s.clubes[s.clubeId].curto, clubeId: s.clubeId, tecnico: s.tecnico.nome, data: s.data, ano: s.ano };
    return JSON.stringify(copia);
  };
  A.salvarAuto = () => A.S && A.salvar(A.S.slotAuto || "auto", true);
  A.salvar = async (slot, quieto) => {
    try {
      if (!quieto) {
        // save manual: pede confirmacao antes de sobrescrever um arquivo que ja existe
        const nome = String(slot).replace(/[^\w\- ]/g, "");
        let lst = [];
        try { lst = await (await fetch("/api/saves")).json(); } catch (e) { }
        const ja = lst.find(x => x.slot === nome);
        if (ja && !window.confirm(`Já existe um jogo salvo chamado "${nome}" (${ja.meta.clube || ""}${ja.meta.tecnico ? ", " + ja.meta.tecnico : ""}). Substituir?`)) return;
      }
      const r = await fetch(`/api/salvar?slot=${encodeURIComponent(slot)}`, { method: "POST", body: serializar() });
      if (!r.ok) throw new Error(r.status);
      if (!quieto) MB.ui.aviso("Jogo salvo.");
    } catch (e) { MB.ui.aviso("Não consegui salvar: o servidor do jogo está aberto?"); }
  };
  A.carregar = async slot => {
    const s = await (await fetch(`/api/carregar?slot=${encodeURIComponent(slot)}`)).json();
    for (const id in s.jogadores) MB.completarAtributos(s.jogadores[id]);
    for (const n of s.noticias) if (!n.id) n.id = (s.proxNot = (s.proxNot || 0) + 1);
    for (const c of Object.values(s.clubes)) { c.tatica = MB.taticaPadrao(c.tatica); c.ordens = c.ordens || {}; }
    s.treino = s.treino || { foco: "equilibrado", int: "normal", ind: {} };
    // saves antigos (slot "auto" unico) e saves manuais continuam gravando no proprio arquivo
    if (!s.slotAuto) s.slotAuto = slot;
    MB.reindexar(s);
    if (MB.migrarEco && MB.migrarEco(s)) setTimeout(() => MB.ui.aviso("Save convertido para a nova escala de valores e salários (2026)."), 600);
    if (MB.migrarR6) MB.migrarR6(s);
    if (MB.repararNaN) { const n = MB.repararNaN(s); if (n) console.warn("[Manager Brasil] save reparado: " + n + " valores NaN corrigidos"); }
    A.S = s;
    A.irPara("painel");
  };
  A.sair = () => { A.S = null; A.atual = null; A.atualizarMenu(); MB.telas.inicio(); };
  return A;
})();

window.addEventListener("load", () => MB.app.iniciar());
