// DESAFIO POR LINK (PROMPT_DEVS_online.md, etapa 1). Quem desafia toca em "Criar link": o time vai para /api/sala
// (netlify_funcoes/funcoes/salas.mjs) e sai um endereco .../?desafio=CODIGO. O amigo abre, escolhe o time dele (a carreira
// ou um clube pronto), joga, e o placar volta para quem criou. Usa a partida do gestao.js, secao 19 (MB.jogarDesafio).
(() => {
  if (typeof document === "undefined" || !MB.app) return;
  const O = MB.online = {}, SITE = "https://gleeful-lokum-7cd3c7.netlify.app/";
  const esc = s => MB.esc(String(s == null ? "" : s));
  const noSite = !!(MB.web && MB.web.ativo);
  const api = q => (noSite ? location.origin + "/" : SITE) + "api/sala" + (q || "");   // no PC o jogo fala com o site
  O.link = id => (noSite ? location.origin + location.pathname : SITE) + "?desafio=" + id;
  const LS = { get: (k, d) => { try { return JSON.parse(localStorage.getItem(k)) || d; } catch (e) { return d; } }, set: (k, v) => localStorage.setItem(k, JSON.stringify(v)) };
  const uid = () => [...crypto.getRandomValues(new Uint8Array(12))].map(b => (b % 36).toString(36)).join("");
  const pedir = async (q, op = {}) => {
    const ctl = new AbortController(), tm = setTimeout(() => ctl.abort(), 12000);
    try {
      const r = await fetch(api(q), Object.assign({ signal: ctl.signal }, op)), j = await r.json().catch(() => ({}));
      if (!r.ok) throw Object.assign(new Error(j.erro || "Não consegui falar com o site do jogo."), { status: r.status });
      return j;
    } catch (e) { if (e.status) throw e; throw new Error("Sem conexão com o site do jogo. Confira a internet e tente de novo."); } finally { clearTimeout(tm); }
  };
  const forca = t => Math.round(MB.avg(t.jogadores.map(j => MB.ovr(j)).sort((a, b) => b - a).slice(0, 11)));
  const links = () => LS.get("mb-desafio-links", []);

  // ---------------- quem desafia ----------------
  O.criar = async S => {
    const time = MB.exportarDesafio(S), r = await pedir("", { method: "POST", body: JSON.stringify({ time }) });
    const l = { id: r.id, token: r.token, clube: time.clube.curto, tecnico: time.tecnico, criada: Date.now(), vistos: [] };
    LS.set("mb-desafio-links", [l].concat(links()).slice(0, 10));
    return l;
  };
  // busca quem jogou contra os meus links; cada jogo entra uma vez no ranking (do meu ponto de vista)
  O.conferir = async () => {
    const novos = [];
    for (const l of links()) {
      let r;
      try { r = await pedir("?so=resultados&id=" + l.id); }
      catch (e) { if (e.status === 404) LS.set("mb-desafio-links", links().filter(x => x.id !== l.id)); continue; }
      const todos = links(), x = todos.find(y => y.id === l.id); if (!x) continue;
      for (const k of r.resultados) if (!x.vistos.includes(k.uid)) { x.vistos.push(k.uid); MB.registrarDesafio({ tecnico: k.tecnico, clube: k.clube, cor1: k.cor1, cor2: k.cor2, meu: l.clube, gp: k.gc, gc: k.gp }); novos.push(k); }
      x.jogos = r.resultados.length; LS.set("mb-desafio-links", todos);
    }
    return novos;
  };
  O.compartilhar = async l => {
    const url = O.link(l.id), txt = `${l.tecnico} desafiou você no Manager Brasil! Enfrente o ${l.clube}:`;
    const celular = matchMedia("(pointer: coarse)").matches;
    if (navigator.share && celular) { try { await navigator.share({ title: "Desafio no Manager Brasil", text: txt, url }); return; } catch (e) { if (e.name === "AbortError") return; } }
    MB.ui.modal(`<h2>Link do desafio</h2><p class="suave">Mande para o seu amigo. Ele abre no celular ou no PC, sem instalar nada.</p>
      <input id="on-url" readonly value="${esc(url)}" class="on-url"><div class="on-bts"><button class="btn" id="on-copiar">Copiar link</button><a class="btn sec" target="_blank" rel="noopener" href="https://wa.me/?text=${encodeURIComponent(txt + " " + url)}">Mandar pelo WhatsApp</a></div>`);
    const c = document.getElementById("on-url"); c.onclick = () => c.select();
    document.getElementById("on-copiar").onclick = async () => { try { await navigator.clipboard.writeText(url); } catch (e) { c.select(); document.execCommand("copy"); } MB.ui.aviso("Link copiado."); };
  };
  const card = () => {
    const ls = links();
    return `<div class="card on-card"><h3>Deixar o seu time para o amigo enfrentar sozinho</h3>
      <p class="peq suave"><b>Você não joga nem vê esta partida: recebe só o placar.</b> Serve para quando os dois não estão livres na mesma hora. O amigo abre o link, enfrenta o seu time comandado pelo computador, e o resultado volta para esta tela. O link vale 30 dias.</p>
      <div class="on-bts"><button class="btn sec" id="on-criar">Criar link sem mim</button>${ls.length ? '<button class="btn sec" id="on-ver">Ver novos resultados</button>' : ""}</div>
      ${ls.length ? `<ul class="on-links">${ls.map(l => `<li><span><b>${esc(l.clube)}</b> <small class="suave">${new Date(l.criada).toLocaleDateString("pt-BR")} · ${l.jogos ? `${l.jogos} ${l.jogos === 1 ? "jogo" : "jogos"}` : "ninguém jogou ainda"}</small></span>
        <span class="on-bts"><button class="btn mini" data-on-env="${l.id}">Mandar</button><button class="btn sec mini" data-on-fim="${l.id}">Encerrar</button></span></li>`).join("")}</ul>` : ""}</div>`;
  };
  const contar = n => MB.ui.aviso(n.length === 1 ? `${n[0].tecnico} jogou contra você: ${n[0].clube} ${n[0].gp} x ${n[0].gc}.` : `${n.length} jogos novos nos seus desafios.`);
  const telaOrig = MB.telaDesafios;
  MB.telaDesafios = function () {
    telaOrig.apply(this, arguments);
    const topo = document.querySelector(".dz-topo"); if (!topo) return;
    topo.insertAdjacentHTML("beforebegin", card());
    const tentar = async (b, f) => { b.disabled = true; try { await f(); } catch (e) { MB.ui.aviso(e.message); } b.disabled = false; };
    const by = id => document.getElementById(id), aqui = () => MB.app.atual === "desafios" && !MB.partida.emAndamento() && !O.convidado;
    by("on-criar").onclick = e => tentar(e.currentTarget, async () => { const l = await O.criar(MB.app.S); if (aqui()) MB.telaDesafios(); await O.compartilhar(l); });
    if (by("on-ver")) by("on-ver").onclick = e => tentar(e.currentTarget, async () => { const n = await O.conferir(); if (aqui()) MB.telaDesafios(); n.length ? contar(n) : MB.ui.aviso("Nenhum jogo novo."); });
    document.querySelectorAll("[data-on-env]").forEach(b => b.onclick = () => O.compartilhar(links().find(l => l.id === b.dataset.onEnv)));
    document.querySelectorAll("[data-on-fim]").forEach(b => b.onclick = () => tentar(b, async () => {
      const l = links().find(x => x.id === b.dataset.onFim);
      if (!l || !confirm("Encerrar este desafio? O link para de funcionar.")) return;
      try { await pedir("?id=" + l.id, { method: "DELETE", headers: { "x-token": l.token } }); } catch (e) { if (e.status !== 404) throw e; }
      LS.set("mb-desafio-links", links().filter(x => x.id !== l.id)); MB.telaDesafios();
    }));
  };

  // ---------------- quem foi desafiado ----------------
  // placar que nao chegou (sem internet no fim do jogo) fica guardado e vai na proxima vez
  O.enviarPendentes = async () => {
    let falta = LS.get("mb-desafio-envios", []);
    for (const e of falta.slice()) {
      try { await pedir("?r=1&id=" + e.id, { method: "POST", body: JSON.stringify(e.res) }); }
      catch (err) { if (!err.status || err.status >= 500 || err.status === 429) continue; }
      falta = LS.get("mb-desafio-envios", []).filter(x => x.res.uid !== e.res.uid); LS.set("mb-desafio-envios", falta);
    }
    return !falta.length;
  };
  const finOrig = MB.finalizarPartida;
  MB.finalizarPartida = function (S, P) {
    const r = finOrig.apply(this, arguments), C = O.convidado, g = P.jogo;
    if (C && g && g.desafio && C.jogo !== g.id) {
      C.jogo = g.id;
      const eu = g.m === S.clubeId ? 0 : 1, c = S.clubes[S.clubeId];
      C.placar = eu ? [g.gv, g.gm] : [g.gm, g.gv];
      LS.set("mb-desafio-envios", LS.get("mb-desafio-envios", []).concat({ id: C.id, res: { uid: uid(), tecnico: S.tecnico.nome, clube: c.curto, cor1: c.cor1, cor2: c.cor2, gp: C.placar[0], gc: C.placar[1] } }).slice(-20));
      C.envio = O.enviarPendentes().catch(() => false);
    }
    return r;
  };
  const limpar = () => { MB.app.S = null; MB.app.atual = null; MB.app.atualizarMenu(); MB.app.atualizarTopo(); };
  const sair = () => { O.convidado = null; if (MB.web) MB.web._dlgVoz = false; document.body.classList.remove("on-convite"); history.replaceState(null, "", location.pathname); limpar(); MB.telas.inicio(); };
  const palco = html => { document.body.classList.add("on-convite"); MB.ui.tela(`<div class="on-tela">${html}</div>`); };
  async function convite(id) {
    palco('<h1>Desafio</h1><p class="suave">Abrindo o desafio…</p>');
    let r, v;
    try { r = await pedir("?id=" + encodeURIComponent(id)); v = MB.validarDesafio(r.time); if (!v.ok) throw new Error("Este desafio está com defeito. Peça um link novo."); }
    catch (e) {
      palco(`<h1>Não deu para abrir o desafio</h1><p>${esc(e.message)}</p><div class="on-bts">${e.status ? "" : '<button class="btn" id="on-denovo">Tentar de novo</button>'}<button class="btn sec" id="on-sair">Ir para o jogo</button></div>`);
      const d = document.getElementById("on-denovo"); if (d) d.onclick = () => convite(id);
      document.getElementById("on-sair").onclick = sair; return;
    }
    O.convidado = { id, time: v.time, base: null };
    let saves = []; try { saves = await (await fetch("/api/saves")).json(); } catch (e) { }
    saves.sort((a, b) => b.quando - a.quando);
    const vistos = new Set(), car = saves.filter(s => { const k = s.meta.clube + "|" + s.meta.tecnico; return s.meta.clube && !vistos.has(k) && vistos.add(k); }).slice(0, 6);
    O.convidado.car = car; escolher();
  }
  const cabec = t => `<div class="on-adv"><span class="on-cam" style="background:${t.clube.cor1};border-color:${t.clube.cor2}"></span><div><small>${esc(t.tecnico)} desafiou você</small><h1>${esc(t.clube.curto)}</h1><p class="suave">${esc(t.tatica.form || "")} · força ${forca(t)}</p></div></div>`;
  function escolher() {
    const C = O.convidado, db = MB.app.db;
    const grupos = [["A", "Série A"], ["B", "Série B"], ["C", "Série C"]].map(([d, n]) => `<optgroup label="${n}">${db.clubes.filter(c => c.div === d).sort((a, b) => a.curto.localeCompare(b.curto, "pt")).map(c => `<option value="c${c.id}">${esc(c.curto)}</option>`).join("")}</optgroup>`).join("");
    palco(`${cabec(C.time)}
      <div class="card"><label>Seu nome de técnico<input id="on-nome" maxlength="40" autocomplete="nickname" value="${esc(localStorage.getItem("mb-nome") || "")}" placeholder="Ele vê este nome junto do placar"></label>
        <label>Com qual time você joga?<select id="on-time">${C.car.length ? `<optgroup label="Suas carreiras">${C.car.map((s, k) => `<option value="s${k}">${esc(s.meta.clube)} (carreira de ${esc(s.meta.tecnico || "")})</option>`).join("")}</optgroup>` : ""}${grupos}</select></label>
        <div class="on-bts"><button class="btn grande" id="on-jogar">Jogar</button><button class="btn sec" id="on-sair">Agora não</button></div>
        <p class="peq suave">É um amistoso: nenhuma carreira muda, e o jogo não salva nada.</p></div>`);
    document.getElementById("on-sair").onclick = sair;
    document.getElementById("on-jogar").onclick = async e => {
      const cn = document.getElementById("on-nome"), nome = MB.nomeTecnicoValido ? MB.nomeTecnicoValido(cn.value) : cn.value.trim();
      if (!nome) { cn.classList.add("campo-erro"); cn.focus(); return MB.ui.aviso("Digite o seu nome de técnico (de 2 a 40 letras)."); }
      localStorage.setItem("mb-nome", nome);
      const op = document.getElementById("on-time").value, bt = e.currentTarget; bt.disabled = true; bt.textContent = "Preparando o jogo…";
      await new Promise(r => setTimeout(r, 30));
      try { C.base = op[0] === "s" ? await carregarCarreira(C.car[+op.slice(1)].slot) : MB.criarMundo(db, +op.slice(1), nome); C.base.tecnico = Object.assign({}, C.base.tecnico, { nome }); jogar(); }
      catch (err) { console.error("desafio", err); MB.ui.aviso("Não consegui montar o jogo com esse time. Tente outro."); bt.disabled = false; bt.textContent = "Jogar"; }
    };
  }
  // a carreira e aberta so para o amistoso: nada volta para o save
  async function carregarCarreira(slot) {
    const salvar = MB.app.salvar, ir = MB.app.irPara; MB.app.salvar = async () => { }; MB.app.irPara = () => { };
    try { await MB.app.carregar(slot); return MB.app.S; } finally { MB.app.salvar = salvar; MB.app.irPara = ir; MB.app.S = null; }
  }
  function jogar() { const C = O.convidado; document.body.classList.remove("on-convite"); MB.app.S = C.base; C.placar = null; MB.jogarDesafio(C.time, false); }
  async function depois() {
    const C = O.convidado, t = C.time, p = C.placar || [0, 0], c = C.base.clubes[C.base.clubeId];
    const tit = p[0] > p[1] ? "Você venceu!" : p[0] < p[1] ? `${t.clube.curto} levou essa` : "Tudo igual";
    palco(`<h1>${esc(tit)}</h1><p class="on-placar">${esc(c.curto)} <b>${p[0]} x ${p[1]}</b> ${esc(t.clube.curto)}</p><p class="suave" id="on-envio">Mandando o placar para ${esc(t.tecnico)}…</p>
      <div class="on-bts"><button class="btn" id="on-rev">Jogar de novo</button><button class="btn sec" id="on-volta">Desafiar de volta</button><button class="btn sec" id="on-troca">Trocar de time</button><button class="btn sec" id="on-sair">Ir para o jogo</button></div>`);
    document.getElementById("on-rev").onclick = jogar; document.getElementById("on-sair").onclick = sair; document.getElementById("on-troca").onclick = escolher;
    document.getElementById("on-volta").onclick = async e => { const b = e.currentTarget; b.disabled = true; try { await O.compartilhar(await O.criar(C.base)); } catch (err) { MB.ui.aviso(err.message); } b.disabled = false; };
    const ok = await C.envio, el = document.getElementById("on-envio");
    if (el) el.textContent = ok ? `${t.tecnico} já pode ver este placar.` : "Sem conexão agora: o placar vai quando você abrir o jogo de novo com internet.";
  }
  const irOrig = MB.app.irPara;
  MB.app.irPara = k => {
    if (!O.convidado) return irOrig(k);
    if (MB.partida.emAndamento()) return MB.ui.aviso("A partida está em andamento.");
    MB.encerrarDesafio(); limpar(); depois();
  };
  const iniOrig = MB.app.iniciar;
  MB.app.iniciar = async () => {
    const id = new URLSearchParams(location.search).get("desafio");
    if (id && MB.web) MB.web._dlgVoz = true;   // a escolha do narrador nao pode cobrir o convite: fica para a capa, em sair()
    await iniOrig();
    O.enviarPendentes().catch(() => { });
    if (id) return convite(id.toLowerCase().trim());
    if (links().length) O.conferir().then(n => { if (n.length) contar(n); }).catch(() => { });
  };
})();
