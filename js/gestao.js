"use strict";
// GESTAO (PROMPT_DEVS_concorrencia.md, 09/12/2026): itens da sessao de conteudo.
//  7) Galeria de trofeus e historico do tecnico (tela "Galeria", menu Competicoes)
// Dados novos no save (todos opcionais; save antigo ganha valores na primeira leitura):
//  S.tecnico.passagens = [{ clube, de, ate, base: {j,v,e,d}, fim: {j,v,e,d} }]   clubes da carreira
//  S.tecnico.titClube  = { "Copa do Brasil 2026": clubeId }                      clube de cada titulo
//  S.tecnico.vices     = [{ comp, ano, clube }]   S.tecnico.acessos = [{ ano, clube, div }]   S.tecnico.verao = [{ ano, clube }]
//  S.historico[i].clube                                                          clube de cada temporada
// Carregado depois do fase1.js: so embrulha funcoes existentes.
(() => {
  const esc = s => MB.esc(String(s == null ? "" : s));
  const nomeComp = k => MB.COMP_NOMES[k] || k;
  const C = (S, id) => S.clubes[id];
  const placar = t => ({ j: t.jogos || 0, v: t.v || 0, e: t.e || 0, d: t.d || 0 });

  // ---------- dados da carreira ----------
  const prep = S => {
    const t = S.tecnico;
    t.titulos = t.titulos || [];
    t.titClube = t.titClube || {};
    t.vices = t.vices || [];
    t.acessos = t.acessos || [];
    t.verao = t.verao || [];   // Torneio de Verao da pre-temporada (pretemporada.js, data-f9): taca menor, fora de t.titulos
    try { const c = S.clubes[S.clubeId], pt = c && c.preTemp; if (pt && pt.torneio && pt.torneio.campeao === S.clubeId && !t.verao.some(v => v.ano === pt.ano)) t.verao.push({ ano: pt.ano, clube: S.clubeId }); } catch (e) { }
    if (!t.passagens || !t.passagens.length) {
      const ano0 = S.historico && S.historico.length ? S.historico[0].ano : S.ano;
      t.passagens = [{ clube: S.clubeId, de: `${ano0}-01-01`, ate: null, base: { j: 0, v: 0, e: 0, d: 0 } }];
    }
    const at = t.passagens[t.passagens.length - 1];
    if (at.clube !== S.clubeId && !at.ate) at.ate = S.data;   // trocou de clube por um caminho sem gancho
    if (at.ate) t.passagens.push({ clube: S.clubeId, de: S.data, ate: null, base: placar(t) });
    // titulos ainda sem clube: sao do clube atual (os anteriores a este modulo, quando so houve um clube, idem)
    for (const r of t.titulos) if (t.titClube[r] == null) t.titClube[r] = S.clubeId;
    // vices ja anunciados pelo conquistas.js (S.conq["vice-K-ANO"])
    for (const k of Object.keys(S.conq || {})) {
      const m = /^vice-([A-Z]+)-(\d{4})$/.exec(k);
      if (m && !t.vices.some(v => v.comp === m[1] && v.ano === +m[2])) t.vices.push({ comp: m[1], ano: +m[2], clube: S.clubeId });
    }
    return t;
  };
  MB.carreiraTecnico = S => {
    const t = prep(S);
    const passagens = t.passagens.map(p => {
      const fim = p.ate ? (p.fim || p.base) : placar(t);
      const n = { j: fim.j - p.base.j, v: fim.v - p.base.v, e: fim.e - p.base.e, d: fim.d - p.base.d };
      const tit = t.titulos.filter(r => t.titClube[r] === p.clube && (() => { const a = +r.slice(-4); return a >= +p.de.slice(0, 4) && (!p.ate || a <= +p.ate.slice(0, 4)); })());
      return Object.assign({}, p, { n, aprov: n.j ? Math.round(100 * (3 * n.v + n.e) / (3 * n.j)) : null, tit });
    });
    return { t, passagens };
  };
  // "Copa do Brasil 2026" -> { k: "CDB", ano: 2026 }
  const lerTitulo = r => {
    const ano = +r.slice(-4), nome = r.slice(0, -5);
    const k = Object.keys(MB.COMP_NOMES).find(id => MB.COMP_NOMES[id] === nome);
    return { k: k || nome, ano, nome };
  };

  // ---------- ganchos ----------
  if (MB.app && MB.app.novoClube) {
    const novoOrig = MB.app.novoClube;
    MB.app.novoClube = clubeId => {
      const S = MB.app.S;
      try {
        const t = prep(S), at = t.passagens[t.passagens.length - 1];
        if (!at.ate) { at.ate = S.data; at.fim = placar(t); }
        t.passagens.push({ clube: clubeId, de: S.data, ate: null, base: placar(t) });
      } catch (e) { console.error("gestao passagem", e); }
      return novoOrig(clubeId);
    };
  }
  const depoisOrig = MB.depoisDoMeuJogo;
  MB.depoisDoMeuJogo = (S, g, P) => { const r = depoisOrig(S, g, P); try { prep(S); } catch (e) { console.error("gestao", e); } return r; };
  const novaOrig = MB.novaTemporada;
  MB.novaTemporada = S => {
    const clube = S.clubeId, div = S.clubes[clube].div, nHist = (S.historico || []).length;
    try { prep(S); } catch (e) { /* */ }
    const r = novaOrig(S);
    try {
      const t = prep(S);
      const h = S.historico[nHist];
      if (h && h.clube == null) h.clube = clube;
      const ordem = { A: 0, B: 1, C: 2, D: 3 }, depois = S.clubes[clube].div;
      if (S.clubeId === clube && ordem[depois] != null && ordem[div] != null && ordem[depois] < ordem[div]) t.acessos.push({ ano: S.ano - 1, clube, div: depois });
    } catch (e) { console.error("gestao virada", e); }
    return r;
  };

  // ---------- desenho das tacas (SVG proprio, sem marca de competicao) ----------
  // categoria define forma e metal: continental (ouro, alcas grandes), nacional (ouro, taca alta),
  // copa nacional (ouro, bojo largo), regional/estadual (prata), divisao de acesso (bronze)
  const CAT = k => ["LIB", "SULA", "COPA", "Copa do Mundo"].includes(k) ? "cont" : k === "A" ? "liga" : k === "CDB" ? "copa" : ["B", "C"].includes(k) ? "acesso" : "est";
  const METAL = { cont: ["#ffe08a", "#d9a520", "#8a6410"], liga: ["#ffe08a", "#d9a520", "#8a6410"], copa: ["#ffe9a8", "#e0b43a", "#93701a"], acesso: ["#f3c9a0", "#c8844a", "#7a4a22"], est: ["#f2f5f9", "#b9c3d0", "#6d7a8c"] };
  const taca = (k, tam = 64, apagada = false) => {
    const cat = CAT(k), [cl, cm, ce] = apagada ? ["#3a4658", "#2c3646", "#1d2532"] : METAL[cat], id = `tg${k}${tam}${apagada ? "x" : ""}`;
    const alca = cat === "cont" ? '<path d="M18 16c-12 0-12 18 3 20M46 16c12 0 12 18-3 20" stroke="url(#ID)" stroke-width="4" fill="none"/>'
      : cat === "est" || cat === "acesso" ? '<path d="M20 16c-8 0-8 12 2 13M44 16c8 0 8 12-2 13" stroke="url(#ID)" stroke-width="3" fill="none"/>' : "";
    const bojo = cat === "liga" ? '<path d="M22 8h20v14c0 9-4 15-10 15s-10-6-10-15z" fill="url(#ID)"/>'
      : cat === "copa" ? '<path d="M16 10h32c0 16-6 26-16 26S16 26 16 10z" fill="url(#ID)"/>'
      : '<path d="M19 10h26c0 14-5 23-13 23s-13-9-13-23z" fill="url(#ID)"/>';
    return `<svg class="gl-taca" viewBox="0 0 64 72" width="${tam}" height="${tam * 72 / 64}" aria-hidden="true"><defs><linearGradient id="${id}" x1="0" x2="1"><stop offset="0" stop-color="${ce}"/><stop offset=".45" stop-color="${cl}"/><stop offset="1" stop-color="${cm}"/></linearGradient></defs>
      ${(alca + bojo).replace(/ID/g, id)}<rect x="29" y="${cat === "liga" ? 37 : 35}" width="6" height="${cat === "liga" ? 14 : 16}" fill="url(#${id})"/><path d="M20 51h24l3 9H17z" fill="url(#${id})"/><rect x="14" y="60" width="36" height="7" rx="1.5" fill="${apagada ? "#1d2532" : "#3a2a12"}"/>
      ${apagada ? "" : `<path d="M26 13c0 8 1 13 4 17" stroke="#fff" stroke-opacity=".45" stroke-width="2" fill="none" stroke-linecap="round"/>`}</svg>`;
  };
  MB.tacaSVG = taca;

  // ---------- tela ----------
  const PRINCIPAIS = ["LIB", "A", "CDB", "SULA"];
  function telaGaleria() {
    const S = MB.app.S, { t, passagens } = MB.carreiraTecnico(S), c = C(S, S.clubeId);
    const niv = MB.nivelTecnico ? MB.nivelTecnico(S) : null;
    const rank = MB.rankingTecnicos ? MB.rankingTecnicos(S).find(x => x.nome === t.nome) : null;
    // estante: uma taca por competicao, com os anos
    const porComp = {};
    for (const r of [...new Set(t.titulos)]) { const x = lerTitulo(r); (porComp[x.k] = porComp[x.k] || { k: x.k, nome: x.nome, anos: [] }).anos.push({ ano: x.ano, clube: t.titClube[r] }); }
    const ordemCat = { cont: 0, liga: 1, copa: 2, acesso: 3, est: 4 };
    const estante = Object.values(porComp).sort((a, b) => ordemCat[CAT(a.k)] - ordemCat[CAT(b.k)] || b.anos.length - a.anos.length);
    const faltam = PRINCIPAIS.filter(k => !porComp[k]);
    const aprovTot = t.jogos ? Math.round(100 * (3 * t.v + t.e) / (3 * t.jogos)) : 0;
    const anosTxt = a => a.sort((x, y) => x.ano - y.ano).map(x => `<span title="${esc(C(S, x.clube) ? C(S, x.clube).curto : "")}">${MB.ui.escudo(C(S, x.clube) || c, 14)} ${x.ano}</span>`).join("");
    const nTit = Object.values(porComp).reduce((s, x) => s + x.anos.length, 0);
    const temporadas = (S.historico || []).slice().reverse();
    const titDoAno = (ano, clube) => t.titulos.filter(r => +r.slice(-4) === ano && (clube == null || t.titClube[r] === clube)).map(r => lerTitulo(r));

    MB.ui.tela(`<h1>Galeria de troféus</h1>
      <div class="card gl-cab">
        <div class="gl-rosto">${MB.avatarTecnico ? MB.avatarTecnico(S, c, 76) : ""}</div>
        <div class="gl-quem"><h2>${esc(t.nome)}</h2><div class="suave">${MB.ui.escudo(c, 18)} Técnico do ${esc(c.curto)}${niv ? ` · <b class="gl-nivel">${esc(niv.nome)}</b>` : ""}</div></div>
        <div class="gl-nums">
          <div><b>${nTit}</b><span>${nTit === 1 ? "título" : "títulos"}</span></div>
          <div><b>${t.vices.length}</b><span>${t.vices.length === 1 ? "vice" : "vices"}</span></div>
          <div><b>${t.acessos.length}</b><span>${t.acessos.length === 1 ? "acesso" : "acessos"}</span></div>
          <div><b>${t.jogos || 0}</b><span>jogos</span></div>
          <div><b>${aprovTot}%</b><span>aproveitamento</span></div>
          <div><b>${rank ? rank.pos + "º" : "—"}</b><span>ranking</span></div>
        </div>
      </div>
      <div class="card gl-estante-card"><h3>Estante</h3>
        <div class="gl-estante">
          ${estante.map(x => `<div class="gl-trofeu ${CAT(x.k)}">${taca(x.k, CAT(x.k) === "est" ? 70 : 88)}${x.anos.length > 1 ? `<i class="gl-vezes">${x.anos.length}×</i>` : ""}<b>${esc(MB.COMP_CURTO[x.k] || x.nome)}</b><div class="gl-anos">${anosTxt(x.anos)}</div></div>`).join("")}
          ${faltam.map(k => `<div class="gl-trofeu vazio">${taca(k, 76, true)}<b>${esc(MB.COMP_CURTO[k] || nomeComp(k))}</b><div class="gl-anos suave">a conquistar</div></div>`).join("")}
        </div>
        <div class="gl-prateleira"></div>
        ${t.vices.length || t.acessos.length || t.verao.length ? `<div class="gl-medalhas">${t.verao.map(v => `<span class="gl-med verao" title="Taça menor, da pré-temporada">☀ Torneio de Verão ${v.ano} ${MB.ui.escudo(C(S, v.clube) || c, 14)}</span>`).join("")}${t.acessos.map(a => `<span class="gl-med acesso" title="Acesso">⬆ Acesso à Série ${a.div} ${a.ano} ${MB.ui.escudo(C(S, a.clube) || c, 14)}</span>`).join("")}${t.vices.slice().sort((a, b) => b.ano - a.ano).map(v => `<span class="gl-med vice">🥈 Vice ${esc(MB.COMP_CURTO[v.comp] || nomeComp(v.comp))} ${v.ano} ${MB.ui.escudo(C(S, v.clube) || c, 14)}</span>`).join("")}</div>` : ""}
      </div>
      <div class="gl-grade">
        <div class="card"><h3>Clubes da carreira</h3>
          <table class="gl-tab"><tr><th>Clube</th><th>Período</th><th class="num">J</th><th class="num">V</th><th class="num">E</th><th class="num">D</th><th class="num">Aprov.</th><th>Títulos</th></tr>
          ${passagens.slice().reverse().map(p => `<tr class="${p.ate ? "" : "meu"}"><td>${MB.ui.escudo(C(S, p.clube), 18)} ${esc(C(S, p.clube).curto)}</td><td>${p.de.slice(0, 4)}${p.ate ? (p.ate.slice(0, 4) !== p.de.slice(0, 4) ? "–" + p.ate.slice(0, 4) : "") : "–hoje"}</td>
            <td class="num">${p.n.j}</td><td class="num">${p.n.v}</td><td class="num">${p.n.e}</td><td class="num">${p.n.d}</td><td class="num">${p.aprov == null ? "—" : p.aprov + "%"}</td><td>${p.tit.length ? p.tit.map(r => `🏆 ${esc(MB.COMP_CURTO[lerTitulo(r).k] || lerTitulo(r).nome)} ${r.slice(-4)}`).join("<br>") : '<span class="suave">—</span>'}</td></tr>`).join("")}
          </table></div>
        <div class="card"><h3>Temporadas</h3>
          ${temporadas.length ? `<table class="gl-tab"><tr><th>Ano</th><th>Clube</th><th>Campeonato</th><th class="num">Posição</th><th>Conquistas</th></tr>
          ${temporadas.map(h => { const cl = C(S, h.clube != null ? h.clube : S.clubeId), tt = titDoAno(h.ano, h.clube); const ac = t.acessos.find(a => a.ano === h.ano);
            return `<tr><td>${h.ano}</td><td>${h.clube != null ? `${MB.ui.escudo(cl, 16)} ${esc(cl.curto)}` : '<span class="suave">—</span>'}</td><td>Série ${esc(h.div)}</td><td class="num"><b>${h.minhaPos ? h.minhaPos + "º" : "—"}</b></td>
              <td>${tt.map(x => `🏆 ${esc(MB.COMP_CURTO[x.k] || x.nome)}`).concat(ac ? [`⬆ Acesso`] : []).join(" · ") || '<span class="suave">—</span>'}</td></tr>`; }).join("")}</table>`
          : `<p class="suave">A primeira temporada ainda está em andamento (${S.ano}). Ao fim dela, a campanha aparece aqui.</p>`}
          <p class="peq suave" style="margin-top:10px">O ranking completo de treinadores está em <a href="#" onclick="MB.app.irPara('treinadores');return false">Treinadores</a>.</p></div>
      </div>`);
  }
  MB.telaGaleria = telaGaleria;

  if (MB.app) {
    const irOrig = MB.app.irPara;
    MB.app.irPara = k => {
      if (k === "galeria") { if (MB.partida.emAndamento()) return MB.ui.aviso("A partida está em andamento."); irOrig("galeria"); telaGaleria(); return; }
      irOrig(k);
    };
    const menuOrig = MB.app.atualizarMenu;
    MB.app.atualizarMenu = () => {
      menuOrig();
      const ref = document.querySelector('#menu button[data-k="treinadores"]') || document.querySelector('#menu button[data-k="tabelas"]');
      if (!ref || document.querySelector('#menu button[data-k="galeria"]')) return;
      const b = document.createElement("button");
      b.dataset.k = "galeria"; b.className = MB.app.atual === "galeria" ? "ativo" : "";
      b.innerHTML = `<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M3 20h18M5 20v-5h4v5M10 20V9h4v11M15 20v-8h4v8"/><path d="M12 3l1 2 2 .3-1.5 1.4.4 2.1L12 7.8l-1.9 1 .4-2.1L9 5.3l2-.3z"/></svg><span>Galeria</span>`;
      b.onclick = () => MB.app.irPara("galeria");
      ref.after(b);
    };
  }
})();

// =====================================================================
//  4) EDITOR DE TIMES E NOMES (pacote de edicoes, exportavel e importavel)
// =====================================================================
// Pacote: { tipo: "manager-brasil-edicoes", versao: 1, nome, clubes: { id: {nome, curto, estadio, cap, kit: [padrao, cor1, cor2, cor3?]} },
//           jogadores: { id: {n, ap} } }
// - antes da carreira: o pacote ativo fica no navegador (localStorage "mb-edicoes") e entra em todo mundo novo criado
// - dentro do save: so o proprio clube; o pacote do save fica em S.edicoes e os valores originais em S.edicoesOrig (desfazer)
// - atributos NAO sao editaveis (sem trapaca); apelido vale em todas as telas, narracao e imprensa via MB.apelido
(() => {
  const esc = s => MB.esc(String(s == null ? "" : s));
  const TIPO = "manager-brasil-edicoes";
  const PADROES = [["liso", "Lisa"], ["listras", "Listras"], ["aros", "Aros (listras horizontais)"], ["faixa", "Faixa diagonal"], ["faixaH", "Faixa no peito"]];
  const CAMPOS_C = ["nome", "curto", "estadio", "cap", "kit"];
  const LS = () => { try { return globalThis.localStorage || null; } catch (e) { return null; } };
  const vazio = () => ({ tipo: TIPO, versao: 1, nome: "Meu pacote", clubes: {}, jogadores: {} });

  // ---------- validacao ----------
  const limpaTxt = (v, min, max) => { const s = String(v == null ? "" : v).replace(/<[^>]*>/g, "").replace(/[<>"`]/g, "").replace(/\s+/g, " ").trim(); return s.length >= min && s.length <= max ? s : null; };
  const cor = v => /^#[0-9a-f]{6}$/i.test(String(v || "")) ? String(v).toLowerCase() : null;
  const validarClube = e => {
    const o = {};
    if (e.nome != null) { const v = limpaTxt(e.nome, 2, 60); if (v) o.nome = v; }
    if (e.curto != null) { const v = limpaTxt(e.curto, 2, 24); if (v) o.curto = v; }
    if (e.estadio != null) { const v = limpaTxt(e.estadio, 2, 60); if (v) o.estadio = v; }
    if (e.cap != null) { const n = Math.round(+e.cap); if (n >= 1000 && n <= 200000) o.cap = n; }
    if (Array.isArray(e.kit) && PADROES.some(p => p[0] === e.kit[0])) { const cs = e.kit.slice(1, 4).map(cor).filter(Boolean); if (cs.length >= 2) o.kit = [e.kit[0]].concat(cs); }
    return o;
  };
  const validarJog = e => { const o = {}; if (e.n != null) { const v = limpaTxt(e.n, 2, 50); if (v) o.n = v; } if (e.ap != null) { const v = limpaTxt(e.ap, 2, 30); if (v) o.ap = v; } return o; };
  MB.validarPacote = p => {
    if (!p || p.tipo !== TIPO || typeof p.clubes !== "object" || typeof p.jogadores !== "object") return null;
    const r = vazio(); r.nome = limpaTxt(p.nome, 1, 60) || "Pacote importado";
    for (const [id, e] of Object.entries(p.clubes || {})) { const o = validarClube(e || {}); if (Object.keys(o).length && /^\d+$/.test(id)) r.clubes[id] = o; }
    for (const [id, e] of Object.entries(p.jogadores || {})) { const o = validarJog(e || {}); if (Object.keys(o).length && /^\d+$/.test(id)) r.jogadores[id] = o; }
    return r;
  };

  // ---------- aplicar e desfazer ----------
  // alvo: { clube: id => objeto, jogador: id => objeto }; orig (opcional) guarda os valores de antes
  const aplicarEm = (alvo, p, orig) => {
    let n = 0;
    for (const [id, e] of Object.entries(p.clubes)) {
      const c = alvo.clube(+id); if (!c) continue;
      for (const k of CAMPOS_C) if (e[k] != null) {
        if (orig) { const o = orig.clubes[id] = orig.clubes[id] || {}; if (!(k in o)) { o[k] = k === "kit" ? (c.kitEd || null) : c[k]; if (k === "kit") { o.cor1 = c.cor1; o.cor2 = c.cor2; } } }
        if (k === "kit") { c.kitEd = e.kit.slice(); c.cor1 = e.kit[1]; c.cor2 = e.kit[2]; } else c[k] = e[k];
        n++;
      }
    }
    for (const [id, e] of Object.entries(p.jogadores)) {
      const j = alvo.jogador(+id); if (!j) continue;
      for (const k of ["n", "ap"]) if (e[k] != null) {
        if (orig) { orig.jogadores[id] = orig.jogadores[id] || {}; if (!(k in orig.jogadores[id])) orig.jogadores[id][k] = j[k] == null ? null : j[k]; }
        j[k] = e[k]; n++;
      }
    }
    return n;
  };
  const alvoS = S => ({ clube: id => S.clubes[id], jogador: id => S.jogadores[id] });
  MB.aplicarPacoteNoSave = (S, p) => {
    S.edicoesOrig = S.edicoesOrig || { clubes: {}, jogadores: {} };
    const n = aplicarEm(alvoS(S), p, S.edicoesOrig);
    S.edicoes = S.edicoes || vazio();
    for (const [id, e] of Object.entries(p.clubes)) S.edicoes.clubes[id] = Object.assign(S.edicoes.clubes[id] || {}, e);
    for (const [id, e] of Object.entries(p.jogadores)) S.edicoes.jogadores[id] = Object.assign(S.edicoes.jogadores[id] || {}, e);
    apCache = null;
    return n;
  };
  MB.desfazerEdicoes = (S, clubeId) => {
    const o = S.edicoesOrig; if (!o) return 0;
    let n = 0;
    for (const [id, e] of Object.entries(o.clubes)) {
      if (clubeId != null && +id !== clubeId) continue;
      const c = S.clubes[id]; if (!c) continue;
      for (const [k, v] of Object.entries(e)) { if (k === "kit") { if (v) c.kitEd = v; else delete c.kitEd; } else c[k] = v; n++; }
      delete o.clubes[id]; if (S.edicoes) delete S.edicoes.clubes[id];
    }
    for (const [id, e] of Object.entries(o.jogadores)) {
      const j = S.jogadores[id]; if (!j) continue;
      if (clubeId != null && j.c !== clubeId) continue;
      for (const [k, v] of Object.entries(e)) { if (v == null) delete j[k]; else j[k] = v; n++; }
      delete o.jogadores[id]; if (S.edicoes) delete S.edicoes.jogadores[id];
    }
    apCache = null;
    return n;
  };

  // pacote ativo do navegador (antes da carreira)
  MB.pacoteAtivo = () => { const ls = LS(); if (!ls) return null; try { return MB.validarPacote(JSON.parse(ls.getItem("mb-edicoes") || "null")); } catch (e) { return null; } };
  const guardarAtivo = p => { const ls = LS(); if (!ls) return; if (p && (Object.keys(p.clubes).length || Object.keys(p.jogadores).length)) ls.setItem("mb-edicoes", JSON.stringify(p)); else ls.removeItem("mb-edicoes"); };

  // mundo novo ja nasce com o pacote ativo
  const criarOrig = MB.criarMundo;
  MB.criarMundo = (...a) => {
    const S = criarOrig(...a);
    try {
      const p = MB.pacoteAtivo();
      if (p) {
        MB.aplicarPacoteNoSave(S, p);
      }
    } catch (e) { console.error("pacote de edicoes", e); }
    return S;
  };

  // apelido editado vale em tudo que usa MB.apelido(nome)
  let apCache = null, apDe = null;
  const apelidoOrig = MB.apelido;
  MB.apelido = nome => {
    const S = MB.app && MB.app.S;
    if (S && S.edicoes && Object.keys(S.edicoes.jogadores).length) {
      if (apDe !== S || !apCache) { apCache = new Map(); apDe = S; for (const id of Object.keys(S.edicoes.jogadores)) { const j = S.jogadores[id]; if (j && j.ap) apCache.set(j.n, j.ap); } }
      const a = apCache.get(nome); if (a) return a;
    }
    return apelidoOrig(nome);
  };
  // camisa editada
  if (MB.kitDe) {
    const kitOrig = MB.kitDe;
    MB.kitDe = c => c && c.kitEd ? { tipo: c.kitEd[0], k1: c.kitEd[1], k2: c.kitEd[2], k3: c.kitEd[3] || null, cores: c.kitEd.slice(1).filter(Boolean) } : kitOrig(c);
  }

  // ---------- exportar / importar ----------
  const baixar = (nome, obj) => {
    const b = new Blob([JSON.stringify(obj, null, 1)], { type: "application/json" });
    const a = document.createElement("a"); a.href = URL.createObjectURL(b); a.download = nome; document.body.appendChild(a); a.click();
    setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 500);
  };
  const lerArquivo = () => new Promise(res => {
    const inp = document.createElement("input"); inp.type = "file"; inp.accept = ".json,application/json";
    inp.onchange = () => { const f = inp.files[0]; if (!f) return res(null); if (f.size > 2e6) { MB.ui.aviso("Arquivo grande demais para um pacote de edições."); return res(null); }
      const r = new FileReader(); r.onload = () => { try { res(JSON.parse(r.result)); } catch (e) { res(undefined); } }; r.readAsText(f); };
    inp.click();
  });
  const nomeArq = p => `edicoes_${(p.nome || "pacote").normalize("NFD").replace(/[̀-ͯ]/g, "").replace(/[^A-Za-z0-9]+/g, "_").slice(0, 30)}.json`;

  // ---------- tela ----------
  // modo "pre": antes da carreira, qualquer clube, edita o pacote ativo (catalogo = MB.app.db)
  // modo "save": dentro da carreira, so o proprio clube, edita o save
  const E = { modo: "pre", clube: null, div: "A", busca: "" };
  const fonte = () => {
    if (E.modo === "save") { const S = MB.app.S; return { clubes: [S.clubes[S.clubeId]], jogadores: cid => MB.elenco(S, cid) }; }
    const db = MB.app.db;
    return { clubes: db.clubes, jogadores: cid => db.jogadores.filter(j => j.c === cid) };
  };
  const pacoteAtual = () => E.modo === "save" ? (MB.app.S.edicoes || vazio()) : (MB.pacoteAtivo() || vazio());
  const valorC = (c, k, p) => { const e = p.clubes[c.id] || {}; return e[k] != null ? e[k] : k === "kit" ? (MB.kitDe ? (() => { const kk = MB.kitDe(c); return [kk.tipo, kk.k1, kk.k2, kk.k3].filter(Boolean); })() : ["liso", c.cor1, c.cor2]) : c[k]; };
  const valorJ = (j, k, p) => { const e = p.jogadores[j.id] || {}; return e[k] != null ? e[k] : k === "ap" ? (j.ap || apelidoOrig(j.n)) : j[k]; };

  MB.telas = MB.telas || {};
  MB.telas.editor = (modo, clubeId) => {
    if (modo) E.modo = modo;
    if (E.modo === "save") E.clube = MB.app.S.clubeId; else if (clubeId != null) E.clube = clubeId;
    const F = fonte(), p = pacoteAtual();
    if (E.clube == null || !F.clubes.find(c => c.id === E.clube)) E.clube = (F.clubes.find(c => c.div === E.div) || F.clubes[0]).id;
    const c = F.clubes.find(x => x.id === E.clube);
    const kit = valorC(c, "kit", p), editado = id => !!p.clubes[id] || F.jogadores(id).some(j => p.jogadores[j.id]);
    const lista = E.modo === "save" ? "" : (() => {
      const divs = [["A", "Série A"], ["B", "Série B"], ["C", "Série C"], ["D", "Série D"], ["EXT", "Exterior"]];
      const filtro = x => E.busca ? (x.nome + " " + x.curto).toLowerCase().includes(E.busca.toLowerCase()) : (E.div === "EXT" ? x.pais !== "Brasil" : x.div === E.div && x.pais === "Brasil");
      return `<div class="card ed-lista"><input id="ed-busca" class="ed-busca" placeholder="Buscar clube" value="${esc(E.busca)}">
        <div class="ed-abas">${divs.map(([k, n]) => `<button class="${E.div === k && !E.busca ? "ativo" : ""}" data-div="${k}">${n}</button>`).join("")}</div>
        <div class="ed-clubes">${F.clubes.filter(filtro).sort((a, b) => a.curto.localeCompare(b.curto)).map(x => `<button class="${x.id === c.id ? "ativo" : ""}" data-c="${x.id}">${MB.ui.escudo(x, 20)}<span>${esc(x.curto)}</span>${editado(x.id) ? '<i class="ed-marca" title="Editado">●</i>' : ""}</button>`).join("")}</div></div>`;
    })();
    const jogs = F.jogadores(c.id).slice().sort((a, b) => (MB.POS_ORD ? 0 : 0) || a.n.localeCompare(b.n));
    const nEd = Object.keys(p.clubes).length + Object.keys(p.jogadores).length;
    MB.ui.tela(`<h1>Editor de times ${E.modo === "save" ? `<small class="suave">· o seu clube</small>` : ""}</h1>
      <p class="suave">${E.modo === "save" ? "Mude o nome, as cores, o estádio e os nomes do seu elenco nesta carreira. Os atributos não mudam."
        : `As edições ficam num <b>pacote</b> guardado neste navegador e valem para toda <b>carreira nova</b>. Carreiras já começadas não mudam. Os atributos não são editáveis. Exporte o pacote para trocar com amigos.`}</p>
      <div class="ed-barra"><span class="ed-pac">${MB.ic ? MB.ic("caixa", 16) : ""} <input id="ed-nomepac" value="${esc(p.nome)}" ${E.modo === "save" ? "disabled" : ""} title="Nome do pacote"> <small class="suave">${MB.pl ? MB.pl(nEd, "edição", "edições") : nEd + " edições"}</small></span>
        ${E.modo === "pre" ? `<button class="btn sec" id="ed-imp">Importar pacote</button>` : `<button class="btn sec" id="ed-imp">Importar pacote no meu clube</button>`}
        <button class="btn sec" id="ed-exp" ${nEd ? "" : "disabled"}>Exportar pacote</button>
        <button class="btn sec" id="ed-limpa" ${nEd ? "" : "disabled"}>${E.modo === "pre" ? "Apagar o pacote" : "Desfazer tudo do meu clube"}</button>
        <button class="btn" id="ed-volta">${E.modo === "pre" ? "Voltar ao início" : "Voltar ao clube"}</button></div>
      <div class="ed-grade ${E.modo === "save" ? "so-um" : ""}">${lista}
        <div class="card ed-form">
          <div class="ed-cab"><div class="ed-prev">${MB.ui.escudo(Object.assign({}, c, { kitEd: kit, cor1: kit[1], cor2: kit[2] }), 56)}<i class="ed-camisa" style="background:${MB.faixaClube ? MB.faixaClube({ kitEd: kit, id: -1 }) : kit[1]}"></i></div>
            <div><h2>${esc(valorC(c, "nome", p))}</h2><span class="suave">${esc(c.pais || "")}${c.div && c.pais === "Brasil" ? " · Série " + esc(c.div) : ""}</span></div>
            ${p.clubes[c.id] || jogs.some(j => p.jogadores[j.id]) ? `<button class="btn sec peq" id="ed-desfaz-c">Desfazer este clube</button>` : ""}</div>
          <div class="ed-campos">
            <label>Nome completo<input data-k="nome" value="${esc(valorC(c, "nome", p))}" maxlength="60"></label>
            <label>Nome curto<input data-k="curto" value="${esc(valorC(c, "curto", p))}" maxlength="24"></label>
            <label>Estádio<input data-k="estadio" value="${esc(valorC(c, "estadio", p) || "")}" maxlength="60"></label>
            <label>Capacidade<input data-k="cap" type="number" min="1000" max="200000" step="500" value="${valorC(c, "cap", p) || ""}"></label>
            <label>Camisa<select data-k="kit0">${PADROES.map(([k, n]) => `<option value="${k}" ${kit[0] === k ? "selected" : ""}>${n}</option>`).join("")}</select></label>
            <label class="ed-cores">Cores<span><input type="color" data-k="kit1" value="${kit[1] || "#ffffff"}"><input type="color" data-k="kit2" value="${kit[2] || "#111111"}"><input type="color" data-k="kit3" value="${kit[3] || kit[2] || "#111111"}" title="Terceira cor (opcional)"><label class="ed-3"><input type="checkbox" data-k="tem3" ${kit[3] ? "checked" : ""}> 3ª cor</label></span></label>
          </div>
          <div class="ed-acoes"><button class="btn" id="ed-salva-c">Salvar o clube</button><span class="suave peq" id="ed-msg"></span></div>
          <h3 style="margin-top:16px">Elenco <small class="suave">· ${jogs.length} jogadores · nome e apelido (o apelido aparece na narração e nas notícias)</small></h3>
          <div class="ed-jogs"><div class="ed-jl cab"><span>Pos.</span><span>Nome</span><span>Apelido</span></div>
            ${jogs.map(j => `<div class="ed-jl ${p.jogadores[j.id] ? "editado" : ""}" data-j="${j.id}"><span class="suave">${esc(j.p)}</span><input data-k="n" value="${esc(valorJ(j, "n", p))}" maxlength="50"><input data-k="ap" value="${esc(valorJ(j, "ap", p))}" maxlength="30"></div>`).join("")}</div>
          <div class="ed-acoes"><button class="btn" id="ed-salva-j">Salvar os nomes</button></div>
        </div></div>`);

    const $ = id => document.getElementById(id);
    const msg = t => { const m = $("ed-msg"); if (m) m.textContent = t; MB.ui.aviso(t); };
    const salvarPacote = np => {
      if (E.modo === "pre") { guardarAtivo(np); return; }
      const S = MB.app.S; MB.aplicarPacoteNoSave(S, np); MB.app.salvarAuto && MB.app.salvarAuto(); MB.app.atualizarTopo && MB.app.atualizarTopo();
    };
    const lerClube = () => {
      const g = k => document.querySelector(`.ed-campos [data-k="${k}"]`);
      const kitN = [g("kit0").value, g("kit1").value, g("kit2").value].concat(g("tem3").checked ? [g("kit3").value] : []);
      const bruto = { nome: g("nome").value, curto: g("curto").value, estadio: g("estadio").value, cap: g("cap").value, kit: kitN };
      const v = validarClube(bruto), erros = [];
      if (!v.nome) erros.push("nome (2 a 60 letras)"); if (!v.curto) erros.push("nome curto (2 a 24)"); if (bruto.estadio.trim() && !v.estadio) erros.push("estádio");
      if (bruto.cap && !v.cap) erros.push("capacidade (1.000 a 200.000)");
      // grava so o que mudou em relacao ao original
      const o = {}; for (const k of ["nome", "curto", "estadio", "cap"]) if (v[k] != null && v[k] !== c[k]) o[k] = v[k];
      const kitBase = (() => { const kk = MB.kitDe ? MB.kitDe(Object.assign({}, c, { kitEd: null })) : null; return kk ? [kk.tipo, kk.k1, kk.k2, kk.k3].filter(Boolean) : null; })();
      if (v.kit && JSON.stringify(v.kit) !== JSON.stringify(kitBase)) o.kit = v.kit;
      return { o, erros };
    };
    document.querySelectorAll(".ed-abas button").forEach(b => b.onclick = () => { E.div = b.dataset.div; E.busca = ""; E.clube = null; MB.telas.editor(); });
    document.querySelectorAll(".ed-clubes button").forEach(b => b.onclick = () => MB.telas.editor(null, +b.dataset.c));
    const bus = $("ed-busca"); if (bus) { bus.oninput = () => { clearTimeout(E._t); E._t = setTimeout(() => { E.busca = bus.value; MB.telas.editor(); const nb = $("ed-busca"); if (nb) { nb.focus(); nb.setSelectionRange(nb.value.length, nb.value.length); } }, 300); }; }
    const np = $("ed-nomepac"); if (np && E.modo === "pre") np.onchange = () => { const q = pacoteAtual(); q.nome = limpaTxt(np.value, 1, 60) || "Meu pacote"; guardarAtivo(q); };
    $("ed-salva-c").onclick = () => {
      const { o, erros } = lerClube();
      if (erros.length) return msg("Confira: " + erros.join(", ") + ".");
      if (E.modo === "save") { const q = vazio(); q.clubes[c.id] = o; if (!Object.keys(o).length) return msg("Nada mudou."); salvarPacote(q); }
      else { const q = pacoteAtual(); if (Object.keys(o).length) q.clubes[c.id] = o; else delete q.clubes[c.id]; salvarPacote(q); }
      MB.telas.editor(); msg(`${o.curto || c.curto}: salvo.`);
    };
    $("ed-salva-j").onclick = () => {
      const q = E.modo === "save" ? vazio() : pacoteAtual(); let n = 0, ruins = 0;
      document.querySelectorAll(".ed-jl[data-j]").forEach(l => {
        const j = jogs.find(x => x.id === +l.dataset.j); if (!j) return;
        const bruto = { n: l.querySelector('[data-k="n"]').value, ap: l.querySelector('[data-k="ap"]').value }, v = validarJog(bruto);
        if (!v.n || !v.ap) { ruins++; return; }
        const nomeOrig = E.modo === "save" && MB.app.S.edicoesOrig && MB.app.S.edicoesOrig.jogadores[j.id] && "n" in MB.app.S.edicoesOrig.jogadores[j.id] ? MB.app.S.edicoesOrig.jogadores[j.id].n : (E.modo === "save" ? j.n : j.n);
        const o = {}; if (v.n !== nomeOrig || (p.jogadores[j.id] && p.jogadores[j.id].n)) if (v.n !== j.n || E.modo === "pre") o.n = v.n;
        if (v.ap !== (j.ap || apelidoOrig(v.n))) o.ap = v.ap;
        if (E.modo === "pre") { if (v.n === j.n) delete o.n; if (Object.keys(o).length) { q.jogadores[j.id] = o; n++; } else delete q.jogadores[j.id]; }
        else if (Object.keys(o).length) { q.jogadores[j.id] = o; n++; }
      });
      if (ruins) return msg(`${MB.pl ? MB.pl(ruins, "nome") : ruins + " nomes"} inválido(s): de 2 a 50 letras, apelido de 2 a 30.`);
      salvarPacote(q); MB.telas.editor(); msg(n ? `${MB.pl ? MB.pl(n, "jogador", "jogadores") : n} com nome editado.` : "Nada mudou.");
    };
    const dc = $("ed-desfaz-c"); if (dc) dc.onclick = () => {
      if (E.modo === "save") { MB.desfazerEdicoes(MB.app.S, c.id); MB.app.salvarAuto && MB.app.salvarAuto(); MB.app.atualizarTopo && MB.app.atualizarTopo(); }
      else { const q = pacoteAtual(); delete q.clubes[c.id]; for (const j of jogs) delete q.jogadores[j.id]; guardarAtivo(q); }
      MB.telas.editor(); msg("Clube de volta ao original.");
    };
    $("ed-exp").onclick = () => { const q = pacoteAtual(); baixar(nomeArq(q), q); msg("Pacote exportado (veja a pasta de downloads)."); };
    $("ed-imp").onclick = async () => {
      const bruto = await lerArquivo(); if (bruto === null) return;
      const q = MB.validarPacote(bruto);
      if (!q) return msg("Esse arquivo não é um pacote de edições do Manager Brasil.");
      if (E.modo === "save") {   // dentro da carreira: so o proprio clube e o proprio elenco
        const S = MB.app.S, s = vazio();
        if (q.clubes[S.clubeId]) s.clubes[S.clubeId] = q.clubes[S.clubeId];
        for (const [id, e] of Object.entries(q.jogadores)) if (S.jogadores[id] && S.jogadores[id].c === S.clubeId) s.jogadores[id] = e;
        const n = Object.keys(s.clubes).length + Object.keys(s.jogadores).length;
        if (!n) return msg("O pacote não tem edições do seu clube.");
        salvarPacote(s); MB.telas.editor(); return msg(`Pacote "${q.nome}": ${n} edições aplicadas no seu clube.`);
      }
      const atual = pacoteAtual(), junta = Object.keys(atual.clubes).length + Object.keys(atual.jogadores).length > 0;
      const fazer = mesclar => { const r = mesclar ? atual : vazio(); if (!mesclar) r.nome = q.nome; Object.assign(r.clubes, q.clubes); Object.assign(r.jogadores, q.jogadores); guardarAtivo(r); MB.telas.editor(); msg(`Pacote "${q.nome}" importado: ${Object.keys(q.clubes).length} clubes e ${Object.keys(q.jogadores).length} jogadores.`); };
      if (!junta) return fazer(false);
      MB.ui.modal(`<h2>Importar "${esc(q.nome)}"</h2><p>Você já tem um pacote com edições. O que fazer?</p><div style="display:flex;gap:10px;margin-top:12px"><button class="btn" id="ed-mescla">Juntar com o meu</button><button class="btn sec" id="ed-troca">Trocar pelo novo</button></div>`);
      $("ed-mescla").onclick = () => { MB.ui.fecharModal(true); fazer(true); };
      $("ed-troca").onclick = () => { MB.ui.fecharModal(true); fazer(false); };
    };
    $("ed-limpa").onclick = () => {
      const txt = E.modo === "pre" ? "Apagar todas as edições do pacote? As carreiras já começadas não mudam." : "Desfazer todas as edições do seu clube nesta carreira?";
      MB.ui.modal(`<h2>${E.modo === "pre" ? "Apagar o pacote" : "Desfazer edições"}</h2><p>${txt}</p><div style="display:flex;gap:10px;margin-top:12px"><button class="btn" id="ed-sim">Sim</button><button class="btn sec" id="ed-nao">Cancelar</button></div>`);
      $("ed-nao").onclick = () => MB.ui.fecharModal(true);
      $("ed-sim").onclick = () => { MB.ui.fecharModal(true); if (E.modo === "pre") guardarAtivo(null); else { MB.desfazerEdicoes(MB.app.S, MB.app.S.clubeId); MB.app.salvarAuto && MB.app.salvarAuto(); MB.app.atualizarTopo && MB.app.atualizarTopo(); } MB.telas.editor(); msg("Pronto."); };
    };
    $("ed-volta").onclick = () => E.modo === "pre" ? MB.telas.inicio() : MB.app.irPara("clube");
  };

  // ---------- entradas: tela inicial e tela do clube ----------
  if (MB.telas && MB.telas.inicio) {
    const iniOrig = MB.telas.inicio;
    MB.telas.inicio = async function () {
      const r = await iniOrig.apply(this, arguments);
      const ac = document.querySelector(".capa-acoes");
      if (ac && !document.getElementById("ed-abrir")) {
        const p = MB.pacoteAtivo(), n = p ? Object.keys(p.clubes).length + Object.keys(p.jogadores).length : 0;
        const b = document.createElement("button"); b.id = "ed-abrir"; b.className = "btn grande sec";
        b.innerHTML = `Editor de times${n ? ` <small class="ed-n">${n}</small>` : ""}`; b.onclick = () => { MB.app.S = MB.app.S || null; MB.telas.editor("pre"); };
        ac.appendChild(b);
      }
      return r;
    };
  }
  if (MB.telas && MB.telas.clube) {
    const clOrig = MB.telas.clube;
    MB.telas.clube = function () {
      const r = clOrig.apply(this, arguments);
      try {
        const h = document.querySelector("#conteudo h1, main h1, h1");
        if (h && MB.app.S && !document.getElementById("ed-meu")) {
          const b = document.createElement("button"); b.id = "ed-meu"; b.className = "btn sec peq ed-meu"; b.textContent = "Editar nome, cores e elenco";
          b.onclick = () => MB.telas.editor("save"); h.appendChild(b);
        }
      } catch (e) { /* */ }
      return r;
    };
  }
})();

// =====================================================================
//  6) VARIOS TECNICOS HUMANOS NO MESMO PC (estilo Elifoot classico)
// =====================================================================
// S.multi = { ativo: i, tecs: [perfil...] }  (so existe com 2 ou mais tecnicos)
// O tecnico "da vez" fica na raiz do save (S.clubeId, S.tecnico, S.caixaEntrada...): todo o resto do jogo funciona igual.
// Os outros ficam guardados no perfil (tecs[i]). Tudo que nao e do MUNDO e do tecnico (padrao seguro para campos novos).
// - dia com jogo de tecnico humano: o jogo para e passa a vez para ele ("Vez de Fulano")
// - dia sem jogo: os eventos do dia (mensagens, propostas) vao para os tecnicos em rodizio
// - confronto direto: quem tem a vez comanda; o time do outro joga com a escalacao salva e substituicoes automaticas
// - o mundo (dias, outros jogos, mercado da IA) anda uma vez so para todos
(() => {
  const esc = s => MB.esc(String(s == null ? "" : s));
  const MUNDO = new Set(["versao", "ano", "data", "clubes", "jogadores", "porClube", "proxId", "noticias", "historico", "jogos", "agenda", "comps", "proxJogo",
    "pauA1", "pauProx", "discZerado", "temporada", "copinha", "copinhaHist", "proxNot", "proxMsg", "eco", "r6", "_discV", "manchUsadas", "rankTec", "vaiVem",
    "multi", "slotAuto", "meta"]);
  const ehMundo = k => MUNDO.has(k) || /^(liga|ligas|ext|L_)/i.test(k);
  MB.multiChavesMundo = MUNDO;
  const chavesTec = S => Object.keys(S).filter(k => !ehMundo(k));
  const humanos = S => S.multi ? S.multi.tecs.map((t, i) => i === S.multi.ativo ? S.clubeId : t.clubeId) : [S.clubeId];
  MB.multiHumanos = humanos;
  const nomeDe = (S, i) => i === S.multi.ativo ? S.tecnico.nome : S.multi.tecs[i].tecnico.nome;

  // guarda o tecnico da vez no perfil dele e poe o tecnico i na raiz
  const trocar = MB.multiTrocar = (S, i) => {
    const M = S.multi; if (!M || i === M.ativo) return false;
    const atual = M.tecs[M.ativo] = {};
    for (const k of chavesTec(S)) { atual[k] = S[k]; delete S[k]; }
    atual.objetivo = S.temporada && S.temporada.objetivo;
    const novo = M.tecs[i];
    for (const [k, v] of Object.entries(novo)) if (k !== "objetivo") S[k] = v;
    if (S.temporada && novo.objetivo) S.temporada.objetivo = novo.objetivo;
    M.tecs[i] = { clubeId: novo.clubeId, tecnico: { nome: novo.tecnico.nome } };   // marcador leve: o perfil de verdade esta na raiz
    M.ativo = i; M.trocou = true;
    return true;
  };

  // perfil novo: um mundo novo e criado so para tirar os campos "de tecnico" com os valores iniciais certos
  MB.multiAdicionar = (S, db, clubeId, nome) => {
    if (humanos(S).includes(clubeId)) return { erro: "Esse clube já tem técnico humano." };
    if ((S.multi ? S.multi.tecs.length : 1) >= 4) return { erro: "No máximo 4 técnicos." };
    const novo = MB.criarMundo(db, clubeId, nome);
    const perfil = {};
    for (const k of Object.keys(novo)) if (!ehMundo(k)) perfil[k] = novo[k];
    perfil.clubeId = clubeId;
    perfil.caixaIni = S.clubes[clubeId].caixa;
    perfil.caixaEntrada = [{ id: (S.proxMsg = (S.proxMsg || 0) + 1), data: S.data, de: "Presidente", titulo: `Bem-vindo, ${nome}!`, texto: `${nome} assume o ${S.clubes[clubeId].curto}. Boa sorte na disputa com os outros técnicos!`, lida: false }];
    perfil.objetivo = MB.objetivo ? MB.objetivo(S, clubeId) : null;
    if (!S.multi) S.multi = { ativo: 0, tecs: [{ clubeId: S.clubeId, tecnico: { nome: S.tecnico.nome } }] };
    S.multi.tecs.push(perfil);
    const c = S.clubes[clubeId]; c.humano = true; c.escalacao = null;
    MB.noticia && MB.noticia(S, "chegada", `${nome} é o novo técnico do ${c.curto}`, `${nome} assume o ${c.curto} e entra na disputa.`, { clube: clubeId });
    return { ok: true };
  };
  MB.multiRemover = (S, i) => {
    const M = S.multi; if (!M || i === M.ativo || !M.tecs[i]) return false;
    const c = S.clubes[M.tecs[i].clubeId]; if (c) { c.humano = false; }
    M.tecs.splice(i, 1); if (M.ativo > i) M.ativo--;
    if (M.tecs.length < 2) delete S.multi;
    return true;
  };

  // os outros jogos do dia nao podem simular o jogo de um tecnico humano
  const jogarOrig = MB.jogarDia;
  MB.jogarDia = function (S) {
    if (!S || !S.multi) return jogarOrig.apply(this, arguments);
    const ag = S.agenda[S.data]; if (!ag) return jogarOrig.apply(this, arguments);
    const H = new Set(humanos(S));
    S.agenda[S.data] = ag.filter(id => { const g = S.jogos[id]; return !(H.has(g.m) || H.has(g.v)); });
    try { return jogarOrig.apply(this, arguments); } finally { S.agenda[S.data] = ag; }
  };
  const diaN = d => Math.floor(Date.parse(d + "T12:00:00Z") / 864e5);
  const avancarOrig = MB.avancar;
  MB.avancar = (S, maxDias = 60) => {
    if (!S.multi) return avancarOrig(S, maxDias);
    S.multi.trocou = false;
    const n = S.multi.tecs.length;
    // depois do jogo de um tecnico o dia ja vira: o jogo do outro humano no mesmo dia fica pendente "para tras"
    {
      const H = humanos(S), pend = [];
      for (let d = 3; d >= 1; d--) for (const id of S.agenda[MB.addDias(S.data, -d)] || []) { const g = S.jogos[id]; if (!g.jogado && (H.includes(g.m) || H.includes(g.v))) pend.push(g); }
      if (pend.length) {
        const g = pend[0];
        if (g.m !== S.clubeId && g.v !== S.clubeId) trocar(S, H.findIndex(cid => cid === g.m || cid === g.v));
        return { tipo: "jogo", jogo: g };
      }
    }
    for (let k = 0; k < maxDias; k++) {
      const hoje = (S.agenda[S.data] || []).map(id => S.jogos[id]).filter(g => !g.jogado);
      const H = humanos(S);
      const comJogo = [...Array(n).keys()].filter(i => hoje.some(g => g.m === H[i] || g.v === H[i]));
      if (comJogo.length) {
        if (!comJogo.includes(S.multi.ativo)) trocar(S, comJogo[0]);
        return avancarOrig(S, 1);
      }
      const vez = diaN(S.data) % n;
      // nao troca de tecnico se o da vez ainda tem proposta para responder
      if (!S.caixaEntrada.some(m => m.acao && !m.lida)) trocar(S, vez);
      const r = avancarOrig(S, 1);
      if (r.tipo !== "parada" || r.motivo) return r;
    }
    return { tipo: "parada", motivo: "" };
  };
  // confronto direto: o time do outro tecnico humano joga como a IA (escalacao salva, substituicoes automaticas)
  const novaOrig = MB.novaPartida;
  MB.novaPartida = function (S, g, o) {
    const P = novaOrig.apply(this, arguments);
    if (S && S.multi) for (const tm of P.t) if (tm.id !== S.clubeId && tm.humano) tm.humano = false;
    return P;
  };
  // virada: cada tecnico ganha o objetivo da nova temporada
  const viradaOrig = MB.novaTemporada;
  MB.novaTemporada = S => {
    const r = viradaOrig(S);
    try { if (S.multi && MB.objetivo) S.multi.tecs.forEach((t, i) => { if (i !== S.multi.ativo) t.objetivo = MB.objetivo(S, t.clubeId); }); } catch (e) { console.error("multi virada", e); }
    return r;
  };

  // ---------- tela: tecnicos ----------
  const telaTecnicos = () => {
    const S = MB.app.S, M = S.multi, H = humanos(S), n = M ? M.tecs.length : 1;
    const lista = [...Array(n).keys()].map(i => ({ i, nome: M ? nomeDe(S, i) : S.tecnico.nome, c: S.clubes[H[i]], vez: !M || i === M.ativo }));
    const usados = new Set(H);
    const op = Object.values(S.clubes).filter(c => c.pais === "Brasil" && ["A", "B", "C", "D"].includes(c.div) && !usados.has(c.id)).sort((a, b) => a.div.localeCompare(b.div) || a.curto.localeCompare(b.curto));
    MB.ui.tela(`<h1>Técnicos <small class="suave">· vários técnicos no mesmo computador</small></h1>
      <p class="suave">Até 4 técnicos, cada um com o seu clube, no mesmo jogo salvo. O tempo anda para todos juntos: quando chega o jogo de um técnico, o jogo passa a vez para ele. No confronto direto, quem tem a vez comanda e o outro assiste.</p>
      <div class="mt-grade">${lista.map(x => `<div class="card mt-tec ${x.vez ? "vez" : ""}">${MB.ui.escudo(x.c, 44)}<div><b>${esc(x.nome)}</b><div class="suave">${esc(x.c.curto)} · Série ${esc(x.c.div)}</div></div>
          ${x.vez ? '<span class="mt-vez">na vez</span>' : `<button class="btn sec peq" data-rem="${x.i}">Remover</button>`}</div>`).join("")}</div>
      ${n < 4 ? `<div class="card mt-novo"><h3>Adicionar técnico</h3>
        <div class="mt-form"><label>Nome do técnico<input id="mt-nome" maxlength="40" placeholder="Nome"></label>
          <label>Clube<select id="mt-clube">${["A", "B", "C", "D"].map(d => `<optgroup label="Série ${d}">${op.filter(c => c.div === d).map(c => `<option value="${c.id}">${esc(c.curto)}</option>`).join("")}</optgroup>`).join("")}</select></label>
          <button class="btn" id="mt-add">Adicionar</button></div>
        <p class="peq suave">O novo técnico começa com a confiança da diretoria em 55% e a caixa de entrada vazia. Os títulos e a carreira de cada um ficam separados.</p></div>` : ""}`);
    const add = document.getElementById("mt-add");
    if (add) add.onclick = () => {
      const nome = MB.nomeTecnicoValido ? MB.nomeTecnicoValido(document.getElementById("mt-nome").value) : document.getElementById("mt-nome").value.trim();
      if (!nome) return MB.ui.aviso("Digite o nome do técnico (de 2 a 40 letras).");
      if (H.some((cid, i) => (M ? nomeDe(S, i) : S.tecnico.nome) === nome)) return MB.ui.aviso("Já existe um técnico com esse nome.");
      const r = MB.multiAdicionar(S, MB.app.db, +document.getElementById("mt-clube").value, nome);
      if (r.erro) return MB.ui.aviso(r.erro);
      MB.app.salvarAuto(); telaTecnicos(); MB.ui.aviso(`${nome} entrou no jogo.`);
    };
    document.querySelectorAll("[data-rem]").forEach(b => b.onclick = () => {
      const i = +b.dataset.rem, nome = nomeDe(S, i);
      MB.ui.modal(`<h2>Remover ${esc(nome)}?</h2><p>O clube dele volta a ser comandado pelo computador. A carreira desse técnico se perde.</p><div style="display:flex;gap:10px;margin-top:12px"><button class="btn" id="mt-sim">Remover</button><button class="btn sec" id="mt-nao">Cancelar</button></div>`);
      document.getElementById("mt-nao").onclick = () => MB.ui.fecharModal(true);
      document.getElementById("mt-sim").onclick = () => { MB.ui.fecharModal(true); MB.multiRemover(S, i); MB.app.salvarAuto(); telaTecnicos(); };
    });
  };
  MB.telaTecnicos = telaTecnicos;

  if (MB.app) {
    const irOrig = MB.app.irPara;
    MB.app.irPara = k => {
      if (k === "tecnicos") { if (MB.partida.emAndamento()) return MB.ui.aviso("A partida está em andamento."); irOrig("tecnicos"); telaTecnicos(); return; }
      irOrig(k);
    };
    const menuOrig = MB.app.atualizarMenu;
    MB.app.atualizarMenu = () => {
      menuOrig();
      const ref = document.querySelector('#menu button[data-k="liga"]');
      if (!ref || document.querySelector('#menu button[data-k="tecnicos"]')) return;
      const b = document.createElement("button");
      b.dataset.k = "tecnicos"; b.className = MB.app.atual === "tecnicos" ? "ativo" : "";
      const n = MB.app.S && MB.app.S.multi ? MB.app.S.multi.tecs.length : 1;
      b.innerHTML = `<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"><circle cx="9" cy="8" r="3.2"/><path d="M3 20c0-3.6 2.7-6 6-6s6 2.4 6 6"/><circle cx="17" cy="9" r="2.4"/><path d="M16 14.2c2.9.2 5 2.4 5 5.8"/></svg><span>Técnicos</span>${n > 1 ? `<span class="badge mt-badge">${n}</span>` : ""}`;
      b.onclick = () => MB.app.irPara("tecnicos");
      ref.after(b);
    };
    // aviso de troca de vez, depois do Continuar
    const contOrig = MB.app.continuar;
    MB.app.continuar = () => {
      const S = MB.app.S; const antes = S && S.multi ? S.multi.ativo : null;
      const r = contOrig();
      try {
        if (S && S.multi && S.multi.trocou && S.multi.ativo !== antes) {
          MB.app.atualizarMenu(); MB.app.atualizarTopo();
          const c = S.clubes[S.clubeId], g = (S.agenda[S.data] || []).map(id => S.jogos[id]).find(x => !x.jogado && (x.m === S.clubeId || x.v === S.clubeId));
          const H = humanos(S), outro = g && H.find(cid => cid !== S.clubeId && (g.m === cid || g.v === cid));
          const outroNome = outro != null ? nomeDe(S, H.indexOf(outro)) : null;
          MB.ui.modal(`<div class="mt-vez-modal">${MB.ui.escudo(c, 72)}<div class="suave">Passe o computador para</div><h2>${esc(S.tecnico.nome)}</h2><div>técnico do <b>${esc(c.curto)}</b></div>
            ${g ? `<p>${outro != null ? `Confronto direto contra o ${esc(S.clubes[outro].curto)} de <b>${esc(outroNome)}</b>: ${esc(S.tecnico.nome)} comanda, ${esc(outroNome)} assiste.` : "Dia de jogo."}</p>` : `<p>${S.caixaEntrada.some(m => m.acao && !m.lida) ? "Há uma mensagem esperando a sua resposta." : ""}</p>`}
            <button class="btn grande" id="mt-ok">Sou eu, vamos!</button></div>`);
          document.getElementById("mt-ok").onclick = () => MB.ui.fecharModal(true);
        }
      } catch (e) { console.error("multi vez", e); }
      return r;
    };
  }
})();

// =====================================================================
//  11) REDE DE OLHEIROS (por regiao, com missoes, potencial com incerteza e relatorio do adversario)
// =====================================================================
// S.rede = { olh: [{ reg, nivel, desde }], miss: { reg: { pos, idade, valor } }, prox: { reg: data }, vezes: { id: n }, recs: [{ id, reg, data }], adv: { jogoId: 1 } }
// - um olheiro por regiao: Brasil, America do Sul, Europa e resto do mundo; nivel 1 a 3 (custo e precisao)
// - a cada 10 dias, cada olheiro com missao manda indicacoes (posicao, idade e preco maximos); o salario e cobrado a cada relatorio
// - potencial em faixa de estrelas ate o jogador ser observado algumas vezes (MB.ui.estrelasPot embrulhado)
// - 2 dias antes de cada jogo: relatorio do adversario (esquema, estilo, destaques, ponto fraco, momento)
(() => {
  const esc = s => MB.esc(String(s == null ? "" : s));
  const REG = { BR: "Brasil", AS: "América do Sul", EU: "Europa e resto do mundo" };
  const NIVEL = [null, { nome: "Regional", sal: 30e3, erro: 9, n: 2 }, { nome: "Experiente", sal: 70e3, erro: 6, n: 3 }, { nome: "Renomado", sal: 140e3, erro: 3, n: 4 }];
  const regDe = c => !c ? null : c.pais === "Brasil" ? "BR" : (c.liga === "ARG" || (c.div === "EXT" && !c.liga)) ? "AS" : "EU";
  MB.regiaoOlheiro = regDe;
  const R = S => { const r = S.rede = S.rede || {}; r.olh = r.olh || []; r.miss = r.miss || {}; r.prox = r.prox || {}; r.vezes = r.vezes || {}; r.recs = r.recs || []; r.adv = r.adv || {}; return r; };
  const nivelEm = (S, reg) => { const o = S && S.rede && S.rede.olh.find(x => x.reg === reg); return o ? o.nivel : 0; };
  const hashN = (a, b) => { let h = (a * 2654435761 + b * 40503) >>> 0; h ^= h >>> 13; return h % 1000; };

  // potencial estimado: faixa [lo, hi] em pontos de potencial; exato no proprio clube ou depois de 3 observacoes
  MB.potFaixa = (S, j) => {
    const p = MB.pot(j);
    if (!S || !j || j.c === S.clubeId) return [p, p];
    const r8 = S.r8 && S.r8.rel && S.r8.rel[j.id] ? 1 : 0, v = ((S.rede && S.rede.vezes[j.id]) || 0) + r8;
    if (v >= 3) return [p, p];
    const nv = nivelEm(S, regDe(S.clubes[j.c])), erro = Math.round((nv ? NIVEL[nv].erro : 12) / (1 + v));
    const desl = (hashN(j.id, 7) % (2 * erro + 1)) - erro;   // a faixa nao fica centrada no valor real (estimativa honesta)
    const lo = Math.max(30, p + desl - erro), hi = Math.min(99, p + desl + erro);
    return [Math.min(lo, p), Math.max(hi, p)];
  };
  const estrelasDe = p => p >= 86 ? 5 : p >= 80 ? 4 : p >= 73 ? 3 : p >= 65 ? 2 : 1;
  if (MB.ui && MB.ui.estrelasPot) {
    const estOrig = MB.ui.estrelasPot;
    MB.ui.estrelasPot = j => {
      const S = MB.app && MB.app.S; if (!S || !j) return estOrig(j);
      const [lo, hi] = MB.potFaixa(S, j), a = estrelasDe(lo), b = estrelasDe(hi);
      if (a === b) return estOrig(j);
      return `<span class="estrelas incerto" title="Estimativa do olheiro: de ${a} a ${b} estrelas. Observe mais vezes para ter certeza.">${"★".repeat(a)}<i class="rd-faixa">${"★".repeat(b - a)}</i>${"☆".repeat(5 - b)}</span>`;
    };
  }

  // ---------- indicacoes ----------
  const candidatos = (S, reg, m) => {
    const fora = new Set(R(S).recs.filter(x => x.data > MB.addDias(S.data, -120)).map(x => x.id));
    const out = [];
    for (const j of Object.values(S.jogadores)) {
      if (j.c == null || j.c === S.clubeId || fora.has(j.id) || j.aposentado) continue;
      const c = S.clubes[j.c]; if (!c || regDe(c) !== reg) continue;
      if (m.pos && j.p !== m.pos) continue;
      if (m.idade && j.i > m.idade) continue;
      const preco = MB.precoPedido ? MB.precoPedido(S, j) : MB.valorMercado(j);
      if (m.valor && preco > m.valor) continue;
      out.push({ j, preco });
    }
    return out;
  };
  const relatorioRegiao = (S, o) => {
    const r = R(S), m = r.miss[o.reg] || {}, nv = NIVEL[o.nivel];
    const lista = candidatos(S, o.reg, m);
    if (!lista.length) return MB.mensagem(S, `Olheiro (${REG[o.reg]})`, "Nada que valha a pena", `Rodei ${REG[o.reg]} atrás de ${m.pos ? MB.POS_NOMES[m.pos].toLowerCase() : "jogadores"}${m.idade ? ` de até ${m.idade} anos` : ""}${m.valor ? ` que custem até ${MB.dinheiro(m.valor)}` : ""} e não achei ninguém. Afrouxe os critérios da missão.`);
    // nota do olheiro: nivel atual e potencial com o erro dele (o olheiro bom erra menos)
    // talento so pesa em quem ainda vai crescer; veterano perde ponto a partir dos 31
    for (const x of lista) { const j = x.j, cresce = Math.max(0, MB.pot(j) - MB.ovr(j)) * (j.i <= 21 ? 0.5 : j.i <= 24 ? 0.35 : j.i <= 27 ? 0.15 : 0);
      x.nota = MB.ovr(j) + cresce - Math.max(0, j.i - 30) * 2 + ((hashN(j.id, S.data.length + +S.data.slice(8)) % (2 * nv.erro + 1)) - nv.erro) * 0.6; }
    lista.sort((a, b) => b.nota - a.nota);
    const esc3 = lista.slice(0, nv.n);
    for (const x of esc3) { r.vezes[x.j.id] = (r.vezes[x.j.id] || 0) + 1; r.recs.push({ id: x.j.id, reg: o.reg, data: S.data }); if (S.r8 && S.r8.rel && !S.r8.rel[x.j.id]) S.r8.rel[x.j.id] = S.data; }
    r.recs = r.recs.slice(-200);
    const linhas = esc3.map(x => { const [lo, hi] = MB.potFaixa(S, x.j), a = estrelasDe(lo), b = estrelasDe(hi), c = S.clubes[x.j.c];
      const tal = x.j.i <= 25 ? `talento ${a === b ? a : a + " a " + b} estrelas` : x.j.i <= 30 ? "no auge" : "experiente, já perto do fim da carreira";
      return `${x.j.n} (${x.j.i} anos, ${MB.POS_NOMES[x.j.p].toLowerCase()}, ${c.curto}): nível ${MB.ovr(x.j)}, ${tal}, deve custar ${MB.dinheiro(x.preco)}.`; });
    MB.mensagem(S, `Olheiro (${REG[o.reg]})`, `${MB.pl(esc3.length, "indicação", "indicações")} de ${REG[o.reg]}`, `Missão: ${m.pos ? MB.POS_NOMES[m.pos].toLowerCase() : "qualquer posição"}${m.idade ? `, até ${m.idade} anos` : ""}${m.valor ? `, até ${MB.dinheiro(m.valor)}` : ""}. ${linhas.join(" ")} Os atributos deles já aparecem no perfil; quanto mais vezes eu vir um jogador, mais certa fica a estimativa de talento.`);
  };

  // ---------- relatorio do proximo adversario ----------
  MB.relatorioAdversario = (S, g) => {
    const adv = g.m === S.clubeId ? g.v : g.m, c = S.clubes[adv]; if (!c) return null;
    const xi = (MB.autoEscalar(S, adv) || []).map(id => S.jogadores[id]).filter(Boolean);
    const form = (c.tatica && c.tatica.form) || "4-4-2", est = { def: "defensiva", eq: "equilibrada", of: "ofensiva" }[(c.tatica && c.tatica.estilo) || "eq"] || "equilibrada";
    const setor = ps => { const l = xi.filter(j => ps.includes(j.p)); return l.length ? l.reduce((s, j) => s + MB.ovr(j), 0) / l.length : null; };
    const setores = [["defesa", setor(["ZAG", "LD", "LE"])], ["meio-campo", setor(["VOL", "MC", "MEI"])], ["ataque", setor(["PD", "PE", "ATA"])]].filter(x => x[1] != null);
    const fraco = setores.slice().sort((a, b) => a[1] - b[1])[0], forte = setores.slice().sort((a, b) => b[1] - a[1])[0];
    const dest = xi.slice().sort((a, b) => MB.ovr(b) - MB.ovr(a)).slice(0, 3);
    const ult = MB.jogosDoClube(S, adv).filter(x => x.jogado && !(MB.ehLigaExt && MB.ehLigaExt(x.comp))).slice(-5);
    const res = ult.map(x => { const gm = x.m === adv ? x.gm : x.gv, gs = x.m === adv ? x.gv : x.gm; return gm > gs ? "V" : gm < gs ? "D" : "E"; });
    return { adv, c, form, est, fraco, forte, dest, res, gols: ult.reduce((s, x) => s + (x.m === adv ? x.gm : x.gv), 0), sofridos: ult.reduce((s, x) => s + (x.m === adv ? x.gv : x.gm), 0), n: ult.length };
  };
  const textoAdv = (S, a) => `${a.c.curto} deve vir no ${a.form}, com postura ${a.est}. Destaques: ${a.dest.map(j => `${MB.apelido(j.n)} (${MB.POS_NOMES[j.p].toLowerCase()}, ${MB.ovr(j)})`).join(", ")}. `
    + (a.fraco && a.forte && a.fraco[0] !== a.forte[0] ? `O setor mais forte é ${a.forte[0] === "defesa" ? "a defesa" : "o " + a.forte[0]}. ${{ defesa: "A defesa é o setor mais fraco: vale atacar com volume e buscar o um contra um.", "meio-campo": "O meio-campo é o setor mais fraco: dá para dominar a posse e ditar o ritmo.", ataque: "O ataque é o setor mais fraco: dá para adiantar a linha e pressionar a saída sem tanto risco." }[a.fraco[0]]} ` : "")
    + (a.n ? `Nos últimos ${a.n} jogos: ${a.res.join(" ")} (${a.gols} gols marcados, ${a.sofridos} sofridos).` : "");

  // ---------- rotina diaria ----------
  const fimOrig = MB.fimDoDia;
  MB.fimDoDia = function (S) {
    const r0 = fimOrig.apply(this, arguments);
    try {
      if (S && S.rede && S.rede.olh.length) {
        const r = R(S), c = S.clubes[S.clubeId];
        for (const o of r.olh) {
          if (!r.miss[o.reg]) continue;
          if (!r.prox[o.reg]) r.prox[o.reg] = MB.addDias(S.data, 10);
          if (S.data >= r.prox[o.reg]) { r.prox[o.reg] = MB.addDias(S.data, 10); if (c) c.caixa -= Math.round(NIVEL[o.nivel].sal / 3); relatorioRegiao(S, o); }
        }
        // adversario: 2 dias antes, com qualquer olheiro contratado
        const px = MB.proximoJogoDoClube(S, S.clubeId, S.data);
        if (px && !r.adv[px.id] && px.data <= MB.addDias(S.data, 2) && !(MB.ehLigaExt && MB.ehLigaExt(px.comp))) {
          r.adv[px.id] = 1; const a = MB.relatorioAdversario(S, px);
          if (a) MB.mensagem(S, "Olheiro", `Relatório do adversário: ${a.c.curto}`, textoAdv(S, a));
          const ks = Object.keys(r.adv); if (ks.length > 60) for (const k of ks.slice(0, ks.length - 60)) delete r.adv[k];
        }
      }
    } catch (e) { console.error("olheiros", e); }
    return r0;
  };

  // ---------- tela ----------
  const POS = ["GOL", "LD", "ZAG", "LE", "VOL", "MC", "MEI", "PD", "PE", "ATA"];
  const telaOlheiros = () => {
    const S = MB.app.S, r = R(S), c = S.clubes[S.clubeId];
    const px = MB.proximoJogoDoClube(S, S.clubeId, S.data), a = px && !(MB.ehLigaExt && MB.ehLigaExt(px.comp)) ? MB.relatorioAdversario(S, px) : null;
    const custo = r.olh.reduce((s, o) => s + NIVEL[o.nivel].sal, 0);
    const recs = r.recs.slice().reverse().filter(x => S.jogadores[x.id] && S.jogadores[x.id].c !== S.clubeId).slice(0, 12);
    MB.ui.tela(`<h1>Olheiros</h1>
      <p class="suave">Contrate um olheiro por região e dê uma missão: a cada 10 dias ele manda indicações na caixa de entrada. Olheiro melhor custa mais, acha mais nomes e erra menos na estimativa de talento. O talento de quem é de fora aparece em faixa de estrelas (<span class="estrelas incerto">★★<i class="rd-faixa">★★</i>☆</span>) até o jogador ser observado 3 vezes.</p>
      <div class="rd-grade">${Object.entries(REG).map(([k, nome]) => { const o = r.olh.find(x => x.reg === k), m = r.miss[k] || {};
        return `<div class="card rd-reg ${o ? "tem" : ""}" data-reg="${k}"><h3>${esc(nome)}</h3>
          ${o ? `<p><b>${NIVEL[o.nivel].nome}</b> · ${MB.dinheiro(NIVEL[o.nivel].sal)}/mês <button class="btn sec peq" data-dem="${k}">Dispensar</button></p>
            <div class="rd-miss"><label>Posição<select data-k="pos"><option value="">Qualquer</option>${POS.map(p => `<option ${m.pos === p ? "selected" : ""} value="${p}">${MB.POS_NOMES[p]}</option>`).join("")}</select></label>
              <label>Idade até<input data-k="idade" type="number" min="16" max="40" value="${m.idade || ""}" placeholder="—"></label>
              <label>Preço até (R$ mi)<input data-k="valor" type="number" min="0" step="0.5" value="${m.valor ? m.valor / 1e6 : ""}" placeholder="—"></label></div>
            <div class="rd-acoes"><button class="btn peq" data-miss="${k}">${r.miss[k] ? "Atualizar a missão" : "Dar a missão"}</button>${r.miss[k] ? `<span class="suave peq">próximo relatório: ${MB.fmtData(r.prox[k] || MB.addDias(S.data, 10))}</span>` : '<span class="suave peq">sem missão, ele não manda indicações</span>'}</div>`
          : `<p class="suave peq">Sem olheiro nesta região.</p><div class="rd-contratar">${[1, 2, 3].map(n => `<button class="btn sec peq" data-cont="${k}" data-n="${n}">${NIVEL[n].nome}<small>${MB.dinheiro(NIVEL[n].sal)}/mês</small></button>`).join("")}</div>`}</div>`; }).join("")}</div>
      <p class="peq suave">Custo da rede: <b>${MB.dinheiro(custo)}</b> por mês (cobrado a cada relatório). Caixa: ${MB.dinheiro(c.caixa)}.</p>
      <div class="rd-grade2">
        <div class="card"><h3>Próximo adversário</h3>${a ? `<div class="rd-adv">${MB.ui.escudo(a.c, 40)}<div><b>${esc(a.c.curto)}</b><div class="suave peq">${MB.fmtData(px.data)} · ${esc(MB.COMP_CURTO[px.comp] || MB.COMP_NOMES[px.comp] || px.comp)}</div></div><span class="rd-form">${a.res.map(x => `<i class="r-${x}">${x}</i>`).join("")}</span></div>
          <p>${esc(textoAdv(S, a))}</p>${r.olh.length ? "" : '<p class="peq suave">Com um olheiro contratado, este relatório chega sozinho na caixa de entrada 2 dias antes de cada jogo.</p>'}` : '<p class="suave">Sem jogo marcado.</p>'}</div>
        <div class="card"><h3>Últimas indicações</h3>${recs.length ? `<table class="gl-tab"><tr><th>Jogador</th><th>Pos.</th><th class="num">Idade</th><th class="num">Nível</th><th>Talento</th><th>Clube</th></tr>
          ${recs.map(x => { const j = S.jogadores[x.id], cl = S.clubes[j.c]; return `<tr class="rd-lin" data-j="${j.id}"><td><a href="#">${esc(j.n)}</a></td><td>${esc(j.p)}</td><td class="num">${j.i}</td><td class="num">${MB.ovr(j)}</td><td>${MB.ui.estrelasPot(j)}</td><td>${cl ? MB.ui.escudo(cl, 14) + " " + esc(cl.curto) : "—"}</td></tr>`; }).join("")}</table>` : '<p class="suave">Ainda nenhuma. Contrate um olheiro e dê uma missão.</p>'}</div>
      </div>`);
    document.querySelectorAll("[data-cont]").forEach(b => b.onclick = () => { r.olh.push({ reg: b.dataset.cont, nivel: +b.dataset.n, desde: S.data }); MB.app.salvarAuto(); telaOlheiros(); MB.ui.aviso(`Olheiro ${NIVEL[+b.dataset.n].nome.toLowerCase()} contratado para ${REG[b.dataset.cont]}. Agora dê uma missão.`); });
    document.querySelectorAll("[data-dem]").forEach(b => b.onclick = () => { r.olh = r.olh.filter(o => o.reg !== b.dataset.dem); delete r.miss[b.dataset.dem]; delete r.prox[b.dataset.dem]; MB.app.salvarAuto(); telaOlheiros(); });
    document.querySelectorAll("[data-miss]").forEach(b => b.onclick = () => {
      const card = b.closest(".rd-reg"), g = k => card.querySelector(`[data-k="${k}"]`).value;
      const idade = Math.round(+g("idade")) || null, valor = +g("valor") > 0 ? Math.round(+g("valor") * 1e6) : null;
      r.miss[b.dataset.miss] = { pos: g("pos") || null, idade: idade && idade >= 16 && idade <= 40 ? idade : null, valor };
      if (!r.prox[b.dataset.miss]) r.prox[b.dataset.miss] = MB.addDias(S.data, 10);
      MB.app.salvarAuto(); telaOlheiros(); MB.ui.aviso("Missão dada. O primeiro relatório chega em até 10 dias.");
    });
    document.querySelectorAll(".rd-lin a").forEach(l => l.onclick = e => { e.preventDefault(); MB.telas.jogador && MB.telas.jogador(+l.closest("tr").dataset.j); });
  };
  MB.telaOlheiros = telaOlheiros;
  if (MB.app) {
    const irOrig = MB.app.irPara;
    MB.app.irPara = k => { if (k === "olheiros") { if (MB.partida.emAndamento()) return MB.ui.aviso("A partida está em andamento."); irOrig("olheiros"); telaOlheiros(); return; } irOrig(k); };
    const menuOrig = MB.app.atualizarMenu;
    MB.app.atualizarMenu = () => {
      menuOrig();
      const ref = document.querySelector('#menu button[data-k="mercado"]');
      if (!ref || document.querySelector('#menu button[data-k="olheiros"]')) return;
      const b = document.createElement("button");
      b.dataset.k = "olheiros"; b.className = MB.app.atual === "olheiros" ? "ativo" : "";
      b.innerHTML = `<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"><circle cx="7" cy="14" r="3.5"/><circle cx="17" cy="14" r="3.5"/><path d="M10.5 14h3M3.5 14 5 7h3l1.5 4M20.5 14 19 7h-3l-1.5 4"/></svg><span>Olheiros</span>`;
      b.onclick = () => MB.app.irPara("olheiros");
      ref.after(b);
    };
  }
})();

// =====================================================================
//  12) VESTIARIO E ENTROSAMENTO
// =====================================================================
// S.vest = { entros: 0-100, ultXI: [ids], cheg: { id: data de chegada }, prox: data, aviso: data, hist: [{data, entros}] }  (do tecnico)
// - entrosamento: sobe com o mesmo time jogando junto, cai com muitas trocas no time titular e com reforcos recem-chegados;
//   na virada cai (ferias). Efeito em campo: forma do dia (x.dia) de cada titular +-(entros-60)/200
// - lideres (atributo lider + idade ou tempo de clube): bem, puxam a moral do grupo; insatisfeitos, contaminam a panelinha e o grupo
// - panelinhas: estrangeiros do mesmo pais, pratas da casa e veteranos
(() => {
  const esc = s => MB.esc(String(s == null ? "" : s));
  const V = S => { const v = S.vest = S.vest || {}; if (v.entros == null) v.entros = 60; v.ultXI = v.ultXI || []; v.cheg = v.cheg || {}; v.hist = v.hist || []; return v; };
  const efeito = e => (e - 60) / 200;
  MB.efeitoEntros = efeito;
  const dias = (a, b) => Math.round((Date.parse(b) - Date.parse(a)) / 864e5);
  const tempoClube = (S, j) => { const c = V(S).cheg[j.id]; return c ? dias(c, S.data) : 9999; };

  const GENTILICO = { Argentina: "argentinos", Uruguay: "uruguaios", Uruguai: "uruguaios", "Colômbia": "colombianos", Paraguai: "paraguaios", Chile: "chilenos", Equador: "equatorianos", Peru: "peruanos",
    Venezuela: "venezuelanos", "Bolívia": "bolivianos", Portugal: "portugueses", Espanha: "espanhóis", "França": "franceses", "Itália": "italianos", Germany: "alemães", Alemanha: "alemães",
    England: "ingleses", Inglaterra: "ingleses", Holanda: "holandeses", "Japão": "japoneses", "Estados Unidos": "americanos", "México": "mexicanos", Turquia: "turcos", "Bélgica": "belgas", "Croácia": "croatas", Nigéria: "nigerianos", Angola: "angolanos" };
  MB.vestiario = S => {
    const v = V(S), el = MB.elenco(S, S.clubeId);
    for (const j of el) if (!v.cheg[j.id]) v.cheg[j.id] = S.data;
    const lid = el.filter(j => MB.attr(j, "lider") >= 13 && (j.i >= 26 || tempoClube(S, j) >= 365)).sort((a, b) => MB.attr(b, "lider") - MB.attr(a, "lider") || b.i - a.i).slice(0, 3);
    const grupos = [];
    const porNac = {};
    for (const j of el) if (j.nac && j.nac !== "Brasil") (porNac[j.nac] = porNac[j.nac] || []).push(j);
    for (const [n, l] of Object.entries(porNac)) if (l.length >= 2) grupos.push({ nome: GENTILICO[n] ? `Os ${GENTILICO[n]}` : `Os estrangeiros de ${n}`, l });
    const base = el.filter(j => j.base === S.clubeId); if (base.length >= 3) grupos.push({ nome: "Os pratas da casa", l: base });
    const vet = el.filter(j => j.i >= 31); if (vet.length >= 3) grupos.push({ nome: "Os veteranos", l: vet });
    for (const g of grupos) g.humor = Math.round(MB.avg(g.l.map(j => (j.sat == null ? 65 : j.sat))));
    const insat = el.filter(j => j.sat != null && j.sat < 35);
    const influentes = insat.filter(j => lid.includes(j) || grupos.some(g => g.l.includes(j) && g.l.length >= 3) || MB.ovr(j) >= 75);
    return { v, el, lid, grupos, insat, influentes };
  };

  // depois do jogo: entrosamento pelo time titular
  const depOrig = MB.depoisDoMeuJogo;
  MB.depoisDoMeuJogo = (S, g, P) => {
    try {
      const tm = P && P.t && P.t.find(t => t.id === S.clubeId);
      if (tm) {
        const v = V(S), xi = tm.campo.filter(x => x.entrou == null).map(x => x.id);
        const trocas = v.ultXI.length ? xi.filter(id => !v.ultXI.includes(id)).length : 0;
        const novos = xi.filter(id => tempoClube(S, { id }) < 30).length;
        v.entros = MB.clamp(v.entros + 2.4 - 0.8 * Math.max(0, trocas - 3) - 0.6 * novos, 25, 100);   // ate 3 trocas e rodizio normal
        v.ultXI = xi; v.hist.push({ d: S.data, e: Math.round(v.entros), t: trocas }); v.hist = v.hist.slice(-20);
      }
    } catch (e) { console.error("vestiario jogo", e); }
    return depOrig(S, g, P);
  };
  // em campo: o entrosamento mexe na forma do dia dos titulares do tecnico
  const novaOrig2 = MB.novaPartida;
  MB.novaPartida = function (S, g, o) {
    const P = novaOrig2.apply(this, arguments);
    try { if (S && S.vest) { const d = efeito(S.vest.entros); for (const tm of P.t) if (tm.id === S.clubeId) for (const x of tm.campo) x.dia = (x.dia || 0) + d; } } catch (e) { /* */ }
    return P;
  };
  // semanal: lideres e panelinhas mexem na moral; treino junto sobe um pouco o entrosamento
  const fimOrig2 = MB.fimDoDia;
  MB.fimDoDia = function (S) {
    const r = fimOrig2.apply(this, arguments);
    try {
      if (S && S.clubeId != null && S.clubes[S.clubeId]) {
        const v = V(S);
        if (!v.prox) v.prox = MB.addDias(S.data, 7);
        if (S.data >= v.prox) {
          v.prox = MB.addDias(S.data, 7);
          const x = MB.vestiario(S), ajusta = (j, d) => { j.moral = MB.clamp((j.moral || 65) + d, 10, 100); };
          v.entros = MB.clamp(v.entros + 0.4, 25, 100);
          const lidBem = x.lid.filter(j => (j.sat == null ? 65 : j.sat) >= 55 && j.moral >= 65);
          if (lidBem.length >= 2) for (const j of x.el) if (!x.lid.includes(j) && j.moral < 75) ajusta(j, 1);   // puxa ate 75, nao infla
          for (const j of x.influentes) {
            const grupo = x.grupos.find(g => g.l.includes(j));
            for (const o of (grupo ? grupo.l : [])) if (o !== j && o.moral > 40) ajusta(o, -1);
            if (x.lid.includes(j)) for (const o of x.el) if (o !== j && o.moral > 45 && !(grupo && grupo.l.includes(o))) ajusta(o, -1);
          }
          if (x.influentes.length && (!v.aviso || dias(v.aviso, S.data) >= 30)) {
            v.aviso = S.data;
            const j = x.influentes[0], grupo = x.grupos.find(g => g.l.includes(j));
            MB.mensagem(S, "Auxiliar técnico", "Clima pesado no vestiário", `${j.n} está insatisfeito e já influencia ${grupo ? grupo.nome.toLowerCase() : "parte do elenco"}${x.lid.includes(j) ? ", e como é um dos líderes, o grupo todo sente" : ""}. Uma conversa (no perfil dele) ou mais minutos podem resolver; vender também é uma saída.`);
          }
        }
      }
    } catch (e) { console.error("vestiario semana", e); }
    return r;
  };
  // virada: ferias e elenco mexido baixam o entrosamento
  const virOrig = MB.novaTemporada;
  MB.novaTemporada = S => { const r = virOrig(S); try { const v = V(S); v.entros = MB.clamp(v.entros - 12, 25, 100); v.ultXI = []; } catch (e) { /* */ } return r; };

  // ---------- tela ----------
  const rotulo = e => e >= 85 ? "Time que joga de olhos fechados" : e >= 70 ? "Bem entrosado" : e >= 55 ? "Entrosamento normal" : e >= 40 ? "Ainda se conhecendo" : "Time desentrosado";
  const humor = h => h >= 70 ? ["feliz", "r-V"] : h >= 50 ? ["tranquilo", "r-E"] : ["insatisfeito", "r-D"];
  const telaVestiario = () => {
    const S = MB.app.S, x = MB.vestiario(S), v = x.v, d = efeito(v.entros);
    const lin = j => `<a href="#" data-j="${j.id}">${esc(MB.apelido(j.n))}</a>`;
    MB.ui.tela(`<h1>Vestiário</h1>
      <div class="vs-grade">
        <div class="card"><h3>Entrosamento</h3>
          <div class="vs-entros"><b>${Math.round(v.entros)}</b><span>${rotulo(v.entros)}</span></div>
          <div class="barra vs-barra"><i style="width:${Math.round(v.entros)}%"></i></div>
          <p class="peq suave">Efeito em campo: ${d >= 0 ? "+" : ""}${(d * 100 / 3).toFixed(0)}% na forma do dia dos titulares. Sobe quando o mesmo time joga junto; cai com mais de 3 trocas no time titular e com reforços que acabaram de chegar. Na virada da temporada cai um pouco.</p>
          ${v.hist.length ? `<div class="vs-hist">${v.hist.slice(-12).map(h => `<i title="${MB.fmtData(h.d)}: ${h.e} (${h.t} ${h.t === 1 ? "troca" : "trocas"})" style="height:${Math.max(6, h.e)}%" class="${h.t >= 4 ? "muito" : ""}"></i>`).join("")}</div><p class="peq suave">Últimos jogos (barra vermelha: 4 ou mais trocas no time titular).</p>` : ""}
        </div>
        <div class="card"><h3>Líderes</h3>${x.lid.length ? x.lid.map(j => { const [h, cl] = humor(j.sat == null ? 65 : j.sat); return `<div class="vs-lid">${MB.avatar ? MB.avatar(j, S.clubes[S.clubeId], 40) : ""}<div>${lin(j)}<div class="suave peq">${j.i} anos · liderança ${MB.attr(j, "lider")} · moral ${Math.round(j.moral)}</div></div><span class="vs-humor ${cl}">${h}</span></div>`; }).join("")
          : '<p class="suave">O elenco não tem líderes claros (liderança 13 ou mais, com experiência ou tempo de clube).</p>'}
          <p class="peq suave">Com 2 ou mais líderes bem, o grupo todo ganha moral toda semana. Líder insatisfeito puxa o grupo para baixo.</p></div>
        <div class="card"><h3>Grupos do elenco</h3>${x.grupos.length ? x.grupos.map(g => { const [h, cl] = humor(g.humor); return `<div class="vs-grupo"><div><b>${esc(g.nome)}</b> <span class="vs-humor ${cl}">${h}</span></div><div class="peq">${g.l.map(lin).join(", ")}</div></div>`; }).join("") : '<p class="suave">Sem panelinhas no elenco.</p>'}</div>
        <div class="card"><h3>Atenção</h3>${x.insat.length ? x.insat.map(j => `<div class="vs-alerta">${x.influentes.includes(j) ? "⚠️" : "•"} ${lin(j)} <span class="suave peq">satisfação ${Math.round(j.sat)}${x.influentes.includes(j) ? " · influencia o grupo" : ""}</span></div>`).join("") : '<p class="suave">Ninguém insatisfeito. Vestiário em paz.</p>'}</div>
      </div>`);
    document.querySelectorAll(".vs-grade a[data-j]").forEach(a => a.onclick = e => { e.preventDefault(); MB.telas.jogador && MB.telas.jogador(+a.dataset.j); });
  };
  MB.telaVestiario = telaVestiario;
  if (MB.app) {
    const irOrig = MB.app.irPara;
    MB.app.irPara = k => { if (k === "vestiario") { if (MB.partida.emAndamento()) return MB.ui.aviso("A partida está em andamento."); irOrig("vestiario"); telaVestiario(); return; } irOrig(k); };
    const menuOrig = MB.app.atualizarMenu;
    MB.app.atualizarMenu = () => {
      menuOrig();
      const ref = document.querySelector('#menu button[data-k="treino"]');
      if (!ref || document.querySelector('#menu button[data-k="vestiario"]')) return;
      const b = document.createElement("button");
      b.dataset.k = "vestiario"; b.className = MB.app.atual === "vestiario" ? "ativo" : "";
      b.innerHTML = `<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M8 3 5 5 3 9l3 1v10h12V10l3-1-2-4-3-2c0 2-1.5 3-4 3S8 5 8 3z"/></svg><span>Vestiário</span>`;
      b.onclick = () => MB.app.irPara("vestiario");
      ref.after(b);
    };
  }
})();

// =====================================================================
//  14) EMPRESARIOS
// =====================================================================
// Cada jogador tem um empresario ficticio, sorteado de forma fixa pelo id (nao ocupa espaco no save).
// - comissao (5% a 12%): paga pelo clube do usuario na compra (sobre o valor da transferencia),
//   na contratacao de jogador livre e na renovacao (sobre um ano de salario do contrato novo)
// - perfil (agr 0-1): o duro pede um pouco mais de salario, segura renovacao de cliente insatisfeito
//   e, na janela, leva proposta de outro clube quando o cliente esta infeliz ou encostado
// S.empr = { pago: total pago em comissoes, hist: [{data, jogador, tipo, valor}], bloq: {id: ano} }  (do tecnico)
(() => {
  const esc = s => MB.esc(String(s == null ? "" : s));
  const AG = [
    ["Gol de Placa Gestão", 0.35], ["Camisa 10 Sports", 0.8], ["Meia-Lua Agenciamento", 0.5], ["Linha de Fundo Assessoria", 0.3],
    ["Tabelinha Management", 0.6], ["Grande Área Talentos", 0.9], ["Pé Quente Representações", 0.45], ["Contra-Ataque Agência", 0.75],
    ["Escanteio Curto Gestão", 0.25], ["Ponta Firme Sports", 0.65], ["Lençol Assessoria Esportiva", 0.55], ["Trivela Global", 0.85]];
  const NOMES = ["Ademir", "Valdir", "Cláudio", "Jorginho", "Sérgio", "Marcão", "Renata", "Wagner", "Beto", "Luciana", "Nestor", "Osvaldo", "Patrícia", "Juca", "Edinho", "Fábio"];
  const SOBRE = ["Tostes", "Brandão", "Quaresma", "Pimentel", "Arruda", "Coutinho Neto", "Vilaça", "Bastos", "Mourão", "Teixeira Filho", "Salgado", "Rangel", "Damasceno", "Furtado"];
  const h = (n, k) => { let x = (n * 2654435761 + k * 40503) >>> 0; x ^= x >>> 15; x = Math.imul(x, 2246822519) >>> 0; x ^= x >>> 13; return x >>> 0; };
  const EM = S => { const e = S.empr = S.empr || {}; e.pago = e.pago || 0; e.hist = e.hist || []; e.bloq = e.bloq || {}; return e; };
  const apel = j => MB.apelido ? MB.apelido(j.n) : j.n;

  MB.empresarioDe = j => {
    if (!j) return null;
    const id = +j.id || 0, a = AG[h(id, 1) % AG.length];
    const nome = NOMES[h(id, 2) % NOMES.length] + " " + SOBRE[h(id, 3) % SOBRE.length];
    const agr = Math.max(0, Math.min(1, a[1] + ((h(id, 4) % 21) - 10) / 100));
    const com = (5 + Math.round(agr * 5) + (h(id, 5) % 3)) / 100;   // 5% a 12%
    const perfil = agr >= 0.7 ? "duro na negociação" : agr <= 0.4 ? "tranquilo" : "negociador";
    return { nome, agencia: a[0], agr, com, perfil };
  };
  const cobrar = (S, j, tipo, base) => {
    const e = MB.empresarioDe(j), meu = S.clubes[S.clubeId];
    if (!e || !meu || !(base > 0)) return 0;
    const v = Math.round(base * e.com / 1000) * 1000;
    if (v <= 0) return 0;
    meu.caixa -= v;
    const E = EM(S); E.pago += v; E.hist.push({ data: S.data, jogador: j.id, tipo, valor: v }); if (E.hist.length > 40) E.hist.splice(0, E.hist.length - 40);
    MB.mensagem(S, `${e.nome} (${e.agencia})`, `Comissão: ${apel(j)}`, `${e.nome}, empresário de ${apel(j)}, recebeu ${MB.dinheiro(v)} de comissão (${Math.round(e.com * 100)}% ${tipo === "compra" ? "do valor da transferência" : "de um ano de salário do contrato novo"}). O valor saiu do caixa do clube.`);
    return v;
  };
  const nomeEmp = (j, msg) => {
    const e = MB.empresarioDe(j);
    return e && typeof msg === "string" ? msg.replace(/O empresário de (.+?) recusou/g, `${e.nome}, empresário de $1, recusou`).replace(/O empresário de /g, `${e.nome}, empresário de `).replace(/O empresário fala em/g, `${e.nome}, o empresário, fala em`) : msg;
  };

  // salario pedido ao clube do usuario: o empresario duro puxa para cima (ate +5%), o tranquilo para baixo (ate -3%)
  const pedOrig = MB.pedidaSalarial;
  if (pedOrig) MB.pedidaSalarial = function (S, j, anos, clubeId) {
    const v = pedOrig.apply(this, arguments);
    if (!S || !j || (clubeId != null && clubeId !== S.clubeId)) return v;
    const e = MB.empresarioDe(j), k = 1 + (e.agr - 0.4) * 0.085;
    return Math.round(v * k / 1000) * 1000;
  };

  // compra fechada com o jogador: comissao sobre o valor da transferencia
  const negOrig = MB.negJogador;
  if (negOrig) MB.negJogador = function (S, jid, prop) {
    const n = MB.negDe(S, jid), valor = n && n.clubeOk ? n.clubeOk.valor : 0, j = S.jogadores[jid];
    const r = negOrig.apply(this, arguments);
    if (r && j) {
      if (r.estado === "ok" && j.c === S.clubeId) { const v = cobrar(S, j, "compra", valor); if (v) r.msg += ` Comissão do empresário: ${MB.dinheiro(v)}.`; }
      r.msg = nomeEmp(j, r.msg);
    }
    return r;
  };

  // jogador livre: comissao sobre os salarios do contrato
  const livreOrig = MB.contratarLivre;
  if (livreOrig) MB.contratarLivre = function (S, id, sal, anos) {
    const r = livreOrig.apply(this, arguments), j = S.jogadores[id];
    if (r && r.ok && j && j.c === S.clubeId) { const v = cobrar(S, j, "livre", j.sal * 12); if (v) r.msg += ` Comissão do empresário: ${MB.dinheiro(v)}.`; }
    return r;
  };

  // renovacao: empresario duro segura cliente insatisfeito em fim de contrato; renovando, cobra comissao
  const renOrig = MB.renegociar;
  if (renOrig) MB.renegociar = function (S, id, sal, anos) {
    const j = S.jogadores[id];
    if (j && j.c === S.clubeId && !j.emp && !(j.negBloq && j.negBloq > S.data)) {
      const e = MB.empresarioDe(j), E = EM(S), sat = j.sat == null ? 65 : j.sat;
      const fim = MB.anosRestantes ? MB.anosRestantes(S, j) <= 0 : (j.contrato || 0) <= S.ano;
      if (fim && sat < 42 && e.agr >= 0.6 && E.bloq[j.id] !== S.ano) {
        E.bloq[j.id] = S.ano;
        j.negBloq = MB.addDias(S.data, 45);
        return { ok: false, msg: `${e.nome}, empresário de ${apel(j)}, avisou que o cliente vai ouvir o mercado antes de falar em renovação. Volte ao assunto depois de ${MB.fmtData(j.negBloq)}, de preferência com ele mais satisfeito.` };
      }
    }
    const r = renOrig.apply(this, arguments);
    if (r && j) {
      if (r.ok) { const v = cobrar(S, j, "renovacao", j.sal * 12); if (v) r.msg += ` Comissão do empresário: ${MB.dinheiro(v)}.`; }
      r.msg = nomeEmp(j, r.msg);
    }
    return r;
  };

  // na janela: empresario leva proposta de outro clube por cliente infeliz ou encostado
  const merOrig = MB.mercadoIA;
  if (merOrig) MB.mercadoIA = function (S) {
    const r = merOrig.apply(this, arguments);
    try {
      if (!MB.chance(0.05)) return r;
      const pend = S.caixaEntrada.filter(m => m.acao && m.acao.tipo === "venda" && !m.lida);
      if (pend.length >= 3) return r;
      const meu = S.clubes[S.clubeId];
      const cands = MB.elenco(S, S.clubeId).filter(j => !j.emp && MB.ovr(j) >= 58 && !pend.some(m => m.acao.jogador === j.id)
        && ((j.sat == null ? 65 : j.sat) < 45 || (MB.papelNoElenco && MB.papelNoElenco(S, j) === "encostado")) && MB.empresarioDe(j).agr >= 0.45);
      if (!cands.length) return r;
      const j = MB.pick(cands), e = MB.empresarioDe(j);
      const compradores = Object.values(S.clubes).filter(c => c.id !== S.clubeId && c.div !== "D" && c.div !== "E" && c.caixa > j.valor * 0.8
        && c.rep >= meu.rep * 0.7 && MB.elenco(S, c.id).length < 38);
      const c = MB.pick(compradores);
      if (!c) return r;
      const valor = Math.max(2e4, Math.round(j.valor * (0.8 + MB.rnd() * 0.3) / 1e5) * 1e5);
      MB.mensagem(S, `${e.nome} (${e.agencia})`, `Proposta por ${j.n}`,
        `${e.nome}, empresário de ${apel(j)}, trouxe uma proposta do ${MB.nomeComPais(c)}: ${MB.dinheiro(valor)}. Segundo ele, o jogador ${(j.sat == null ? 65 : j.sat) < 45 ? "não está feliz no clube" : "quer jogar mais"} e gostaria de ser liberado. Recusar pode piorar o humor dele.`,
        { tipo: "venda", jogador: j.id, clube: c.id, valor, empresario: true });
    } catch (err) { }
    return r;
  };
  // recusar proposta trazida pelo empresario: o jogador sente mais
  const venOrig = MB.venderJogador;
  if (venOrig) MB.venderJogador = function (S, msgId, aceitar) {
    const m = S.caixaEntrada.find(x => x.id === msgId), a = m && m.acao, j = a && S.jogadores[a.jogador], doEmp = a && a.empresario;
    const r = venOrig.apply(this, arguments);
    if (doEmp && !aceitar && j && j.c === S.clubeId) { j.moral = MB.clamp((j.moral || 60) - 4, 10, 100); if (j.sat != null) j.sat = MB.clamp(j.sat - 5, 0, 100); }
    return r;
  };

  // perfil do jogador: linha com o empresario
  if (typeof document !== "undefined") document.addEventListener("DOMContentLoaded", () => {
    const T = MB.telas; if (!T || !T.jogador || T._empr) return; T._empr = true;
    const jogOrig = T.jogador;
    T.jogador = function (id) {
      const r = jogOrig.apply(this, arguments);
      try {
        const s = MB.app.S, j = s && s.jogadores[id], box = document.getElementById("modal-conteudo");
        const kp = box && box.querySelector(".perfil-info .kpis"), sub = kp || (box && box.querySelector(".perfil-info h2"));
        if (j && sub && !box.querySelector(".em-linha")) {
          const e = MB.empresarioDe(j);
          sub.insertAdjacentHTML(kp ? "beforebegin" : "afterend", `<div class="em-linha peq" title="O clube paga a comissão na compra, na contratação de jogador livre e na renovação.">Empresário: <b>${esc(e.nome)}</b> · ${esc(e.agencia)} · comissão ${Math.round(e.com * 100)}% · <span class="em-perfil em-${e.agr >= 0.7 ? "duro" : e.agr <= 0.4 ? "calmo" : "medio"}">${e.perfil}</span></div>`);
        }
      } catch (err) { }
      return r;
    };
  });
})();

// =====================================================================
//  15) DADOS DA PARTIDA (mapa de chutes, xG, posse por periodo, passes, notas por setor)
// =====================================================================
// Coleta so nos jogos com time humano. Gancho MB.aoChute(P, at, {id, xg, res, longe, cab, origem}) em motor.js
// (chance, meiaChance, penalti). A posicao do chute no mapa e derivada da qualidade (xg) e do tipo, sem usar MB.rnd
// (nao muda a sequencia aleatoria do jogo). Gravado em g.dados = { ch: [[t, min, x, y, xg*100, r]], po: [[a, b] x6],
// pa: [[tent, cert], [tent, cert]], se: [[gol, def, mei, ata], [...]] } ; r: 0 gol, 1 defesa, 2 fora, 3 trave, 4 bloqueio, 5 perdido, 6 anulado
(() => {
  const esc = s => MB.esc(String(s == null ? "" : s));
  const RES = { gol: 0, defesa: 1, fora: 2, trave: 3, bloqueio: 4, perdido: 5 };
  const RES_TXT = ["gol", "defendido", "para fora", "na trave", "bloqueado", "perdido", "gol anulado"];
  const hsh = (a, b) => { let x = (a * 2654435761 + b * 97) >>> 0; x ^= x >>> 13; x = Math.imul(x, 1274126177) >>> 0; x ^= x >>> 16; return (x >>> 0) / 4294967296; };
  const setor = p => p === "GOL" ? 0 : ["ZAG", "LD", "LE", "ALD", "ALE", "LIB"].includes(p) ? 1 : ["ATA", "PD", "PE", "SA", "CA"].includes(p) ? 3 : 2;
  const coletar = P => P && P.t && (P.t[0].humano || P.t[1].humano);
  const D = P => P.dados = P.dados || { ch: [], po: [[0, 0], [0, 0], [0, 0], [0, 0], [0, 0], [0, 0]], pa: [[0, 0], [0, 0]], n: 0 };

  MB.aoChute = (P, at, d) => {
    if (!coletar(P) || !d) return;
    const dd = D(P), k = ++dd.n, g = (P.jogo && P.jogo.id) || 0, h1 = hsh(g + k, 1), h2 = hsh(g + k, 2);
    const xg = MB.clamp(+d.xg || 0, 0, 0.95);
    let dist;
    if (d.origem === "penalti") dist = 11;
    else if (d.cab) dist = 5 + h1 * 7;
    else if (d.longe) dist = 19 + h1 * 11;
    else if (d.origem === "falta") dist = 18 + h1 * 9;
    else dist = MB.clamp(7 + (0.5 - Math.min(xg, 0.5)) * 22 + (h1 - 0.5) * 4, 6, 19);
    const ang = d.origem === "penalti" ? 0 : (h2 - 0.5) * (dist < 9 ? 1.3 : 1.6);
    const x = 105 - dist * Math.cos(ang), y = MB.clamp(34 + dist * Math.sin(ang), 4, 64);
    dd.ch.push([at, P.min, +(at ? 105 - x : x).toFixed(1), +y.toFixed(1), Math.round(xg * 100), RES[d.res] != null ? RES[d.res] : 2, d.id]);
  };

  // posse por periodo de 15 min e passes (estimativa pelo tempo de bola e pela instrucao de passe)
  const minOrig = MB.simularMinuto;
  MB.simularMinuto = function (P) {
    if (!coletar(P) || P.fim) return minOrig.apply(this, arguments);
    const p0 = P.st.posse[0], p1 = P.st.posse[1];
    const r = minOrig.apply(this, arguments);
    const d0 = P.st.posse[0] - p0, d1 = P.st.posse[1] - p1;
    if (Number.isFinite(d0) && Number.isFinite(d1) && d0 + d1 > 0) {
      const dd = D(P), m = P.min, k = P.periodo === 1 ? Math.min(2, Math.floor((m - 1) / 15)) : MB.clamp(Math.floor((m - 1) / 15), 3, 5);
      dd.po[k][0] += d0; dd.po[k][1] += d1;
      for (const i of [0, 1]) {
        const tm = P.t[i], share = (i ? d1 : d0) / (d0 + d1);
        if (!tm._pq) { const em = tm.campo.filter(x => !x.saiu).map(x => MB.attr(P.S.jogadores[x.id], "passe")); tm._pq = em.length ? MB.avg(em) : 11; }
        const kp = tm.ins && tm.ins.passe === "curto" ? 1.25 : tm.ins && tm.ins.passe === "direto" ? 0.75 : 1;
        const acc = MB.clamp(0.6 + tm._pq / 20 * 0.3 + (kp > 1 ? 0.04 : kp < 1 ? -0.05 : 0), 0.6, 0.93);
        const n = share * 9.2 * kp;
        dd.pa[i][0] += n; dd.pa[i][1] += n * acc;
      }
    }
    return r;
  };

  // grava no jogo
  const finOrig = MB.finalizarPartida;
  MB.finalizarPartida = function (S, P) {
    const r = finOrig.apply(this, arguments);
    try {
      if (coletar(P) && P.jogo) {
        const dd = D(P);
        for (const c of dd.ch) if (c[5] === 0 && !P.gols.some(z => z.t === c[0] && z.j === c[6] && Math.abs(z.min - c[1]) <= 1)) c[5] = 6;   // gol anulado (VAR)
        const se = P.t.map(tm => { const s = [[], [], [], []]; for (const x of tm.campo) if (Number.isFinite(x.nota) && (!x.ent || x.ent < 88)) s[setor(x.pos)].push(x.nota); return s.map(a => a.length ? +MB.avg(a).toFixed(1) : null); });
        P.jogo.dados = { ch: dd.ch, po: dd.po.map(([a, b]) => a + b > 0 ? [Math.round(100 * a / (a + b)), 100 - Math.round(100 * a / (a + b))] : null), pa: dd.pa.map(([t, c]) => [Math.round(t), Math.round(c)]), se };
        MB._dadosUlt = P.jogo.id;
      }
    } catch (e) { }
    return r;
  };

  MB.xgDoJogo = g => { const d = g && g.dados; if (!d) return null; const x = [0, 0]; for (const c of d.ch) x[c[0]] += c[4] / 100; return x; };

  // ---- desenho ----
  MB.htmlDadosPartida = (S, g) => {
    const d = g && g.dados; if (!d) return "";
    const A = S.clubes[g.m], B = S.clubes[g.v], xg = MB.xgDoJogo(g), f = v => v.toFixed(2).replace(".", ",");
    const nmJ = id => S.jogadores[id] ? MB.apelido(S.jogadores[id].n) : "";
    const pts = d.ch.map(c => { const r = 1.1 + c[4] / 100 * 3.2, cls = `dp-c t${c[0]} r${c[5]}`;
      return `<circle class="${cls}" cx="${c[2]}" cy="${c[3]}" r="${r.toFixed(2)}"><title>${c[1]}' ${esc(nmJ(c[6]))}: ${RES_TXT[c[5]]} (xG ${f(c[4] / 100)})</title></circle>`; }).join("");
    const campo = `<svg class="dp-campo" viewBox="-2 -2 109 72" role="img" aria-label="Mapa de chutes">
      <rect x="0" y="0" width="105" height="68" class="dp-gr"/><line x1="52.5" y1="0" x2="52.5" y2="68" class="dp-l"/><circle cx="52.5" cy="34" r="9.15" class="dp-l"/>
      <rect x="0" y="13.84" width="16.5" height="40.32" class="dp-l"/><rect x="88.5" y="13.84" width="16.5" height="40.32" class="dp-l"/>
      <rect x="0" y="24.84" width="5.5" height="18.32" class="dp-l"/><rect x="99.5" y="24.84" width="5.5" height="18.32" class="dp-l"/>
      <rect x="-1.5" y="30.34" width="1.5" height="7.32" class="dp-gol"/><rect x="105" y="30.34" width="1.5" height="7.32" class="dp-gol"/>${pts}</svg>`;
    const per = ["0–15", "16–30", "31–45", "46–60", "61–75", "76–90"];
    const posse = `<div class="dp-posse">${d.po.map((p, i) => p ? `<div title="${per[i]}': ${p[0]}% x ${p[1]}%"><i class="t0" style="height:${p[0]}%"></i><i class="t1" style="height:${p[1]}%"></i><span>${per[i]}</span></div>` : `<div class="vazio"><span>${per[i]}</span></div>`).join("")}</div>`;
    const pc = i => d.pa[i][0] ? Math.round(100 * d.pa[i][1] / d.pa[i][0]) : 0;
    const linha = (rot, a, b, dec) => `<tr><td class="num">${a}</td><td class="suave">${rot}</td><td class="num">${b}</td></tr>`;
    const nt = v => v == null ? "–" : String(v.toFixed(1)).replace(".", ",");
    const SET = ["Goleiro", "Defesa", "Meio", "Ataque"];
    return `<div class="card dp"><h3>Dados da partida</h3>
      <div class="dp-leg peq"><span><i class="dp-b t0"></i>${esc(A.curto)} ataca para a direita</span><span><i class="dp-b t1"></i>${esc(B.curto)} ataca para a esquerda</span><span class="suave">círculo maior = chance melhor · cheio = gol · contorno = fora, bloqueado ou anulado</span></div>
      ${campo}
      <div class="dp-col"><table class="dp-tab"><thead><tr><th class="num">${esc(A.curto)}</th><th></th><th class="num">${esc(B.curto)}</th></tr></thead>
        ${linha("Gols esperados (xG)", f(xg[0]), f(xg[1]))}${linha("Passes (estimativa)", d.pa[0][0], d.pa[1][0])}${linha("Passes certos", pc(0) + "%", pc(1) + "%")}
        ${SET.map((s, i) => linha("Nota média: " + s.toLowerCase(), nt(d.se[0][i]), nt(d.se[1][i]))).join("")}</table>
      <div><div class="peq suave" style="margin-bottom:4px">Posse por período (${esc(A.curto)} embaixo)</div>${posse}</div></div>
      <p class="peq suave dp-nota">xG: a soma da chance de gol de cada finalização. Passes são estimados pelo tempo de bola e pelo estilo de passe.</p></div>`;
  };

  if (typeof document !== "undefined") document.addEventListener("DOMContentLoaded", () => {
    const T = MB.telas, U = MB.ui; if (!T || !U || T._dp) return; T._dp = true;
    const sumOrig = T.sumula;
    if (sumOrig) T.sumula = function (id) {
      const r = sumOrig.apply(this, arguments);
      try {
        const s = MB.app.S, g = s && s.jogos[id], box = document.querySelector("#modal-conteudo .sumula");
        if (g && g.dados && box && !box.querySelector(".dp")) { const bt = box.lastElementChild; bt.insertAdjacentHTML("beforebegin", MB.htmlDadosPartida(s, g)); }
      } catch (e) { }
      return r;
    };
    const modOrig = U.modal;
    U.modal = function () {
      const r = modOrig.apply(this, arguments);
      try {
        const bt = document.getElementById("pj-col"), s = MB.app.S, g = s && MB._dadosUlt != null && s.jogos[MB._dadosUlt];
        if (bt && g && g.dados && !document.querySelector("#modal-conteudo .dp")) bt.parentElement.insertAdjacentHTML("beforebegin", `<details class="dp-det"><summary>Dados da partida: mapa de chutes, xG, passes e posse por período</summary>${MB.htmlDadosPartida(s, g)}</details>`);
      } catch (e) { }
      return r;
    };
  });
})();

// =====================================================================
//  9) GRITOS DA BEIRA DO CAMPO  e  18) TORCIDA QUE EMPURRA
// =====================================================================
// Efeitos temporarios na forca do time (tm.r) por cima do MB.recalcular: tm._efs = [{ate, att, mid, def, k}].
// 9: o usuario grita (fila tm.cmds {tipo:"grito"}, aplicada no proximo minuto simulado, como as outras instrucoes).
//    O time responde ou nao conforme a moral media, um lider em campo e o excesso de gritos. Intervalo minimo de 8 minutos.
// 18: em casa (campo nao neutro), a partir dos 70' com o time da casa empatando ou perdendo por 1, a torcida empurra
//    (ataque +3% a +9%, conforme a lotacao). Perdendo por 3 ou mais depois dos 60', a torcida vaia (meio -2%).
//    "Chamar a torcida" (grito so em casa) antecipa o empurrao por 10 minutos.
//    Som: reacao "entrada" (torcida crescendo) ou "vaia", pelo canal unico de reacoes; nada de fogos, cornetas ou som novo.
(() => {
  const GRITOS = {
    cima: { rot: "Pra cima!", dica: "Mais gente no ataque por 10 minutos (ataque +12%, defesa −6%).", ef: { att: 1.12, mid: 1, def: 0.94 }, fala: "Pra cima! Vamos pra cima deles!", ok: "e o time se lança ao ataque", no: "mas o time não muda o ritmo" },
    segura: { rot: "Segura!", dica: "Atenção atrás por 10 minutos (defesa +12%, ataque −8%).", ef: { att: 0.92, mid: 1, def: 1.12 }, fala: "Concentração! Fecha esse meio, segura!", ok: "e a equipe recua as linhas", no: "mas a defesa segue desatenta" },
    toca: { rot: "Toca a bola!", dica: "Mais posse por 10 minutos (meio +10%, ataque −3%).", ef: { att: 0.97, mid: 1.1, def: 1 }, fala: "Calma! Toca a bola, sem pressa!", ok: "e o time passa a trabalhar a bola", no: "mas o time segue afobado" },
    raca: { rot: "Mais raça!", dica: "Mais entrega por 10 minutos (tudo +5%). Rende o dobro quando o time está atrás no placar.", ef: { att: 1.05, mid: 1.05, def: 1.05 }, fala: "Mais raça! Cada dividida é a última!", ok: "e os jogadores aceleram nas divididas", no: "mas o time parece cansado" },
    torcida: { rot: "Chamar a torcida", dica: "Só em casa: você pede apoio à arquibancada e a torcida empurra o time por 10 minutos.", ef: null, fala: "", ok: "", no: "" }
  };
  MB.GRITOS = GRITOS;
  const INTERVALO = 8, DUR = 10;
  const humano = P => P && P.t && (P.t[0].humano || P.t[1].humano);
  const nomeTec = (P, tm) => { if (P.sala && tm) return P.S.clubes[tm.id].tecnico; const t = P.S && P.S.tecnico; return t && t.nome ? t.nome : "o técnico"; };
  const evento = (P, at, txt, extra) => { if (MB.lanceVAR && P.texto) MB.lanceVAR(P, Object.assign({ tipo: "ambiente", t: at, imp: 1, txt }, extra || {})); };
  const lotacao = P => { const c = P.S.clubes[P.jogo.m]; return c && c.cap && P.publico ? MB.clamp(P.publico / c.cap, 0, 1) : 0.5; };

  // aplica os efeitos ativos depois de cada recalculo
  const recOrig = MB.recalcular;
  MB.recalcular = function (P) {
    const r = recOrig.apply(this, arguments);
    try {
      for (const tm of P.t || []) {
        const efs = (tm._efs || []).filter(e => e.ate >= P.min);
        tm._efs = efs;
        if (!efs.length || !tm.r) continue;
        for (const e of efs) { tm.r.att *= e.att; tm.r.mid *= e.mid; tm.r.def *= e.def; }
      }
    } catch (e) { }
    return r;
  };
  const addEf = (P, tm, ef, k) => { tm._efs = (tm._efs || []).filter(e => e.k !== k); tm._efs.push(Object.assign({ ate: P.min + DUR, k }, ef)); MB.recalcular(P); };

  // grito: resposta do time
  MB.gritar = (P, lado, tipo) => {
    const tm = P.t[lado], G = GRITOS[tipo];
    if (!G || P.fim) return { ok: false, msg: "Grito inválido." };
    if (tm._gritoProx != null && P.min < tm._gritoProx) return { ok: false, msg: `Espere até os ${tm._gritoProx}' para gritar de novo.` };
    if (tipo === "torcida" && (P.jogo.neutro || lado !== 0)) return { ok: false, msg: "Só dá para chamar a torcida jogando em casa." };
    tm.cmds.push({ tipo: "grito", g: tipo });
    tm._gritoProx = P.min + INTERVALO;
    return { ok: true, msg: "Recado dado." };
  };
  function aplicarGrito(P, tm, tipo) {
    const G = GRITOS[tipo], lado = tm.lado != null ? tm.lado : P.t.indexOf(tm);
    tm._gritos = (tm._gritos || 0) + 1;
    if (tipo === "torcida") {
      const lot = lotacao(P), f = 0.04 + 0.08 * lot;
      addEf(P, tm, { att: 1 + f, mid: 1 + f / 2, def: 1 }, "torcida");
      evento(P, lado, `${nomeTec(P)} vira para a arquibancada e pede apoio. ${lot > 0.7 ? "O estádio inteiro levanta e canta junto!" : lot > 0.4 ? "A torcida responde e o barulho aumenta." : "Os poucos torcedores presentes tentam ajudar."}`, { torcida: lot > 0.4 ? "empurra" : null });
      return;
    }
    const em = tm.campo.filter(x => !x.saiu).map(x => P.S.jogadores[x.id]).filter(Boolean);
    const moral = em.length ? MB.avg(em.map(j => Number.isFinite(j.moral) ? j.moral : 65)) : 65;
    const lider = em.some(j => MB.attr(j, "lider") >= 14);
    const atras = P.placar[lado] < P.placar[1 - lado];
    let p = 0.5 + (moral - 60) / 80 + (lider ? 0.1 : 0) - Math.max(0, tm._gritos - 4) * 0.12;
    if (tipo === "raca" && atras) p += 0.1;
    p = MB.clamp(p, 0.2, 0.92);
    const ok = MB.rnd() < p;
    tm._gritoRes = (tm._gritoRes || []).concat([[P.min, tipo, ok]]);
    if (ok) {
      let ef = G.ef;
      if (tipo === "raca" && !atras) ef = { att: 1.025, mid: 1.025, def: 1.025 };
      addEf(P, tm, ef, "grito");
    }
    evento(P, lado, `Na beira do campo, ${nomeTec(P, tm)} grita: "${G.fala}" ${ok ? "O recado chega " + G.ok : "O grito ecoa, " + G.no}.`);
  }

  // torcida da casa (18) e processamento da fila de gritos (9), minuto a minuto
  const minOrig = MB.simularMinuto;
  MB.simularMinuto = function (P) {
    if (!humano(P) || P.fim) return minOrig.apply(this, arguments);
    const gritos = [];
    for (const tm of P.t) if (tm.cmds && tm.cmds.some(c => c.tipo === "grito")) { for (const c of tm.cmds) if (c.tipo === "grito") gritos.push([tm, c.g]); tm.cmds = tm.cmds.filter(c => c.tipo !== "grito"); }
    const antes = (P.t[0]._efs || []).length + (P.t[1]._efs || []).length;
    const r = minOrig.apply(this, arguments);
    try {
      for (const [tm, g] of gritos) aplicarGrito(P, tm, g);
      // efeitos vencidos: recalcula para tirar o bonus
      const vivos = P.t.reduce((n, tm) => n + (tm._efs || []).filter(e => e.ate >= P.min).length, 0);
      if (vivos < antes) MB.recalcular(P);
      if (!P.jogo.neutro && P.periodo === 2) {
        const casa = P.t[0], dif = P.placar[0] - P.placar[1], lot = lotacao(P);
        if (P.min >= 70 && (dif === 0 || dif === -1) && !casa._empurrou && lot >= 0.3) {
          casa._empurrou = P.min;
          addEf(P, casa, { att: 1 + 0.03 + 0.06 * lot, mid: 1 + 0.02 * lot, def: 1, ate: 999 }, "empurra");
          casa._efs.find(e => e.k === "empurra").ate = 999;
          MB.recalcular(P);
          evento(P, 0, lot > 0.75 ? `A arquibancada do ${P.S.clubes[casa.id].curto} explode em canto. A torcida empurra o time para cima nesta reta final!`
            : `A torcida do ${P.S.clubes[casa.id].curto} se levanta e passa a cantar mais alto, pedindo o ${dif === 0 ? "gol da vitória" : "empate"}.`, { torcida: "empurra" });
        }
        if (casa._empurrou && casa._efs && casa._efs.some(e => e.k === "empurra") && dif > 0) { casa._efs = casa._efs.filter(e => e.k !== "empurra"); MB.recalcular(P); }
        if (P.min >= 60 && dif <= -3 && !casa._vaiou && lot >= 0.3) {
          casa._vaiou = P.min;
          addEf(P, casa, { att: 1, mid: 0.98, def: 1 }, "vaia");
          casa._efs.find(e => e.k === "vaia").ate = 999;
          MB.recalcular(P);
          evento(P, 0, `Vaias no estádio. A torcida do ${P.S.clubes[casa.id].curto} perdeu a paciência, e o time sente o peso.`, { torcida: "vaia" });
        }
      }
    } catch (e) { }
    return r;
  };

  // ---- tela da partida: linha de gritos + som da torcida ----
  if (typeof document !== "undefined") document.addEventListener("DOMContentLoaded", () => {
    const U = MB.ui; if (!U || U._grito) return; U._grito = true;
    const telaOrig = U.tela;
    U.tela = function () {
      const r = telaOrig.apply(this, arguments);
      try { montar(); } catch (e) { }
      return r;
    };
    let timer = null, vistos = 0;
    function montar() {
      const ctr = document.querySelector(".placar-vivo.tv .controles");
      if (!ctr || document.getElementById("g-grito") || !MB.partida || !MB.partida._estado) return;
      const M = MB.partida._estado(); if (!M || !M.P) return;
      const casa = M.lado === 0 && !M.jogo.neutro;
      ctr.insertAdjacentHTML("afterend", `<div class="gr-linha" id="g-grito"><span class="gr-tit">Gritos da beira do campo</span>${Object.entries(GRITOS).filter(([k]) => k !== "torcida" || casa).map(([k, G]) => `<button class="btn sec mini" data-g="${k}" title="${G.dica}">${G.rot}</button>`).join("")}<span class="gr-esp peq suave"></span></div>`);
      document.querySelectorAll("#g-grito button").forEach(b => b.onclick = () => {
        const M2 = MB.partida._estado(); if (!M2) return;
        const r = MB.gritar(M2.P, M2.lado, b.dataset.g);
        MB.ui.aviso(r.ok ? `${GRITOS[b.dataset.g].rot} O time ouve no próximo lance.` : r.msg);
        atualizar();
      });
      vistos = M.mostrados || 0;
      clearInterval(timer); timer = setInterval(() => { if (!document.getElementById("g-grito")) { clearInterval(timer); return; } atualizar(); somTorcida(); }, 500);
    }
    function atualizar() {
      const M = MB.partida._estado(); if (!M) return;
      const tm = M.P.t[M.lado], esp = tm._gritoProx != null && M.P.min < tm._gritoProx, fim = M.P.fim;
      document.querySelectorAll("#g-grito button").forEach(b => b.disabled = esp || fim);
      const s = document.querySelector("#g-grito .gr-esp"); if (s) s.textContent = fim ? "" : esp ? `próximo grito aos ${tm._gritoProx}'` : "";
    }
    function somTorcida() {
      const M = MB.partida._estado(); if (!M || !MB.audio || !MB.audio.reacao) return;
      const ev = M.P.ev;
      while (vistos < Math.min(M.mostrados || 0, ev.length)) {
        const e = ev[vistos++];
        if (e.torcida && MB.audio.torcida !== false && !M.jogo.neutro) MB.audio.reacao(e.torcida === "vaia" ? "vaia" : "entrada");
      }
    }
  });
})();

// =====================================================================
//  19) DESAFIO ENTRE AMIGOS POR ARQUIVO
// =====================================================================
// Exporta o elenco + tatica + escalacao + ordens num arquivo .json; o amigo importa e joga um amistoso ao vivo contra
// esse time, que joga com a tatica exportada (sem a variacao da IA). A partida roda numa COPIA do save (MB.app.S e trocado
// pela copia durante o jogo e o salvamento automatico fica desligado): a carreira nao muda em nada. Ranking local em
// localStorage "mb-desafios"; times importados em "mb-desafios-times" (ate 12).
(() => {
  const esc = s => MB.esc(String(s == null ? "" : s));
  const limpa = (v, max) => String(v == null ? "" : v).replace(/<[^>]*>/g, "").replace(/[<>"`]/g, "").replace(/\s+/g, " ").trim().slice(0, max);
  const GID = 990001, JBASE = 99000000;
  if (MB.COMP_NOMES && !MB.COMP_NOMES.AMI) MB.COMP_NOMES.AMI = "Amistoso";   // faixa do placar e sumula
  const CHAVES_J = ["n", "i", "nac", "p", "alt", "ca", "pa", "num", "a", "_at", "pe", "estim", "estimR6", "ovrIni"];
  const mem = {};
  const LS = { get: k => { try { return JSON.parse((typeof localStorage !== "undefined" ? localStorage.getItem(k) : mem[k]) || "null"); } catch (e) { return null; } },
    set: (k, v) => { const s = JSON.stringify(v); if (typeof localStorage !== "undefined") localStorage.setItem(k, s); else mem[k] = s; } };
  const conf = s => { let h = 2166136261; for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619) >>> 0; } return h.toString(36); };

  MB.exportarDesafio = S => {
    const c = S.clubes[S.clubeId]; let esc0 = (c.escalacao || []).filter(id => S.jogadores[id] && S.jogadores[id].c === c.id);
    if (esc0.length !== 11) esc0 = (MB.autoEscalar(S, c.id) || []).filter(Boolean);   // sem escalacao salva (ou titular vendido): vai a do auxiliar
    const el = MB.elenco(S, c.id).filter(j => !j.emp || j.emp.dono !== c.id);
    const ord = el.sort((a, b) => (esc0.includes(b.id) ? 1 : 0) - (esc0.includes(a.id) ? 1 : 0) || MB.ovr(b) - MB.ovr(a)).slice(0, 30);
    const idx = new Map(ord.map((j, k) => [j.id, k]));
    const jogadores = ord.map(j => { const o = {}; for (const k of CHAVES_J) if (j[k] != null) o[k] = j[k]; return o; });
    const ordens = {}; for (const [id, o] of Object.entries(c.ordens || {})) if (idx.has(+id)) ordens[idx.get(+id)] = o;
    const corpo = { tipo: "manager-brasil-desafio", versao: 1, data: S.data, tecnico: limpa(S.tecnico && S.tecnico.nome, 40) || "Técnico",
      clube: { nome: c.nome, curto: c.curto, cor1: c.cor1, cor2: c.cor2, estadio: c.estadio, cap: c.cap, rep: c.rep, kit: c.kitEd || null },
      tatica: c.tatica, ordens, escalacao: esc0.filter(id => idx.has(id)).map(id => idx.get(id)), jogadores };
    corpo.conf = conf(JSON.stringify([corpo.clube, corpo.tatica, corpo.jogadores, corpo.escalacao]));
    return corpo;
  };

  MB.validarDesafio = p => {
    if (!p || p.tipo !== "manager-brasil-desafio" || !Array.isArray(p.jogadores)) return { ok: false, msg: "Este arquivo não é um desafio do Manager Brasil." };
    if (p.jogadores.length < 16) return { ok: false, msg: "O time do arquivo tem menos de 16 jogadores." };
    const alterado = p.conf !== conf(JSON.stringify([p.clube, p.tatica, p.jogadores, p.escalacao]));
    const cl = p.clube || {}, cor = v => /^#[0-9a-f]{3,8}$/i.test(String(v || "")) ? v : null;
    const num = (v, a, b, d) => Number.isFinite(+v) ? MB.clamp(+v, a, b) : d;
    const jog = p.jogadores.slice(0, 30).map(j => {
      const o = {}; for (const k of CHAVES_J) if (j[k] != null) o[k] = j[k];
      o.n = limpa(o.n, 40) || "Jogador"; o.nac = limpa(o.nac, 30) || "Brasil"; o.p = limpa(o.p, 4) || "MC";
      o.alt = Array.isArray(o.alt) ? o.alt.map(x => limpa(x, 4)).filter(Boolean).slice(0, 4) : [];
      o.i = num(o.i, 15, 45, 25); o.ca = num(o.ca, 1, 200, 80); o.pa = num(o.pa, 1, 200, o.ca); o.num = num(o.num, 0, 99, 0);
      o.a = Array.isArray(o.a) ? o.a.map(x => num(x, 1, 20, 8)) : null; if (!o.a) return null;
      if (o._at && typeof o._at === "object") { const t = {}; for (const [k, v] of Object.entries(o._at)) if (/^[a-z]{2,10}$/i.test(k)) t[k] = num(v, 1, 20, 8); o._at = t; } else delete o._at;
      o.pe = ["D", "E", "A"].includes(o.pe) ? o.pe : "D";
      return o;
    }).filter(Boolean);
    if (jog.length < 16) return { ok: false, msg: "Jogadores inválidos no arquivo." };
    const tat = p.tatica && typeof p.tatica === "object" ? JSON.parse(JSON.stringify(p.tatica, (k, v) => typeof v === "string" ? limpa(v, 30) : v)) : { form: "4-3-3", estilo: "eq" };
    const ordens = {}; for (const [k, v] of Object.entries(p.ordens || {})) if (+k >= 0 && +k < jog.length && v && typeof v === "object") ordens[+k] = JSON.parse(JSON.stringify(v, (kk, vv) => typeof vv === "string" ? limpa(vv, 20) : vv));
    const t = { tecnico: limpa(p.tecnico, 40) || "Amigo", data: limpa(p.data, 10), alterado,
      clube: { nome: limpa(cl.nome, 50) || "Time do amigo", curto: limpa(cl.curto, 24) || limpa(cl.nome, 24) || "Amigo", cor1: cor(cl.cor1) || "#444444", cor2: cor(cl.cor2) || "#ffffff",
        estadio: limpa(cl.estadio, 50), cap: num(cl.cap, 1000, 120000, 30000), rep: num(cl.rep, 100, 10000, 5000), kit: Array.isArray(cl.kit) ? cl.kit.map(x => limpa(x, 12)).slice(0, 4) : null },
      tatica: tat, ordens, escalacao: Array.isArray(p.escalacao) ? p.escalacao.filter(k => Number.isInteger(k) && k >= 0 && k < jog.length).slice(0, 11) : [], jogadores: jog };
    t.chave = (t.tecnico + "|" + t.clube.nome).toLowerCase();
    return { ok: true, time: t };
  };

  // monta a copia do save com o time do amigo e o jogo
  MB.prepararDesafio = (S, t, opts = {}) => {
    const Sd = typeof structuredClone === "function" ? structuredClone(S) : JSON.parse(JSON.stringify(S));
    const meu = Sd.clubes[Sd.clubeId];
    if (!meu.escalacao || meu.escalacao.length !== 11) meu.escalacao = MB.autoEscalar(Sd, Sd.clubeId);
    const base = MB.elenco(Sd, Sd.clubeId)[0], estZero = {}; if (base && base.est) for (const k of Object.keys(base.est)) estZero[k] = typeof base.est[k] === "number" ? 0 : Array.isArray(base.est[k]) ? [] : base.est[k];
    const ids = t.jogadores.map((j, k) => JBASE + k);
    t.jogadores.forEach((j, k) => { Sd.jogadores[ids[k]] = Object.assign({}, j, { id: ids[k], c: GID, cond: 100, moral: 75, lesao: 0, susp: 0, est: JSON.parse(JSON.stringify(estZero)), valor: 0, sal: 0 }); });
    const ordens = {}; for (const [k, o] of Object.entries(t.ordens)) ordens[ids[+k]] = o;
    Sd.clubes[GID] = { id: GID, nome: t.clube.nome, curto: t.clube.curto, div: "AMI", pais: "Amigo", rep: t.clube.rep, cor1: t.clube.cor1, cor2: t.clube.cor2,
      estadio: t.clube.estadio || "Campo do amigo", cap: t.clube.cap, tecnico: t.tecnico, hist: [], caixa: 0, humano: false, tatica: t.tatica, ordens, torcida: 50, fEco: 1,
      escalacao: t.escalacao.length === 11 ? t.escalacao.map(k => ids[k]) : null, kitEd: t.clube.kit && t.clube.kit.length >= 3 ? t.clube.kit : undefined, desafio: true };
    const fora = !!opts.fora;
    const g = { id: "desafio-" + Date.now(), m: fora ? GID : Sd.clubeId, v: fora ? Sd.clubeId : GID, comp: "AMI", fase: "Desafio entre amigos", data: Sd.data, neutro: false, desafio: t.chave, dz: { tecnico: t.tecnico, clube: t.clube.curto, cor1: t.clube.cor1, cor2: t.clube.cor2 } };
    Sd.jogos = Sd.jogos || {}; Sd.jogos[g.id] = g;
    MB.reindexar(Sd);   // o elenco do time do amigo precisa estar no indice por clube
    return { Sd, jogo: g };
  };

  // o time do amigo joga com a tatica exportada, sem a variacao da IA
  const novaOrig = MB.novaPartida;
  MB.novaPartida = function (S, jogo) {
    const P = novaOrig.apply(this, arguments);
    try {
      if (jogo && jogo.desafio) for (const tm of P.t) { const c = S.clubes[tm.id]; if (c && c.desafio) { tm.ins = MB.taticaPadrao(c.tatica); for (const x of tm.campo) if (c.ordens && c.ordens[x.id]) x.ord = Object.assign({}, c.ordens[x.id]); MB.recalcular(P); } }
    } catch (e) { }
    return P;
  };
  // resultado no ranking local; nada da carreira e tocado
  const finOrig = MB.finalizarPartida;
  MB.finalizarPartida = function (S, P) {
    const r = finOrig.apply(this, arguments);
    try { if (P.jogo && P.jogo.desafio) registrar(S, P.jogo); } catch (e) { }
    return r;
  };
  const depOrig = MB.depoisDoMeuJogo;
  MB.depoisDoMeuJogo = function (S, g) { if (g && g.desafio) return null; return depOrig.apply(this, arguments); };

  function registrar(S, g) {
    const t = g.dz || {};
    const eu = g.m === S.clubeId ? 0 : 1;
    MB.registrarDesafio({ chave: g.desafio, tecnico: t.tecnico, clube: t.clube, cor1: t.cor1, cor2: t.cor2, meu: S.clubes[S.clubeId].curto, gp: eu ? g.gv : g.gm, gc: eu ? g.gm : g.gv, fora: !!eu });
  }
  // tambem recebe os jogos que os amigos fizeram pelo link (online.js)
  MB.registrarDesafio = t => {
    const chave = t.chave || (t.tecnico + "|" + t.clube).toLowerCase(), meus = t.gp, deles = t.gc;
    const rk = LS.get("mb-desafios") || { tab: {}, hist: [] };
    const e = rk.tab[chave] = rk.tab[chave] || { tecnico: t.tecnico || "Amigo", clube: t.clube || "Amigo", cor1: t.cor1 || "#444", cor2: t.cor2 || "#fff", j: 0, v: 0, e: 0, d: 0, gp: 0, gc: 0 };
    e.j++; e.gp += meus; e.gc += deles; if (meus > deles) e.v++; else if (meus < deles) e.d++; else e.e++;
    rk.hist.unshift({ data: new Date().toISOString().slice(0, 10), chave, meu: t.meu, adv: e.clube, tecnico: e.tecnico, p: [meus, deles], casa: !t.fora });
    rk.hist = rk.hist.slice(0, 30);
    LS.set("mb-desafios", rk);
  };
  MB.rankingDesafios = () => {
    const rk = LS.get("mb-desafios") || { tab: {}, hist: [] };
    return { lista: Object.entries(rk.tab).map(([k, e]) => Object.assign({ chave: k, pts: e.v * 3 + e.e }, e)).sort((a, b) => b.pts - a.pts || (b.gp - b.gc) - (a.gp - a.gc) || b.gp - a.gp), hist: rk.hist };
  };
  MB.guardarTimeDesafio = t => { const ts = (LS.get("mb-desafios-times") || []).filter(x => x.chave !== t.chave); ts.unshift(t); LS.set("mb-desafios-times", ts.slice(0, 12)); };
  MB.timesDesafio = () => LS.get("mb-desafios-times") || [];

  // ---------------- tela ----------------
  if (typeof document === "undefined" || !MB.app) return;
  const forca = t => { const o = t.jogadores.map(j => MB.ovr(j)).sort((a, b) => b - a).slice(0, 11); return Math.round(MB.avg(o)); };
  const baixar = (nome, obj) => { const b = new Blob([JSON.stringify(obj)], { type: "application/json" }); const a = document.createElement("a"); a.href = URL.createObjectURL(b); a.download = nome; document.body.appendChild(a); a.click(); setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 500); };
  const ler = () => new Promise(res => { const inp = document.createElement("input"); inp.type = "file"; inp.accept = ".json,application/json";
    inp.onchange = () => { const f = inp.files[0]; if (!f) return res(null); if (f.size > 1e6) { MB.ui.aviso("Arquivo grande demais para um desafio."); return res(null); }
      const r = new FileReader(); r.onload = () => { try { res(JSON.parse(r.result)); } catch (e) { res(undefined); } }; r.readAsText(f); }; inp.click(); });
  let real = null, salvarReal = null;
  function jogar(t, fora) {
    const S = MB.app.S; if (!S) return;
    if (MB.partida.emAndamento()) return MB.ui.aviso("Já há uma partida em andamento.");
    const { Sd, jogo } = MB.prepararDesafio(S, t, { fora });
    real = S; salvarReal = MB.app.salvarAuto;
    MB.app.salvarAuto = () => { };   // nada do amistoso vai para o save
    MB.app.S = Sd; MB._desafioAtivo = true;
    MB.partida.iniciar(Sd, jogo);
  }
  function restaurar() {
    if (!MB._desafioAtivo) return;
    MB._desafioAtivo = false; MB.app.S = real; MB.app.salvarAuto = salvarReal; real = null;
    try { MB.app.atualizarTopo && MB.app.atualizarTopo(); } catch (e) { }
  }
  function tela() {
    const S = MB.app.S, c = S.clubes[S.clubeId], rk = MB.rankingDesafios(), ts = MB.timesDesafio();
    MB.ui.tela(`<h1>Desafio entre amigos</h1>
      <p class="suave">Mande o seu time para um amigo, por link ou por arquivo. Ele enfrenta o seu ${esc(c.curto)} num amistoso, com a sua tática e a sua escalação. O amistoso não conta para a carreira: ninguém se cansa, se machuca ou ganha cartão.</p>
      <div class="grade g2 dz-topo">
        <div class="card"><h3>Mandar o meu time</h3><p class="peq">${MB.ui.escudo(c, 28)} <b>${esc(c.nome)}</b> · ${esc(c.tatica && c.tatica.form || "")} · força média ${Math.round(MB.avg(MB.elenco(S, c.id).map(MB.ovr).sort((a, b) => b - a).slice(0, 11)))}</p>
          <p class="peq suave">Vai no arquivo: até 30 jogadores, a escalação, a formação, as instruções e as ordens individuais. Salário, contrato e finanças não vão.</p>
          <button class="btn" id="dz-exp">Exportar arquivo do desafio</button></div>
        <div class="card"><h3>Enfrentar o time de um amigo</h3><p class="peq suave">Abra o arquivo que o seu amigo mandou (termina em <b>.json</b>).</p>
          <button class="btn" id="dz-imp">Importar arquivo</button><div id="dz-prev"></div></div>
      </div>
      ${ts.length ? `<div class="card"><h3>Times importados</h3><table class="tabela dz-times"><thead><tr><th>Time</th><th>Técnico</th><th>Formação</th><th class="num">Força</th><th></th></tr></thead><tbody>
        ${ts.map((t, k) => `<tr><td><span class="dz-cor" style="background:${t.clube.cor1};border-color:${t.clube.cor2}"></span> <b>${esc(t.clube.curto)}</b>${t.alterado ? ' <span class="tag-venda" title="O arquivo foi mexido depois de exportado">alterado</span>' : ""}</td><td>${esc(t.tecnico)}</td><td>${esc(t.tatica.form || "")}</td><td class="num">${forca(t)}</td>
          <td class="dz-bts"><button class="btn mini" data-j="${k}">Jogar em casa</button><button class="btn sec mini" data-f="${k}">Jogar fora</button><button class="btn sec mini" data-x="${k}" title="Tirar da lista">✕</button></td></tr>`).join("")}</tbody></table></div>` : ""}
      <div class="card"><h3>Ranking de desafios</h3>${rk.lista.length ? `<table class="tabela"><thead><tr><th>#</th><th>Adversário</th><th class="num">P</th><th class="num">J</th><th class="num">V</th><th class="num">E</th><th class="num">D</th><th class="num">GP</th><th class="num">GC</th></tr></thead><tbody>
        ${rk.lista.map((e, k) => `<tr><td>${k + 1}º</td><td><span class="dz-cor" style="background:${esc(e.cor1)};border-color:${esc(e.cor2)}"></span> ${esc(e.clube)} <small class="suave">${esc(e.tecnico)}</small></td><td class="num"><b>${e.pts}</b></td><td class="num">${e.j}</td><td class="num">${e.v}</td><td class="num">${e.e}</td><td class="num">${e.d}</td><td class="num">${e.gp}</td><td class="num">${e.gc}</td></tr>`).join("")}</tbody></table>
        <p class="peq suave">Pontos do seu lado: vitória 3, empate 1.</p>
        <h4 style="margin:12px 0 6px">Últimos jogos</h4><ul class="dz-hist">${rk.hist.slice(0, 8).map(h => `<li><span class="suave">${h.data.split("-").reverse().join("/")}</span> ${h.casa ? `${esc(h.meu)} <b>${h.p[0]} x ${h.p[1]}</b> ${esc(h.adv)}` : `${esc(h.adv)} <b>${h.p[1]} x ${h.p[0]}</b> ${esc(h.meu)}`} <small class="suave">(${esc(h.tecnico)})</small></li>`).join("")}</ul>`
        : '<p class="peq suave">Nenhum desafio jogado ainda.</p>'}</div>`);
    document.getElementById("dz-exp").onclick = () => { const p = MB.exportarDesafio(S); baixar(`desafio_${(c.curto || "time").normalize("NFD").replace(/[^\w]+/g, "_")}_${S.data}.json`, p); MB.ui.aviso("Arquivo salvo na pasta de downloads. Mande para o seu amigo."); };
    document.getElementById("dz-imp").onclick = async () => {
      const p = await ler(); if (p === null) return;
      const v = MB.validarDesafio(p);
      if (!v.ok) return MB.ui.aviso(p === undefined ? "Não consegui ler o arquivo." : v.msg);
      MB.guardarTimeDesafio(v.time); tela();
      MB.ui.aviso(`${v.time.clube.curto}, de ${v.time.tecnico}, entrou na lista.${v.time.alterado ? " Atenção: o arquivo foi alterado depois de exportado." : ""}`);
    };
    document.querySelectorAll(".dz-times button").forEach(b => b.onclick = () => {
      const ts2 = MB.timesDesafio();
      if (b.dataset.x != null) { ts2.splice(+b.dataset.x, 1); LS.set("mb-desafios-times", ts2); return tela(); }
      const t = ts2[+(b.dataset.j != null ? b.dataset.j : b.dataset.f)]; if (t) jogar(t, b.dataset.f != null);
    });
  }
  MB.telaDesafios = tela; MB.jogarDesafio = jogar; MB.encerrarDesafio = restaurar;   // online.js embrulha a tela e usa os outros dois
  const irOrig = MB.app.irPara;
  MB.app.irPara = k => {
    if (MB._desafioAtivo && !MB.partida.emAndamento()) { restaurar(); if (k === "painel") k = "desafios"; }
    if (k === "desafios") { if (MB.partida.emAndamento()) return MB.ui.aviso("A partida está em andamento."); irOrig("desafios"); MB.telaDesafios(); return; }
    irOrig(k);
  };
  // pos-jogo do desafio: sem coletiva
  document.addEventListener("DOMContentLoaded", () => {
    const U = MB.ui; if (!U || U._dz) return; U._dz = true;
    const modOrig = U.modal;
    U.modal = function () {
      const r = modOrig.apply(this, arguments);
      try { if (MB._desafioAtivo) { const col = document.getElementById("pj-col"), ok = document.getElementById("pj-ok"); if (col) col.style.display = "none"; if (ok) { ok.textContent = MB.online && MB.online.convidado ? "Continuar" : "Voltar aos desafios"; ok.classList.remove("sec"); } } } catch (e) { }
      return r;
    };
  });
  const menuOrig = MB.app.atualizarMenu;
  MB.app.atualizarMenu = () => {
    menuOrig();
    const ref = document.querySelector('#menu button[data-k="galeria"]') || document.querySelector('#menu button[data-k="treinadores"]');
    if (!ref || document.querySelector('#menu button[data-k="desafios"]')) return;
    const b = document.createElement("button");
    b.dataset.k = "desafios"; b.className = MB.app.atual === "desafios" ? "ativo" : "";
    b.innerHTML = `<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M14.5 17.5 3 6V3h3l11.5 11.5M13 19l6-6M16 16l4 4M19 21l2-2M9.5 17.5 21 6V3h-3L6.5 14.5M11 19l-6-6M8 16l-4 4M5 21l-2-2"/></svg><span>Desafios</span>`;
    b.onclick = () => MB.app.irPara("desafios");
    ref.after(b);
  };
})();
