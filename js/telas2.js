// Telas novas: escolha do clube (com perfil e elenco) e tabela do Paulistao em grupos.
// Arquivo separado de telas.js: substitui MB.telas.novo, MB.telas.confirmarClube e MB.telas.htmlEstadual.
var MB = globalThis.MB = globalThis.MB || {};

(() => {
  const T = MB.telas;
  const esc = MB.esc;
  const cache = {};          // clubeId -> { elenco: [jogadores preparados], forca }

  // elenco de um clube da base, preparado (copia) para calcular forca e mostrar cartas
  const elencoDe = id => {
    if (cache[id]) return cache[id];
    const el = MB.app.db.jogadores.filter(j => j.c === id).map(j => { const k = Object.assign({}, j, { a: j.a.slice(), alt: (j.alt || []).slice() }); MB.prepararJogador(k); return k; });
    el.sort((a, b) => MB.ovr(b) - MB.ovr(a));
    const forca = el.length ? Math.round(MB.avg(el.slice(0, 11).map(MB.ovr))) : 0;
    return (cache[id] = { elenco: el, forca });
  };
  const clubesDiv = div => MB.app.db.clubes.filter(c => c.div === div);
  // expectativa da diretoria pela forca dentro da divisao (mesma regra de MB.objetivo)
  const expectativa = c => {
    const rank = clubesDiv(c.div).sort((a, b) => elencoDe(b.id).forca - elencoDe(a.id).forca).findIndex(x => x.id === c.id) + 1;
    if (c.div === "A") return rank <= 3 ? "Brigar pelo título" : rank <= 7 ? "Vaga na Libertadores" : rank <= 13 ? "Vaga na Sul-Americana" : "Fugir do rebaixamento";
    return rank <= 6 ? "Conseguir o acesso" : `Campanha segura na Série ${c.div}`;
  };
  const competicoes = c => {
    const l = [MB.COMP_NOMES[c.div]];
    const est = MB.ESTADUAIS && MB.ufDoClube && MB.ESTADUAIS.find(e => e[1] === MB.ufDoClube(c));
    if (est) l.push(est[2]);
    l.push("Copa do Brasil");
    if (c.div === "A" && ((c.pos_ant || 99) <= 7 || c.id === 2727)) l.push("Libertadores");
    else if (c.div === "A" && (c.pos_ant || 99) <= 14) l.push("Sul-Americana");
    return l;
  };
  const dificuldade = c => { const f = elencoDe(c.id).forca, cx = MB.caixaInicial(c);
    const d = c.div === "A" ? (f >= 74 ? 1 : f >= 69 ? 2 : 3) : c.div === "B" ? 3 : 4;
    return [["", "Fácil"], ["", "Fácil"], ["", "Média"], ["", "Difícil"], ["", "Muito difícil"]][d][1] + (cx < 3e6 && d < 4 ? " · pouco dinheiro" : ""); };

  T._sel = T._sel || { div: "A", busca: "", ordem: "rep", clube: null };

  T.novo = (div) => {
    const st = T._sel;
    if (div) { st.div = div; st.clube = null; }
    const nome = MB.esc(localStorage.getItem("mb-nome") || "");
    let lista = clubesDiv(st.div);
    if (st.busca) { const b = st.busca.toLowerCase(); lista = MB.app.db.clubes.filter(c => ["A", "B", "C"].includes(c.div) && (c.curto + " " + c.nome + " " + (c.estadio || "")).toLowerCase().includes(b)); }
    const ord = { rep: (a, b) => (MB.torcidaDe ? MB.torcidaDe(b) - MB.torcidaDe(a) : 0) || b.rep - a.rep, forca: (a, b) => elencoDe(b.id).forca - elencoDe(a.id).forca, caixa: (a, b) => MB.caixaInicial(b) - MB.caixaInicial(a), nome: (a, b) => a.curto.localeCompare(b.curto) }[st.ordem];
    lista.sort(ord);
    if (st.clube == null && lista.length) st.clube = lista[0].id;
    const nClubes = MB.app.db.clubes.filter(c => ["A", "B", "C"].includes(c.div)).length;
    const clubeSel = st.clube != null ? MB.app.db.clubes.find(x => x.id === st.clube) : null;
    MB.ui.tela(`<div class="sel-hero">
        <div class="sel-hero-txt"><div class="sel-marca">MANAGER <b>BRASIL</b> · NOVA CARREIRA</div><h1>Escolha seu clube</h1>
          <p>Do Paulistão à Libertadores: monte o time, encare a imprensa e faça história.</p>
          <div class="sel-hero-chips"><span>${MB.ic("clube", 14)}${nClubes} clubes</span><span>${MB.ic("tabelas", 14)}Séries A, B e C</span><span>${MB.ic("jogos", 14)}Estaduais e copas</span></div></div>
        <div class="sel-tec">
          <button class="sel-rosto" id="sel-rosto" title="Escolher o rosto do seu técnico">${MB.avatar(MB.tecFake("x"), clubeSel, 84, { terno: true, ap: T.rostoSalvo() || { pele: 2, cab: "curto", corCab: 1, barba: null, oculos: null }, uid: "hero" })}<span class="sel-rosto-ed">${MB.ic("editar", 13)}</span></button>
          <div class="sel-tec-txt"><span class="sel-tec-tit">Seu técnico</span>
            <label class="sel-nome"><span class="sr">Seu nome de técnico</span><input id="nome-tec" value="${nome}" placeholder="Digite seu nome" maxlength="40"></label>
            <button class="btn sel-comecar" id="sel-ok2" type="button">Assumir o clube${MB.ic("play", 14)}</button></div>
        </div></div>
      <div class="sel-barra">
        <div class="abas">${["A", "B", "C"].map(d => `<button class="${d === st.div && !st.busca ? "ativo" : ""}" data-div="${d}">Série ${d}</button>`).join("")}</div>
        <input id="sel-busca" type="search" placeholder="Buscar clube ou estádio…" value="${esc(st.busca)}">
        <label class="peq">Ordenar <select id="sel-ord">${[["rep", "Tamanho do clube"], ["forca", "Nível do elenco"], ["caixa", "Dinheiro em caixa"], ["nome", "Nome"]].map(([k, n]) => `<option value="${k}" ${k === st.ordem ? "selected" : ""}>${n}</option>`).join("")}</select></label>
      </div>
      <div class="sel-corpo">
        <div class="sel-grade">${lista.map(c => { const e = elencoDe(c.id); return `<button class="sel-card ${c.id === st.clube ? "ativo" : ""}" data-clube="${c.id}" style="--c1:${c.cor1};--c2:${c.cor2 === c.cor1 ? MB.textoSobre(c.cor1) : c.cor2}">
            <span class="sel-faixa"></span>${MB.ui.escudo(c, 46)}<b>${esc(c.curto)}</b>${MB.ufDoClube && MB.ufDoClube(c) ? `<span class="sel-uf">${esc(MB.ufDoClube(c))}</span>` : ""}<span class="sel-est">${MB.ui.estrelas(c.rep)}</span>
            <span class="sel-mini"><i title="Nível médio do time titular (0 a 100)">Nível <b>${e.forca}</b></i><i>${MB.dinheiro(MB.caixaInicial(c))}</i></span></button>`; }).join("") || '<p class="suave">Nenhum clube encontrado.</p>'}</div>
        <div class="sel-perfil" id="sel-perfil">${st.clube != null ? T.perfilClube(st.clube) : ""}</div>
      </div>`);
    document.querySelectorAll(".sel-barra [data-div]").forEach(b => b.onclick = () => { st.busca = ""; T.novo(b.dataset.div); });
    document.getElementById("sel-rosto").onclick = () => {
      const nm = document.getElementById("nome-tec").value; localStorage.setItem("mb-nome", nm);
      T.editorRosto(T.rostoSalvo(), st.clube != null ? MB.app.db.clubes.find(x => x.id === st.clube) : null, ap => { localStorage.setItem("mb-rosto", JSON.stringify(ap)); T.novo(); });
    };
    document.getElementById("nome-tec").oninput = e => localStorage.setItem("mb-nome", e.target.value);
    document.getElementById("sel-ord").onchange = e => { st.ordem = e.target.value; T.novo(); };
    const bus = document.getElementById("sel-busca");
    bus.oninput = () => { clearTimeout(T._tb); T._tb = setTimeout(() => { st.busca = bus.value.trim(); st.clube = null; T.novo(); const n = document.getElementById("sel-busca"); n.focus(); n.setSelectionRange(n.value.length, n.value.length); }, 250); };
    document.querySelectorAll(".sel-card").forEach(b => b.onclick = () => {
      st.clube = +b.dataset.clube;
      document.querySelectorAll(".sel-card").forEach(x => x.classList.toggle("ativo", x === b));
      document.getElementById("sel-perfil").innerHTML = T.perfilClube(st.clube);
      ligarPerfil();
      if (window.innerWidth < 1100) document.getElementById("sel-perfil").scrollIntoView({ behavior: "smooth" });
    });
    ligarPerfil();
  };

  const ORDEM_POS = ["GOL", "LD", "ZAG", "LE", "VOL", "MC", "MEI", "PD", "PE", "ATA"];
  T.perfilClube = id => {
    const c = MB.app.db.clubes.find(x => x.id === id), { elenco, forca } = elencoDe(id);
    const tr = MB.tradicao ? MB.tradicao(c) : {};
    const destaques = elenco.slice(0, 3);
    const idadeMed = elenco.length ? (MB.avg(elenco.map(j => j.i))).toFixed(1) : "-";
    const porPos = ORDEM_POS.map(p => [p, elenco.filter(j => j.p === p)]).filter(x => x[1].length);
    const cor2 = c.cor2 === c.cor1 ? MB.textoSobre(c.cor1) : c.cor2;
    return `<div class="sel-banner" style="background:linear-gradient(120deg, ${c.cor1} 0%, ${c.cor1} 55%, ${cor2} 140%);color:${MB.textoSobre(c.cor1)}">
        ${MB.ui.escudo(c, 76)}<div><h2>${esc(c.curto)}</h2><div class="sel-nomecomp">${esc(c.nome)}</div>
        <div class="sel-tags">${competicoes(c).map(x => `<span>${esc(x)}</span>`).join("")}</div></div></div>
      ${tr && tr.fama ? `<p class="sel-fama">“${esc(tr.apel || c.curto)}” · ${esc(tr.fama)}</p>` : ""}
      <div class="kpis sel-kpis">
        <div><span title="Nível médio do time titular (0 a 100)">Nível do time</span><b>${forca}</b></div><div><span>Em caixa</span><b class="peq">${MB.dinheiro(MB.caixaInicial(c))}</b></div>
        <div><span>Estádio</span><b class="peq">${esc(c.estadio || "-")}</b></div><div><span>Capacidade</span><b class="peq">${(c.cap || 0).toLocaleString("pt-BR")}</b></div>
        <div><span>Elenco</span><b class="peq">${elenco.length} · média ${idadeMed} anos</b></div><div><span>Dificuldade</span><b class="peq">${dificuldade(c)}</b></div>
      </div>
      <div class="sel-meta">${MB.ic("alvo", 15)}<span>Meta da diretoria: <b>${expectativa(c)}</b> · dificuldade <b>${dificuldade(c)}</b>${c.tecnico ? ` · técnico atual: ${esc(c.tecnico)}` : ""}</span></div>
      <h3>Destaques</h3><div class="sel-destaques">${destaques.map(j => `<div class="clicavel" data-ver="${j.id}">${MB.ui.carta(j, c, { mini: true })}</div>`).join("")}</div>
      <h3>Elenco</h3>
      <div class="sel-elenco">${porPos.map(([p, js]) => `<div class="sel-pos"><span class="pos ${p}">${p}</span><div>${js.map(j => `<span class="sel-jog clicavel" data-ver="${j.id}">${esc(MB.apelido(j.n))} <i>${j.i}a</i> <b class="${MB.ovr(j) >= 75 ? "txt-sobe" : ""}">${MB.ovr(j)}</b></span>`).join("")}</div></div>`).join("")}</div>
      <div class="sel-acao"><button class="btn grande sel-assumir" id="sel-ok">Assumir o ${esc(c.curto)}${MB.ic("play", 16)}</button></div>`;
  };
  // mini perfil de um jogador do elenco (antes de comecar o jogo)
  const ligarPerfil = () => {
    const st = T._sel, ok = document.getElementById("sel-ok");
    if (ok) ok.onclick = () => MB.app.comecar(st.clube);
    const ok2 = document.getElementById("sel-ok2"), cs = st.clube != null && MB.app.db.clubes.find(x => x.id === st.clube);
    if (ok2) { ok2.disabled = !cs; ok2.innerHTML = cs ? `${MB.ui.escudo(cs, 22)}Assumir o ${esc(cs.curto)}${MB.ic("play", 14)}` : "Escolha um clube"; ok2.onclick = () => cs && MB.app.comecar(st.clube); }
    document.querySelectorAll("#sel-perfil [data-ver]").forEach(el => el.onclick = () => {
      const j = elencoDe(st.clube).elenco.find(x => x.id === +el.dataset.ver), c = MB.app.db.clubes.find(x => x.id === st.clube);
      if (!j) return;
      const at = MB.AT_NOMES.map((n, i) => { const k = Object.keys(MB.AT)[i]; if (j.p !== "GOL" && ["reflexos", "maos", "umx1"].includes(k)) return ""; const v = MB.attr(j, k);
        return `<div><span>${n}</span><b class="at ${v >= 16 ? "a4" : v >= 13 ? "a3" : v >= 9 ? "a2" : "a1"}">${v}</b></div>`; }).join("");
      MB.ui.modal(`<div class="perfil"><div>${MB.ui.carta(j, c)}</div><div class="perfil-info"><div class="peq suave">${esc(c.curto)}</div><h2 style="margin:2px 0 4px">${esc(j.n)}</h2>
        <div class="suave">${MB.POS_NOMES[j.p]} · ${j.i} anos · ${esc(j.nac || "")}</div>
        <div class="kpis"><div title="${MB.NIVEL_DICA}"><span>Nível</span><b>${MB.ovr(j)}</b></div><div><span>Valor</span><b class="peq">${MB.dinheiro(j.valor)}</b></div><div><span>Salário</span><b class="peq">${MB.dinheiro(j.sal)}</b></div></div></div></div>
        <div class="linha-sep"></div><h3>Atributos</h3><div class="atrib">${at}</div>`);
    });
  };

  // ---- editor do rosto do tecnico ----
  T.rostoSalvo = () => { try { return JSON.parse(localStorage.getItem("mb-rosto") || "null"); } catch (e) { return null; } };
  T.editorRosto = (apIni, clube, aoEscolher, aoFechar) => {
    const O = MB.AV_OPCOES;
    let ap = Object.assign({ pele: 2, cab: "curto", corCab: 1, barba: null, oculos: null }, apIni || MB.sortearAparencia());
    let sug = Array.from({ length: 12 }, MB.sortearAparencia);
    const av = (a, tam, uid) => MB.avatar(MB.tecFake("x"), clube, tam, { terno: true, ap: a, uid });
    const ig = (a, b) => JSON.stringify(a) === JSON.stringify(b);
    const html = () => `<div class="rosto-ed">
        <div class="rosto-prev"><div class="rosto-grande">${av(ap, 190, "p")}</div>
          <p class="peq suave">Assim você aparece nas coletivas, no painel da carreira e, com um técnico parecido, na beira do campo.</p></div>
        <div class="rosto-ctrl">
          <h3>Sugestões <button class="btn sec mini" id="ro-sortear">${MB.ic("dado", 14)}Sortear outros</button></h3>
          <div class="rosto-sug">${sug.map((a, i) => `<button class="${ig(a, ap) ? "ativo" : ""}" data-sug="${i}">${av(a, 62, "s" + i)}</button>`).join("")}</div>
          <h3>Ajuste fino</h3>
          <div class="rosto-lin"><span>Pele</span><div>${O.pele.map((c, i) => `<button class="sw ${ap.pele === i ? "ativo" : ""}" data-k="pele" data-v="${i}" style="background:${c}"></button>`).join("")}</div></div>
          <div class="rosto-lin"><span>Cabelo</span><div class="seg">${O.cab.map(([k, n]) => `<button class="${ap.cab === k ? "ativo" : ""}" data-k="cab" data-v="${k}">${n}</button>`).join("")}</div></div>
          <div class="rosto-lin"><span>Cor do cabelo</span><div>${O.corCab.map((c, i) => `<button class="sw ${ap.corCab === i ? "ativo" : ""}" data-k="corCab" data-v="${i}" style="background:${c}"></button>`).join("")}</div></div>
          <div class="rosto-lin"><span>Barba</span><div class="seg">${O.barba.map(([k, n]) => `<button class="${ap.barba === k ? "ativo" : ""}" data-k="barba" data-v="${k}">${n}</button>`).join("")}</div></div>
          <div class="rosto-lin"><span>Óculos</span><div class="seg">${O.oculos.map(([k, n]) => `<button class="${ap.oculos === k ? "ativo" : ""}" data-k="oculos" data-v="${k}">${n}</button>`).join("")}</div></div>
        </div></div>`;
    MB.ui.modal(`<h2>Seu rosto de técnico</h2><div id="ro-corpo">${html()}</div>
      <div style="display:flex;gap:10px;margin-top:14px"><button class="btn grande" id="ro-ok">Usar este rosto</button><button class="btn sec" id="ro-cancela">Cancelar</button></div>`, aoFechar);
    const ligar = () => {
      document.querySelectorAll("#ro-corpo [data-sug]").forEach(b => b.onclick = () => { ap = Object.assign({}, sug[+b.dataset.sug]); redesenhar(); });
      document.querySelectorAll("#ro-corpo [data-k]").forEach(b => b.onclick = () => {
        const k = b.dataset.k, v = b.dataset.v;
        ap[k] = k === "pele" || k === "corCab" ? +v : (v === "null" ? null : v);
        redesenhar();
      });
      document.getElementById("ro-sortear").onclick = () => { sug = Array.from({ length: 12 }, MB.sortearAparencia); redesenhar(); };
    };
    const redesenhar = () => { document.getElementById("ro-corpo").innerHTML = html(); ligar(); if (T.rostoMudou) T.rostoMudou(ap); };
    T.rostoMudou = null; T.rostoPor = a => { if (document.getElementById("ro-corpo")) { ap = a; redesenhar(); } };
    ligar();
    document.getElementById("ro-ok").onclick = () => { const f = aoFechar; MB.ui.fecharModal(true); aoEscolher(Object.assign({}, ap)); };
    document.getElementById("ro-cancela").onclick = () => MB.ui.fecharModal();
  };
  T.confirmarClube = id => { T._sel.clube = id; T.novo(); };

  // tabela do estadual: Paulistao em grupos (4 x 4), demais em tabela unica
  const htmlEstadualAntigo = T.htmlEstadual;
  T.htmlEstadual = id => {
    const s = MB.app.S, comp = s && s.comps[id];
    if (!comp || !comp.grupos) return htmlEstadualAntigo(id);
    const geral = MB.tabela(s, id);
    const linha = (x, i, cls) => `<tr class="${x.c === s.clubeId ? "meu" : ""} clicavel" onclick="MB.telas.verClube(${x.c})"><td class="pos-cel ${cls}">${i + 1}</td><td>${MB.ui.escudo(s.clubes[x.c], 20)} ${esc(s.clubes[x.c].curto)}</td><td class="num"><b>${x.pts}</b></td><td class="num">${x.j}</td><td class="num">${x.v}</td><td class="num">${x.gp - x.gc}</td></tr>`;
    const grupos = comp.grupos.map(g => { const t = geral.filter(x => g.clubes.includes(x.c));
      return `<div class="card"><h3>Grupo ${g.nome}</h3><table><tr><th>#</th><th>Clube</th><th class="num">P</th><th class="num">J</th><th class="num">V</th><th class="num">SG</th></tr>${t.map((x, i) => linha(x, i, i < (comp.nClass || 2) ? "z-lib" : "")).join("")}</table></div>`; }).join("");
    const reb = MB.ZONAS[id] || [];
    let mata = "";
    if (comp.fases.length) { const gs = comp.grupos; comp.grupos = null; try { mata = T.htmlCopa(id); } finally { comp.grupos = gs; } }
    return `${mata}<div class="grade g2">${grupos}</div>
      <div class="card"><h3>Classificação geral · ${esc(comp.nome)}</h3><table><tr><th>#</th><th>Clube</th><th class="num">P</th><th class="num">J</th><th class="num">V</th><th class="num">SG</th></tr>
        ${geral.map((x, i) => linha(x, i, (reb.find(z => i + 1 >= z[0] && i + 1 <= z[1]) || [])[2] || "")).join("")}</table>
      <p class="peq suave" style="margin-top:8px">${comp.regra ? esc(comp.regra) : `Formato da Série A1: 16 clubes em 4 grupos de 4. Cada clube enfrenta os 12 dos outros grupos, em turno único. Os 2 primeiros de cada grupo vão às quartas (1º A x 2º B, 1º B x 2º A, 1º C x 2º D, 1º D x 2º C). Quartas e semifinal em jogo único na casa da melhor campanha; final em ida e volta. Empate: pênaltis. Os 2 piores da classificação geral caem para a A2.`}</p></div>`;
  };
})();
