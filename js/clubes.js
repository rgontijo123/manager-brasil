// Tela "Clubes": navegar por todos os clubes (divisao, estado, exterior), comparar e abrir o elenco
// de cada um, jogador por jogador. Carregado depois de telas.js e antes de app.js.
var MB = globalThis.MB = globalThis.MB || {};
(() => {
  const T = MB.telas;
  if (!T) return;
  const S = () => MB.app.S, esc = MB.esc;
  MB.ICONES.clubes = '<path d="M12 3 4 6v6c0 4.5 3.4 8.3 8 9 4.6-.7 8-4.5 8-9V6l-8-3Z"/><path d="M9 12h6M12 9v6"/>';

  const ABAS = [["A", "Série A"], ["B", "Série B"], ["C", "Série C"], ["D", "Série D"], ["UF", "Por estado"], ["EXT", "Exterior"], ["todos", "Todos"]];
  const DIV_NOME = { A: "Série A", B: "Série B", C: "Série C", D: "Série D", E: "Só estadual", EXT: "Exterior" };
  const ORDENS = [["tabela", "Tabela"], ["nivel", "Nível"], ["valor", "Valor do elenco"], ["rep", "Tamanho"], ["nome", "Nome"]];

  // resumo de um clube (memoizado por data: recalcula quando o dia muda)
  let cache = { data: null, m: {} };
  const resumo = (s, c) => {
    if (cache.data !== s.data) cache = { data: s.data, m: {} };
    if (cache.m[c.id]) return cache.m[c.id];
    const el = MB.elenco(s, c.id), por = el.slice().sort((a, b) => MB.ovr(b) - MB.ovr(a));
    const top = por.slice(0, 11);
    const pc = ["A", "B", "C"].includes(c.div) ? MB.posNaComp(s, c.id, c.div) : null;
    return cache.m[c.id] = { n: el.length, nivel: top.length ? Math.round(MB.avg(top.map(MB.ovr))) : 0,
      valor: el.reduce((a, j) => a + (j.valor || 0), 0), idade: el.length ? MB.avg(el.map(j => j.i)) : 0,
      destaque: por[0], pc, estrang: el.filter(j => j.nac && j.nac !== "Brasil").length };
  };

  T.clubes = (aba, ordem, filtro) => {
    const s = S();
    T._clubes = { aba: aba || (T._clubes && T._clubes.aba) || s.clubes[s.clubeId].div || "A", ordem: ordem || (T._clubes && T._clubes.ordem) || "tabela", filtro: filtro != null ? filtro : (T._clubes && T._clubes.filtro) || "", uf: T._clubes && T._clubes.uf || "" };
    const st = T._clubes;
    if (!ABAS.some(a => a[0] === st.aba)) st.aba = "A";
    // "Por estado": todos os clubes brasileiros de um estado (comeca pelo estado do seu clube)
    let L = Object.values(s.clubes).filter(c => st.aba === "todos" || (st.aba === "UF" ? c.pais === "Brasil" || !c.pais : c.div === st.aba));
    if (st.aba === "UF" && !st.uf) st.uf = s.clubes[s.clubeId].uf || "SP";
    // estado (estaduais) ou pais (exterior)
    const chaveLoc = c => c.div === "EXT" ? (c.pais || "Exterior") : (c.uf || c.pais || "");
    const locs = [...new Set(L.map(chaveLoc).filter(Boolean))].sort();
    if (st.uf && !locs.includes(st.uf)) st.uf = st.aba === "UF" ? locs[0] : "";
    if (st.uf) L = L.filter(c => chaveLoc(c) === st.uf);
    const f = st.filtro.trim().toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "");
    const norm = t => String(t || "").toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "");
    if (f) L = L.filter(c => norm(c.curto).includes(f) || norm(c.nome).includes(f));
    const R = new Map(L.map(c => [c.id, resumo(s, c)]));
    const ord = {
      tabela: (a, b) => (R.get(a.id).pc ? R.get(a.id).pc.pos : 99) - (R.get(b.id).pc ? R.get(b.id).pc.pos : 99) || b.rep - a.rep,
      nivel: (a, b) => R.get(b.id).nivel - R.get(a.id).nivel, valor: (a, b) => R.get(b.id).valor - R.get(a.id).valor,
      rep: (a, b) => b.rep - a.rep, nome: (a, b) => a.curto.localeCompare(b.curto) }[st.ordem] || ((a, b) => b.rep - a.rep);
    L.sort(ord);
    const temTabela = ["A", "B", "C"].includes(st.aba);
    const linha = c => {
      const r = R.get(c.id), d = r.destaque, meu = c.id === s.clubeId;
      return `<tr class="clicavel ${meu ? "meu" : ""}" onclick="MB.telas.abrirClube(${c.id})">
        ${temTabela ? `<td class="num">${r.pc ? r.pc.pos + "º" : "—"}</td>` : ""}
        <td><span class="cl-nome">${MB.ui.escudo(c, 26)}<span><b>${esc(c.curto)}</b><small class="suave">${esc(c.nome !== c.curto ? c.nome : "")}</small></span></span></td>
        <td class="peq">${esc(st.aba === "todos" || st.aba === "UF" ? DIV_NOME[c.div] || c.div : chaveLoc(c))}</td>
        <td>${MB.ui.estrelas(c.rep)}</td>
        <td class="num">${MB.ui.ovr(r.nivel)}</td>
        <td class="num peq">${MB.dinheiro(r.valor)}</td>
        <td class="num">${r.n}</td>
        <td class="peq">${d ? `<span class="pos ${d.p}">${d.p}</span> ${esc(MB.apelido(d.n))} <b>${MB.ovr(d)}</b>` : "—"}</td>
        <td class="peq suave">${esc(meu ? s.tecnico.nome : c.tecnico || "")}</td></tr>`;
    };
    MB.app.menuAtivo("clubes");
    MB.ui.tela(`<h1>Clubes</h1>
      <p class="suave" style="margin-top:-6px">Veja o elenco de qualquer clube: clique no clube e depois no jogador para abrir a ficha.</p>
      <div class="abas">${ABAS.map(([k, n]) => `<button class="${k === st.aba ? "ativo" : ""}" onclick="MB.telas._clubes.uf='';MB.telas.clubes('${k}')">${n}</button>`).join("")}</div>
      <div class="card">
        <div class="cl-filtros">
          <input id="cl-busca" type="search" placeholder="Buscar clube pelo nome" value="${esc(st.filtro)}">
          ${locs.length > 1 ? `<select id="cl-uf">${st.aba === "UF" ? "" : `<option value="">${st.aba === "EXT" ? "Todos os países" : "Todos os estados"}</option>`}${locs.map(u => `<option ${u === st.uf ? "selected" : ""}>${esc(u)}</option>`).join("")}</select>` : ""}
          <span class="suave peq">Ordenar:</span>
          <div class="seg">${ORDENS.filter(o => temTabela || o[0] !== "tabela").map(([k, n]) => `<button class="${k === st.ordem ? "ativo" : ""}" onclick="MB.telas.clubes(null,'${k}')">${n}</button>`).join("")}</div>
          <span class="suave peq" style="margin-left:auto">${L.length} ${L.length === 1 ? "clube" : "clubes"}</span>
        </div>
        ${L.length ? `<table class="cl-tab"><tr>${temTabela ? '<th class="num">Pos</th>' : ""}<th>Clube</th><th>${st.aba === "todos" || st.aba === "UF" ? "Divisão" : st.aba === "EXT" ? "País" : "Estado"}</th><th>Tamanho</th><th class="num" title="Média dos 11 melhores">Nível</th><th class="num">Valor do elenco</th><th class="num">Jog.</th><th>Destaque</th><th>Técnico</th></tr>
          ${L.map(linha).join("")}</table>` : '<p class="suave">Nenhum clube com esse nome.</p>'}
      </div>`);
    const b = document.getElementById("cl-busca");
    if (b) {
      let t = null;
      b.oninput = () => { clearTimeout(t); t = setTimeout(() => { const pos = b.selectionStart; T.clubes(null, null, b.value); const nb = document.getElementById("cl-busca"); nb.focus(); nb.setSelectionRange(pos, pos); }, 250); };
    }
    const u = document.getElementById("cl-uf");
    if (u) u.onchange = () => { st.uf = u.value; T.clubes(); };
  };

  // abre o elenco do clube com um botao de volta para a lista
  T.abrirClube = id => { T._voltarClubes = true; T.verClube(id); };
  const elencoOrig = T.elenco;
  T.elenco = function (clubeId, ordem) {
    const r = elencoOrig.apply(this, arguments);
    const s = S(), cid = clubeId || s.clubeId;
    if (cid !== s.clubeId) {
      const tela = document.getElementById("tela"), c = s.clubes[cid], rs = resumo(s, c);
      const pc = rs.pc;
      tela.insertAdjacentHTML("afterbegin", `<div class="cl-topo"><button class="btn sec mini" onclick="MB.telas.clubes()">← Clubes</button>
        <span class="suave peq">${esc(DIV_NOME[c.div] || c.div)}${c.uf ? " · " + esc(c.uf) : c.pais && c.pais !== "Brasil" ? " · " + esc(c.pais) : ""}${pc ? " · " + esc(pc.txt) : ""} · nível ${rs.nivel} · elenco de ${MB.dinheiro(rs.valor)} · idade média ${rs.idade.toFixed(1)}${rs.estrang ? ` · ${rs.estrang} estrangeiro${rs.estrang > 1 ? "s" : ""}` : ""}${c.estadio ? " · " + esc(c.estadio) : ""}</span></div>`);
    }
    return r;
  };
})();
