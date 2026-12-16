// Telas do jogo
var MB = globalThis.MB = globalThis.MB || {};

MB.ui = (() => {
  const U = {};
  let aoFechar = null;
  U.tela = html => { if (MB.audio && MB.audio.treino) MB.audio.treino(false); document.getElementById("tela").innerHTML = html; window.scrollTo(0, 0); };
  U.modal = (html, onClose) => {
    document.getElementById("modal-conteudo").innerHTML = html;
    document.getElementById("modal").classList.remove("oculto");
    aoFechar = onClose || null;
  };
  U.fecharModal = silencioso => {
    document.getElementById("modal").classList.add("oculto");
    const f = aoFechar; aoFechar = null;
    if (f && !silencioso) f();
  };
  let tAviso;
  U.aviso = txt => {
    const el = document.getElementById("aviso");
    el.textContent = txt; el.classList.remove("oculto");
    clearTimeout(tAviso); tAviso = setTimeout(() => el.classList.add("oculto"), 3200);
  };
  // escudo genérico (não é o escudo oficial): formato de escudo com o padrão e as cores da camisa + monograma
  // [padrao, cor1, cor2, cor3]; padroes: liso, listras (verticais), aros (horizontais), faixa (diagonal), faixaH (faixa no peito)
  const PADRAO = {
    4058: ["aros", "#c8102e", "#111111"], 8542: ["liso", "#006437", "#ffffff"], 2727: ["liso", "#ffffff", "#111111"], 9442: ["faixaH", "#ffffff", "#c8102e", "#111111"],
    5473: ["liso", "#ffffff", "#111111"], 1663: ["faixa", "#111111", "#ffffff"], 1783: ["listras", "#111111", "#ffffff"], 4092: ["listras", "#7a1f3d", "#00613c", "#ffffff"],
    1016: ["listras", "#111111", "#ffffff"], 2833: ["liso", "#1d3f8f", "#ffffff"], 4586: ["listras", "#0d80bf", "#111111", "#ffffff"], 5396: ["liso", "#c8102e", "#ffffff"],
    1227: ["faixaH", "#ffffff", "#1d3f8f", "#c8102e"], 2552: ["aros", "#c8102e", "#111111"], 8505: ["aros", "#c8102e", "#111111"], 1021: ["listras", "#c8102e", "#111111"],
    2733: ["faixaH", "#ffffff", "#00613c"], 2318: ["listras", "#111111", "#ffffff"], 4132: ["faixaH", "#1d3f8f", "#c8102e", "#ffffff"], 1818: ["liso", "#ffffff", "#c8102e"],
    7408: ["liso", "#f5d000", "#00843d"], 2412: ["liso", "#00843d", "#ffffff"], 9475: ["liso", "#1d2a5c", "#ffffff"], 5689: ["listras", "#00843d", "#ffffff"],
    4465: ["liso", "#00843d", "#ffffff"], 1007: ["aros", "#c8102e", "#111111"], 660: ["liso", "#00843d", "#ffffff"], 2077: ["aros", "#c8102e", "#ffffff"],
    1075: ["listras", "#0d47a1", "#ffffff"], 3835: ["liso", "#00843d", "#f5d000"], 2654: ["liso", "#c8102e", "#ffffff"], 8948: ["liso", "#ffffff", "#111111"],
    4647: ["liso", "#00843d", "#ffffff"], 8642: ["listras", "#0d80bf", "#ffffff"], 7792: ["listras", "#c8102e", "#ffffff"], 5731: ["faixaH", "#ffffff", "#111111", "#c8102e"],
    2087: ["listras", "#1d3f8f", "#ffffff"], 56: ["liso", "#ffffff", "#111111"], 4021: ["listras", "#111111", "#ffffff"], 2802: ["listras", "#f5d000", "#111111"],
    9589: ["faixa", "#ffffff", "#c8102e"], 1693: ["faixaH", "#1d3f8f", "#f5c400"], 8670: ["listras", "#f5c400", "#111111"], 7716: ["liso", "#ffffff", "#1d3f8f"],
    9259: ["listras", "#6cace4", "#ffffff"], 3683: ["listras", "#c8102e", "#ffffff"], 2660: ["liso", "#ffffff", "#111111"],
  };
  // sigla de 3 letras (como no placar da TV) para o escudo dizer qual e o time mesmo sem o nome ao lado
  const SIGLA = { "Atlético Mineiro": "CAM", "Athletico Paranaense": "CAP", "Atlético Goianiense": "ACG", "Bragantino": "RBB", "Red Bull Bragantino": "RBB",
    "Coritiba": "CFC", "Botafogo (SP)": "BSP", "Botafogo (PB)": "BPB", "América (MG)": "AME", "América (RN)": "AMR", "Sport Recife": "SPT", "Vila Nova (GO)": "VIL",
    "Atlético (GO)": "ACG", "Ponte Preta": "PON", "São Bernardo FC": "SBC", "Santa Cruz (PE)": "STA", "Volta Redonda": "VRD", "Ypiranga (RS)": "YPI" };
  MB.siglaClube = c => {
    const n = c.curto || c.nome || "?";
    if (SIGLA[n]) return SIGLA[n];
    const w = n.replace(/\(.*?\)/g, "").replace(/^(Atlético|Athletico|Clube|Esporte|Sociedade|Associação|Club|Deportivo|CD|CA|CS|SE|EC|AA)\s+(?=\S)/i, "")
      .normalize("NFD").replace(/[̀-ͯ]/g, "").replace(/[^A-Za-z ]/g, "").trim().split(/\s+/)[0] || n;
    return w.slice(0, 3).toUpperCase();
  };
  // uniforme do clube: padrao real da camisa e as cores (so cores e padrao generico; nada de escudo ou marca)
  MB.kitDe = c => {
    const p = (c && PADRAO[c.id]) || ["liso", (c && c.cor1) || "#333", c && c.cor2 && c.cor2 !== c.cor1 ? c.cor2 : MB.textoSobre((c && c.cor1) || "#333")];
    return { tipo: p[0], k1: p[1], k2: p[2], k3: p[3] || null, cores: [p[1], p[2], p[3]].filter(Boolean) };
  };
  // faixa com as cores do clube (topo, card de gol): "linear-gradient(90deg, branco 0 33%, vermelho 33% 66%, preto 66%)"
  MB.faixaClube = (c, ang = 90) => {
    const k = MB.kitDe(c).cores, n = k.length;
    return `linear-gradient(${ang}deg, ${k.map((x, i) => `${x} ${(i * 100 / n).toFixed(1)}% ${((i + 1) * 100 / n).toFixed(1)}%`).join(", ")})`;
  };
  // escudos que o jogador colocou na pasta web/escudos (arquivo com o id, o nome curto ou o nome do clube: "São Paulo.png")
  const normEsc = t => String(t || "").toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "").replace(/[^a-z0-9]+/g, " ").trim();
  MB.escudosLocais = {};
  if (typeof fetch === "function" && typeof location !== "undefined" && location.protocol.startsWith("http"))
    fetch("/api/escudos").then(r => r.ok ? r.json() : null).then(d => {
      if (!d || !d.lista) return;
      for (const f of d.lista) MB.escudosLocais[normEsc(f.replace(/\.[^.]+$/, ""))] = "escudos/" + encodeURIComponent(f);
      if (d.lista.length && MB.app && MB.app.S && MB.app.atualizarTopo) MB.app.atualizarTopo();
    }).catch(() => {});
  const escudoLocal = c => { const L = MB.escudosLocais; return L[String(c.id)] || L[normEsc(c.curto)] || L[normEsc(c.nome)] || null; };
  let escN = 0;
  U.escudo = (c, tam = 34) => {
    if (!c) return "";
    const loc = escudoLocal(c);
    if (loc) return `<span class="escudo esc-img" style="width:${tam}px;height:${tam}px" title="${MB.esc(c.curto || "")}"><img src="${loc}" alt="" width="${tam}" height="${tam}" loading="lazy"></span>`;
    const sig = MB.siglaClube(c);
    const ini = tam < 28 ? sig.slice(0, 1) : sig;   // pequeno demais para 3 letras: so a inicial (o nome vem ao lado)
    const p = PADRAO[c.id] || ["liso", c.cor1 || "#333", c.cor2 && c.cor2 !== c.cor1 ? c.cor2 : MB.textoSobre(c.cor1 || "#333")];
    const [tipo, k1, k2, k3] = p, id = "esc" + (++escN);
    const sh = "M4 3.5H36V19C36 29.5 28.5 35.5 20 39C11.5 35.5 4 29.5 4 19Z";
    let fundo = `<rect width="40" height="42" fill="${k1}"/>`;
    const n = tam < 26 ? 3 : 5, w = 32 / (2 * n);
    if (tipo === "listras") for (let i = 0; i < n; i++) fundo += `<rect x="${4 + w * (2 * i + 1) - (k3 ? 0.6 : 0)}" y="0" width="${w + (k3 ? 1.2 : 0)}" height="42" fill="${k3 || k2}"/>${k3 ? `<rect x="${4 + w * (2 * i + 1) + 0.6}" y="0" width="${w - 1.2}" height="42" fill="${k2}"/>` : ""}`;
    else if (tipo === "aros") for (let i = 0; i < 4; i++) fundo += `<rect x="0" y="${6 + i * 9}" width="40" height="4.5" fill="${k2}"/>`;
    else if (tipo === "faixa") fundo += `<polygon points="4,8 10,3.5 36,30 30,37" fill="${k2}"/>`;
    else if (tipo === "faixaH") fundo += k3 ? `<rect x="0" y="14" width="40" height="5" fill="${k2}"/><rect x="0" y="19" width="40" height="5" fill="${k3}"/>` : `<rect x="0" y="14.5" width="40" height="9" fill="${k2}"/>`;
    const fs = ini.length >= 3 ? 10.5 : ini.length === 2 ? 13 : 17;
    const txt = tipo === "liso" && MB.textoSobre(k1) !== "#ffffff" ? (MB.textoSobre(k2) === "#ffffff" ? k2 : "#111111") : "#ffffff";
    return `<span class="escudo esc2" style="width:${tam}px;height:${tam}px" title="${MB.esc(c.curto || "")}"><svg viewBox="0 1 40 40" width="${tam}" height="${tam}" aria-hidden="true">
      <defs><clipPath id="${id}"><path d="${sh}"/></clipPath></defs><g clip-path="url(#${id})">${fundo}</g>
      <path d="${sh}" fill="none" stroke="${k2}" stroke-width="2.2" stroke-opacity=".9"/><path d="${sh}" fill="none" stroke="rgba(255,255,255,.35)" stroke-width=".8"/>
      ${tipo !== "liso" && ini.length >= 2 ? `<rect x="7" y="${23 - fs * 0.55}" width="26" height="${fs * 1.1}" rx="2" fill="rgba(0,0,0,.62)"/>` : ""}
      <text x="20" y="${23 + fs * 0.35}" text-anchor="middle" font-size="${fs}" font-weight="800" fill="${txt}" stroke="rgba(0,0,0,.6)" stroke-width="${tipo === "liso" && txt !== "#ffffff" ? 0 : 2.2}" paint-order="stroke" font-family="inherit" letter-spacing="-.3">${MB.esc(ini)}</text></svg></span>`;
  };
  // "Nivel" = nota geral do jogador (0 a 100). Nao confundir com o atributo fisico "Forca" (1 a 20).
  MB.NIVEL_FAIXAS = [[82, "#0b7a3b", "craque"], [74, "#2e9e4f", "muito bom"], [66, "#8aa51d", "bom"], [58, "#d39a00", "regular"], [0, "#c0582b", "fraco"]];
  MB.NIVEL_DICA = "Nível geral do jogador, de 0 a 100: resume todos os atributos na posição dele. Quanto maior, melhor (75 é melhor que 73).";
  U.ovr = v => {
    const [, cor, nome] = MB.NIVEL_FAIXAS.find(f => v >= f[0]);
    return `<span class="ovr" style="background:${cor}" title="Nível ${v} de 100 · ${nome}">${v}</span>`;
  };
  U.legendaNivel = () => `<span class="leg-nivel" title="${MB.NIVEL_DICA}"><b>Nível</b> 0–100, quanto maior melhor:${MB.NIVEL_FAIXAS.map((f, i) => `<i style="--c:${f[1]}">${f[0] ? f[0] + (i ? "–" + (MB.NIVEL_FAIXAS[i - 1][0] - 1) : "+") : "até " + (MB.NIVEL_FAIXAS[i - 1][0] - 1)} ${f[2]}</i>`).join("")}</span>`;
  U.estrelas = rep => { const n = Math.max(1, Math.min(5, Math.round(rep / 1400))); return `<span class="estrelas">${"★".repeat(n)}${"☆".repeat(5 - n)}</span>`; };
  U.estrelasPot = j => { const p = MB.pot(j), n = p >= 86 ? 5 : p >= 80 ? 4 : p >= 73 ? 3 : p >= 65 ? 2 : 1; return `<span class="estrelas" title="potencial ${p}">${"★".repeat(n)}${"☆".repeat(5 - n)}</span>`; };
  U.forma = ult => `<span class="forma">${ult.slice(-5).map(x => `<i class="${x}"></i>`).join("")}</span>`;
  return U;
})();

MB.telas = (() => {
  const T = {};
  const S = () => MB.app.S;
  const C = id => S().clubes[id];

  T.trocarRosto = () => { const s = S(); T.editorRosto(s.tecnico.ap, C(s.clubeId), ap => { s.tecnico.ap = ap; localStorage.setItem("mb-rosto", JSON.stringify(ap)); MB.app.salvarAuto && MB.app.salvarAuto(); MB.ui.aviso("Rosto atualizado."); MB.app.atualizarTopo(); MB.app.irPara(MB.app.atual || "painel"); }); };
  // ---------------- inicio / novo jogo ----------------
  T.inicio = async () => {
    let saves = [];
    try { saves = await (await fetch("/api/saves")).json(); } catch (e) { }
    saves.sort((a, b) => b.quando - a.quando);
    const db = MB.app.db;
    const clubeDe = m => db && (db.clubes.find(c => c.id === m.clubeId) || db.clubes.find(c => c.curto === m.clube));
    // agrupa os salvamentos por carreira (clube + tecnico): mostra o mais recente de cada uma
    const carreiras = [];
    saves.forEach(sv => { const k = (sv.meta.clube || sv.slot) + "|" + (sv.meta.tecnico || ""); let g = carreiras.find(x => x.k === k); if (!g) carreiras.push(g = { k, lista: [] }); g.lista.push(sv); });
    const quando = t => { const d = (Date.now() / 1000 - t) / 86400; return d < 1 / 24 ? "agora há pouco" : d < 1 ? `há ${Math.max(1, Math.round(d * 24))} h` : d < 2 ? "ontem" : `há ${Math.round(d)} dias`; };
    const linhaSave = (sv, extra) => { const c = clubeDe(sv.meta), m = sv.meta;
      return `<button class="save-op" onclick="MB.app.carregar('${MB.esc(sv.slot)}')">${c ? MB.ui.escudo(c, 42) : `<span class="save-ini">${MB.esc((m.clube || sv.slot).slice(0, 1).toUpperCase())}</span>`}
        <span class="save-txt"><b>${MB.esc(m.clube || sv.slot)}</b><span class="suave peq">${MB.esc(m.tecnico || "")}${m.data ? " · " + MB.fmtData(m.data) : ""}</span></span>
        <span class="save-dir">${extra || ""}<small>${sv.slot.startsWith("auto") ? "automático" : MB.esc(sv.slot)} · ${quando(sv.quando)}</small></span>${MB.ic("play", 14)}</button>`; };
    const ult = saves[0], cUlt = ult && clubeDe(ult.meta);
    const recursos = [["tabelas", "Séries A, B e C", "e os estaduais de todo o país"], ["jogos", "Copas e Libertadores", "Copa do Brasil, Libertadores e Sul-Americana"],
      ["mic", "Narração ao vivo", "lance a lance, com notas em tempo real"], ["mercado", "Mercado e bastidores", "negociações, diretoria e coletivas"]];
    MB.ui.tela(`<div class="capa capa2 ${saves.length ? "" : "sem-saves"}">
      <div class="capa2-palco" aria-hidden="true"><i class="luz l1"></i><i class="luz l2"></i><i class="luz l3"></i><i class="luz l4"></i><div class="capa2-gramado"></div></div>
      <section class="capa2-hero">
        <div class="capa-selo">Temporada 2026</div>
        <h1>Manager <b>Brasil</b></h1>
        <p class="capa-sub">Assuma um clube do futebol brasileiro, monte o time do seu jeito e viva cada rodada, da prancheta ao apito final.</p>
        <div class="capa-acoes">
          ${ult ? `<button class="btn grande" onclick="MB.app.carregar('${MB.esc(ult.slot)}')">${cUlt ? MB.ui.escudo(cUlt, 26) : MB.ic("play", 18)}Continuar com o ${MB.esc(ult.meta.clube || "time")}</button>
          <button class="btn grande sec" onclick="MB.telas.novo()">Novo jogo</button>` : `<button class="btn grande" onclick="MB.telas.novo()">${MB.ic("play", 18)}Começar novo jogo</button>`}
        </div>
        <ul class="capa2-rec">${recursos.map(([ic, t, d]) => `<li><span class="capa2-ic">${MB.ic(ic, 20)}</span><span><b>${t}</b><small>${d}</small></span></li>`).join("")}</ul>
      </section>
      ${saves.length ? `<aside class="capa2-saves">
        <h3>Suas carreiras <span class="suave">${carreiras.length}</span></h3>
        ${carreiras.slice(0, 5).map(g => linhaSave(g.lista[0], g.lista.length > 1 ? `<em>${g.lista.length} salvamentos</em>` : "") +
          (g.lista.length > 1 ? `<details class="save-antigos"><summary>Ver salvamentos anteriores</summary>${g.lista.slice(1).map(sv => linhaSave(sv)).join("")}</details>` : "")).join("")}
        ${carreiras.length > 5 ? `<details class="save-antigos"><summary>Mais ${carreiras.length - 5} carreiras</summary>${carreiras.slice(5).map(g => linhaSave(g.lista[0])).join("")}</details>` : ""}
      </aside>` : ""}
    </div>`);
  };

  T.novo = (div = "A") => {
    const db = MB.app.db;
    const clubes = db.clubes.filter(c => c.div === div).sort((a, b) => b.rep - a.rep);
    MB.ui.tela(`<h1>Novo jogo</h1>
      <div class="card linha-ctrl"><label>Seu nome de técnico<input id="nome-tec" value="${MB.esc(localStorage.getItem("mb-nome") || "")}" placeholder="Ex.: Seu nome" style="width:280px"></label></div>
      <div class="abas">${["A", "B", "C"].map(d => `<button class="${d === div ? "ativo" : ""}" onclick="MB.telas.novo('${d}')">Série ${d}</button>`).join("")}</div>
      <div class="lista-clubes">${clubes.map(c => `<button class="clube-op" onclick="MB.telas.confirmarClube(${c.id})">${MB.ui.escudo(c, 40)}<div class="clube-txt"><b>${MB.esc(c.curto)}</b>${MB.ui.estrelas(c.rep)}<span class="suave peq" title="${MB.esc(c.estadio || "")}">${MB.esc(c.estadio || "")}</span></div></button>`).join("")}</div>`);
  };

  T.confirmarClube = id => {
    const c = MB.app.db.clubes.find(x => x.id === id);
    const elenco = MB.app.db.jogadores.filter(j => j.c === id).sort((a, b) => b.ca - a.ca).slice(0, 5);
    MB.ui.modal(`<div style="display:flex;gap:16px;align-items:center">${MB.ui.escudo(c, 64)}<div><h2 style="margin:0">${MB.esc(c.nome)}</h2><div class="suave">${MB.esc(c.estadio)} · ${c.cap.toLocaleString("pt-BR")} lugares · técnico atual: ${MB.esc(c.tecnico)}</div></div></div>
      <div class="linha-sep"></div>
      <h3>Principais jogadores</h3><p>${elenco.map(j => `${MB.esc(j.n)} <span class="suave">(${j.p})</span>`).join(" · ")}</p>
      <button class="btn grande" onclick="MB.app.comecar(${id})">Assumir o ${MB.esc(c.curto)}</button>`);
  };

  // ---------------- painel ----------------
  T.painel = () => {
    const s = S(), eu = C(s.clubeId);
    const prox = MB.proximoJogoDoClube(s, s.clubeId, s.data);
    const div = MB.compEmFoco(s);
    const compEst = MB.ehEstadual && MB.ehEstadual(div) ? s.comps[div] : null;
    let tab = MB.tabela(s, div);
    // Paulistao: mostra o grupo do clube (a tabela geral de 16 confunde)
    const meuGrupo = compEst && compEst.grupos && compEst.grupos.find(g => g.clubes.includes(s.clubeId));
    if (meuGrupo) tab = tab.filter(x => meuGrupo.clubes.includes(x.c));
    const pos = tab.findIndex(x => x.c === s.clubeId);
    const viz = tab.slice(Math.max(0, Math.min(pos - 3, tab.length - 7)), Math.max(7, Math.min(tab.length, pos + 4)));
    const mataMata = compEst && compEst.fases.length;
    const cardTabela = mataMata
      ? `<div class="card"><h3>${MB.esc(MB.COMP_NOMES[div])} · mata-mata</h3>${(() => { const px = MB.proximoJogoDoClube(s, s.clubeId, s.data);
          if (px && px.comp === div) return `<p class="peq">Próximo: <b>${MB.esc(px.fase || "")}</b> · ${MB.esc(C(px.m).curto)} x ${MB.esc(C(px.v).curto)} · ${MB.fmtData(px.data)}</p>`;
          const fases = compEst.fases, ult = fases[fases.length - 1];
          const caiu = fases.find(f => f.confrontos.some(cf => (cf.a === s.clubeId || cf.b === s.clubeId) && cf.vencedor != null && cf.vencedor !== s.clubeId));
          const naoFoi = !fases.some(f => f.confrontos.some(cf => cf.a === s.clubeId || cf.b === s.clubeId));
          const vivo = ult.confrontos.filter(cf => cf.vencedor == null).map(cf => `${MB.esc(C(cf.a).curto)} x ${MB.esc(C(cf.b).curto)}`).join(" · ");
          return `<p class="peq">${caiu ? `${MB.esc(C(s.clubeId).curto)} eliminado na ${MB.esc(caiu.nome.toLowerCase())}.` : naoFoi ? `${MB.esc(C(s.clubeId).curto)} não se classificou para o mata-mata.` : "Aguardando o adversário."}</p>${vivo ? `<p class="peq suave">${MB.esc(ult.nome)}: ${vivo}</p>` : ""}`; })()}
          <div style="margin-top:8px"><button class="btn sec" onclick="MB.telas.tabelas('${div}')">Ver chaveamento e tabela</button></div></div>`
      : `<div class="card"><h3>${MB.esc(MB.COMP_NOMES[div])}${meuGrupo ? " · Grupo " + meuGrupo.nome : ""}</h3>${T.htmlTabela(s, div, viz, true)}<div style="margin-top:8px"><button class="btn sec" onclick="MB.telas.tabelas('${div}')">Ver tabela completa</button></div></div>`;
    const msgs = s.caixaEntrada.filter(m => !m.lida);
    const obj = s.temporada.objetivo;
    MB.ui.tela(`<div class="grade g21">
      <div>
        <div class="card">${prox ? T.htmlConfronto(prox) + `<div style="text-align:center;margin-top:10px"><button class="btn grande" onclick="MB.app.continuar()">${prox.data === s.data ? "Ir para o jogo" : "Continuar até o jogo"}</button></div>` : `<h2>Sem jogos marcados</h2><button class="btn grande" onclick="MB.app.continuar()">Continuar</button>`}</div>
        ${(() => { const meus = Object.values(s.jogos).filter(x => x.m === s.clubeId || x.v === s.clubeId);
          const ult = meus.filter(x => x.jogado).sort((a, b) => a.data < b.data ? 1 : -1).slice(0, 5).reverse();
          const prox3 = meus.filter(x => !x.jogado && (!prox || x.id !== prox.id)).sort((a, b) => a.data < b.data ? -1 : 1).slice(0, 3);
          const res = x => { const eu = x.m === s.clubeId, gp = eu ? x.gm : x.gv, gc = eu ? x.gv : x.gm; return gp > gc ? "v" : gp < gc ? "d" : "e"; };
          if (!ult.length && !prox3.length) return "";
          return `<div class="card painel-forma"><div><h3>Forma</h3>${ult.length ? `<div class="forma-lista">${ult.map(x => { const r = res(x), adv = C(x.m === s.clubeId ? x.v : x.m); return `<span class="fj ${r}" title="${MB.esc(MB.COMP_NOMES[x.comp] || "")} · ${MB.fmtData(x.data)}">${MB.ui.escudo(adv, 22)}<b>${x.m === s.clubeId ? x.gm + "-" + x.gv : x.gv + "-" + x.gm}</b><small>${{ v: "V", e: "E", d: "D" }[r]}</small></span>`; }).join("")}</div>` : '<p class="peq suave">Ainda sem jogos.</p>'}</div>
            <div><h3>Próximos jogos</h3>${prox3.map(x => { const adv = C(x.m === s.clubeId ? x.v : x.m); return `<div class="prox-j">${MB.ui.escudo(adv, 20)} <span>${x.m === s.clubeId ? "x" : "@"} <b>${MB.esc(adv.curto)}</b></span><small class="suave">${MB.esc(MB.COMP_CURTO[x.comp] || MB.COMP_NOMES[x.comp] || "")} · ${MB.fmtData(x.data)}</small></div>`; }).join("") || '<p class="peq suave">Nada marcado.</p>'}</div></div>`; })()}
        <div class="card" style="padding:0"><div class="portal-topo">ARQUIBANCADA · notícias</div><div style="padding:6px 16px">${s.noticias.slice(0, 3).map(T.htmlNoticia).join("") || '<p class="suave">Sem notícias.</p>'}<p style="margin:8px 0 12px"><a href="#" onclick="MB.app.irPara('noticias');return false">Ver todas as notícias ›</a></p></div></div>
      </div>
      <div>
        <div class="card card-dir">${T.miniTecnico(s)}<h3>Diretoria</h3><div class="meta-dir">${MB.ic("alvo", 15)}<span>${MB.esc(obj.texto.charAt(0).toUpperCase() + obj.texto.slice(1))}</span></div>
          ${(() => { MB.imagem && MB.imagem(s); const bar = (nome, v) => { v = Math.round(Math.max(0, Math.min(100, v))); const cor = v > 55 ? "var(--verde-claro)" : v > 30 ? "var(--amarelo)" : "var(--vermelho)"; return `<div class="medidor"><div class="med-topo"><span>${nome}</span><b style="color:${cor}">${v}%</b></div><div class="barra"><i style="width:${v}%;background:${cor}"></i></div></div>`; }; return bar("Confiança no técnico", s.confianca) + bar("Apoio da torcida", s.torcida) + bar("Relação com a imprensa", s.relImprensa); })()}
          <div class="peq suave" style="margin-top:8px">Caixa: <b>${MB.dinheiro(eu.caixa)}</b> · Janela: ${MB.janelaAberta(s) ? '<b style="color:var(--verde)">aberta</b>' : "fechada"}</div></div>
        ${msgs.length ? `<div class="card"><h3>Caixa de entrada <small class="suave">${msgs.length} não ${msgs.length === 1 ? "lida" : "lidas"}${msgs.length > 4 ? " · mostrando 4" : ""}</small></h3>${msgs.slice(0, 4).map(m => `<div class="peq" style="padding:6px 0;border-bottom:1px solid var(--linha);cursor:pointer" onclick="MB.app.irPara('caixa')"><b>${MB.esc(m.titulo)}</b><br><span class="suave">${MB.esc(m.de)} · ${MB.fmtData(m.data)}</span></div>`).join("")}${msgs.length > 4 ? `<p style="margin:8px 0 0"><a href="#" onclick="MB.app.irPara('caixa');return false">Ver todas ›</a></p>` : ""}</div>` : ""}
        ${cardTabela}
      </div></div>`);
  };

  T.htmlConfronto = g => {
    const s = S(), A = C(g.m), B = C(g.v);
    const ult = c => MB.tabela(s, C(c).div === "EXT" ? g.comp : C(c).div).find(x => x.c === c);
    return `<div class="suave peq" style="text-align:center">${MB.esc(MB.COMP_NOMES[g.comp])} · ${MB.esc(g.fase)}</div>
      <div class="confronto"><div class="time">${MB.ui.escudo(A, 64)}${MB.esc(A.curto)}<span class="suave peq">${MB.ui.ovr(Math.round(MB.forcaTime(s, A.id)))}</span></div>
      <div class="x">x</div>
      <div class="time">${MB.ui.escudo(B, 64)}${MB.esc(B.curto)}<span class="suave peq">${MB.ui.ovr(Math.round(MB.forcaTime(s, B.id)))}</span></div></div>
      <div class="suave" style="text-align:center">${MB.fmtDataLonga(g.data)} · ${g.neutro ? "campo neutro" : MB.esc(A.estadio || "")}</div>`;
  };

  T.chapeu = n => ({ "meu-jogo": "Seu time", transferencia: "Mercado da bola", tabela: "Brasileirão", titulo: "É campeão!", sorteio: "Copas", prejogo: "Pré-jogo", pressao: "Bastidores", eliminacao: "Copas", rodada: "Rodada", chegada: "Bastidores", temporada: "Temporada", aposentadoria: "Adeus", entrevista: "Entrevista", coletiva: "Coletiva", repercussao: "Repercussão", promocao: "Arquibancada", dm: "Departamento médico" }[n.tipo] || "Notícias");
  T.htmlNoticia = n => {
    const s = S();
    if (!n.id) n.id = (s.proxNot = (s.proxNot || 0) + 1);
    const resp = MB.podeResponder && MB.podeResponder(s, n);
    const ids = n.jogador ? [n.jogador] : [];
    return `<div class="noticia"><div class="chapeu">${T.chapeu(n)} · ${MB.fmtData(n.data)}${resp ? ' <span class="tag-resp">pode responder</span>' : ""}</div>
      <div class="tit clicavel-tit" onclick="MB.lerNoticia(${n.id})">${MB.ui.linkar(s, n.titulo, ids)}</div><div class="lf">${MB.ui.linkar(s, n.texto, ids)}</div>
      <button class="btn-ler" onclick="MB.lerNoticia(${n.id})">Ler matéria completa ›</button>${resp ? ` <button class="btn sec mini" onclick="MB.lerNoticia(${n.id})">${MB.ic("mic", 14)}Responder à imprensa</button>` : ""}</div>`;
  };

  T.htmlTabela = (s, comp, linhas, compacta) => {
    const t = MB.tabela(s, comp);
    const zonas = MB.ZONAS[comp] || [];
    const zona = p => (zonas.find(z => p >= z[0] && p <= z[1]) || [])[2] || "";
    const lin = linhas || t;
    return `<table><tr><th class="num">#</th><th>Clube</th><th class="num">P</th><th class="num">J</th>${compacta ? "" : '<th class="num">V</th><th class="num">E</th><th class="num">D</th><th class="num">GP</th><th class="num">GC</th>'}<th class="num">SG</th>${compacta ? "" : '<th class="num" title="Aproveitamento dos pontos">%</th>'}${compacta ? "" : "<th>Últimos</th>"}</tr>
      ${lin.map(x => { const p = t.findIndex(y => y.c === x.c) + 1; return `<tr class="${x.c === s.clubeId ? "meu" : ""} clicavel" onclick="MB.telas.verClube(${x.c})"><td class="pos-cel ${zona(p)}">${p}</td><td>${MB.ui.escudo(C(x.c), 22)} ${MB.esc(C(x.c).curto)}</td><td class="num"><b>${x.pts}</b></td><td class="num">${x.j}</td>${compacta ? "" : `<td class="num">${x.v}</td><td class="num">${x.e}</td><td class="num">${x.d}</td><td class="num">${x.gp}</td><td class="num">${x.gc}</td>`}<td class="num">${x.gp - x.gc}</td>${compacta ? "" : `<td class="num suave">${x.j ? Math.round(x.pts / (3 * x.j) * 100) : "–"}</td>`}${compacta ? "" : `<td>${MB.ui.forma(x.ult)}</td>`}</tr>`; }).join("")}</table>`;
  };

  // ---------------- elenco ----------------
  T.elenco = (clubeId, ordem = "pos") => {
    const s = S(), cid = clubeId || s.clubeId, c = C(cid);
    let el = MB.elenco(s, cid);
    const ord = { pos: (a, b) => MB.POS_ORDEM.indexOf(a.p) - MB.POS_ORDEM.indexOf(b.p) || MB.ovr(b) - MB.ovr(a), ovr: (a, b) => MB.ovr(b) - MB.ovr(a),
      idade: (a, b) => a.i - b.i, valor: (a, b) => b.valor - a.valor, gols: (a, b) => b.est.g - a.est.g }[ordem];
    el.sort(ord);
    const meu = cid === s.clubeId;
    if (meu) prepararTatica(s, c);
    const empFora = meu && MB.emprestados ? MB.emprestados(s) : [];
    const titulares = new Set(c.escalacao || []), noBanco = new Set(meu && Array.isArray(c.banco) ? c.banco : []);
    const lista = j => titulares.has(j.id) ? '<span class="lista tit">Titular</span>' : noBanco.has(j.id) ? '<span class="lista res">Banco</span>' : '<span class="lista fora">—</span>';
    MB.ui.tela(`<div style="display:flex;align-items:center;gap:14px;margin-bottom:14px">${MB.ui.escudo(c, 54)}<div><h1 style="margin:0">${MB.esc(c.curto)}</h1><div class="suave">${MB.esc(c.nome)} · ${MB.ui.estrelas(c.rep)} · ${el.length} jogadores${empFora.length ? ` + ${empFora.length} ${empFora.length === 1 ? "emprestado" : "emprestados"}` : ""}${meu ? "" : " · técnico: " + MB.esc(c.tecnico)}</div></div></div>
      <div class="abas">${[["pos", "Posição"], ["ovr", "Nível"], ["idade", "Idade"], ["valor", "Valor"], ["gols", "Gols"]].map(([k, n]) => `<button class="${k === ordem ? "ativo" : ""}" onclick="MB.telas.elenco(${cid},'${k}')">${n}</button>`).join("")}</div>
      <div class="card">${MB.ui.legendaNivel()}${meu ? `<p class="peq suave" style="margin:0 0 8px">Lista do próximo jogo: <b>${titulares.size}</b> titulares · <b>${noBanco.size}/${MB.BANCO_MAX}</b> no banco · monte em <a href="#" onclick="MB.app.irPara('tatica');return false">Tática</a>.</p>` : ""}<table><tr><th>Pos</th>${meu ? "<th>Lista</th>" : ""}<th>Jogador</th><th class="num">Idade</th><th class="num" title="${MB.NIVEL_DICA}">Nível</th><th class="num" title="Potencial: o nível que o jogador pode alcançar no auge da carreira (mesma escala de 0 a 100)">Pot.</th><th>Físico</th><th>Moral</th>${meu ? "<th>Satisfação</th>" : ""}<th class="num">J</th><th class="num">G</th><th class="num">Nota</th><th>Valor</th><th></th></tr>
      ${el.map(j => `<tr class="clicavel ${titulares.has(j.id) && meu ? "meu" : ""}" onclick="MB.telas.jogador(${j.id})"><td><span class="pos ${j.p}">${j.p}</span></td>${meu ? `<td>${lista(j)}</td>` : ""}<td>${MB.esc(j.n)} <span class="suave peq">${MB.esc(j.nac !== "Brasil" ? j.nac : "")}</span></td><td class="num">${j.i}</td><td class="num">${MB.ui.ovr(MB.ovr(j))}</td><td class="num suave">${meu ? MB.pot(j) : "?"}</td>
        <td><span class="barra"><i style="width:${j.cond}%;background:${j.cond > 75 ? "var(--verde-claro)" : j.cond > 55 ? "var(--amarelo)" : "var(--vermelho)"}"></i></span></td>
        <td><span class="barra"><i style="width:${j.moral}%;background:var(--azul)"></i></span></td>
        ${meu ? `<td><span class="sat ${MB.satClasse(j.sat == null ? 65 : j.sat)}" title="${MB.esc(MB.satMotivo(s, j))}">${MB.satTexto(j.sat == null ? 65 : j.sat)}</span></td>` : ""}
        <td class="num">${j.est.j}</td><td class="num">${j.est.g}</td><td class="num">${j.est.j ? (j.est.notas / j.est.j).toFixed(1).replace(".", ",") : "-"}</td><td class="peq">${MB.dinheiro(j.valor)}</td>
        <td>${j.lesao > 0 ? `<span class="tag les">lesão ${j.lesao}d</span>` : ""}${MB.tagsDisciplina ? MB.tagsDisciplina(s, j) : (j.susp > 0 ? '<span class="tag sus">suspenso</span>' : "")}${meu && j.aVenda ? '<span class="tag-venda">à venda</span>' : ""}${meu && j.aEmp ? '<span class="tag-venda emp">lista de empréstimo</span>' : ""}${meu && j.emp && j.emp.dono !== s.clubeId ? `<span class="tag emp-in" title="Emprestado pelo ${MB.esc(C(j.emp.dono).curto)} até ${MB.fmtData(j.emp.ate)}">emprestado pelo ${MB.esc(C(j.emp.dono).curto)}</span>` : ""}${meu && (j.fad || 0) > 22 ? '<span class="tag sus" title="Carga alta de jogos: risco maior de lesão">desgaste</span>' : ""}</td></tr>`).join("")}</table>
      ${meu ? `<p class="peq suave" style="margin-top:8px">${el.length}/40 jogadores${el.length >= 38 ? " · elenco quase cheio: para contratar, coloque jogadores à venda, empreste ou rescinda (clique no jogador)" : ""}. Os emprestados a outros clubes não contam no limite.</p>` : ""}</div>
      ${empFora.length ? `<div class="card"><h3>Emprestados <small class="suave">${empFora.length} · não entram na Tática nem no limite de 40</small></h3><table><tr><th>Pos</th><th>Jogador</th><th class="num">Idade</th><th class="num">Nível</th><th>Onde está</th><th>Até</th><th class="num">J</th><th class="num">G</th><th class="num">Nota</th><th>Salário</th><th></th></tr>
        ${empFora.map(j => { const jl = (j.est.j || 0) - (j.emp.jIni || 0); return `<tr class="clicavel emprestado" onclick="MB.telas.jogador(${j.id})"><td><span class="pos ${j.p}">${j.p}</span></td><td>${MB.esc(j.n)} <span class="tag emp-out">emprestado</span></td><td class="num">${j.i}</td><td class="num">${MB.ui.ovr(MB.ovr(j))}</td><td>${MB.ui.escudo(C(j.c), 20)} ${MB.esc(C(j.c).curto)}</td><td class="peq">${MB.fmtData(j.emp.ate)}</td><td class="num" title="Jogos na temporada (desde o empréstimo: ${jl > 0 ? jl : 0})">${j.est.j}</td><td class="num">${j.est.g}</td><td class="num">${j.est.j ? (j.est.notas / j.est.j).toFixed(1).replace(".", ",") : "-"}</td><td class="peq">${Math.round(j.emp.pct * 100)}% pago por eles</td><td><button class="btn sec mini" onclick="event.stopPropagation();MB.telas.pedirRetorno(${j.id})">Pedir retorno</button></td></tr>`; }).join("")}</table></div>` : ""}`);
  };
  T.verClube = id => { MB.app.menuAtivo(id === S().clubeId ? "elenco" : null); T.elenco(id); };

  T.jogador = id => {
    const s = S(), j = s.jogadores[id], c = C(j.c), meu = j.c === s.clubeId;
    const at = MB.AT_NOMES.map((n, i) => {
      const k = Object.keys(MB.AT)[i];
      const v = MB.attr(j, k);
      const ant = meu && j.antA ? j.antA[i] : v;
      const seta = v > ant ? '<i class="sobe">▲</i>' : v < ant ? '<i class="desce">▼</i>' : "";
      if (j.p !== "GOL" && ["reflexos", "maos", "umx1"].includes(k)) return "";
      return `<div><span>${n}</span><span>${seta}<b class="at ${v >= 16 ? "a4" : v >= 13 ? "a3" : v >= 9 ? "a2" : "a1"}">${v}</b></span></div>`;
    }).join("");
    const pedido = !meu && c ? MB.precoPedido(s, j) : 0;
    const media = j.est.j ? (j.est.notas / j.est.j).toFixed(1).replace(".", ",") : "-";
    MB.ui.modal(`<div class="perfil">
      <div>${MB.ui.carta(j, c)}</div>
      <div class="perfil-info">
        <div class="peq suave">${MB.esc(c ? c.curto : "sem clube")}${c ? (MB.numeros(S(), c.id), j.num ? " · camisa " + j.num : "") : ""}</div>
        <h2 style="margin:2px 0 4px;font-size:26px">${MB.esc(j.n)}</h2>
        <div class="suave">${MB.POS_NOMES[j.p]}${j.alt.length ? " (também " + j.alt.join(", ") + ")" : ""} · ${j.i} anos · ${MB.esc(j.nac)} · pé ${{ D: "direito", E: "esquerdo", A: "ambos" }[j.pe]}</div>${(() => { if (j.p === "GOL") return ""; const ps = MB.POS_ORDEM.filter(p => p !== "GOL").map(p => ({ p, v: Math.round(MB.ovr(j) * MB.encaixe(j, p)), nat: p === j.p || (j.alt || []).includes(p) })).filter(x => x.nat || x.v >= MB.ovr(j) * 0.8).sort((a, b) => b.v - a.v).slice(0, 5);
          return `<div class="rende-pos peq"><span class="suave">Rende:</span> ${ps.map(x => `<span class="rp ${x.nat ? "nat" : ""}" title="${x.nat ? "Posição de ofício" : "Improvisado"}"><span class="pos ${x.p}">${x.p}</span> <b>${x.v}</b></span>`).join("")}</div>`; })()}<span hidden></span>
        <div class="kpis">
          <div title="${MB.NIVEL_DICA}"><span>Nível</span><b>${MB.ovr(j)}</b></div><div><span>Talento</span><b>${meu ? MB.ui.estrelasPot(j) : '<span class="suave">?</span>'}</b></div>${meu && j.ovrIni ? `<div title="Variação do nível na temporada"><span>Evolução</span><b class="${MB.ovr(j) - j.ovrIni >= 0 ? "txt-sobe" : "txt-desce"}">${MB.ovr(j) - j.ovrIni >= 0 ? "+" : ""}${MB.ovr(j) - j.ovrIni}</b></div>` : ""}
          <div><span>Físico</span><b>${Math.round(j.cond)}%</b></div><div><span>Moral</span><b>${Math.round(j.moral)}%</b></div>${meu ? `<div class="larga sat-kpi" title="${MB.esc(MB.satMotivo(s, j))}"><span>Satisfação</span><b class="sat ${MB.satClasse(j.sat == null ? 65 : j.sat)}">${MB.satTexto(j.sat == null ? 65 : j.sat)}</b> <small class="suave">${MB.esc(MB.satMotivo(s, j))}</small></div>` : ""}
          ${c ? `<div><span>Contrato</span><b class="peq">até ${MB.contratoAte(s, j)}${MB.anosRestantes(s, j) <= 0 && !j.emp ? ' <i class="txt-desce">· termina</i>' : ""}</b></div>` : '<div><span>Situação</span><b class="peq txt-sobe">livre</b></div>'}
          <div><span>Jogos</span><b>${j.est.j}</b></div><div><span>Gols</span><b>${j.est.g}</b></div><div><span>Assist.</span><b>${j.est.a}</b></div><div><span>Nota média</span><b>${media}</b></div>
          <div><span>Valor</span><b class="peq">${MB.dinheiro(j.valor)}</b></div><div><span>Salário</span><b class="peq">${MB.dinheiro(j.sal)}</b></div>
          ${j.ult && j.ult.length ? `<div class="larga"><span>Últimas notas</span><b class="ult-notas">${j.ult.map(v => `<i class="nota-viva ${v >= 7.5 ? "n-otimo" : v >= 6.8 ? "n-bom" : v >= 6 ? "n-ok" : v >= 5.4 ? "n-ruim" : "n-pessimo"}">${v.toFixed(1).replace(".", ",")}</i>`).join("")}</b></div>` : ""}
          ${j.emp ? `<div class="larga"><span>Emprestado</span><b class="peq">pelo ${MB.esc(C(j.emp.dono).curto)} até ${MB.fmtData(j.emp.ate)} · ${Math.round(j.emp.pct * 100)}% do salário com ${MB.esc(c.curto)}</b></div>` : ""}
        </div>${MB.htmlDisciplina ? MB.htmlDisciplina(s, j) : ""}
      </div></div>
      <div class="linha-sep"></div>
      <h3>Atributos <span class="suave" style="text-transform:none;letter-spacing:0;font-weight:400">· escala de 1 a 20${meu ? " · ▲▼ mudança no último mês" : ""}</span>${j.estim ? ' <span class="car-tag" title="O banco de dados não tinha os atributos deste jogador: os valores foram estimados pela posição, qualidade, idade e histórico de gols e jogos.">atributos estimados</span>' : ""}</h3>
      <div class="atrib">${at}</div>
      ${MB.htmlCarreira ? MB.htmlCarreira(s, j) : ""}
      <div class="linha-sep"></div>
      ${T.htmlNegociar(s, j, c, meu, pedido)}`);
    document.querySelectorAll("#ng-abas [data-ng]").forEach(b => b.onclick = () => {
      document.querySelectorAll("#ng-abas [data-ng]").forEach(x => x.classList.toggle("ativo", x === b));
      document.querySelectorAll("[data-ngp]").forEach(x => x.classList.toggle("oculto", x.dataset.ngp !== b.dataset.ng));
      document.getElementById("pr-res").innerHTML = "";
    });
  };
  const selAnos = (id, v) => `<label>Contrato<br><select id="${id}">${[1, 2, 3, 4, 5].map(a => `<option value="${a}" ${a === v ? "selected" : ""}>${a} ${a > 1 ? "anos" : "ano"} (até ${S().ano + a})</option>`).join("")}</select></label>`;
  T.htmlNegociar = (s, j, c, meu, pedido) => {
    const janela = MB.janelaAberta(s), fechada = '<p class="suave">A janela de transferências está fechada (abre de 1º/jan a 3/mar e de 1º/jul a 2/set).</p>';
    if (meu && !j.emp) {
      // o auxiliar da um palpite (com erro) do que o jogador aceita
      const anosSug = j.i >= 31 ? 2 : 3, pede = MB.pedidaSalarial(s, j, anosSug);
      const palpite = Math.round(pede * (0.92 + ((j.id * 7) % 17) / 100) / 1000);
      return `<div class="linha-sep"></div><h3>Renegociar contrato</h3>
        <div style="display:flex;gap:10px;align-items:end;flex-wrap:wrap"><label>Novo salário (R$ mil/mês)<br><input id="rn-s" type="number" step="5" value="${Math.round(j.sal / 1000)}" style="width:130px"></label>
        ${selAnos("rn-a", anosSug)}<button class="btn" onclick="MB.telas.renegociar(${j.id})">Propor</button></div>
        <p class="peq suave">Hoje: ${MB.dinheiro(j.sal)}/mês até dezembro de ${MB.contratoAte(s, j)}. Pode subir ou baixar o salário. O auxiliar acha que ele aceita algo perto de <b>R$ ${palpite} mil</b> por ${anosSug} anos. Veteranos trocam salário por mais anos; quem joga pouco aceita ganhar menos; cortar salário derruba a moral.</p><div id="rn-res"></div>
        <div class="linha-sep"></div><h3>Saída do clube</h3>
        <div class="saidas">
          <div><b>Lista de transferências</b>${j.aVenda ? ` <span class="tag-venda">À VENDA${j.aVenda.preco ? " · " + MB.dinheiro(j.aVenda.preco) : ""}</span>` : ""}
            <div style="display:flex;gap:8px;align-items:end;flex-wrap:wrap;margin-top:6px"><label>Preço pedido (R$ mi, opcional)<br><input id="sv-p" type="number" step="0.1" min="0" value="${j.aVenda && j.aVenda.preco ? (j.aVenda.preco / 1e6).toFixed(1) : (j.valor / 1e6).toFixed(1)}" style="width:110px"></label>
            <button class="btn sec" onclick="MB.telas.saida(${j.id},'listar')">${j.aVenda ? "Atualizar" : "Colocar à venda"}</button>${j.aVenda ? `<button class="btn sec" onclick="MB.telas.saida(${j.id},'tirar')">Tirar da lista</button>` : ""}</div>
            <p class="peq suave">Valor de mercado: ${MB.dinheiro(j.valor)}. Clubes interessados mandam propostas na caixa de entrada durante a janela; lá você aceita, faz contraproposta ou recusa.</p></div>
          <div><b>Emprestar</b><div style="display:flex;gap:8px;align-items:end;flex-wrap:wrap;margin-top:6px"><label>Até<br><select id="sv-ate"><option value="fim">o fim da temporada</option>${s.data < `${s.ano}-05-31` ? '<option value="meio">30 de junho</option>' : ""}</select></label>
            <button class="btn sec" onclick="MB.telas.saida(${j.id},'listaEmp')">${j.aEmp ? "Tirar da lista de empréstimo" : "Pôr na lista de empréstimo"}</button><button class="btn sec" onclick="MB.telas.saida(${j.id},'emprestar')">Emprestar já</button></div>${j.aEmp ? '<p class="peq"><span class="tag-venda emp">NA LISTA DE EMPRÉSTIMO</span></p>' : ""}<p class="peq suave"><b>Lista:</b> os clubes mandam propostas na caixa, e você escolhe. <b>Emprestar já:</b> o jogo procura um clube onde ele seja titular; o outro clube paga parte do salário. Libera a vaga no elenco.</p></div>
          <div><b>Rescindir contrato</b><div style="margin-top:6px"><button class="btn sec perigo" onclick="MB.telas.saida(${j.id},'rescindir')">Rescindir (${MB.dinheiro(MB.custoRescisao(s, j))})</button></div><p class="peq suave">Paga metade do salário que falta até o fim do contrato. O jogador fica livre.</p></div>
        </div><div id="sv-res"></div>`;
    }
    if (meu) return "";
    if (j.emp && j.emp.dono === s.clubeId) {
      const av = MB.avaliarRetorno ? MB.avaliarRetorno(s, j) : { ok: false, msg: "" };
      return `<div class="linha-sep"></div><h3>Emprestado pelo seu clube</h3><p><span class="tag emp-out">EMPRESTADO AO ${MB.esc(C(j.c).curto.toUpperCase())} ATÉ ${MB.fmtData(j.emp.ate)}</span> · o ${MB.esc(C(j.c).curto)} paga ${Math.round(j.emp.pct * 100)}% do salário.</p>
        <div style="display:flex;gap:10px;align-items:center;flex-wrap:wrap"><button class="btn" onclick="MB.telas.pedirRetorno(${j.id})">Pedir retorno</button><span class="peq suave">${MB.esc(av.msg || "")}</span></div><div id="rt-res"></div>`;
    }
    if (!c) {
      return `<div class="linha-sep"></div><h3>Contratar jogador livre</h3><div style="display:flex;gap:10px;align-items:end;flex-wrap:wrap">
        <label>Salário (R$ mil/mês)<br><input id="lv-s" type="number" step="5" value="${Math.round(MB.salario(j) / 1000)}" style="width:130px"></label>${selAnos("lv-a", j.i >= 31 ? 1 : 2)}
        <button class="btn" onclick="MB.telas.contratarLivre(${j.id})">Oferecer contrato</button></div><p class="peq suave">Sem custo de transferência.</p><div id="lv-res"></div>`;
    }
    if (c.div === "D" || c.div === "E" || j.emp) return j.emp ? `<div class="linha-sep"></div><p class="suave">Jogador emprestado: só dá para negociar com o ${MB.esc(C(j.emp.dono).curto)} quando ele voltar.</p>` : "";
    if (!janela) return `<div class="linha-sep"></div><h3>Negociar com o ${MB.esc(c.curto)}</h3>${fechada}`;
    return `<div class="linha-sep"></div><h3>Negociar com o ${MB.esc(c.curto)}</h3>
      <div class="abas mini" id="ng-abas"><button class="ativo" data-ng="compra">Comprar</button><button data-ng="emp">Empréstimo</button></div>
      <div data-ngp="compra" id="neg-box">${T.htmlNegCompra(s, j, c)}</div>
      <div data-ngp="emp" class="oculto"><div style="display:flex;gap:10px;align-items:end;flex-wrap:wrap">
        <label>Até<br><select id="em-ate"><option value="fim">o fim da temporada</option>${s.data < `${s.ano}-05-31` ? '<option value="meio">30 de junho</option>' : ""}</select></label>
        <label>Você paga do salário<br><select id="em-pct">${[25, 50, 75, 100].map(p => `<option value="${p}" ${p === 75 ? "selected" : ""}>${p}% (${MB.dinheiro(j.sal * p / 100)})</option>`).join("")}</select></label>
        <label>Taxa de empréstimo (R$ mi)<br><input id="em-taxa" type="number" step="0.1" min="0" value="0" style="width:110px"></label>
        <button class="btn" onclick="MB.telas.pedirEmprestimo(${j.id})">Pedir empréstimo</button></div>
        <p class="peq suave">Clubes não emprestam titulares. Reservas e jovens saem mais fácil; quanto mais do salário você pagar (ou com taxa), maior a chance. Ele volta ao clube no fim do prazo. Máximo de 5 emprestados.</p></div>
      <p class="peq suave">Seu caixa: ${MB.dinheiro(C(s.clubeId).caixa)}</p><div id="pr-res"></div>`;
  };
  T.saida = (id, acao) => {
    const s = S();
    let r;
    if (acao === "listar") r = MB.listarVenda(s, id, (parseFloat(document.getElementById("sv-p").value) || 0) * 1e6);
    else if (acao === "tirar") r = MB.listarVenda(s, id, null);
    else if (acao === "listaEmp") r = MB.listarEmprestimo(s, id, s.jogadores[id].aEmp ? null : document.getElementById("sv-ate").value);
    else if (acao === "emprestar") {
      const j = s.jogadores[id], ate = document.getElementById("sv-ate").value;
      if (!MB.janelaAberta(s)) r = { ok: false, msg: "A janela de transferências está fechada. Use a lista de empréstimo: as propostas chegam quando a janela abrir." };
      else {
        const of = MB.ofertaEmprestimo(s, j, ate);
        if (!of) r = { ok: false, msg: `Nenhum clube se interessou em ${j.n} por empréstimo agora. Tente a lista de empréstimo.` };
        else if (!window.confirm(`Emprestar ${j.n} ao ${of.dest.curto} até ${MB.fmtData(of.fim)}?
O ${of.dest.curto} paga ${Math.round(of.pct * 100)}% do salário (${MB.dinheiro(j.sal * of.pct)}/mês).
Se for engano, dá para pedir o retorno sem custo antes da estreia dele lá.`)) return;
        else r = MB.emprestarSaida(s, id, ate, of);
      }
    }
    else if (acao === "rescindir") {
      const j = s.jogadores[id];
      if (!window.confirm(`Rescindir o contrato de ${j.n}? Custa ${MB.dinheiro(MB.custoRescisao(s, j))} e ele fica livre.`)) return;
      r = MB.rescindir(s, id);
    }
    MB.app.salvarAuto(); MB.app.atualizarTopo();
    if (r.ok && acao !== "listar" && acao !== "tirar" && acao !== "listaEmp") { MB.ui.fecharModal(true); MB.ui.aviso(r.msg); if (MB.app.atual === "elenco") T.elenco(); return; }
    if (r.ok) { T.jogador(id); setTimeout(() => { const el = document.getElementById("sv-res"); if (el) { el.innerHTML = `<div class="neg-msg" style="border-left-color:var(--verde)">${MB.esc(r.msg)}</div>`; el.scrollIntoView(); } }, 30); return; }
    document.getElementById("sv-res").innerHTML = `<div class="neg-msg" style="border-left-color:var(--vermelho)">${MB.esc(r.msg)}</div>`;
  };
  T.pedirRetorno = id => {
    const s = S(), j = s.jogadores[id];
    let r = MB.pedirRetorno(s, id, false);
    if (r.precisaConfirmar) { if (!window.confirm(`${r.msg}
Pagar ${MB.dinheiro(r.custo)} e trazer ${j.n} de volta agora?`)) return; r = MB.pedirRetorno(s, id, true); }
    MB.app.salvarAuto(); MB.app.atualizarTopo();
    MB.ui.aviso(r.msg);
    if (r.ok) { MB.ui.fecharModal(true); if (MB.app.atual === "elenco") T.elenco(); else if (MB.app.atual === "mercado") T.mercado(); }
    else { const el = document.getElementById("rt-res"); if (el) el.innerHTML = `<div class="neg-msg" style="border-left-color:var(--vermelho)">${MB.esc(r.msg)}</div>`; }
  };
  T.renegociar = id => {
    const r = MB.renegociar(S(), id, parseFloat(document.getElementById("rn-s").value) * 1000, +document.getElementById("rn-a").value);
    document.getElementById("rn-res").innerHTML = `<p style="font-weight:600;color:${r.ok ? "var(--verde)" : "var(--vermelho)"}">${MB.esc(r.msg)}</p>`;
    if (r.ok) { MB.app.salvarAuto(); MB.app.atualizarTopo(); }
  };
  T.pedirEmprestimo = id => {
    const r = MB.pedirEmprestimo(S(), id, document.getElementById("em-ate").value, +document.getElementById("em-pct").value / 100, (parseFloat(document.getElementById("em-taxa").value) || 0) * 1e6);
    document.getElementById("pr-res").innerHTML = `<p style="font-weight:600;color:${r.ok ? "var(--verde)" : "var(--vermelho)"}">${MB.esc(r.msg)}</p>`;
    if (r.ok) { MB.app.salvarAuto(); MB.app.atualizarTopo(); }
  };
  T.contratarLivre = id => {
    const r = MB.contratarLivre(S(), id, parseFloat(document.getElementById("lv-s").value) * 1000, +document.getElementById("lv-a").value);
    document.getElementById("lv-res").innerHTML = `<p style="font-weight:600;color:${r.ok ? "var(--verde)" : "var(--vermelho)"}">${MB.esc(r.msg)}</p>`;
    if (r.ok) { MB.app.salvarAuto(); MB.app.atualizarTopo(); }
  };
  // ---- negociacao de compra em rodadas: 1) com o clube  2) com o jogador ----
  const corNeg = { ok: "var(--verde)", jogador: "var(--verde)", contra: "var(--amarelo)", contraJog: "var(--amarelo)" };
  T.htmlNegCompra = (s, j, c, ultima) => {
    const n = MB.negDe(s, j.id);
    const msg = ultima ? `<div class="neg-msg" style="border-left-color:${corNeg[ultima.estado] || "var(--vermelho)"}">${MB.esc(ultima.msg)}</div>` : "";
    if (ultima && ultima.estado === "ok") return msg;
    if (n && n.clubeOk) {
      const sug = Math.round((ultima && ultima.pede ? ultima.pede : j.sal * 1.15) / 1000);
      return `${msg}<div class="neg-etapa"><b>2. Contrato com ${MB.esc(MB.apelido(j.n))}</b> <span class="peq suave">· acordo com o ${MB.esc(c.curto)}: ${MB.dinheiro(n.clubeOk.valor)}${n.clubeOk.parcelas > 1 ? ` em ${n.clubeOk.parcelas}x` : ""}</span></div>
        <div style="display:flex;gap:10px;align-items:end;flex-wrap:wrap"><label>Salário (R$ mil/mês)<br><input id="pj-s" type="number" step="5" value="${sug}" style="width:120px"></label>${selAnos("pj-a", j.i >= 31 ? 2 : 3)}
        <label>Luvas (R$ mi)<br><input id="pj-l" type="number" step="0.1" min="0" value="0" style="width:100px"></label>
        <button class="btn" onclick="MB.telas.negJogador(${j.id})">Oferecer contrato</button></div>
        <p class="peq suave">Hoje ele ganha ${MB.dinheiro(j.sal)}/mês. Luvas compensam parte do salário; veteranos valorizam mais anos de contrato. Até 3 conversas.</p>`;
    }
    const bloq = n && n.bloqueadoAte && s.data < n.bloqueadoAte;
    if (bloq) return `${msg}<p class="suave">O ${MB.esc(c.curto)} só volta a negociar em ${MB.fmtData(n.bloqueadoAte)}.</p>`;
    const contra = n && n.contra && !n.bloqueadoAte ? n.contra : null;
    const inicial = contra || (ultima && ultima.estado === "contra" ? n.contra : null) || Math.round(j.valor * 0.9 / 1e5) * 1e5;
    return `${msg}<div class="neg-etapa"><b>1. Proposta ao ${MB.esc(c.curto)}</b>${n && n.rodada ? ` <span class="peq suave">· rodada ${n.rodada + 1} de 3</span>` : ""}</div>
      <div style="display:flex;gap:10px;align-items:end;flex-wrap:wrap"><label>Valor (R$ mi)<br><input id="pr-v" type="number" step="0.1" value="${(inicial / 1e6).toFixed(1)}" style="width:110px"></label>
        <label>Pagamento<br><select id="pr-p"><option value="1">À vista</option><option value="2">2 parcelas (6 meses)</option><option value="3">3 parcelas (1 ano)</option></select></label>
        <label>% de revenda para eles<br><select id="pr-r"><option value="0">Nenhum</option><option value="10">10%</option><option value="20">20%</option></select></label>
        <button class="btn" onclick="MB.telas.enviarProposta(${j.id})">Enviar proposta</button>
        ${contra ? `<button class="btn sec" onclick="MB.telas.enviarProposta(${j.id}, ${contra})">Aceitar ${MB.dinheiro(contra)}</button>` : ""}</div>
      <p class="peq suave">Valor de mercado estimado: ${MB.dinheiro(j.valor)}. O clube responde com aceite, contraproposta ou recusa; até 3 rodadas. Oferta muito baixa irrita e fecha a porta por um tempo. Parcelar e ceder % de revenda deixam a oferta mais atraente para eles.</p>`;
  };
  const redesenharNeg = (id, r) => {
    const s = S(), j = s.jogadores[id];
    const box = document.getElementById("neg-box");
    if (box) box.innerHTML = T.htmlNegCompra(s, j, C(r.estado === "ok" ? (MB.negDe(s, id) || {}).clube || j.c : j.c), r);
    if (r.estado === "ok") { MB.app.salvarAuto(); MB.app.atualizarTopo(); } else MB.app.salvarAuto();
  };
  T.enviarProposta = (id, valorFixo) => {
    const v = valorFixo != null ? valorFixo : parseFloat(document.getElementById("pr-v").value) * 1e6;
    const r = MB.negCompra(S(), id, { valor: v, parcelas: valorFixo != null ? 1 : +document.getElementById("pr-p").value, revenda: valorFixo != null ? 0 : +document.getElementById("pr-r").value });
    redesenharNeg(id, r);
  };
  T.negJogador = id => {
    const r = MB.negJogador(S(), id, { salario: parseFloat(document.getElementById("pj-s").value) * 1000, anos: +document.getElementById("pj-a").value, luvas: (parseFloat(document.getElementById("pj-l").value) || 0) * 1e6 });
    redesenharNeg(id, r);
  };

  // ---------------- tatica / escalacao ----------------
  let sel = null;
  const prepararTatica = (s, c) => {
    c.tatica = MB.taticaPadrao(c.tatica);
    c.ordens = c.ordens || {};
    // marcacao individual de um jogo antigo nao vale para o proximo adversario
    { const g = MB.proximoJogoDoClube(s, s.clubeId, s.data); MB.limparMarcacoes(s, s.clubeId, g ? (g.m === s.clubeId ? g.v : g.m) : null); }
    if (!c.formRevista && MB.melhorFormacao && !c.tatica.custom) {
      c.formRevista = true;
      const melhor = MB.melhorFormacao(s, s.clubeId)[0];
      if (melhor && melhor.form !== c.tatica.form && melhor.v - MB.nivelFormacao(s, s.clubeId, c.tatica.form).v >= 1) { c.tatica.form = melhor.form; c.escalacao = null; }
    }
    if (!c.escalacao || c.escalacao.length !== 11 || c.escalacao.some(id => !s.jogadores[id] || s.jogadores[id].c !== s.clubeId)) c.escalacao = MB.autoEscalar(s, s.clubeId);
    if (!Array.isArray(c.banco)) c.banco = MB.bancoAuto(s, s.clubeId, c.escalacao);
    c.banco = c.banco.filter((id, k, a) => a.indexOf(id) === k && s.jogadores[id] && s.jogadores[id].c === s.clubeId && !c.escalacao.includes(id)).slice(0, MB.BANCO_MAX);
  };
  // depois de mexer no time titular: quem saiu do XI ocupa a vaga no banco de quem entrou
  const sincBanco = (c, antes) => {
    const depois = c.escalacao, entrou = depois.filter(id => id != null && !antes.includes(id)), saiu = antes.filter(id => id != null && !depois.includes(id));
    for (const id of entrou) { const k = c.banco.indexOf(id); if (k >= 0) { if (saiu.length) c.banco[k] = saiu.shift(); else c.banco.splice(k, 1); } }
    for (const id of saiu) if (c.banco.length < MB.BANCO_MAX && !c.banco.includes(id)) c.banco.push(id);
  };
  T.banco = (id, poe) => {
    const s = S(), c = C(s.clubeId);
    if (poe) { if (c.banco.length >= MB.BANCO_MAX) return MB.ui.aviso(`O banco já tem ${MB.BANCO_MAX}. Tire alguém antes.`); if (!c.banco.includes(id)) c.banco.push(id); }
    else c.banco = c.banco.filter(x => x !== id);
    sel = null; if (T._perfil && T._perfil.id !== id) T._perfil = null; T.tatica();
  };
  // titulares provaveis do proximo adversario (para marcacao individual)
  T.provaveisAdversario = () => {
    const s = S(), g = MB.proximoJogoDoClube(s, s.clubeId, s.data);
    if (!g) return { adv: null, jogs: [] };
    const adv = g.m === s.clubeId ? g.v : g.m;
    const ids = MB.autoEscalar(s, adv), form = MB.formPos(MB.taticaPadrao(C(adv).tatica));
    const posDe = {};
    const jogs = ids.map((id, i) => { const j = s.jogadores[id]; if (j) posDe[id] = form[i]; return j; }).filter(j => j && posDe[j.id] !== "GOL");
    return { adv: C(adv), jogs, posDe };
  };
  const resumoOrdens = o => {
    const p = [];
    for (const [k, v] of Object.entries(o || {})) {
      if (k === "marcar") { const a = S().jogadores[v]; if (a) p.push("🎯 " + MB.apelido(a.n)); }
      else if (MB.ORDENS[k] && v !== "normal") p.push(MB.ORDENS[k].op[v]);
    }
    return p;
  };
  const linhaRes = (j, noBanco) => `<tr class="clicavel arrasta ${sel && sel.id === j.id ? "meu" : ""} ${MB.disponivel(j) ? "" : "indisp"}" data-res="${j.id}" onclick="MB.telas.clicarReserva(${j.id})"><td><span class="pos ${j.p}">${j.p}</span></td><td>${MB.esc(j.n)}</td><td class="num">${j.i}</td><td class="num">${MB.ui.ovr(MB.ovr(j))}</td><td><span class="barra" title="Físico ${Math.round(j.cond)}%"><i style="width:${j.cond}%;background:${j.cond > 75 ? "var(--verde-claro)" : "var(--amarelo)"}"></i></span></td><td>${j.lesao > 0 ? `<span class="tag les">lesão</span>` : ""}${j.susp > 0 ? '<span class="tag sus">susp.</span>' : ""}</td>
    <td class="num"><button class="lnk-banco ${noBanco ? "tira" : "poe"}" title="${noBanco ? "Tirar do banco" : "Levar para o banco"}" onclick="event.stopPropagation();MB.telas.banco(${j.id},${!noBanco})">${noBanco ? "✕" : "+ banco"}</button></td></tr>`;
  const htmlBanco = (s, c, form, fora) => {
    const banco = c.banco.map(id => s.jogadores[id]).filter(Boolean);
    const indisp = banco.filter(j => !MB.disponivel(j));
    // cobertura: cada posicao do time tem alguem no banco que joga ali?
    const posicoes = [...new Set(form)].sort((a, b) => MB.POS_ORDEM.indexOf(a) - MB.POS_ORDEM.indexOf(b));
    const cobre = p => banco.filter(j => MB.disponivel(j) && MB.encaixe(j, p) >= 0.9);
    const cob = posicoes.map(p => { const q = cobre(p); return `<span class="cob ${q.length ? "ok" : "falta"}" title="${q.length ? "Reserva: " + MB.esc(q.map(j => MB.apelido(j.n)).join(", ")) : "Ninguém no banco para essa posição"}">${p} ${q.length ? "✔" : "⚠"}</span>`; }).join("");
    const semGol = !banco.some(j => j.p === "GOL" && MB.disponivel(j));
    return `<div class="card banco-card"><h3>Banco de reservas <span class="banco-cont ${banco.length === MB.BANCO_MAX ? "cheio" : ""}">${banco.length}/${MB.BANCO_MAX}</span> <button class="btn sec mini" id="t-banco-auto">Banco automático</button></h3>
      <p class="peq suave">Até ${MB.BANCO_MAX} relacionados. No jogo: 5 substituições, em até 3 paradas (as do intervalo não contam).</p>
      ${banco.length < MB.BANCO_MAX ? `<p class="peq aviso-banco">Faltam ${MB.BANCO_MAX - banco.length}: no jogo o auxiliar completa o banco com os melhores disponíveis. Para escolher você mesmo, use "+ banco" ou "Banco automático".</p>` : ""}
      ${semGol ? '<div class="alerta-elenco">⚠ Sem goleiro reserva: se o titular se machucar ou for expulso, um jogador de linha vai para o gol.</div>' : ""}
      ${indisp.length ? `<div class="alerta-elenco">⚠ ${indisp.map(j => MB.esc(MB.apelido(j.n))).join(", ")} não pode${indisp.length > 1 ? "m" : ""} jogar: o auxiliar põe outro no lugar na hora do jogo.</div>` : ""}
      <div class="cobertura"><span class="peq suave">Reserva por posição:</span> ${cob}</div>
      ${MB.SETORES.map(([k, nome, ps]) => { const js = banco.filter(j => ps.includes(j.p)).sort((a, b) => MB.POS_ORDEM.indexOf(a.p) - MB.POS_ORDEM.indexOf(b.p) || MB.ovr(b) - MB.ovr(a));
        return `<div class="banco-setor"><h4>${nome} <small>${js.length}</small></h4>${js.length ? `<table>${js.map(j => linhaRes(j, true)).join("")}</table>` : '<p class="peq suave">ninguém</p>'}</div>`; }).join("")}
    </div>`;
  };
  const htmlForaLista = (s, c, fora) => { const resto = fora.filter(j => !c.banco.includes(j.id));
    return `<div class="card"><h3>Fora da lista <small class="suave">não relacionados · ${resto.length}</small></h3><table>${resto.map(j => linhaRes(j, false)).join("")}</table>
      <p class="peq suave">Clique num jogador e depois num titular do campinho para trocar; ou arraste. “+ banco” leva para o banco.</p></div>`;
  };
  T.tatica = () => {
    const s = S(), c = C(s.clubeId);
    prepararTatica(s, c);
    const form = MB.formPos(c.tatica), coord = MB.formCoord(c.tatica);
    const xi = c.escalacao.map(id => s.jogadores[id]);
    const fora = MB.elenco(s, s.clubeId).filter(j => !c.escalacao.includes(j.id)).sort((a, b) => MB.POS_ORDEM.indexOf(a.p) - MB.POS_ORDEM.indexOf(b.p) || MB.ovr(b) - MB.ovr(a));
    const gProx = MB.proximoJogoDoClube(s, s.clubeId, s.data);
    const podeJ = j => !j || (MB.dispNaData && gProx ? MB.dispNaData(s, j, gProx) : MB.disponivel(j));
    const vagasAbertas = xi.map((j, i) => j && !podeJ(j) ? i : -1).filter(i => i >= 0);
    const forca = Math.round(MB.avg(xi.map((j, i) => j && podeJ(j) ? MB.forcaEm(j, form[i]) : 0)));
    const { adv } = T.provaveisAdversario();
    MB.ui.tela(`<div class="cab-tela"><h1>Tática</h1><div class="suave">${adv ? `Próximo adversário: ${MB.ui.escudo(adv, 22)} <b>${MB.esc(adv.curto)}</b>` : ""}</div></div>
      <div class="grade gtat">
        <div class="card">
          <div class="linha-ctrl"><label>Formação<select id="t-form">${c.tatica.custom ? `<option value="__custom" selected>Personalizada (base ${c.tatica.form})</option>` : ""}${Object.keys(MB.FORMACOES).map(f => `<option ${f === c.tatica.form && !c.tatica.custom ? "selected" : ""}>${f}</option>`).join("")}</select></label>
            <label>Mentalidade<select id="t-est">${Object.entries(MB.ESTILOS).map(([k, n]) => `<option value="${k}" ${k === c.tatica.estilo ? "selected" : ""}>${n}</option>`).join("")}</select></label>
            <button class="btn sec" id="t-auto">Escalação automática</button></div>
          ${vagasAbertas.length ? `<div class="alerta-elenco vaga-aberta">⚠ ${vagasAbertas.length === 1 ? "Vaga aberta" : `${vagasAbertas.length} vagas abertas`} para o próximo jogo: ${vagasAbertas.map(i => `${MB.esc(MB.apelido(xi[i].n))} <small>(${MB.esc(MB.motivoFora(s, xi[i], gProx))})</small>`).join(", ")}. Arraste um reserva para a vaga; se você não mexer, o auxiliar põe alguém só nessa posição.</div>` : ""}
          <div class="campo">${'<div class="area cima"></div><div class="area baixo"></div>'}
            ${form.map((p, i) => { const j = xi[i]; const enc = j ? MB.encaixe(j, p) : 0; const ord = j ? resumoOrdens(MB.ordensValidas(c.ordens[j.id], p)) : [];
              return `<div class="slot ${sel && sel.slot === i ? "sel" : ""} ${vagasAbertas.includes(i) ? "fora-jogo" : ""}" data-slot="${i}" ${vagasAbertas.includes(i) ? `title="${MB.esc(MB.apelido(j.n))} não joga a próxima partida (${MB.esc(MB.motivoFora(s, j, gProx))}). Vaga aberta: arraste alguém para cá, ou o auxiliar preenche na hora do jogo."` : ""} style="left:${coord[i][0]}%;bottom:${coord[i][1]}%" onclick="MB.telas.clicarSlot(${i})">
                <div class="ci">${j ? MB.avatar(j, c, 44) : ""}<span class="ci-ovr">${j ? MB.ovr(j) : "?"}</span>${ord.length ? '<span class="ci-ord" title="' + MB.esc(ord.join(" · ")) + '">⚑</span>' : ""}</div>
                <div class="nm">${j ? MB.esc(MB.apelido(j.n)) : "vazio"}</div><div class="enc">${p}${j && enc < 0.9 ? " ⚠" : ""}</div>${vagasAbertas.includes(i) ? `<div class="fora-tag">${MB.esc(MB.motivoFora(s, j, gProx).split(" ")[0].toUpperCase())}</div>` : ""}</div>`; }).join("")}
          </div>
          ${dicaFormacao(s, c)}
          <p class="suave peq">Nível em campo: <b>${forca}</b> · <b>clique</b> num jogador para ver o perfil e comparar · <b>arraste</b> um jogador para outro (troca), do banco para o campo (escala) ou para um espaço vazio (muda a posição) · ⚠ fora de posição · ⚑ tem ordem individual</p>
        </div>
        <div>
          ${htmlBanco(s, c, form, fora)}
          <div class="card"><h3>Instruções para o time</h3>
            <div class="instr">${Object.entries(MB.INSTRUCOES).map(([k, d], i, arr) => `${MB.grupoInstr ? MB.grupoInstr(arr, i) : ""}<div class="instr-lin"><span>${d.nome}</span><div class="seg">${Object.entries(d.op).map(([v, n]) => `<button data-ins="${k}" data-v="${v}" class="${(c.tatica[k] || MB.taticaPadrao()[k]) === v ? "ativo" : ""}">${n}</button>`).join("")}</div></div>`).join("")}</div>
            <p class="peq suave">Pressão alta e linha alta cansam mais e deixam espaço nas costas. Contra-ataque rende com atacantes rápidos. Catimba segura o resultado no fim, mas rende cartão.</p>
          </div>
          <div class="card"><h3>Ordens individuais</h3>
            <table class="tab-ordens">${form.map((p, i) => { const j = xi[i]; if (!j) return ""; const o = resumoOrdens(MB.ordensValidas(c.ordens[j.id], p));
              return `<tr class="clicavel" onclick="MB.telas.ordens(${j.id},'${p}')"><td><span class="pos ${p}">${p}</span></td><td>${MB.esc(MB.apelido(j.n))}</td><td class="peq">${o.length ? MB.esc(o.join(" · ")) : '<span class="suave">padrão</span>'}</td><td class="peq" style="text-align:right">editar ›</td></tr>`; }).join("")}</table>
          </div>
          ${htmlForaLista(s, c, fora)}
        </div>
      </div>${T._perfil ? htmlGaveta(s, c, form) : ""}`);
    document.getElementById("t-form").onchange = e => { if (e.target.value === "__custom") return; c.tatica.form = e.target.value; delete c.tatica.custom; const antes = c.escalacao.slice(); c.escalacao = MB.autoEscalar(s, s.clubeId); sincBanco(c, antes); sel = null; T.tatica(); };
    document.getElementById("t-banco-auto").onclick = () => { c.banco = MB.bancoAuto(s, s.clubeId, c.escalacao); T.tatica(); MB.ui.aviso("Banco montado pelo auxiliar: goleiro, defesa, meio e ataque."); };
    ligarArrastar(s, c);
    document.getElementById("t-est").onchange = e => { c.tatica.estilo = e.target.value; };
    document.getElementById("t-auto").onclick = () => {
      const op = MB.melhorFormacao ? MB.melhorFormacao(s, s.clubeId) : [], atual = c.tatica.custom ? null : c.tatica.form;
      const best = op[0], cur = op.find(x => x.form === atual);
      let msg = "Time e banco escalados pelo auxiliar.";
      if (best && (!cur || best.v - cur.v >= 1)) { msg = `O auxiliar mudou para o ${best.form}: ${cur ? `rende +${(best.v - cur.v).toFixed(1)} de nível` : "encaixa melhor no elenco"}${cur && cur.improv > best.improv ? `, com ${cur.improv - best.improv} improvisado(s) a menos` : ""}. Time e banco escalados.`; c.tatica.form = best.form; delete c.tatica.custom; }
      c.escalacao = MB.autoEscalar(s, s.clubeId); c.banco = MB.bancoAuto(s, s.clubeId, c.escalacao); sel = null; T._perfil = null; T.tatica(); MB.ui.aviso(msg);
    };
    document.querySelectorAll("[data-ins]").forEach(b => b.onclick = () => {
      c.tatica[b.dataset.ins] = b.dataset.v;
      document.querySelectorAll(`[data-ins="${b.dataset.ins}"]`).forEach(x => x.classList.toggle("ativo", x === b));
    });
  };
  // ---- arrastar e soltar no campinho ----
  function ligarArrastar(s, c) {
    const campo = document.querySelector(".campo");
    if (!campo) return;
    let drag = null;
    const inicia = (ev, tipo, valor, origem) => {
      if (ev.button !== 0) return;
      if (ev.pointerType === "touch" && MB.cel && MB.cel.ativo()) return;   // celular: o dedo rola a tela; troca por toque (folha "Trocar")
      drag = { tipo, valor, origem, x0: ev.clientX, y0: ev.clientY, mov: false, fant: null };
    };
    campo.querySelectorAll(".slot").forEach(el => el.addEventListener("pointerdown", ev => inicia(ev, "slot", +el.dataset.slot, el)));
    document.querySelectorAll("tr[data-res]").forEach(el => el.addEventListener("pointerdown", ev => inicia(ev, "res", +el.dataset.res, el)));
    const mover = ev => {
      if (!drag) return;
      if (!drag.mov && Math.hypot(ev.clientX - drag.x0, ev.clientY - drag.y0) < 6) return;
      if (!drag.mov) {
        drag.mov = true;
        const f = document.createElement("div");
        f.className = "fantasma-arr";
        f.innerHTML = drag.tipo === "slot" ? drag.origem.querySelector(".ci").outerHTML + `<div class="nm">${drag.origem.querySelector(".nm").textContent}</div>`
          : `<div class="nm">${MB.esc(s.jogadores[drag.valor].n)}</div>`;
        document.body.appendChild(f); drag.fant = f;
        if (drag.tipo === "slot") drag.origem.style.opacity = 0.35;
        document.body.classList.add("arrastando");
      }
      drag.fant.style.left = ev.clientX + "px"; drag.fant.style.top = ev.clientY + "px";
      const alvo = alvoEm(ev);
      campo.querySelectorAll(".slot").forEach(x => x.classList.toggle("alvo-arr", alvo && alvo.slot === +x.dataset.slot));
      campo.classList.toggle("alvo-campo", !!(alvo && alvo.campo));
    };
    const alvoEm = (ev, dd = drag) => {
      if (dd.fant) dd.fant.style.display = "none";
      const el = document.elementFromPoint(ev.clientX, ev.clientY);
      if (dd.fant) dd.fant.style.display = "";
      if (!el) return null;
      const sl = el.closest(".slot");
      if (sl && !(dd.tipo === "slot" && +sl.dataset.slot === dd.valor)) return { slot: +sl.dataset.slot };
      const tr = el.closest("tr[data-res]");
      if (tr && dd.tipo === "slot") return { res: +tr.dataset.res };
      if (el.closest(".campo") && dd.tipo === "slot") return { campo: true };
      return null;
    };
    const solta = ev => {
      if (!drag) return;
      const d = drag; drag = null;
      document.body.classList.remove("arrastando");
      if (!d.mov) return;                       // foi so um clique: o onclick cuida
      T._arrastou = performance.now();
      if (d.fant) d.fant.remove();
      if (d.origem) d.origem.style.opacity = "";
      const alvo = alvoEm(ev, d);
      const e = c.escalacao, antesXI = e.slice();
      if (alvo && alvo.slot != null) {
        if (d.tipo === "slot") [e[d.valor], e[alvo.slot]] = [e[alvo.slot], e[d.valor]];
        else if (!barrado(d.valor)) { const ja = e.indexOf(d.valor); if (ja >= 0) e[ja] = e[alvo.slot]; e[alvo.slot] = d.valor; }
      } else if (alvo && alvo.res != null) {
        if (!barrado(alvo.res)) e[d.valor] = alvo.res;
      } else if (alvo && alvo.campo) {
        const r = campo.getBoundingClientRect();
        const x = MB.clamp((ev.clientX - r.left) / r.width * 100, 6, 94), y = MB.clamp((r.bottom - ev.clientY) / r.height * 100, 4, 94);
        const pos = MB.formPos(c.tatica).slice(), coord = MB.formCoord(c.tatica).map(p => p.slice());
        coord[d.valor] = [Math.round(x), Math.round(y)];
        if (pos[d.valor] !== "GOL") pos[d.valor] = MB.posPorCoord(x, y);
        else coord[d.valor] = [Math.round(MB.clamp(x, 35, 65)), Math.round(MB.clamp(y, 3, 12))];   // goleiro fica no gol
        c.tatica.custom = { pos, coord };
        const j = s.jogadores[e[d.valor]];
        if (j) MB.ui.aviso(`${MB.apelido(j.n)} agora joga como ${MB.POS_NOMES[pos[d.valor]].toLowerCase()}${MB.encaixe(j, pos[d.valor]) < 0.9 ? " (fora da posição de origem)" : ""}.`);
      }
      sincBanco(c, antesXI);
      sel = null; T.tatica();
    };
    // um so par de ouvintes globais (a tela e redesenhada a cada mudanca)
    if (T._arrOff) T._arrOff();
    // o navegador cancela o arraste quando vira rolagem: limpa o fantasma (senao o nome ficava preso na tela)
    const cancela = () => { if (!drag) return; const d = drag; drag = null; if (d.fant) d.fant.remove(); if (d.origem) d.origem.style.opacity = ""; document.body.classList.remove("arrastando"); campo.querySelectorAll(".alvo-arr").forEach(x => x.classList.remove("alvo-arr")); campo.classList.remove("alvo-campo"); };
    document.addEventListener("pointermove", mover); document.addEventListener("pointerup", solta); document.addEventListener("pointercancel", cancela);
    T._arrOff = () => { document.removeEventListener("pointermove", mover); document.removeEventListener("pointerup", solta); document.removeEventListener("pointercancel", cancela); };
  }
  // quem nao joga a proxima partida nao entra no time (fica no elenco, desativado)
  const barrado = id => {
    const s = S(), j = s.jogadores[id], g = MB.proximoJogoDoClube(s, s.clubeId, s.data);
    if (!j || (MB.dispNaData && g ? MB.dispNaData(s, j, g) : MB.disponivel(j))) return false;
    MB.ui.aviso(`${MB.apelido(j.n)} não pode ser escalado para o próximo jogo: ${MB.motivoFora(s, j, g)}.`);
    return true;
  };
  T.clicarSlot = i => {
    if (T._arrastou && performance.now() - T._arrastou < 400) return;
    const c = C(S().clubeId);
    if (sel == null) { sel = { slot: i }; T._perfil = { slot: i }; return T.tatica(); }
    if (sel.slot === i) { sel = null; const j = S().jogadores[c.escalacao[i]]; T.tatica(); if (j) T.ordens(j.id, MB.formPos(c.tatica)[i]); return; }
    const antes = c.escalacao.slice();
    if (sel.slot != null) { const e = c.escalacao; [e[sel.slot], e[i]] = [e[i], e[sel.slot]]; }
    else if (sel.id != null) { if (barrado(sel.id)) { sel = null; return T.tatica(); } c.escalacao[i] = sel.id; }
    sincBanco(c, antes);
    T._perfil = { slot: i }; sel = null; T.tatica();
  };
  T.clicarReserva = id => {
    if (T._arrastou && performance.now() - T._arrastou < 400) return;
    const c = C(S().clubeId);
    if (sel && sel.slot != null && barrado(id)) { sel = null; return T.tatica(); }
    if (sel && sel.slot != null) { const antes = c.escalacao.slice(); c.escalacao[sel.slot] = id; sincBanco(c, antes); T._perfil = { slot: sel.slot }; sel = null; return T.tatica(); }
    sel = { id }; T._perfil = { id }; T.tatica();
  };
  // ---- gaveta de perfil na tela Tatica (rodada 6, item 13) ----
  const dicaFormacao = (s, c) => {
    if (!MB.melhorFormacao || c.tatica.custom) return "";
    const op = MB.melhorFormacao(s, s.clubeId), cur = op.find(x => x.form === c.tatica.form), best = op[0];
    if (!cur || !best || best.form === cur.form || best.v - cur.v < 1.5) return "";
    return `<div class="dica-form">${MB.ic ? MB.ic("apito", 14) : ""} <span><b>Auxiliar:</b> ${cur.improv ? `no ${cur.form} temos ${cur.improv} improvisado${cur.improv > 1 ? "s" : ""}. ` : ""}Com este elenco, o <b>${best.form}</b> renderia +${(best.v - cur.v).toFixed(1)}.</span> <button class="btn sec mini" onclick="MB.telas.usarFormacao('${best.form}')">Usar ${best.form}</button></div>`;
  };
  T.usarFormacao = f => { const s = S(), c = C(s.clubeId), antes = c.escalacao.slice(); c.tatica.form = f; delete c.tatica.custom; c.escalacao = MB.autoEscalar(s, s.clubeId); sincBanco(c, antes); sel = null; T._perfil = null; T.tatica(); MB.ui.aviso(`Formação ${f}: time remontado pelo auxiliar.`); };
  const n1 = v => v == null ? "–" : v.toFixed(1).replace(".", ",");
  const chipNota = v => v == null ? '<span class="suave">–</span>' : `<span class="nota-chip ${v >= 7.3 ? "boa" : v < 6.3 ? "ruim" : ""}">${n1(+v)}</span>`;
  const htmlGaveta = (s, c, form) => {
    const P = T._perfil;
    let slot = P.slot != null ? P.slot : c.escalacao.indexOf(P.id);
    const j = s.jogadores[P.slot != null ? c.escalacao[P.slot] : P.id];
    if (!j) { T._perfil = null; return ""; }
    if (slot < 0) slot = -1;
    const pos = slot >= 0 ? form[slot] : j.p, tit = slot >= 0;
    const fPos = Math.round(MB.forcaEm(j, pos)), fNat = Math.round(MB.forcaEm(j, j.p));
    const chave = ((MB.ATR_CHAVE || MB.AT_POS || {})[pos] || []).map(k => `<span class="at-ch"><small>${MB.AT_NOMES[MB.AT[k]]}</small><b class="at ${MB.attr(j, k) >= 16 ? "a4" : MB.attr(j, k) >= 13 ? "a3" : "a2"}">${MB.attr(j, k)}</b></span>`).join("");
    const mn = MB.mediaNota ? MB.mediaNota(j) : null;
    const ult = (j.ult || []).slice(-5).map(x => chipNota(+x)).join(" ") || '<span class="suave">sem jogos</span>';
    const sat = j.sat == null ? 65 : j.sat;
    const linha = (x, eu) => { const f = Math.round(MB.forcaEm(x, pos)); return { x, f, cond: Math.round(x.cond), mn: MB.mediaNota(x), mu: MB.mediaUlt(x), eu }; };
    let corpo = "";
    if (tit) {
      const pq = MB.porqueTitular(s, c, j, pos);
      const rows = [linha(j, true)].concat(pq.conc.map(x => linha(x, false)));
      const mx = k => Math.max(...rows.map(r => r[k] == null ? -1 : r[k]));
      const cel = (r, k, txt) => `<td class="num ${rows.length > 1 && r[k] != null && r[k] === mx(k) ? "melhor" : ""}">${txt}</td>`;
      corpo = `<div class="gv-aux">${MB.ic ? MB.ic("apito", 14) : ""} ${MB.esc(pq.txt)}</div>
        <h4>Concorrentes para ${pos}</h4>${pq.conc.length ? `<table class="gv-comp"><tr><th>Jogador</th><th class="num" title="Nível nesta posição, com físico e moral">Na pos.</th><th class="num">Físico</th><th class="num">Média</th><th class="num">Últ. 5</th><th></th></tr>
        ${rows.map(r => `<tr class="${r.eu ? "eu" : ""}"><td><span class="pos ${r.x.p}">${r.x.p}</span> ${MB.esc(MB.apelido(r.x.n))}${!MB.disponivel(r.x) ? ' <span class="tag les">fora</span>' : ""}<small class="suave">${r.eu ? " · titular" : c.banco.includes(r.x.id) ? " · banco" : c.escalacao.includes(r.x.id) ? " · titular em " + form[c.escalacao.indexOf(r.x.id)] : ""}</small></td>${cel(r, "f", r.f)}${cel(r, "cond", r.cond + "%")}${cel(r, "mn", n1(r.mn))}${cel(r, "mu", n1(r.mu))}<td>${r.eu ? "" : `<button class="btn sec mini" onclick="MB.telas.trocarPerfil(${slot},${r.x.id})" ${MB.disponivel(r.x) ? "" : "disabled"}>Trocar</button>`}</td></tr>`).join("")}</table>` : '<p class="peq suave">Ninguém mais no elenco joga nessa posição.</p>'}
        <div class="gv-acoes"><button class="btn sec mini" onclick="MB.telas.gavetaSai(${slot},true)">Mandar para o banco</button><button class="btn sec mini" onclick="MB.telas.gavetaSai(${slot},false)">Tirar da lista</button><button class="btn sec mini" onclick="MB.telas.ordens(${j.id},'${pos}')">Ordens individuais</button></div>`;
    } else {
      const vagas = form.map((p, i) => { const t = s.jogadores[c.escalacao[i]]; if ((p === "GOL") !== (j.p === "GOL")) return null; const enc = MB.encaixe(j, p); if (enc < 0.9 && p !== j.p) return null;
        const fe = MB.forcaEm(j, p), ft = t ? MB.forcaEm(t, p) : 0; return { i, p, t, fe: Math.round(fe), ft: Math.round(ft), g: fe - ft }; }).filter(Boolean).sort((a, b) => b.g - a.g).slice(0, 3);
      const noBanco = c.banco.includes(j.id);
      corpo = `<h4>Onde ele entraria</h4>${vagas.length ? `<table class="gv-comp"><tr><th>Vaga</th><th>Titular hoje</th><th class="num">Ele</th><th class="num">Titular</th><th></th></tr>${vagas.map(v => `<tr><td><span class="pos ${v.p}">${v.p}</span></td><td>${v.t ? MB.esc(MB.apelido(v.t.n)) : "vazio"}</td><td class="num ${v.g > 0 ? "melhor" : ""}">${v.fe}</td><td class="num ${v.g < 0 ? "melhor" : ""}">${v.ft}</td><td><button class="btn sec mini" onclick="MB.telas.trocarPerfil(${v.i},${j.id})" ${MB.disponivel(j) ? "" : "disabled"}>Pôr aqui</button></td></tr>`).join("")}</table>` : '<p class="peq suave">Ele não tem vaga natural nesta formação.</p>'}
        <div class="gv-acoes"><button class="btn sec mini" onclick="MB.telas.banco(${j.id},${!noBanco})">${noBanco ? "Tirar do banco" : "Levar para o banco"}</button></div>`;
    }
    return `<aside class="gaveta-jog" role="dialog" aria-label="Perfil de ${MB.esc(j.n)}"><button class="gv-fecha" onclick="MB.telas.fecharPerfil()" aria-label="Fechar">✕</button>
      <div class="gv-topo">${MB.avatar(j, c, 64)}<div><div class="gv-nome">${MB.esc(j.n)}</div><div class="peq"><span class="pos ${pos}">${pos}</span> ${tit ? "titular" : c.banco.includes(j.id) ? "no banco" : "fora da lista"} · ${j.i} anos · força ${MB.ovr(j)}</div>
        <div class="peq ${pos !== j.p && fPos < fNat ? "txt-desce" : "suave"}">${pos !== j.p ? `Nesta posição rende <b>${fPos}</b> (na dele, ${j.p}, ${fNat})` : `Na posição dele: rende <b>${fPos}</b> hoje`}</div></div></div>
      <div class="gv-chips"><span>Físico <b>${Math.round(j.cond)}%</b></span><span>Moral <b>${Math.round(j.moral)}</b></span><span class="sat ${MB.satClasse ? MB.satClasse(sat) : ""}">${MB.satTexto ? MB.satTexto(sat) : ""}</span>${j.lesao > 0 ? `<span class="tag les">lesão ${j.lesao}d</span>` : ""}${MB.tagsDisciplina ? MB.tagsDisciplina(s, j) : ""}${(j.fad || 0) > 22 ? '<span class="tag sus">desgaste</span>' : ""}</div>
      <div class="gv-num"><div><b>${j.est.j}</b><small>jogos</small></div><div><b>${j.est.g}</b><small>gols</small></div><div><b>${j.est.a || 0}</b><small>assist.</small></div><div><b>${n1(mn)}</b><small>média</small></div></div>
      <div class="peq">Últimas notas: ${ult}</div>
      <h4>Atributos-chave de ${pos}</h4><div class="gv-at">${chave}</div>
      ${corpo}
      <p style="margin:10px 0 0"><a href="#" onclick="MB.telas.jogador(${j.id});return false">ver ficha completa ›</a></p></aside>`;
  };
  T.fecharPerfil = () => { T._perfil = null; sel = null; T.tatica(); };
  T.trocarPerfil = (slot, id) => {
    const c = C(S().clubeId), e = c.escalacao, antes = e.slice(), k = e.indexOf(id);
    if (k >= 0) [e[k], e[slot]] = [e[slot], e[k]]; else e[slot] = id;
    sincBanco(c, antes); sel = null; T._perfil = { slot }; T.tatica();
    MB.ui.aviso(`${MB.apelido(S().jogadores[id].n)} entra como titular.`);
  };
  T.gavetaSai = (slot, banco) => {
    const s = S(), c = C(s.clubeId), j = s.jogadores[c.escalacao[slot]], pos = MB.formPos(c.tatica)[slot];
    const sub = MB.elenco(s, s.clubeId).filter(x => !c.escalacao.includes(x.id) && MB.disponivel(x)).sort((a, b) => MB.forcaEm(b, pos) - MB.forcaEm(a, pos))[0];
    if (!sub) return MB.ui.aviso("Não há quem entre no lugar dele.");
    const antes = c.escalacao.slice(); c.escalacao[slot] = sub.id; sincBanco(c, antes);
    if (!banco) c.banco = c.banco.filter(x => x !== j.id); else if (!c.banco.includes(j.id) && c.banco.length < MB.BANCO_MAX) c.banco.push(j.id);
    sel = null; T._perfil = { slot }; T.tatica();
    MB.ui.aviso(`${MB.apelido(j.n)} ${banco ? "vai para o banco" : "sai da lista"}; ${MB.apelido(sub.n)} entra.`);
  };

  // editor de ordens individuais (usado na tela de tatica e durante a partida)
  // opc: { alvos: [jogadores adversarios], aoSalvar(ord) }
  T.htmlOrdens = (j, pos, ordAtual, alvos, posDe = {}, ordDe = {}) => {
    const o = ordAtual || {};
    const dic = (k, v) => { const r = MB.avaliarOrdem(j, k, v); return r.txt ? `<div class="dica ${r.v >= 0.15 ? "boa" : r.v <= -0.15 ? "ruim" : ""}">${r.v >= 0.15 ? "✔" : r.v <= -0.15 ? "✖" : "•"} ${MB.esc(r.txt)}</div>` : ""; };
    const blocos = Object.entries(MB.ORDENS).filter(([, d]) => d.pos.includes(pos)).map(([k, d]) => `<div class="ordem-bloco"><h4>${d.nome}</h4><div class="seg">${Object.entries(d.op).map(([v, n]) => `<button data-ord="${k}" data-v="${v}" class="${(o[k] || (d.op.normal ? "normal" : "nao")) === v ? "ativo" : ""}">${n}</button>`).join("")}</div>
      <div class="dicas" data-dk="${k}">${Object.keys(d.op).filter(v => v !== "normal" && v !== "nao").map(v => `<div data-dv="${v}" class="${o[k] === v ? "" : "oculto"}">${dic(k, v)}</div>`).join("")}</div></div>`).join("");
    const marc = pos === "GOL" ? "" : `<div class="ordem-bloco"><h4>Marcação individual</h4>
      <select id="o-marcar"><option value="">Ninguém (marcação por zona)</option>${[["Defesa", ["LD", "ZAG", "LE"]], ["Meio-campo", ["VOL", "MC", "MEI"]], ["Ataque", ["PD", "PE", "ATA"]]].map(([g, ps]) => {
        const lista = alvos.filter(a => ps.includes(posDe[a.id] || a.p));
        return lista.length ? `<optgroup label="${g}">${lista.map(a => { const pa = posDe[a.id] || a.p, t = MB.tendencia(a, pa, ordDe[a.id]); return `<option value="${a.id}" ${o.marcar === a.id ? "selected" : ""}>${pa} · ${MB.esc(a.n)} (${MB.ovr(a)})${t ? " — " + MB.esc(t) : ""}</option>`; }).join("")}</optgroup>` : "";
      }).join("")}</select>
      <p class="peq suave" style="margin:6px 0 0">Vale para qualquer jogador de linha: um atacante perigoso, o meia que arma ou o lateral que sobe muito.</p>
      <div id="o-marc-dica">${o.marcar ? (alvos.find(a => a.id === o.marcar) ? dicMarc(j, alvos.find(a => a.id === o.marcar)) : "") : ""}</div></div>`;
    return `<div class="perfil">${MB.ui.carta(j, C(j.c), { mini: true })}<div class="perfil-info"><h2 style="margin:0">${MB.esc(j.n)}</h2><div class="suave">${MB.POS_NOMES[pos]} · ${MB.resumoCarta(j).map(([k, v]) => `${k} <b>${v}</b>`).join(" · ")}</div>
      <p class="peq suave">Cada ordem muda o comportamento dele no jogo. Se combinar com as características, o time ganha; se não, perde.</p></div></div>
      <div class="ordens">${blocos}${marc}</div>`;
  };
  const dicMarc = (j, a) => { const r = MB.avaliarOrdem(j, "marcar", null, a); return `<div class="dica ${r.v >= 0.15 ? "boa" : r.v <= -0.15 ? "ruim" : ""}">${r.v >= 0.15 ? "✔" : r.v <= -0.15 ? "✖" : "•"} ${MB.esc(r.txt)}</div>`; };
  T.ligarOrdens = (j, alvos, ord) => {
    document.querySelectorAll("[data-ord]").forEach(b => b.onclick = () => {
      const k = b.dataset.ord, v = b.dataset.v;
      if (v === "normal" || v === "nao") delete ord[k]; else ord[k] = v;
      document.querySelectorAll(`[data-ord="${k}"]`).forEach(x => x.classList.toggle("ativo", x === b));
      document.querySelectorAll(`[data-dk="${k}"] [data-dv]`).forEach(x => x.classList.toggle("oculto", x.dataset.dv !== v));
    });
    const sm = document.getElementById("o-marcar");
    if (sm) sm.onchange = () => {
      const id = +sm.value;
      if (id) ord.marcar = id; else delete ord.marcar;
      document.getElementById("o-marc-dica").innerHTML = id ? dicMarc(j, alvos.find(a => a.id === id)) : "";
    };
  };
  T.ordens = (id, pos) => {
    const s = S(), c = C(s.clubeId), j = s.jogadores[id];
    c.ordens = c.ordens || {};
    const ord = Object.assign({}, MB.ordensValidas(c.ordens[id], pos));
    const { adv, jogs, posDe } = T.provaveisAdversario();
    MB.ui.modal(T.htmlOrdens(j, pos, ord, jogs, posDe) + `${adv ? `<p class="peq suave">Lista de marcação: titulares prováveis do ${MB.esc(adv.curto)}.</p>` : ""}
      <div style="display:flex;gap:10px;margin-top:14px"><button class="btn" id="o-ok">Salvar ordens</button><button class="btn sec" id="o-limpa">Limpar</button></div>`);
    T.ligarOrdens(j, jogs, ord);
    document.getElementById("o-ok").onclick = () => { if (Object.keys(ord).length) c.ordens[id] = ord; else delete c.ordens[id]; MB.ui.fecharModal(true); T.tatica(); MB.ui.aviso("Ordens passadas para " + MB.apelido(j.n) + "."); };
    document.getElementById("o-limpa").onclick = () => { delete c.ordens[id]; MB.ui.fecharModal(true); T.tatica(); };
  };

  // ---------------- treino ----------------
  T.treino = () => {
    const s = S();
    const tr = s.treino || (s.treino = { foco: "equilibrado", int: "normal", ind: {} });
    const el = MB.elenco(s, s.clubeId).sort((a, b) => MB.POS_ORDEM.indexOf(a.p) - MB.POS_ORDEM.indexOf(b.p) || MB.ovr(b) - MB.ovr(a));
    tr.pos = tr.pos || {}; tr.posProg = tr.posProg || {};
    // efeito esperado do treino individual: ganho medio por mes = 0,11 x idade x intensidade
    const efeito = j => { const k = tr.ind[j.id]; if (!k) return ""; const jov = j.i <= 23 ? 1.4 : j.i <= 29 ? 1 : 0.55, m = Math.max(1, Math.round(1 / (0.11 * jov * MB.INTENSIDADE[tr.int].ganho))); return ` +1 em ~${m} ${m === 1 ? "mês" : "meses"}`; };
    const opPos = j => j.p === "GOL" ? "" : `<select data-npos="${j.id}"><option value="">—</option>${MB.POS_ORDEM.filter(p => p !== "GOL" && p !== j.p && !(j.alt || []).includes(p)).map(p => `<option ${tr.pos[j.id] === p ? "selected" : ""}>${p}</option>`).join("")}</select>`;
    const efeitoPos = j => { const p = tr.pos[j.id]; if (!p) return ""; const m = MB.mesesNovaPos(j, p), f = tr.posProg[j.id] || 0; return ` ${f}/${m} meses (hoje rende ${Math.round(MB.ovr(j) * MB.encaixe(j, p))} de ${p})`; };
    const opInd = j => `<select data-ind="${j.id}"><option value="">—</option>${Object.keys(MB.AT).map((k, i) => (j.p !== "GOL" && ["reflexos", "maos", "umx1"].includes(k)) ? "" : `<option value="${k}" ${tr.ind[j.id] === k ? "selected" : ""}>${MB.AT_NOMES[i]}</option>`).join("")}</select>`;
    MB.ui.tela(`<h1>Treino</h1>
      <div class="grade g2">
        <div class="card"><h3>Foco do treino coletivo</h3><div class="seg">${Object.entries(MB.FOCOS).map(([k, f]) => `<button data-foco="${k}" class="${tr.foco === k ? "ativo" : ""}">${f.nome}</button>`).join("")}</div>
          <p class="peq suave">O foco puxa a evolução desses atributos todo mês. Jovens evoluem mais rápido; depois dos 29, o físico começa a cair e o treino só segura a queda.</p></div>
        <div class="card"><h3>Intensidade</h3><div class="seg">${Object.entries(MB.INTENSIDADE).map(([k, f]) => `<button data-int="${k}" class="${tr.int === k ? "ativo" : ""}">${f.nome}</button>`).join("")}</div>
          <p class="peq suave">Forte: evolui mais, mas cansa e aumenta o risco de lesão. Leve: recupera o físico, evolui menos.</p>
          <p class="peq">${(() => { const it = MB.INTENSIDADE[tr.int], n = el.length, les = (it.les || 0) * n; return `Com ${it.nome.toLowerCase()}: evolução ${it.ganho >= 1.15 ? "acelerada" : it.ganho < 0.9 ? "mais lenta" : "normal"} (${Math.round(it.ganho * 100)}%)${les >= 0.05 ? ` · risco de cerca de ${les.toFixed(1).replace(".", ",")} ${les >= 1.5 ? "lesões" : "lesão"} por mês no elenco` : " · sem risco extra de lesão"}.`; })()}</p></div>
      </div>
      <div class="card"><h3>Evolução individual</h3>
      ${MB.SETORES.map(([sk, sn, ps]) => { const js = el.filter(j => ps.includes(j.p)); return js.length ? `<h4 class="setor-tit">${sn} <small class="suave">${js.length}</small></h4><table><tr><th>Pos</th><th>Jogador</th><th class="num">Idade</th><th class="num" title="${MB.NIVEL_DICA}">Nível</th><th class="num">Na temp.</th><th>Talento</th><th class="num">Jogos</th><th>Treino individual</th><th>Nova posição</th></tr>
      ${js.map(j => { const dv = j.ovrIni ? MB.ovr(j) - j.ovrIni : 0; return `<tr><td><span class="pos ${j.p}">${j.p}</span></td><td class="clicavel" onclick="MB.telas.jogador(${j.id})"><b>${MB.esc(j.n)}</b>${(j.alt || []).length ? ` <small class="suave">também ${j.alt.join(", ")}</small>` : ""}</td><td class="num">${j.i}</td><td class="num">${MB.ui.ovr(MB.ovr(j))}</td>
        <td class="num ${dv > 0 ? "txt-sobe" : dv < 0 ? "txt-desce" : "suave"}">${dv > 0 ? "▲ " + dv : dv < 0 ? "▼ " + -dv : "="}</td><td>${MB.ui.estrelasPot(j)}</td><td class="num">${j.est.j}</td><td>${opInd(j)}<small class="suave efeito" data-ef="${j.id}">${efeito(j)}</small></td><td>${opPos(j)}<small class="suave" data-efp="${j.id}">${efeitoPos(j)}</small></td></tr>`; }).join("")}</table>` : ""; }).join("")}
      <p class="peq suave">Quem joga evolui mais que quem fica no banco. O talento (estrelas) mostra até onde o jogador pode chegar.</p></div>`);
    document.querySelectorAll("[data-foco]").forEach(b => b.onclick = () => { tr.foco = b.dataset.foco; document.querySelectorAll("[data-foco]").forEach(x => x.classList.toggle("ativo", x === b)); });
    document.querySelectorAll("[data-int]").forEach(b => b.onclick = () => { tr.int = b.dataset.int; document.querySelectorAll("[data-int]").forEach(x => x.classList.toggle("ativo", x === b)); });
    document.querySelectorAll("[data-ind]").forEach(x => x.onchange = () => { if (x.value) tr.ind[x.dataset.ind] = x.value; else delete tr.ind[x.dataset.ind]; const e = document.querySelector(`[data-ef="${x.dataset.ind}"]`); if (e) e.textContent = efeito(s.jogadores[x.dataset.ind]); });
    document.querySelectorAll("[data-npos]").forEach(x => x.onchange = () => { const id = x.dataset.npos; if (x.value) { tr.pos[id] = x.value; tr.posProg[id] = 0; } else { delete tr.pos[id]; delete tr.posProg[id]; } const e = document.querySelector(`[data-efp="${id}"]`); if (e) e.textContent = efeitoPos(s.jogadores[id]); });
    document.querySelectorAll("[data-int]").forEach(b => b.addEventListener("click", () => T.treino()));
  };

  // ---------------- tabelas e copas ----------------
  T.tabelas = (aba) => {
    const s = S();
    // sem aba pedida: volta a ultima aba vista, enquanto a competicao "da vez" nao mudar; senao, a competicao da vez
    const foco = MB.compEmFoco(s), ult = T.ultimaAbaTabelas;
    aba = aba || (ult && ult.foco === foco ? ult.aba : foco);
    if (aba !== "EST" && !s.comps[aba] && !["A", "B", "C", "ART", "COPINHA"].includes(aba)) aba = foco;
    T.ultimaAbaTabelas = { foco, aba };
    if (aba === "EXT" || aba === "D") aba = "A";
    const meuEst = MB.estadualDoClube && MB.estadualDoClube(s, s.clubeId);
    const abas = [["A", "Série A"], ["B", "Série B"], ["C", "Série C"], ["CDB", "Copa do Brasil"], ["LIB", "Libertadores"], ["SULA", "Sul-Americana"], ["EST", "Estaduais"], ["COPINHA", "Copinha (base)"], ["ART", "Artilharia"]];
    if (s.comps.NE && s.comps.NE.clubes.includes(s.clubeId)) abas.splice(3, 0, ["NE", "Copa do Nordeste"]);
    if (meuEst) abas.unshift([meuEst, MB.COMP_CURTO[meuEst]]);
    let corpo;
    if (aba === "EST" || (MB.ehEstadual && MB.ehEstadual(aba) && aba !== meuEst && !(aba === "NE" && abas.some(x => x[0] === "NE")))) {
      const sel = aba === "EST" ? MB.EST_IDS.find(id => s.comps[id]) : aba;
      corpo = `<div class="card"><label>Estadual <select onchange="MB.telas.tabelas(this.value)">${MB.EST_IDS.filter(id => s.comps[id]).map(id => `<option value="${id}" ${id === sel ? "selected" : ""}>${MB.esc(MB.COMP_NOMES[id])}</option>`).join("")}</select></label></div>${T.htmlEstadual(sel)}`;
      aba = "EST";
    } else if (MB.ehEstadual && MB.ehEstadual(aba)) {
      corpo = T.htmlEstadual(aba);
    } else if (["A", "B", "C"].includes(aba)) {
      const zonas = MB.ZONAS[aba];
      const fin = aba === "B" && s.comps.BPO ? T.htmlCopa("BPO") : aba === "C" && s.comps.CQ ? T.htmlCopa("CQ") : "";
      const regraBC = { B: "Os 2 primeiros sobem direto. Do 3º ao 6º, playoff em ida e volta (3º x 6º, 4º x 5º): a melhor campanha decide em casa e avança com empate no agregado. Os 4 últimos caem.",
        C: "1ª fase em turno único (19 rodadas). Os 8 primeiros vão a dois quadrangulares em ida e volta (1º, 4º, 5º e 8º no grupo A; 2º, 3º, 6º e 7º no B); os 2 primeiros de cada grupo sobem e os líderes decidem o título. Os 4 últimos da 1ª fase caem." }[aba];
      corpo = `${fin}<div class="card">${fin ? `<h3>${MB.COMP_NOMES[aba]} · primeira fase</h3>` : ""}${T.htmlTabela(s, aba)}<div class="legenda" style="margin-top:10px">${zonas.map(z => `<span><i class="${z[2]}" style="border-left:12px solid"></i>${z[3]}</span>`).join("")}</div>${regraBC ? `<p class="peq suave" style="margin-top:8px">${regraBC}</p>` : ""}</div>`;
    } else if (aba === "COPINHA") {
      if (MB.garantirCopinha) MB.garantirCopinha(s);
      corpo = MB.htmlCopinha ? MB.htmlCopinha(s) : "";
    } else if (aba === "ART") {
      const ac = T._artComp || "A", opts = ["A", "B", "C", "CDB", "LIB", "SULA"].concat((MB.EST_IDS || []).filter(k => s.comps[k] && Object.values(s.jogos).some(g => g.comp === k && g.jogado && (C(g.m).id === s.clubeId || C(g.v).id === s.clubeId))));
      corpo = `<div class="card"><h3>Artilharia ${MB.daComp(ac)} ${MB.esc(MB.COMP_NOMES[ac] || ac)}</h3><div class="abas mini">${opts.map(k => `<button class="${k === ac ? "ativo" : ""}" onclick="MB.telas._artComp='${k}';MB.telas.tabelas('ART')">${MB.esc(MB.COMP_CURTO[k] || MB.COMP_NOMES[k] || k)}</button>`).join("")}</div><table>${MB.artilheiros(s, ac).map((a, i) => `<tr><td class="num">${i + 1}</td><td>${MB.esc(a.nome)}</td><td>${a.c != null ? MB.ui.escudo(C(a.c), 20) + " " + MB.esc(C(a.c).curto) : ""}</td><td class="num"><b>${a.n}</b></td></tr>`).join("") || '<tr><td class="suave">Nenhum gol ainda.</td></tr>'}</table></div>`;
    } else corpo = T.htmlCopa(aba);
    MB.ui.tela(`<h1>Tabelas</h1><div class="abas">${abas.map(([k, n]) => `<button class="${k === aba ? "ativo" : ""}" onclick="MB.telas.tabelas('${k}')">${n}</button>`).join("")}</div>${corpo}`);
  };

  T.htmlEstadual = id => {
    const s = S(), comp = s.comps[id];
    if (!comp) return '<p class="suave">Sem estadual nesta temporada.</p>';
    const zonas = MB.ZONAS[id] || [];
    const n1 = comp.rodadas.length, semi1 = comp.datas && comp.datas.semi && comp.datas.semi.length === 1;
    const regra = comp.fmt === "paulista" ? (comp.potes ? "Tabela única com 16 clubes, divididos em 4 potes de 4 pela força. Cada clube faz 8 jogos: 3 contra os do próprio pote e 5 contra clubes dos outros potes. Os 8 primeiros vão às quartas (1º x 8º, 2º x 7º, 3º x 6º, 4º x 5º); quartas, semifinal e final em jogo único, na casa da melhor campanha. Empate: pênaltis. Os 2 últimos caem para a A2."
        : "Turno único com 16 clubes. Os 8 primeiros vão às quartas de final (1º x 8º, 2º x 7º, 3º x 6º, 4º x 5º); quartas, semifinal e final em ida e volta, com a melhor campanha decidindo em casa. Empate no placar agregado: pênaltis. Os 2 últimos são rebaixados.")
      : `Primeira fase com ${n1} rodadas. Os 4 primeiros vão à semifinal (1º x 4º, 2º x 3º)${semi1 ? ", em jogo único na casa da melhor campanha; a final é em ida e volta, com a melhor campanha decidindo em casa" : "; semifinal e final em ida e volta, com a melhor campanha decidindo em casa"}.`;
    return `${comp.fases.length ? T.htmlCopa(id) : ""}<div class="card"><h3>${MB.esc(comp.nome)} · primeira fase</h3>${T.htmlTabela(s, id)}
      <div class="legenda" style="margin-top:10px">${zonas.map(z => `<span><i class="${z[2]}" style="border-left:12px solid"></i>${z[3]}</span>`).join("")}</div>
      <p class="peq suave" style="margin-top:8px">${regra}</p></div>`;
  };
  T.htmlCopa = id => {
    const s = S(), comp = s.comps[id];
    if (!comp) return "";
    let h = comp.campeao ? `<div class="card" style="background:${C(comp.campeao).cor1};color:${MB.textoSobre(C(comp.campeao).cor1)}"><h2 style="margin:0;display:flex;align-items:center;gap:10px">${MB.ic("trofeu", 26)}${MB.esc(C(comp.campeao).curto)} é o campeão!</h2></div>` : "";
    const preAntes = comp.pre && !comp.pre.fim;
    if (comp.aguardaPre) h += `<div class="card"><h3>Fase de grupos</h3><p class="suave">${id === "LIB" ? "Os grupos são sorteados quando terminar a pré-Libertadores (Fase 3 em " + MB.fmtData(comp.datas.pre.f3[1]) + "). Os 2 classificados da pré completam os 32." : "Os grupos são sorteados quando terminar a pré-Libertadores: os 2 eliminados na Fase 3 completam os 32 da Sul-Americana."}</p></div>`;
    const cardFase = f => {
      return `<div class="card"><h3>${MB.esc(f.nome)}</h3><table>${f.confrontos.map(cf => {
        const js = cf.jogos.map(i => s.jogos[i]);
        const pl = js.map(g => g.jogado ? `${MB.esc(C(g.m).curto)} ${g.gm}x${g.gv} ${MB.esc(C(g.v).curto)}${g.pm != null ? ` (pên. ${g.pm}x${g.pv})` : ""}` : `<span class="suave">${MB.fmtData(g.data)}</span>`).join(" · ");
        const nm = c => `${cf.vencedor === c ? "<b>" : ""}${MB.ui.escudo(C(c), 20)} ${MB.esc(C(c).curto)}${cf.vencedor === c ? "</b>" : ""}`;
        return `<tr class="${cf.a === s.clubeId || cf.b === s.clubeId ? "meu" : ""}"><td>${nm(cf.a)}</td><td>${nm(cf.b)}</td><td class="peq">${pl}</td></tr>`;
      }).join("")}</table></div>`;
    };
    for (const f of (preAntes ? comp.pre.fases.slice().reverse() : comp.fases.slice().reverse())) h += cardFase(f);
    if (comp.grupos && comp.grupos.length) {
      h += `<div class="grade g2">${comp.grupos.map(g => {
        const t = MB.tabela(s, id, g.clubes, g.jogos);
        return `<div class="card"><h3>Grupo ${g.nome}</h3><table><tr><th>#</th><th>Clube</th><th class="num">P</th><th class="num">J</th><th class="num">SG</th></tr>${t.map((x, i) => `<tr class="${x.c === s.clubeId ? "meu" : ""}"><td class="pos-cel ${i < 2 ? "z-acesso" : ""}">${i + 1}</td><td>${MB.ui.escudo(C(x.c), 20)} ${MB.esc(C(x.c).curto)} <span class="suave peq">${MB.esc(C(x.c).pais !== "Brasil" ? C(x.c).pais : "")}</span></td><td class="num"><b>${x.pts}</b></td><td class="num">${x.j}</td><td class="num">${x.gp - x.gc}</td></tr>`).join("")}</table></div>`;
      }).join("")}</div>`;
    }
    if (comp.pre && comp.pre.fim) for (const f of comp.pre.fases.slice().reverse()) h += cardFase(f);
    return h;
  };

  // ---------------- jogos do clube ----------------
  T.jogos = (comp) => {
    const s = S();
    comp = comp === undefined ? (T._compJogos || "") : comp; T._compJogos = comp;
    const todos = MB.jogosDoClube(s, s.clubeId);
    const comps = [...new Set(todos.map(g => g.comp))];
    if (comp && !comps.includes(comp)) comp = "";
    const js = comp ? todos.filter(g => g.comp === comp) : todos;
    const prox = js.find(g => !g.jogado);
    MB.ui.tela(`<h1>Calendário de jogos</h1><div class="abas"><button class="${!comp ? "ativo" : ""}" onclick="MB.telas.jogos('')">Todos</button>${comps.map(k => `<button class="${k === comp ? "ativo" : ""}" onclick="MB.telas.jogos('${k}')">${MB.esc(MB.COMP_CURTO[k] || MB.COMP_NOMES[k] || k)}</button>`).join("")}</div>
      <div class="card"><table class="tab-jogos"><tr><th>Data</th><th>Competição</th><th>Fase</th><th class="dir">Mandante</th><th class="num"></th><th>Visitante</th><th></th><th class="num">Público</th></tr>${js.map(g => {
      const eu = g.m === s.clubeId ? 0 : 1;
      let r = "";
      if (g.jogado) { const gp = eu ? g.gv : g.gm, gc = eu ? g.gm : g.gv; const x = g.pm != null ? ((eu ? g.pv > g.pm : g.pm > g.pv) ? "v" : "d") : gp > gc ? "v" : gp < gc ? "d" : "e"; r = `<span class="forma"><i class="${x}"></i></span>`; }
      const eh = id => id === s.clubeId ? ' class="eu"' : "";
      return `<tr class="${g === prox ? "prox" : g.jogado ? "jogado clicavel" : ""}" ${g.jogado ? `onclick="MB.telas.sumula(${g.id})" title="Ver a súmula"` : ""}><td>${MB.fmtData(g.data)}${g === prox ? ' <span class="tag-prox">PRÓXIMO</span>' : ""}</td><td class="peq">${MB.esc(MB.COMP_CURTO[g.comp])}</td><td class="peq suave">${MB.esc(g.fase)}</td><td class="dir"><span${eh(g.m)}>${MB.esc(C(g.m).curto)}</span> ${MB.ui.escudo(C(g.m), 20)}</td><td class="num placar-c">${g.jogado ? `<b>${g.gm}<i>–</i>${g.gv}</b>${g.pm != null ? `<small>pên. ${g.pm}–${g.pv}</small>` : ""}` : '<span class="suave">x</span>'}</td><td>${MB.ui.escudo(C(g.v), 20)} <span${eh(g.v)}>${MB.esc(C(g.v).curto)}</span></td><td>${r}</td><td class="num peq suave">${g.publico ? g.publico.toLocaleString("pt-BR") : ""}</td></tr>`;
    }).join("")}</table><p class="peq suave">Clique num resultado para ver a súmula: gols, cartões, estatísticas e notas.</p></div>`);
  };
  T.sumula = id => {
    const s = S(), g = s.jogos[id]; if (!g) return;
    const A = C(g.m), B = C(g.v), st = g.st, sm = g.sum;
    const nm = jid => s.jogadores[jid] ? MB.esc(MB.apelido(s.jogadores[jid].n)) : "?";
    const barra = (rot, a, b, pct) => `<div class="sm-est"><b>${a}${pct ? "%" : ""}</b><span>${rot}</span><b>${b}${pct ? "%" : ""}</b></div>`;
    const gols = (g.gols || []).map(x => `<div class="sm-gol ${x.t ? "dir" : ""}">⚽ ${x.min}' ${MB.esc(x.n || nm(x.j))}${x.pen ? " (pên.)" : ""}</div>`).join("");
    const time = (k) => { if (!sm || !sm.t[k]) return ""; const tm = sm.t[k];
      return `<div><h4>${MB.ui.escudo(C(tm.id), 18)} ${MB.esc(C(tm.id).curto)}</h4><table class="gv-comp">${tm.js.map(([jid, nota, pos, am, vm, ent]) => `<tr${g.melhor && g.melhor[k] === jid ? ' class="eu"' : ""}><td><span class="pos ${pos}">${pos}</span> <a class="lk-jog" onclick="MB.telas.jogador(${jid})">${nm(jid)}</a>${ent != null ? ` <small class="suave">entrou ${ent}'</small>` : ""}${am ? ' <span title="Amarelo">🟨</span>' : ""}${vm ? ' <span title="Expulso">🟥</span>' : ""}${g.melhor && g.melhor[k] === jid ? ' <small class="txt-sobe">melhor do time</small>' : ""}</td><td class="num"><span class="nota-chip ${nota >= 7.3 ? "boa" : nota < 6.3 ? "ruim" : ""}">${String(nota.toFixed(1)).replace(".", ",")}</span></td></tr>`).join("")}</table></div>`; };
    MB.ui.modal(`<div class="sumula"><div class="suave peq" style="text-align:center">${MB.esc(MB.COMP_NOMES[g.comp] || "")} · ${MB.esc(g.fase || "")} · ${MB.fmtData(g.data)}</div>
      <div class="sm-placar">${MB.ui.escudo(A, 48)}<b>${MB.esc(A.curto)}</b><span>${g.gm} x ${g.gv}${g.pm != null ? `<small>pên. ${g.pm}–${g.pv}</small>` : ""}</span><b>${MB.esc(B.curto)}</b>${MB.ui.escudo(B, 48)}</div>
      ${g.publico ? `<p class="peq suave" style="text-align:center">${MB.esc(A.estadio || "")} · público ${g.publico.toLocaleString("pt-BR")}${g.renda ? " · renda " + MB.dinheiro(g.renda) : ""}</p>` : ""}
      ${gols ? `<div class="sm-gols">${gols}</div>` : ""}
      ${st ? `<div class="sm-ests">${barra("Posse", st.posse[0], st.posse[1], true)}${barra("Finalizações", st.chutes[0], st.chutes[1])}${barra("No alvo", st.alvo[0], st.alvo[1])}${barra("Escanteios", st.esc[0], st.esc[1])}${barra("Cartões", (st.am[0] || 0) + (st.vm[0] || 0), (st.am[1] || 0) + (st.vm[1] || 0))}</div>` : ""}
      ${g.var && g.var.length ? `<div class="sm-var"><b>📺 ${MB.esc(MB.varResumo(MB.app.S, g).txt)}</b>${g.var.map(r => `<div class="peq suave">${r.min}' · ${MB.esc(r.motivo)}${r.jog && MB.app.S.jogadores[r.jog] ? " · " + MB.esc(MB.apelido(MB.app.S.jogadores[r.jog].n)) : ""} <span class="${r.lado > 0 ? "txt-sobe" : r.lado < 0 ? "txt-desce" : ""}">${r.lado > 0 ? "a favor" : r.lado < 0 ? "contra" : ""}</span></div>`).join("")}</div>` : ""}
      ${sm ? `<div class="grade g2 sm-notas">${time(0)}${time(1)}</div>` : `<p class="peq suave">${g.data < "2026-12-08" && (g.m === s.clubeId || g.v === s.clubeId) ? "Notas individuais só para jogos disputados depois desta versão." : "Notas não registradas para este jogo."}</p>`}
      <div style="text-align:right;margin-top:10px"><button class="btn" onclick="MB.ui.fecharModal()">Fechar</button></div></div>`);
  };

  // ---------------- mercado ----------------
  T.mercado = (filtro = {}) => {
    const s = S();
    const primeira = !T._filtro && !Object.keys(filtro).length;
    const f = Object.assign({ nome: "", pos: "", max: "", idade: "", div: "", at: {}, pe: "", clube: "", sit: "" }, T._filtro || {}, filtro);
    f.sugerida = false;
    if (primeira) {
      // busca padrao: posicao mais carente do elenco, dentro do caixa
      const el = MB.elenco(s, s.clubeId), cnt = {}; for (const j of el) cnt[j.p] = (cnt[j.p] || 0) + 1;
      let p = Object.entries(MB.MINIMO_POS || {}).filter(([q, n]) => (cnt[q] || 0) < n).map(([q]) => q)[0];
      if (!p) { const c0 = C(s.clubeId), form = MB.formPos(MB.taticaPadrao(c0.tatica)), xi = (c0.escalacao && c0.escalacao.length === 11 ? c0.escalacao : MB.autoEscalar(s, s.clubeId));
        let pior = null; xi.forEach((id, i) => { const j = s.jogadores[id]; const v = j ? MB.forcaEm(j, form[i]) : 0; if (!pior || v < pior.v) pior = { v, p: form[i] }; }); p = pior && pior.p; }
      f.pos = p || ""; f.max = String(Math.max(1, Math.floor(Math.max(0, C(s.clubeId).caixa) * 0.6 / 1e6))); f.sugerida = true;
    }
    const meuModo = f.clube === "MEU" || (!f.clube && f.nome.length >= 4 && C(s.clubeId).curto.toLowerCase().includes(f.nome.toLowerCase()));
    T._filtro = f.sugerida ? Object.assign({}, f, { pos: "", max: "" }) : f;
    T._sug = !!f.sugerida;
    if (meuModo && filtro.clube === "MEU" && filtro.pos == null) { f.pos = ""; f.max = ""; }
    let lista = meuModo ? MB.elenco(s, s.clubeId).concat(Object.values(s.jogadores).filter(j => j.emp && j.emp.dono === s.clubeId))
      : f.div === "LIVRE" ? Object.values(s.jogadores).filter(j => j.c == null && !j.aposentado)
      : Object.values(s.jogadores).filter(j => j.c != null && j.c !== s.clubeId && !j.emp && s.clubes[j.c] && s.clubes[j.c].div !== "D");
    if (f.sit === "obs") lista = (s.observados || []).map(id => s.jogadores[id]).filter(j => j && j.c !== s.clubeId && !j.aposentado);
    if (f.clube && !meuModo) lista = lista.filter(j => j.c === +f.clube);
    const ranks = {}, rankDe = j => { if (j.c == null) return 99; if (!ranks[j.c]) { ranks[j.c] = {}; MB.elenco(s, j.c).sort((a, b) => MB.ovr(b) - MB.ovr(a)).forEach((x, k) => { ranks[j.c][x.id] = k; }); } return ranks[j.c][j.id]; };
    const sitJ = j => { if (j.c == null || meuModo) return null; const r = rankDe(j), cl = C(j.c); if (j.aVenda || (cl.contencao && r >= 11)) return "venda"; if (r >= 18 || (j.i <= 21 && r >= 14)) return "emp"; return null; };
    if (f.sit === "venda" && !meuModo) lista = lista.filter(j => j.c == null || sitJ(j));
    if (f.nome) { const n = f.nome.toLowerCase(); lista = lista.filter(j => j.n.toLowerCase().includes(n) || (j.c != null && C(j.c).curto.toLowerCase().includes(n))); }
    if (f.pos) lista = lista.filter(j => j.p === f.pos);
    if (f.max) lista = lista.filter(j => j.valor <= +f.max * 1e6);
    if (f.idade) lista = lista.filter(j => j.i <= +f.idade);
    if (f.div && f.div !== "LIVRE" && !meuModo) lista = lista.filter(j => C(j.c).div === f.div);
    if (f.pe) lista = lista.filter(j => j.pe === f.pe || j.pe === "A");
    const ats = Object.entries(f.at || {}).filter(([, v]) => +v > 0);
    if (ats.length) lista = lista.filter(j => ats.every(([k, v]) => MB.attr(j, k) >= +v));
    const soma = j => ats.reduce((t, [k]) => t + MB.attr(j, k), 0);
    lista.sort((a, b) => (ats.length ? soma(b) - soma(a) : 0) || MB.ovr(b) - MB.ovr(a));
    const total = lista.length;
    lista = lista.slice(0, 120);
    const nomeAt = k => MB.AT_NOMES[MB.AT[k]];
    const DESTINOS = [["manter", "Manter"], ["venda", "À venda"], ["emp", "Lista de empréstimo"], ["ambos", "Venda ou empréstimo"], ["empja", "Emprestar já"], ["resc", "Rescindir"]];
    const destAtual = j => j.aVenda && j.aEmp ? "ambos" : j.aVenda ? "venda" : j.aEmp ? "emp" : "manter";
    const ordemAt = ["final", "longe", "cabec", "cruz", "passe", "visao", "tecnica", "drible", "falta", "penalti", "marc", "desarme", "posic", "antec", "veloc", "folego", "forca", "semBola", "decis", "agres", "consist", "decisivo", "lider", "reflexos", "maos", "umx1"];
    MB.ui.tela(`<h1>Mercado da bola</h1>
      <div class="card"><div class="linha-ctrl filtros">
        <label class="cresce">Nome ou clube<input id="m-nome" placeholder="Ex.: Gabigol, Santos…" value="${MB.esc(f.nome)}"></label>
        <label>Posição<select id="m-pos"><option value="">todas</option>${MB.POS_ORDEM.map(p => `<option ${p === f.pos ? "selected" : ""}>${p}</option>`).join("")}</select></label>
        <label>Valor até (R$ mi)<span class="passo2"><button type="button" class="passo2-b" data-d="-1" aria-label="Diminuir valor">−</button><input id="m-max" type="number" inputmode="decimal" min="0" max="999" step="5" data-ini="20" value="${MB.esc(f.max)}" placeholder="qualquer"><button type="button" class="passo2-b" data-d="1" aria-label="Aumentar valor">+</button></span></label>
        <label>Idade até<span class="passo2"><button type="button" class="passo2-b" data-d="-1" aria-label="Diminuir idade">−</button><input id="m-idade" type="number" inputmode="numeric" min="16" max="45" step="1" data-ini="25" value="${MB.esc(f.idade)}" placeholder="qualquer"><button type="button" class="passo2-b" data-d="1" aria-label="Aumentar idade">+</button></span></label>
        <label>Clube<select id="m-clube"><option value="">todos</option><option value="MEU" ${meuModo ? "selected" : ""}>Meu clube (${MB.esc(C(s.clubeId).curto)}): vender/emprestar</option>${(() => { const grupos = [["A", "Série A"], ["B", "Série B"], ["C", "Série C"]], todos = Object.values(s.clubes).filter(c => c.id !== s.clubeId && c.div !== "D");
          const op = c => `<option value="${c.id}" ${String(c.id) === String(f.clube) ? "selected" : ""}>${MB.esc(c.curto)}</option>`, ord = (a, b) => a.curto.localeCompare(b.curto);
          const outrosBR = todos.filter(c => !["A", "B", "C"].includes(c.div) && (c.pais || "Brasil") === "Brasil"), fora = todos.filter(c => (c.pais || "Brasil") !== "Brasil");
          return grupos.map(([d, n]) => `<optgroup label="${n}">${todos.filter(c => c.div === d).sort(ord).map(op).join("")}</optgroup>`).join("")
            + (outrosBR.length ? `<optgroup label="Outros do Brasil (estaduais e Série D)">${outrosBR.sort(ord).map(op).join("")}</optgroup>` : "")
            + (fora.length ? `<optgroup label="América do Sul">${fora.sort(ord).map(op).join("")}</optgroup>` : ""); })()}</select></label>
        <label>Liga<select id="m-div"><option value="">todas</option>${[["A", "Série A"], ["B", "Série B"], ["C", "Série C"], ["E", "Estaduais (interior)"], ["EXT", "América do Sul"], ["LIVRE", "Sem clube (livres)"]].map(([k, n]) => `<option value="${k}" ${k === f.div ? "selected" : ""}>${n}</option>`).join("")}</select></label>
        <label>Situação<select id="m-sit"><option value="">todos</option><option value="venda" ${f.sit === "venda" ? "selected" : ""}>à venda / emprestável</option><option value="obs" ${f.sit === "obs" ? "selected" : ""}>observados (${(s.observados || []).length})</option></select></label>
        <label>Pé<select id="m-pe"><option value="">qualquer</option><option value="D" ${f.pe === "D" ? "selected" : ""}>direito</option><option value="E" ${f.pe === "E" ? "selected" : ""}>esquerdo</option></select></label>
        <div class="botoes"><button class="btn" id="m-ok">Buscar</button><button class="btn sec" id="m-limpa">Limpar</button></div></div>
        <details class="filtro-at" ${ats.length ? "open" : ""}><summary>Atributos mínimos ${ats.length ? `<b>(${ats.map(([k, v]) => nomeAt(k) + " " + v).join(", ")})</b>` : '<span class="suave">· ex.: Cruzamento 15, Finalização 15, Marcação 15</span>'}</summary>
          <div class="grade-at">${ordemAt.map(k => `<label class="${+(f.at || {})[k] > 0 ? "on" : ""}"><span>${nomeAt(k)}</span><span class="passo"><button type="button" class="passo-b" data-passo="-1" aria-label="Diminuir ${nomeAt(k)}">−</button><input type="number" min="0" max="20" data-at="${k}" value="${(f.at || {})[k] || ""}" placeholder="–"><button type="button" class="passo-b" data-passo="1" aria-label="Aumentar ${nomeAt(k)}">+</button></span></label>`).join("")}</div>
          <p class="peq suave">Mostra só quem tem <b>todos</b> os atributos preenchidos com valor igual ou maior (escala 1 a 20). O resultado vem ordenado pela soma desses atributos.</p></details>
        <p class="peq suave">Janela ${MB.janelaAberta(s) ? '<b style="color:var(--verde)">aberta</b>' : "fechada"} · seu caixa: <b>${MB.dinheiro(C(s.clubeId).caixa)}</b></p></div>
      ${f.sugerida ? `<div class="dica-form"><span><b>Busca sugerida:</b> ${f.pos ? `${MB.POS_NOMES[f.pos] || f.pos} (posição mais carente do seu time)` : "todas as posições"}, até ${MB.dinheiro(+f.max * 1e6)} (60% do caixa).</span> <button class="btn sec mini" id="m-limpa2">Ver todos</button></div>` : ""}
      <div class="card"><div class="peq suave" style="margin-bottom:6px">${total} jogador${total === 1 ? "" : "es"} encontrado${total === 1 ? "" : "s"}${total > 120 ? " · mostrando os 120 primeiros" : ""}</div>${MB.ui.legendaNivel()}${meuModo ? `<div class="barra-venda"><b>Planejar saídas</b> <span class="peq suave">Escolha o destino de cada jogador e aplique tudo de uma vez.</span> <span class="peq" style="margin-left:auto">Marcados:</span> <select id="m-lote">${DESTINOS.map(([k, n]) => `<option value="${k}">${n}</option>`).join("")}</select> <button class="btn sec" id="m-lote-ok">Definir nos marcados</button></div>` : ""}<table><tr>${meuModo ? '<th><input type="checkbox" id="m-todos" title="Marcar todos"></th>' : "<th></th>"}<th>Pos</th><th>Jogador</th><th class="num">Idade</th><th>${meuModo ? "Situação" : "Clube"}</th><th class="num" title="${MB.NIVEL_DICA}">Nível</th>${ats.map(([k]) => `<th class="num" title="${nomeAt(k)}">${nomeAt(k).slice(0, 5)}</th>`).join("")}<th>Valor</th><th>Salário</th><th>Contrato</th>${meuModo ? "<th>Destino</th>" : ""}</tr>
      ${lista.map(j => `<tr class="clicavel ${meuModo ? "dest-" + destAtual(j) : ""}" data-lin="${j.id}" onclick="MB.telas.jogador(${j.id})">${meuModo ? `<td onclick="event.stopPropagation()">${j.c === s.clubeId && !j.emp ? `<input type="checkbox" class="m-sel" value="${j.id}">` : ""}</td>` : `<td onclick="event.stopPropagation()"><button class="estrela ${MB.observado && MB.observado(s, j.id) ? "on" : ""}" title="${MB.observado && MB.observado(s, j.id) ? "Tirar dos observados" : "Observar"}" onclick="MB.telas.observar(${j.id},this)">★</button></td>`}<td><span class="pos ${j.p}">${j.p}</span></td><td>${MB.esc(j.n)}${!meuModo && sitJ(j) === "venda" ? ' <span class="tag-venda">à venda</span>' : !meuModo && sitJ(j) === "emp" ? ' <span class="tag-venda emp">emprestável</span>' : ""}</td><td class="num">${j.i}</td><td>${meuModo ? (j.c !== s.clubeId ? `emprestado ao ${MB.esc(C(j.c).curto)}` : j.emp ? `emprestado pelo ${MB.esc(C(j.emp.dono).curto)}` : j.aVenda ? `<span class="tag-venda">à venda</span>${j.aVenda.preco ? " " + MB.dinheiro(j.aVenda.preco) : ""}` : `<span class="sat ${MB.satClasse(j.sat == null ? 65 : j.sat)}">${MB.satTexto(j.sat == null ? 65 : j.sat)}</span>`) : j.c != null ? MB.ui.escudo(C(j.c), 20) + " " + MB.esc(C(j.c).curto) : '<span class="txt-sobe">livre</span>'}</td><td class="num">${MB.ui.ovr(MB.ovr(j))}</td>${ats.map(([k]) => `<td class="num"><b class="at ${MB.attr(j, k) >= 16 ? "a4" : MB.attr(j, k) >= 13 ? "a3" : "a2"}">${MB.attr(j, k)}</b></td>`).join("")}<td>${j.c != null ? MB.dinheiro(j.valor) : "sem custo"}</td><td class="peq">${MB.dinheiro(j.sal)}</td><td class="peq">${j.c != null ? MB.contratoAte(s, j) : "–"}</td>${meuModo ? `<td onclick="event.stopPropagation()" class="dest-cel">${j.c !== s.clubeId ? `<button class="btn sec mini" onclick="MB.telas.pedirRetorno(${j.id})">Pedir retorno</button>` : j.emp ? '<span class="suave peq">emprestado a você</span>' : `<select class="m-dest" data-id="${j.id}" data-ini="${destAtual(j)}">${DESTINOS.map(([k, n]) => `<option value="${k}" ${k === destAtual(j) ? "selected" : ""}>${n}</option>`).join("")}</select><input class="m-preco" data-id="${j.id}" type="number" step="0.1" min="0" title="Preço pedido (R$ mi)" placeholder="R$ mi" value="${j.aVenda && j.aVenda.preco ? (j.aVenda.preco / 1e6).toFixed(1) : ""}"><select class="m-prazo" data-id="${j.id}" title="Prazo do empréstimo"><option value="fim">até dez</option>${s.data < `${s.ano}-05-31` ? '<option value="meio">até jun</option>' : ""}</select>`}</td>` : ""}</tr>`).join("")}</table>
      ${meuModo ? `<div class="resumo-saidas" id="m-resumo"></div>` : ""}</div>`);
    const ler = () => { const at = {}; document.querySelectorAll("[data-at]").forEach(i => { const v = +i.value; if (v > 0) at[i.dataset.at] = Math.min(20, v); });
      const num = (id, a, b) => { const v = document.getElementById(id).value; return v === "" || !(+v > 0) ? "" : String(Math.max(a, Math.min(b, +v))); };
      return { nome: document.getElementById("m-nome").value, pos: document.getElementById("m-pos").value, max: num("m-max", 0, 999),
        idade: num("m-idade", 16, 45), div: document.getElementById("m-div").value, pe: document.getElementById("m-pe").value, clube: document.getElementById("m-clube").value, sit: document.getElementById("m-sit").value, at }; };
    document.getElementById("m-clube").onchange = () => T.mercado(ler());
    const lp2 = document.getElementById("m-limpa2");
    if (lp2) lp2.onclick = () => T.mercado(Object.assign(ler(), { pos: "", max: "" }));
    document.getElementById("m-sit").onchange = () => T.mercado(ler());
    if (meuModo) T.ligarSaidas(s, DESTINOS, ler);
    // botoes − / + dos atributos: o primeiro clique no + ja comeca em 10; abaixo de 1 o filtro fica vazio
    document.querySelectorAll(".passo-b").forEach(b => b.onclick = e => {
      e.preventDefault();
      const inp = b.parentElement.querySelector("input"), atual = +inp.value || 0, d = +b.dataset.passo;
      const v = atual === 0 ? (d > 0 ? 10 : 0) : Math.max(0, Math.min(20, atual + d));
      inp.value = v > 0 ? v : "";
      b.closest("label").classList.toggle("on", v > 0);
    });
    document.querySelectorAll("[data-at]").forEach(i => i.addEventListener("input", () => i.closest("label").classList.toggle("on", +i.value > 0)));
    // valor e idade: − / + com limites; vazio = qualquer; nada de numero negativo
    const limita = inp => { if (inp.value === "") return; const v = Math.round(Math.max(+inp.min, Math.min(+inp.max, +inp.value || 0))); inp.value = v > 0 ? v : ""; };
    document.querySelectorAll(".passo2-b").forEach(b => b.onclick = e => {
      e.preventDefault();
      const inp = b.parentElement.querySelector("input"), d = +b.dataset.d, st = +inp.step || 1;
      if (inp.value === "") { if (d > 0) inp.value = inp.dataset.ini; return; }
      const v = +inp.value + d * st;
      inp.value = v < +inp.min ? "" : Math.min(+inp.max, v);
    });
    document.querySelectorAll(".passo2 input").forEach(i => { i.addEventListener("change", () => limita(i)); i.addEventListener("keydown", e => { if (e.key === "-" || e.key === "e") e.preventDefault(); }); });
    document.getElementById("m-ok").onclick = () => T.mercado(ler());
    document.getElementById("m-limpa").onclick = () => { T._filtro = null; T.mercado({ nome: "", pos: "", max: "", idade: "", div: "", pe: "", clube: "", at: {} }); };
    document.querySelectorAll("[data-at], #m-nome, #m-max, #m-idade").forEach(i => i.addEventListener("keydown", e => { if (e.key === "Enter") T.mercado(ler()); }));
    // busca por nome enquanto digita (rodada 8, item 4)
    const mn = document.getElementById("m-nome");
    mn.addEventListener("input", () => { clearTimeout(T._tmn); T._tmn = setTimeout(() => { if (mn.value.trim().length === 1) return; const fl = ler(); if (T._sug) { fl.pos = ""; fl.max = ""; } T.mercado(fl); const n = document.getElementById("m-nome"); if (n) { n.focus(); n.setSelectionRange(n.value.length, n.value.length); } }, 350); });
  };

  T.observar = (id, btn) => { const on = MB.observar(S(), id); if (btn) { btn.classList.toggle("on", on); btn.title = on ? "Tirar dos observados" : "Observar"; } MB.app.salvarAuto(); MB.ui.aviso(on ? `${MB.apelido(S().jogadores[id].n)} está na sua lista de observados (filtro Situação).` : "Removido dos observados."); };
  // planejamento de saidas no Mercado (rodada 6, item 15)
  T.ligarSaidas = (s, DESTINOS, ler) => {
    const nomeD = Object.fromEntries(DESTINOS);
    const sels = [...document.querySelectorAll(".m-dest")];
    const linha = id => document.querySelector(`tr[data-lin="${id}"]`);
    const ajusta = sl => {
      const id = sl.dataset.id, v = sl.value, tr = linha(id);
      tr.className = tr.className.replace(/dest-\S+/g, "").trim() + " dest-" + v + (v !== sl.dataset.ini ? " mudou" : "");
      document.querySelector(`.m-preco[data-id="${id}"]`).style.display = v === "venda" || v === "ambos" ? "" : "none";
      document.querySelector(`.m-prazo[data-id="${id}"]`).style.display = v === "emp" || v === "ambos" || v === "empja" ? "" : "none";
    };
    const mudancas = () => sels.filter(x => x.value !== x.dataset.ini || (["venda", "ambos"].includes(x.value) && (() => { const j = s.jogadores[x.dataset.id], pr = parseFloat(document.querySelector(`.m-preco[data-id="${x.dataset.id}"]`).value) || 0; return Math.round(pr * 10) !== Math.round(((j.aVenda && j.aVenda.preco) || 0) / 1e5); })()));
    const resumo = () => {
      const all = sels.map(x => x.value), q = k => all.filter(v => v === k).length, el = MB.elenco(s, s.clubeId).length;
      const saemJa = sels.filter(x => ["empja", "resc"].includes(x.value));
      const folha = MB.sum(saemJa.map(x => s.jogadores[x.dataset.id].sal)), folhaLista = MB.sum(sels.filter(x => x.value !== "manter").map(x => s.jogadores[x.dataset.id].sal));
      const mud = mudancas().length;
      document.getElementById("m-resumo").innerHTML = `<span><b>${q("venda") + q("ambos")}</b> à venda</span><span><b>${q("emp") + q("ambos")}</b> na lista de empréstimo</span><span><b>${q("empja")}</b> emprestar já</span><span><b>${q("resc")}</b> rescisão</span>
        <span>elenco fica com <b>${el - saemJa.length}</b>${folhaLista > folha ? ` (até ${el - sels.filter(x => x.value !== "manter").length} se todos saírem)` : ""}</span><span>folha cai <b>${MB.dinheiro(folha)}</b>/mês${folhaLista > folha ? ` (até ${MB.dinheiro(folhaLista)})` : ""}</span>
        <button class="btn" id="m-aplicar" ${mud ? "" : "disabled"}>Aplicar saídas${mud ? ` (${mud})` : ""}</button>`;
      document.getElementById("m-aplicar").onclick = aplicar;
    };
    const aplicar = () => {
      const ch = mudancas(); if (!ch.length) return;
      const grupos = {};
      for (const x of ch) { const j = s.jogadores[x.dataset.id], pr = parseFloat(document.querySelector(`.m-preco[data-id="${x.dataset.id}"]`).value) || 0, pz = document.querySelector(`.m-prazo[data-id="${x.dataset.id}"]`).value;
        (grupos[x.value] = grupos[x.value] || []).push(`${j.n}${["venda", "ambos"].includes(x.value) && pr ? ` (R$ ${pr.toFixed(1).replace(".", ",")} mi)` : ""}${["emp", "ambos", "empja"].includes(x.value) ? ` (até ${pz === "meio" ? "30/06" : "dezembro"})` : ""}${x.value === "resc" ? ` (custa ${MB.dinheiro(MB.custoRescisao(s, j))})` : ""}`); }
      const txt = Object.entries(grupos).map(([k, ns]) => `${nomeD[k].toUpperCase()}:\n  ${ns.join("\n  ")}`).join("\n\n");
      if (!window.confirm(`Confirmar as saídas?\n\n${txt}`)) return;
      const msgs = [];
      for (const x of ch) {
        const id = +x.dataset.id, v = x.value, pr = (parseFloat(document.querySelector(`.m-preco[data-id="${id}"]`).value) || 0) * 1e6, pz = document.querySelector(`.m-prazo[data-id="${id}"]`).value;
        let r;
        if (v === "manter") { MB.listarVenda(s, id, null); r = MB.listarEmprestimo(s, id, null); r = { ok: true, msg: `${MB.apelido(s.jogadores[id].n)} fica` }; }
        else if (v === "venda") { MB.listarEmprestimo(s, id, null); r = MB.listarVenda(s, id, pr); }
        else if (v === "emp") { MB.listarVenda(s, id, null); r = MB.listarEmprestimo(s, id, pz); }
        else if (v === "ambos") { MB.listarVenda(s, id, pr); r = MB.listarEmprestimo(s, id, pz); }
        else if (v === "empja") r = MB.emprestarSaida(s, id, pz);
        else if (v === "resc") r = MB.rescindir(s, id);
        msgs.push((r.ok ? "" : "✖ ") + r.msg.split(". ")[0]);
      }
      MB.app.salvarAuto(); MB.app.atualizarTopo(); T.mercado(ler());
      MB.ui.aviso(msgs.length === 1 ? msgs[0] : `${msgs.length} saídas aplicadas. ${msgs.filter(m => m.startsWith("✖")).join("; ")}`);
    };
    sels.forEach(sl => { ajusta(sl); sl.onchange = () => { ajusta(sl); resumo(); }; });
    document.querySelectorAll(".m-preco").forEach(i => i.oninput = resumo);
    document.getElementById("m-todos").onchange = e => document.querySelectorAll(".m-sel").forEach(i => { i.checked = e.target.checked; });
    document.getElementById("m-lote-ok").onclick = () => {
      const v = document.getElementById("m-lote").value, ids = [...document.querySelectorAll(".m-sel:checked")].map(i => i.value);
      if (!ids.length) return MB.ui.aviso("Marque os jogadores primeiro.");
      for (const id of ids) { const sl = document.querySelector(`.m-dest[data-id="${id}"]`); if (sl) { sl.value = v; ajusta(sl); } }
      resumo();
    };
    resumo();
  };

  // ---------------- noticias / caixa / clube ----------------
  T.noticias = (aba) => {
    const s = S(); aba = aba || T._abaNot || "tudo"; T._abaNot = aba;
    const meus = new Set(s.porClube[s.clubeId] || []);
    const F = { tudo: () => true, meu: n => n.clube === s.clubeId || n.adv === s.clubeId || (n.jogador && meus.has(n.jogador)) || ["meu-jogo", "coletiva", "entrevista", "dm", "chegada", "pressao"].includes(n.tipo),
      rodada: n => ["rodada", "tabela", "prejogo"].includes(n.tipo), mercado: n => n.tipo === "transferencia", copas: n => ["sorteio", "eliminacao", "titulo"].includes(n.tipo) };
    const lista = s.noticias.filter(F[aba] || F.tudo);
    MB.ui.tela(`<div class="abas">${[["tudo", "Tudo"], ["meu", "Meu time"], ["rodada", "Rodada"], ["mercado", "Mercado"], ["copas", "Copas"]].map(([k, n]) => `<button class="${k === aba ? "ativo" : ""}" onclick="MB.telas.noticias('${k}')">${n}</button>`).join("")}</div>
      <div class="card" style="padding:0"><div class="portal-topo">ARQUIBANCADA · o portal do futebol brasileiro</div><div style="padding:6px 18px">${lista.map(T.htmlNoticia).join("") || '<p class="suave">Nenhuma notícia nesta seção.</p>'}</div></div>`);
  };
  T.caixa = (aba) => {
    const s = S();
    aba = aba || T._abaCaixa || "tudo"; T._abaCaixa = aba;
    const cat = m => MB.catMsg ? MB.catMsg(m) : "tudo";
    const ABAS = [["acao", "Ação"], ["time", "Time"], ["diretoria", "Diretoria"], ["mercado", "Mercado"], ["tudo", "Tudo"]];
    const naoLidas = k => s.caixaEntrada.filter(m => !m.lida && (k === "tudo" || cat(m) === k)).length;
    const lista = s.caixaEntrada.filter(m => aba === "tudo" || cat(m) === aba);
    MB.ui.tela(`<div class="cab-tela"><h1>Caixa de entrada</h1><button class="btn sec" onclick="MB.telas.marcarLidas()">Marcar todas como lidas</button></div>
      <div class="abas">${ABAS.map(([k, n]) => { const q = naoLidas(k); return `<button class="${k === aba ? "ativo" : ""}" onclick="MB.telas.caixa('${k}')">${n}${q ? ` <span class="badge-aba">${q}</span>` : ""}</button>`; }).join("")}</div>
      ${lista.map(m => { const ids = m.acao && m.acao.jogador ? [m.acao.jogador] : []; const jj = ids.length ? s.jogadores[ids[0]] : null; return `<div class="card msg ${m.acao && !m.lida ? "pendente" : !m.lida ? "nova" : ""}"><div class="msg-meta"><span class="msg-de">${m.acao && m.acao.clube && s.clubes[m.acao.clube] ? MB.ui.escudo(s.clubes[m.acao.clube], 18) + " " : ""}${MB.esc(m.de)}</span><span>${MB.fmtData(m.data)}</span>${m.acao && !m.lida ? '<span class="tag-resp">AGUARDA RESPOSTA</span>' : ""}</div><div class="msg-tit">${MB.ui.linkar(s, m.titulo, ids)}</div><p class="msg-txt">${MB.ui.linkar(s, m.texto, ids)}</p>
      ${jj ? `<div class="resumo-jog clicavel" onclick="MB.telas.jogador(${jj.id})"><span class="pos ${jj.p}">${jj.p}</span> <b>${MB.esc(jj.n)}</b> · ${jj.i} anos · força ${MB.ovr(jj)} · ${MB.pl(jj.est.j, "jogo")}, ${MB.pl(jj.est.g, "gol")}${jj.est.j ? ", nota média " + (jj.est.notas / jj.est.j).toFixed(1) : ""}${jj.ult && jj.ult.length ? " · últimas notas: " + jj.ult.join(" ") : ""} · valor ${MB.dinheiro(jj.valor)} <span class="suave">ver perfil ›</span></div>` : ""}
      ${m.acao && m.acao.tipo === "venda" ? `<div class="msg-acoes"><button class="btn" onclick="MB.telas.responder(${m.id},true)">Aceitar ${MB.dinheiro(m.acao.valor)}</button>
        <span class="contra-venda"><input id="cv-${m.id}" type="number" step="0.1" value="${(Math.max(m.acao.valor * 1.25, jj ? jj.valor * 1.2 : 0) / 1e6).toFixed(1)}" title="Contraproposta (R$ mi)"> <small>R$ mi</small><button class="btn sec" onclick="MB.telas.contraVenda(${m.id})">Contraproposta</button></span>
        <span class="recusa"><select id="mr-${m.id}" title="Motivo da recusa">${Object.entries(MB.MOTIVOS_RECUSA || {}).map(([k, t]) => `<option value="${k}">${t}</option>`).join("")}</select><button class="btn sec" onclick="MB.telas.recusar(${m.id})">Recusar</button></span></div>${m.acao.rod ? `<p class="peq suave" style="margin:6px 0 0">Contrapropostas feitas: ${m.acao.rod} de 3.</p>` : ""}` : ""}
      ${m.acao && m.acao.tipo === "conversa" ? `<div class="msg-acoes"><button class="btn" onclick="MB.telas.conversa(${m.id},'minutos')">Prometer mais minutos</button><button class="btn sec" onclick="MB.telas.conversa(${m.id},'emprestimo')">Procurar empréstimo</button><button class="btn sec" onclick="MB.telas.conversa(${m.id},'venda')">Colocar à venda</button><button class="btn sec" onclick="MB.telas.conversa(${m.id},'paciencia')">Pedir paciência</button></div>` : ""}
      ${m.acao && m.acao.tipo === "base" ? `<table class="tabela safra"><thead><tr><th>Pos</th><th>Garoto</th><th class="num">Idade</th><th class="num" title="${MB.NIVEL_DICA}">Nível</th><th>Potencial</th><th></th></tr></thead><tbody>${m.acao.jogadores.map(id => s.jogadores[id]).filter(Boolean).map(j => `<tr><td><span class="pos ${j.p}">${j.p}</span></td><td class="clicavel" onclick="MB.telas.jogador(${j.id})">${MB.esc(j.n)}</td><td class="num">${j.i}</td><td class="num">${MB.ui.ovr(MB.ovr(j))}</td><td>${MB.ui.estrelasPot(j)}</td><td class="safra-bt"><button class="btn" onclick="MB.telas.safra(${m.id},${j.id},true)">Promover</button><button class="btn sec" onclick="MB.telas.safra(${m.id},${j.id},false)">Liberar</button></td></tr>`).join("")}</tbody></table>
        <div class="msg-acoes"><button class="btn" onclick="MB.telas.safra(${m.id},null,true)">Promover todos</button></div>` : ""}
      ${m.acao && m.acao.tipo === "empSaida" && !m.lida ? `<div class="msg-acoes"><button class="btn" onclick="MB.telas.empSaida(${m.id},true)">Aceitar o empréstimo</button><button class="btn sec" onclick="MB.telas.empSaida(${m.id},false)">Recusar</button></div>` : m.acao && m.acao.tipo === "empSaida" ? `<p class="peq suave">Proposta ${m.resposta || "encerrada"}.</p>` : ""}
      ${m.acao && m.acao.tipo === "enxugar" && m.acao.jogadores.length ? `<table class="tabela safra"><tbody>${m.acao.jogadores.map(id => s.jogadores[id]).filter(Boolean).map(j => `<tr><td><span class="pos ${j.p}">${j.p}</span></td><td class="clicavel" onclick="MB.telas.jogador(${j.id})">${MB.esc(j.n)}</td><td class="num">${j.i} anos</td><td class="num">${MB.ui.ovr(MB.ovr(j))}</td><td class="peq">${MB.pl(j.est.j, "jogo")}</td><td class="safra-bt"><button class="btn" onclick="MB.telas.enxugar(${m.id},${j.id},true)">Lista de empréstimo</button><button class="btn sec" onclick="MB.telas.enxugar(${m.id},${j.id},false)">Manter</button></td></tr>`).join("")}</tbody></table>
        <div class="msg-acoes"><button class="btn" onclick="MB.telas.enxugar(${m.id},null,true)">Pôr todos na lista</button></div>` : ""}${T.acaoExtra ? T.acaoExtra(s, m) : ""}</div>`; }).join("") || '<p class="suave">Nenhuma mensagem nesta aba.</p>'}`);
    T._lidasAoSair = lista.filter(m => !m.acao && !m.lida).map(m => m.id);
    for (const m of lista) if (!m.acao) m.lida = true;
    MB.app.atualizarMenu();
  };
  T.marcarLidas = () => { const s = S(); for (const m of s.caixaEntrada) if (!m.acao || ["base", "enxugar"].includes(m.acao.tipo) || m.resposta) m.lida = true; MB.app.salvarAuto(); T.caixa(); MB.app.atualizarMenu(); };
  T.empSaida = (id, ok) => { const r = MB.responderEmpSaida(S(), id, ok); MB.app.salvarAuto(); T.caixa(); MB.app.atualizarTopo(); MB.app.atualizarMenu(); MB.ui.aviso(r.msg); };
  T.enxugar = (id, jid, ok) => { const r = MB.decidirEnxugar(S(), id, jid, ok); MB.app.salvarAuto(); T.caixa(); MB.app.atualizarMenu(); MB.ui.aviso(r.msg); };
  T.recusar = id => { const sel = document.getElementById("mr-" + id); const r = MB.recusarProposta(S(), id, sel ? sel.value : "valor"); MB.app.salvarAuto(); T.caixa(); MB.app.atualizarTopo(); MB.app.atualizarMenu(); MB.ui.aviso(r.msg); };
  T.safra = (id, jid, ok) => { const r = MB.decidirSafra(S(), id, jid, ok); MB.app.salvarAuto(); T.caixa(); MB.app.atualizarMenu(); MB.ui.aviso(r.msg); };
  T.conversa = (id, op) => { const r = MB.responderConversa(S(), id, op); MB.app.salvarAuto(); T.caixa(); MB.app.atualizarTopo(); MB.app.atualizarMenu(); MB.ui.aviso(r.msg); };
  T.responder = (id, ok) => { MB.venderJogador(S(), id, ok); MB.app.salvarAuto(); T.caixa(); MB.app.atualizarTopo(); };
  T.contraVenda = id => {
    const r = MB.contraVenda(S(), id, parseFloat(document.getElementById("cv-" + id).value) * 1e6);
    MB.app.salvarAuto(); T.caixa(); MB.app.atualizarTopo(); MB.app.atualizarMenu();
    MB.ui.aviso(r.msg);
  };

  // ---------------- perfil do tecnico (clube) e versao compacta (painel) ----------------
  T.statTecnico = s => {
    const t = s.tecnico, conf = Math.round(MB.clamp ? MB.clamp(s.confianca, 0, 100) : s.confianca);
    return { t, ap: t.jogos ? Math.round((3 * t.v + t.e) / (3 * t.jogos) * 100) : null, conf,
      corConf: conf > 55 ? "var(--verde-claro)" : conf > 30 ? "var(--amarelo)" : "var(--vermelho)" };
  };
  T.cardTecnico = s => {
    const c = C(s.clubeId), { t, ap, conf, corConf } = T.statTecnico(s), pct = n => t.jogos ? (n / t.jogos * 100).toFixed(1) : 0;
    const nt = t.titulos.length;
    return `<div class="card tec-card">
      <div class="tec-topo">
        <button class="tec-foto" onclick="MB.telas.trocarRosto()" title="Trocar o rosto">${MB.avatarTecnico(s, c, 112)}<span class="tec-edit">${MB.ic("editar", 14)}</span></button>
        <div class="tec-id">
          <span class="tec-sobre">${MB.ic("apito", 14)}Técnico do ${MB.esc(c.curto)}</span>
          <h2>${MB.esc(t.nome)}</h2>
          <div class="tec-chips"><span><b>${t.jogos}</b> ${t.jogos === 1 ? "jogo" : "jogos"}</span>${ap != null ? `<span><b>${ap}%</b> de aproveitamento</span>` : ""}<span class="${nt ? "ouro" : ""}">${MB.ic("trofeu", 13)}${nt ? `<b>${nt}</b> ${nt > 1 ? "títulos" : "título"}` : "sem títulos ainda"}</span></div>
        </div>
        <div class="tec-conf"><div class="med-topo"><span>Confiança da diretoria</span><b style="color:${corConf}">${conf}%</b></div><div class="barra"><i style="width:${conf}%;background:${corConf}"></i></div>
          <small>${conf > 55 ? "Cargo garantido" : conf > 30 ? "Sob observação" : "Cargo ameaçado"}</small></div>
      </div>
      <div class="tec-ved">
        <div class="tec-barra">${t.jogos ? `<i class="v" style="width:${pct(t.v)}%"></i><i class="e" style="width:${pct(t.e)}%"></i><i class="d" style="width:${pct(t.d)}%"></i>` : ""}</div>
        <div class="tec-leg"><span><i class="v"></i><b>${t.v}</b> ${t.v === 1 ? "vitória" : "vitórias"}</span><span><i class="e"></i><b>${t.e}</b> ${t.e === 1 ? "empate" : "empates"}</span><span><i class="d"></i><b>${t.d}</b> ${t.d === 1 ? "derrota" : "derrotas"}</span></div>
      </div>
      ${nt ? `<div class="tec-titulos">${t.titulos.map(x => `<span>${MB.ic("trofeu", 14)}${MB.esc(x)}</span>`).join("")}</div>` : ""}
    </div>`;
  };
  T.miniTecnico = s => {
    const c = C(s.clubeId), { t, ap } = T.statTecnico(s);
    return `<button class="tec-mini" onclick="MB.app.irPara('clube')" title="Ver o perfil do técnico">${MB.avatarTecnico(s, c, 46)}<span><b>${MB.esc(t.nome)}</b><small>${t.v}V · ${t.e}E · ${t.d}D${ap != null ? ` · ${ap}% aprov.` : ""}</small></span>${MB.ic("play", 12)}</button>`;
  };

  T.clube = () => {
    const s = S(), c = C(s.clubeId);
    const folha = MB.sum(MB.elenco(s, s.clubeId).map(j => j.sal));
    const nEl = MB.elenco(s, s.clubeId).length, descob = MB.posicoesDescobertas ? MB.posicoesDescobertas(s, MB.elenco(s, s.clubeId)) : [];
    MB.ui.tela(`<h1>${MB.esc(c.nome)}</h1>
      ${nEl < 22 || descob.length || nEl > 34 ? `<div class="card alerta-elenco"><b>${nEl < 22 ? "Elenco curto" : nEl > 34 ? "Elenco inchado" : "Posições descobertas"}:</b> ${nEl} jogadores${nEl < 22 ? " (o recomendado é ter pelo menos 22)" : nEl > 34 ? " (o ideal é de 30 a 32; o limite é 40)" : ""}.${descob.length ? ` Faltam: ${MB.esc(descob.join(", "))}.` : ""} ${nEl >= 38 ? `Antes de contratar, <b>libere vagas</b>: <a href="#" onclick="MB.telas.mercado({clube:'MEU'});MB.app.menuAtivo('mercado');return false">vender ou emprestar no Mercado</a>.` : nEl > 34 ? `Considere emprestar quem não joga: <a href="#" onclick="MB.telas.mercado({clube:'MEU'});MB.app.menuAtivo('mercado');return false">planejar saídas</a>.` : descob.length ? "Contrate para essas posições no Mercado, ou treine alguém do elenco nelas." : "Contrate no Mercado ou suba garotos da base."}</div>` : ""}
      ${c.caixa < 0 ? `<div class="card alerta-elenco"><b>Caixa negativo:</b> ${MB.dinheiro(c.caixa)}. A diretoria pede contenção de despesas.</div>` : ""}
      ${T.cardTecnico(s)}
        <div class="card"><h3>Finanças</h3><div class="kpis k3"><div><span>Caixa</span><b>${MB.dinheiro(c.caixa)}</b></div><div><span>Folha salarial</span><b>${MB.dinheiro(folha)}<small>/mês</small></b></div><div><span>Receita último mês</span><b>${c.ultMes ? MB.dinheiro(c.ultMes.receita) : '<span class="suave">–</span>'}</b></div></div>
          ${c.ultMes && c.ultMes.tv != null ? `<table class="peq" style="margin-top:10px"><tr><td>Cota de TV</td><td class="num">${MB.dinheiro(c.ultMes.tv)}</td><td>Folha salarial</td><td class="num txt-desce">−${MB.dinheiro(c.ultMes.folha)}</td></tr><tr><td>Patrocínio</td><td class="num">${MB.dinheiro(c.ultMes.patrocinio)}</td><td>Custeio (CT, base, viagens)</td><td class="num txt-desce">−${MB.dinheiro(c.ultMes.custeio)}</td></tr><tr><td>Sócio-torcedor</td><td class="num">${MB.dinheiro(c.ultMes.socio)}</td><td><b>Resultado do mês</b></td><td class="num ${c.ultMes.receita - c.ultMes.folha - c.ultMes.custeio >= 0 ? "txt-sobe" : "txt-desce"}"><b>${MB.dinheiro(c.ultMes.receita - c.ultMes.folha - c.ultMes.custeio)}</b></td></tr><tr><td>Bilheteria</td><td class="num">${MB.dinheiro(c.ultMes.bilheteria)}</td><td></td><td></td></tr></table>` : ""}
          <p class="peq suave" style="margin:12px 0 0">Estádio ${MB.esc(c.estadio)} · ${c.cap.toLocaleString("pt-BR")} lugares</p>${T.extraFinancas ? T.extraFinancas(s, c) : ""}</div>
      ${T.cardEstrutura(s, c)}
      <div class="card"><h3>Histórico</h3>${s.historico.length ? `<table><tr><th>Ano</th><th>Série A</th><th>Copa do Brasil</th><th>Libertadores</th><th>Sul-Americana</th><th>Seu time</th></tr>${s.historico.map(h => `<tr><td>${h.ano}</td>${["A", "CDB", "LIB", "SULA"].map(k => `<td>${h.campeoes[k] != null ? MB.esc(C(h.campeoes[k]).curto) : "-"}</td>`).join("")}<td>${h.minhaPos}º na Série ${h.div}</td></tr>`).join("")}</table>` : '<p class="suave">Primeira temporada em andamento.</p>'}</div>
      <div class="card"><h3>Narração</h3><p class="peq suave">Escolha o jeito do locutor e clique para ouvir uma amostra.</p>
        <div class="seg" id="vozes">${[["radio", "Rádio · rápido e vibrante"], ["tv", "TV · voz grave, mais eco"], ["original", "Voz limpa"]].map(([k, n]) => `<button data-voz="${k}" class="${MB.audio.voz === k ? "ativo" : ""}">${n}</button>`).join("")}</div>
        <div class="linha-vol"><span class="rot">Volume</span>${MB.ic("torcida", 16)}<input type="range" id="vol" min="0" max="1" step="0.05" value="${MB.audio.volume}"><button class="btn sec" onclick="MB.audio.calar()">${MB.ic("pausa", 15)}Parar amostra</button></div>
        ${MB.audio.partes ? (() => { const n = MB.audio.gravados.itens.length; return `<label class="minha-voz${n ? "" : " vazio"}">${MB.ic("mic", 18)}<span><b>Minha voz nos bordões</b><small>${n ? `${n} gravações prontas. Gritos e bordões saem na sua voz, e nomes e placar continuam na voz do locutor.` : "Ainda sem gravações. Clique em Gravar minha voz: leva uns 15 minutos."}</small></span><input type="checkbox" id="mvoz" ${n && MB.audio.minhaVoz ? "checked" : ""} ${n ? "" : "disabled"}></label>
          <a class="btn sec" href="gravar.html" target="_blank" style="margin-top:10px">${MB.ic("mic", 15)}${n ? "Gravar mais ou regravar" : "Gravar minha voz"}</a>`; })() : ""}</div>`);
    document.querySelectorAll("[data-voz]").forEach(b => b.onclick = () => {
      document.querySelectorAll("[data-voz]").forEach(x => x.classList.toggle("ativo", x === b));
      MB.audio.testarVoz(b.dataset.voz);
    });
    document.getElementById("vol").oninput = e => MB.audio.set("volume", +e.target.value);
    const mv = document.getElementById("mvoz");
    if (mv) mv.onchange = e => { MB.audio.set("minhaVoz", e.target.checked); MB.audio.testarVoz(MB.audio.voz); };
  };

  // estrutura do clube e grafico das financas (P2, Clube)
  T.cardEstrutura = (s, c) => {
    const est = n => `<span class="estrelas-est">${"★".repeat(n)}<i>${"★".repeat(5 - n)}</i></span>`;
    const ct = MB.clamp(Math.round((c.rep - 1500) / 1100), 1, 5), base = MB.clamp(Math.round((MB.qBase ? MB.qBase(c) : 5) / 2), 1, 5), estad = MB.clamp(Math.round((c.cap || 10000) / 15000), 1, 5);
    const h = (s.finHist || []).slice(-12);
    let graf = '<p class="peq suave">O gráfico aparece depois do primeiro mês de temporada.</p>';
    if (h.length >= 1) {
      const W = 560, H = 150, max = Math.max(1, ...h.map(x => Math.max(x.rec, x.folha))), bw = W / Math.max(h.length, 6);
      const cx = h.map(x => x.caixa), cmin = Math.min(0, ...cx), cmax = Math.max(1, ...cx), y = v => H - 18 - (v - cmin) / Math.max(1, cmax - cmin) * (H - 36);
      graf = `<svg class="graf-fin" viewBox="0 0 ${W} ${H}" role="img" aria-label="Receita, folha e caixa por mês">
        ${h.map((x, i) => `<rect x="${i * bw + 6}" y="${H - 18 - x.rec / max * (H - 36)}" width="${bw / 2 - 6}" height="${x.rec / max * (H - 36)}" fill="var(--verde)" opacity=".75"><title>${x.d}: receita ${MB.dinheiro(x.rec)}</title></rect><rect x="${i * bw + bw / 2}" y="${H - 18 - x.folha / max * (H - 36)}" width="${bw / 2 - 6}" height="${x.folha / max * (H - 36)}" fill="var(--vermelho)" opacity=".65"><title>${x.d}: folha ${MB.dinheiro(x.folha)}</title></rect><text x="${i * bw + bw / 2}" y="${H - 4}" text-anchor="middle" font-size="10" fill="#8b98ad">${x.d.slice(5)}/${x.d.slice(2, 4)}</text>`).join("")}
        <polyline points="${h.map((x, i) => `${i * bw + bw / 2},${y(x.caixa)}`).join(" ")}" fill="none" stroke="var(--amarelo)" stroke-width="2.5"/>${h.map((x, i) => `<circle cx="${i * bw + bw / 2}" cy="${y(x.caixa)}" r="3" fill="var(--amarelo)"><title>${x.d}: caixa ${MB.dinheiro(x.caixa)}</title></circle>`).join("")}</svg>
        <div class="legenda peq"><span><i style="background:var(--verde)"></i>Receita</span><span><i style="background:var(--vermelho)"></i>Folha</span><span><i style="background:var(--amarelo)"></i>Caixa</span></div>`;
    }
    return `<div class="grade g2"><div class="card"><h3>Estrutura</h3><table class="peq"><tr><td>Centro de treinamento</td><td>${est(ct)}</td><td class="suave">acelera a evolução do elenco</td></tr><tr><td>Categorias de base</td><td>${est(base)}</td><td class="suave">qualidade das safras de garotos</td></tr><tr><td>Estádio</td><td>${est(estad)}</td><td class="suave">${MB.esc(c.estadio || "")}, ${(c.cap || 0).toLocaleString("pt-BR")} lugares</td></tr></table>
      ${c.pos_ant && !s.historico.length ? `<p class="peq suave" style="margin-top:10px">Campanha em ${s.ano - 1}: ${c.pos_ant}º colocado ${c.div === "A" ? "na Série A" : "na sua divisão"}.</p>` : ""}</div>
      <div class="card"><h3>Finanças da temporada</h3>${graf}</div></div>`;
  };
  // menu do jogo no topo: salvar com nome e voltar ao inicio (antes ficava na tela Clube)
  T.menuJogo = () => {
    const s = S(), c = C(s.clubeId);
    MB.ui.modal(`<h2>${MB.ic("disco", 20)} Jogo salvo</h2><p class="peq suave">O jogo salva sozinho a cada dia. Aqui você grava uma cópia com nome, para voltar a este ponto depois.</p>
      <div class="linha-ctrl" style="margin:0"><label>Nome do arquivo<input id="slot" value="${MB.esc(c.curto + " " + s.ano)}" style="width:260px"></label><button class="btn" onclick="MB.app.salvar(document.getElementById('slot').value)">Salvar cópia</button></div>
      <div class="linha-sep"></div><div style="display:flex;gap:10px"><button class="btn sec" onclick="MB.ui.fecharModal(true);MB.app.sair()">${MB.ic("sair", 16)}Voltar ao início</button><button class="btn sec" style="margin-left:auto" onclick="MB.ui.fecharModal()">Fechar</button></div>`);
  };

  T.preJogo = g => {
    const s = S();
    const adv = g.m === s.clubeId ? g.v : g.m;
    // ultimos jogos do adversario em qualquer competicao (estadual, copa, liga)
    const ultAdv = Object.values(s.jogos).filter(x => x.jogado && (x.m === adv || x.v === adv)).sort((a, b) => a.data < b.data ? -1 : 1).slice(-5)
      .map(x => { const gp = x.m === adv ? x.gm : x.gv, gc = x.m === adv ? x.gv : x.gm; return gp > gc ? "v" : gp < gc ? "d" : "e"; });
    const tAdv = { ult: ultAdv };
    const c = C(s.clubeId);
    const xi = (c.escalacao && c.escalacao.length === 11) ? c.escalacao : MB.autoEscalar(s, s.clubeId);
    const disp = j => MB.dispNaData ? MB.dispNaData(s, j, g) : MB.disponivel(j);
    const foraJ = xi.filter(id => !s.jogadores[id] || !disp(s.jogadores[id]) || s.jogadores[id].c !== s.clubeId), fora = foraJ.length;
    const foraTxt = `${fora === 1 ? "Fora deste jogo" : `${fora} fora deste jogo`}: ${foraJ.map(id => { const j = s.jogadores[id]; return j ? `${MB.esc(MB.apelido(j.n))} (${MB.motivoFora ? MB.motivoFora(s, j, g) : "indisponível"})` : "vaga vazia"; }).join(", ")}`;
    MB.ui.tela(`<div class="card">${T.htmlConfronto(g)}
      <div class="linha-sep"></div>
      <div class="grade g2"><div><h3>Seu time</h3><p>${c.tatica.custom ? "Personalizada (base " + c.tatica.form + ")" : c.tatica.form} · ${MB.ESTILOS[c.tatica.estilo]}</p>${fora ? `<p style="color:var(--vermelho);font-weight:600">${foraTxt}. Só ${fora === 1 ? "essa vaga é preenchida" : "essas vagas são preenchidas"} pelo auxiliar; o resto do time é o seu.</p>` : ""}
        <p class="peq suave">${xi.map(id => s.jogadores[id] ? MB.esc(MB.apelido(s.jogadores[id].n)) : "").join(", ")}</p>
        ${(() => { const res = MB.reservas(s, s.clubeId, xi).map(id => s.jogadores[id]); return `<p class="peq"><b>Banco (${res.length}/${MB.BANCO_MAX}):</b> ${res.map(j => `<span class="pos ${j.p}" style="font-size:10px">${j.p}</span> ${MB.esc(MB.apelido(j.n))}`).join(" · ") || "ninguém"}${res.some(j => j.p === "GOL") ? "" : ' <span style="color:var(--vermelho);font-weight:600">· sem goleiro reserva!</span>'}</p>`; })()}</div>
        <div><h3>Adversário</h3><p>${MB.esc(C(adv).curto)} · ${MB.esc(C(adv).tecnico || "")}</p><p class="peq">${tAdv.ult.length ? `Últimos jogos: ${MB.ui.forma(tAdv.ult)}` : `<span class="suave">Primeiro jogo do ${MB.esc(C(adv).curto)} na temporada.</span>`}</p></div></div>
      ${T.relatorioAdversario(s, g, adv, xi)}
      ${(() => { const ns = s.noticias.filter(n => n.data >= MB.addDias(s.data, -5) && (n.jogo === g.id || (n.tipo === "prejogo" && [g.m, g.v].includes(n.clube) && [g.m, g.v].includes(n.adv)))).slice(0, 3); return ns.length ? `<div class="linha-sep"></div><h3>Clima para o jogo</h3>${ns.map(T.htmlNoticia).join("")}` : ""; })()}
      <div style="display:flex;gap:10px;margin-top:12px"><button class="btn grande" id="pj-ir">Bola rolando!</button><button class="btn sec" onclick="MB.app.irPara('tatica')">Mudar escalação</button>${g.coletivaPre ? "" : `<button class="btn sec" id="pj-col">${MB.ic("mic", 16)}Coletiva pré-jogo</button>`}</div></div>`);
    const bc = document.getElementById("pj-col");
    if (bc) bc.onclick = () => { g.coletivaPre = true; MB.coletiva({ tipo: "pre", g }, () => T.preJogo(g)); };
    document.getElementById("pj-ir").onclick = () => {
      MB.partida.iniciar(s, g);
    };
  };

  // relatorio do adversario no pre-jogo (rodada 6, item 6)
  T.relatorioAdversario = (s, g, adv, meuXi) => {
    const A = C(adv), tat = MB.taticaPadrao(A.tatica), form = MB.formPos(tat), coord = MB.formCoord(tat);
    const xi = MB.autoEscalar(s, adv).map(id => s.jogadores[id]);
    const elA = MB.elenco(s, adv);
    const dest = xi.filter(Boolean).sort((a, b) => MB.ovr(b) - MB.ovr(a)).slice(0, 3);
    const art = elA.filter(j => j.est.g > 0).sort((a, b) => b.est.g - a.est.g)[0];
    const top = (cid) => MB.elenco(s, cid).sort((a, b) => MB.ovr(b) - MB.ovr(a)).slice(0, 18);
    const dispD = j => MB.dispNaData ? MB.dispNaData(s, j, g) : MB.disponivel(j);
    const desf = cid => top(cid).filter(j => !dispD(j)).map(j => `${MB.esc(MB.apelido(j.n))} <small class="suave">(${j.lesao > 0 ? "lesão" : j.conv ? "seleção" : "suspenso"})</small>`)
      .concat(top(cid).filter(j => j.lesao > 0 && dispD(j)).map(j => `${MB.esc(MB.apelido(j.n))} <small class="txt-sobe">(volta a tempo)</small>`));
    const dA = desf(adv), dM = desf(s.clubeId);
    const pos = id => { const comp = ["A", "B", "C"].includes(g.comp) || (MB.ehEstadual && MB.ehEstadual(g.comp)) ? g.comp : null; const p = comp && MB.posNaComp ? MB.posNaComp(s, s.clubes[id], comp) : null; return p ? `${p.pos}º (${MB.pl(p.pts, "ponto")})` : null; };
    const pA = pos(adv), pM = pos(s.clubeId);
    const h2h = Object.values(s.jogos).filter(x => x.jogado && ((x.m === adv && x.v === s.clubeId) || (x.v === adv && x.m === s.clubeId))).sort((a, b) => a.data < b.data ? 1 : -1).slice(0, 4);
    // auxiliar: por onde eles jogam e quem do nosso lado esta pendurado
    const forcaSetor = ps => MB.avg(xi.map((j, i) => j && ps.includes(form[i]) ? MB.ovr(j) : null).filter(x => x != null)) || 0;
    const pontas = forcaSetor(["PD", "PE", "LD", "LE"]), meio = forcaSetor(["VOL", "MC", "MEI"]), ata = forcaSetor(["ATA"]);
    const lado = pontas >= meio && pontas >= ata ? "pelas pontas" : meio >= ata ? "pelo meio, com toque de bola" : "na bola longa para o centroavante";
    const cd = MB.compDisc ? MB.compDisc(g.comp) : g.comp;
    const pend = (meuXi || []).map(id => s.jogadores[id]).filter(j => j && j.disc && j.disc[cd] && j.disc[cd].am === 2 && !(j.disc[cd].susp > 0));
    const aux = `Eles jogam ${lado} no ${tat.custom ? "esquema próprio" : tat.form}${dest[0] ? `; cuidado com ${MB.esc(MB.apelido(dest[0].n))}` : ""}.${pend.length ? ` ${pend.map(j => MB.esc(MB.apelido(j.n))).join(" e ")} ${pend.length > 1 ? "estão pendurados" : "está pendurado"}: um amarelo e ${pend.length > 1 ? "ficam" : "fica"} fora do próximo jogo.` : ""}`;
    return `<div class="linha-sep"></div><h3>Relatório do adversário</h3>
      <div class="rel-adv"><div class="mini-campo">${form.map((p, i) => { const j = xi[i]; return j ? `<span class="mc-j" style="left:${coord[i][0]}%;bottom:${coord[i][1]}%" title="${MB.esc(j.n)} · ${p} · ${MB.ovr(j)}"><i>${MB.ovr(j)}</i>${MB.esc(MB.apelido(j.n).split(" ")[0])}</span>` : ""; }).join("")}</div>
        <div class="rel-info"><p class="peq suave">Provável ${tat.custom ? "escalação" : tat.form} do ${MB.esc(A.curto)}</p>
          <p><b>Destaques:</b> ${dest.map(j => `<a class="lk-jog" onclick="MB.telas.jogador(${j.id})">${MB.esc(MB.apelido(j.n))}</a> <small class="suave">${j.p} · ${MB.ovr(j)}</small>`).join(", ")}${art ? ` · <b>Artilheiro:</b> ${MB.esc(MB.apelido(art.n))} (${MB.pl(art.est.g, "gol")})` : ""}</p>
          <p><b>Desfalques:</b> ${MB.esc(A.curto)}: ${dA.join(", ") || "nenhum"} · ${MB.esc(C(s.clubeId).curto)}: ${dM.join(", ") || "nenhum"}</p>
          ${pA || pM ? `<p><b>Na tabela:</b> ${MB.esc(C(s.clubeId).curto)} ${pM || "–"} · ${MB.esc(A.curto)} ${pA || "–"}</p>` : ""}
          <p><b>Confrontos nesta carreira:</b> ${h2h.length ? h2h.map(x => `${MB.esc(C(x.m).curto)} ${x.gm}x${x.gv} ${MB.esc(C(x.v).curto)} <small class="suave">${MB.fmtData(x.data)}</small>`).join(" · ") : '<span class="suave">primeiro encontro</span>'}</p>
          <div class="gv-aux">${MB.ic("apito", 14)} <span><b>Auxiliar:</b> ${aux}</span></div></div></div>`;
  };

  T.fimTemporada = () => {
    const s = S(), cl = MB.classificacao(s);
    const tA = MB.tabela(s, "A");
    const meuDiv = C(s.clubeId).div, minhaPos = MB.tabela(s, meuDiv).findIndex(x => x.c === s.clubeId) + 1;
    const obj = s.temporada.objetivo;
    const cumpriu = meuDiv === obj.div && minhaPos <= obj.pos;
    const nm = id => id != null ? MB.esc(C(id).curto) : "-";
    MB.ui.tela(`<h1>Fim da temporada ${s.ano}</h1>
      <div class="grade g2">
        <div class="card"><h3>Campeões</h3><table>
          <tr><td>Brasileirão Série A</td><td><b>${nm(cl.campeoes.A)}</b></td></tr><tr><td>Série B</td><td>${nm(cl.campeoes.B)}</td></tr><tr><td>Série C</td><td>${nm(cl.campeoes.C)}</td></tr>
          <tr><td>Copa do Brasil</td><td><b>${nm(s.comps.CDB.campeao)}</b></td></tr><tr><td>Libertadores</td><td><b>${nm(s.comps.LIB.campeao)}</b></td></tr><tr><td>Sul-Americana</td><td>${nm(s.comps.SULA.campeao)}</td></tr></table></div>
        <div class="card"><h3>Seu ${MB.esc(C(s.clubeId).curto)}</h3><p style="font-size:20px"><b>${minhaPos}º</b> na Série ${meuDiv}</p><p>Meta: ${MB.esc(obj.texto)} — ${cumpriu ? '<b style="color:var(--verde)">cumprida!</b>' : '<b style="color:var(--vermelho)">não cumprida</b>'}</p>
          <p class="peq">Sobem para a Série A: ${cl.sobemA.map(nm).join(", ")}<br>Caem para a Série B: ${cl.caemB.map(nm).join(", ")}<br>Libertadores ${s.ano + 1}: ${cl.lib.map(nm).join(", ")}<br>Sul-Americana ${s.ano + 1}: ${cl.sula.map(nm).join(", ")}</p></div>
      </div>
      <button class="btn grande" id="ft-ok">Começar a temporada ${s.ano + 1}</button>`);
    const bal = MB.balancoTemporada ? MB.balancoTemporada(s) : null;
    if (bal) document.getElementById("ft-ok").insertAdjacentHTML("beforebegin", `<div class="card" style="margin:14px 0"><h3>Balanço da diretoria</h3><p>${MB.esc(bal.texto)}</p></div>`);
    if (bal && bal.demitido) document.getElementById("ft-ok").textContent = "Continuar";
    else if (!bal) { if (!cumpriu) s.confianca -= 20; else s.confianca += 10; }
    document.getElementById("ft-ok").onclick = () => {
      if (bal && bal.demitido) { MB.aplicarBalanco(s); MB.app.salvarAuto(); return MB.app.demitido(); }
      if (!bal && s.confianca <= 10) return MB.app.demitido();
      MB.novaTemporada(s); MB.app.salvarAuto(); MB.app.irPara("painel");
    };
  };

  T.demitido = () => {
    const s = S();
    const ofertas = Object.values(s.clubes).filter(c => ["A", "B", "C"].includes(c.div) && c.id !== s.clubeId && c.rep < C(s.clubeId).rep).sort(() => MB.rnd() - .5).slice(0, 6);
    MB.ui.tela(`<h1>Você foi demitido</h1><p>A diretoria do ${MB.esc(C(s.clubeId).curto)} decidiu encerrar o seu trabalho. Mas o mercado não para: estes clubes querem conversar.</p>
      <div class="lista-clubes">${ofertas.map(c => `<button class="clube-op" onclick="MB.app.novoClube(${c.id})">${MB.ui.escudo(c, 40)}<div><b>${MB.esc(c.curto)}</b><br><span class="suave peq">Série ${c.div}</span></div></button>`).join("")}</div>`);
  };
  return T;
})();
