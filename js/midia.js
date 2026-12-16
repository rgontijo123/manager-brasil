// Midia com audio: noticias lidas pela apresentadora do portal, coletiva narrada (reporter pergunta,
// tecnico responde) e anuncio do reforco na hora da contratacao.
// Vozes no servidor (servidor.py): estilo "noticia" e "reporter" = voz feminina; "tecnico" = voz masculina calma.
// Carregado depois de narrador.js, telas.js, coletiva.js e transferencias.js; antes de app.js.
var MB = globalThis.MB = globalThis.MB || {};
(() => {
  if (typeof document === "undefined") return;
  const M = MB.midia = { tocando: null, id: 0 };
  const cfg = () => { try { return JSON.parse(localStorage.getItem("mb-midia") || "{}"); } catch (e) { return {}; } };
  M.auto = cfg().auto !== false;   // ler a coletiva e o anuncio automaticamente
  M.setAuto = v => { M.auto = v; localStorage.setItem("mb-midia", JSON.stringify({ auto: v })); };

  // divide o texto em falas de ate ~280 caracteres (o servidor aceita 600), cortando em fim de frase
  const pedacos = t => {
    const fr = String(t || "").replace(/\s+/g, " ").trim().split(/(?<=[.!?…])\s+/), out = [];
    let cur = "";
    for (const f of fr) { if ((cur + " " + f).length > 280 && cur) { out.push(cur); cur = f; } else cur = cur ? cur + " " + f : f; }
    if (cur) out.push(cur);
    return out;
  };
  const urlDe = (t, estilo) => fetch(`/api/tts?v=original&s=${estilo}&t=${encodeURIComponent(t)}`).then(r => r.ok ? r.blob() : null).then(b => b ? URL.createObjectURL(b) : null).catch(() => null);
  M.parar = () => { M.id++; if (M.tocando) { try { M.tocando.pause(); } catch (e) { } M.tocando = null; } document.querySelectorAll(".btn-ouvir.on").forEach(b => b.classList.remove("on")); };
  // falas: [{t, s}] tocadas em sequencia; a proxima ja vai sendo gerada enquanto a atual toca
  M.falar = async (falas, botao) => {
    M.parar();
    if (MB.audio && MB.audio.falando) return false;   // o narrador da partida tem prioridade
    const meu = ++M.id;
    if (botao) botao.classList.add("on");
    const lista = falas.flatMap(f => pedacos(f.t).map(t => ({ t, s: f.s })));
    const urls = lista.map(() => null);
    const gerar = k => urls[k] || (urls[k] = urlDe(lista[k].t, lista[k].s));
    try {
      for (let k = 0; k < lista.length; k++) {
        const u = await gerar(k);
        if (k + 1 < lista.length) gerar(k + 1);
        if (meu !== M.id) return false;
        if (!u) continue;
        await new Promise(res => {
          const a = new Audio(u); a.volume = Math.min(1, MB.audio ? MB.audio.volume : 1);
          M.tocando = a; a.onended = res; a.onerror = res;
          a.play().catch(res);
        });
        if (meu !== M.id) return false;
      }
      return true;
    } finally { if (meu === M.id) { M.tocando = null; if (botao) botao.classList.remove("on"); } }
  };
  M.botao = (onclick, txt = "Ouvir") => `<button class="btn sec mini btn-ouvir" onclick="${onclick}" title="Ouvir em voz alta">${MB.ic("som", 14)}<span>${txt}</span></button>`;
  if (!MB.ICONES.som) MB.ICONES.som = '<path d="M11 5 6 9H3v6h3l5 4V5Z"/><path d="M15.5 8.5a5 5 0 0 1 0 7M18.5 5.5a9 9 0 0 1 0 13"/>';

  // ---------------- noticias ----------------
  M.ouvirNoticia = (id, botao) => {
    const S = MB.app.S, n = S && S.noticias.find(x => x.id === id);
    if (!n) return;
    if (botao && botao.classList.contains("on")) return M.parar();
    const corpo = MB.materia ? MB.materia(S, n).slice(0, -1) : [n.texto];   // sem o rodape do portal
    M.falar([{ t: n.titulo + ".", s: "noticia" }].concat(corpo.map(p => ({ t: p, s: "noticia" }))), botao);
  };
  const T = MB.telas;
  if (T && T.htmlNoticia) {
    const htmlOrig = T.htmlNoticia;
    T.htmlNoticia = n => htmlOrig(n).replace(/<button class="btn-ler"/, `${M.botao(`MB.midia.ouvirNoticia(${n.id}, this)`)} <button class="btn-ler"`);
  }
  if (MB.lerNoticia) {
    const lerOrig = MB.lerNoticia;
    MB.lerNoticia = id => {
      lerOrig(id);
      const h = document.querySelector("#modal-conteudo .materia h2");
      if (h) h.insertAdjacentHTML("afterend", `<div style="margin:-4px 0 10px">${M.botao(`MB.midia.ouvirNoticia(${id}, this)`, "Ouvir a matéria")}</div>`);
    };
  }

  // ---------------- coletiva narrada ----------------
  // cada pergunta nova e lida pela reporter; antes dela, a resposta que o tecnico acabou de escolher
  let ultimaResp = null, ultimaPerg = null;
  document.addEventListener("click", ev => {
    const b = ev.target.closest && ev.target.closest("#modal-conteudo .coletiva-ops [data-op]");
    if (b) ultimaResp = b.textContent.replace(/[“”"]/g, "").trim();
  }, true);
  const obs = new MutationObserver(() => {
    const el = document.querySelector("#modal-conteudo .coletiva-pergunta .perg");
    const fimCol = document.getElementById("cl-ok");
    if (el && el.textContent !== ultimaPerg) {
      ultimaPerg = el.textContent;
      const cab = document.querySelector("#modal-conteudo .coletiva-pergunta");
      if (cab && !cab.querySelector(".btn-ouvir")) cab.insertAdjacentHTML("beforeend", `<div style="margin-top:6px">${M.botao("MB.midia.repetirPergunta(this)", "Ouvir de novo")}</div>`);
      const falas = [];
      if (ultimaResp) falas.push({ t: ultimaResp, s: "tecnico" });
      falas.push({ t: el.textContent, s: "reporter" });
      ultimaResp = null;
      if (M.auto) M.falar(falas, cab && cab.querySelector(".btn-ouvir"));
    } else if (fimCol && ultimaResp) {
      const r = ultimaResp; ultimaResp = null; ultimaPerg = null;
      if (M.auto) M.falar([{ t: r, s: "tecnico" }]);
    } else if (!el && !fimCol) ultimaPerg = null;
  });
  const alvo = document.getElementById("modal-conteudo");
  if (alvo) obs.observe(alvo, { childList: true, subtree: true });
  else window.addEventListener("load", () => { const a = document.getElementById("modal-conteudo"); if (a) obs.observe(a, { childList: true, subtree: true }); });
  M.repetirPergunta = botao => { const el = document.querySelector("#modal-conteudo .coletiva-pergunta .perg"); if (el) M.falar([{ t: el.textContent, s: "reporter" }], botao); };
  // fechar o modal para a fala
  if (MB.ui && MB.ui.fecharModal) { const fo = MB.ui.fecharModal; MB.ui.fecharModal = function () { if (!document.querySelector("#modal-conteudo .coletiva-pergunta")) M.parar(); return fo.apply(this, arguments); }; }

  // ---------------- anuncio do reforco ----------------
  const REFORCO = /acerta a contratação|acerta o empréstimo|que estava livre/;
  const notOrig = MB.noticia;
  MB.noticia = function (S, tipo, titulo, texto, extra = {}) {
    const r = notOrig.apply(this, arguments);
    try {
      if (tipo === "transferencia" && extra.clube === S.clubeId && extra.jogador != null && REFORCO.test(titulo) && MB.app && MB.app.S === S) {
        const n = S.noticias[0];
        n.destaque = true;
        clearTimeout(M._t); M._t = setTimeout(() => M.anunciar(n.id), 700);
      }
    } catch (e) { }
    return r;
  };
  M.anunciar = id => {
    const S = MB.app.S, n = S && S.noticias.find(x => x.id === id);
    if (!n || (MB.partida && MB.partida.emAndamento())) return;
    const j = S.jogadores[n.jogador], c = S.clubes[S.clubeId];
    if (!j) return;
    const emp = /empréstimo/.test(n.titulo), livre = /livre/.test(n.titulo);
    const fg = MB.textoSobre ? MB.textoSobre(c.cor1) : "#fff";
    const kc = MB.kitDe ? MB.kitDe(c).cores : [c.cor1, c.cor2 || c.cor1], k1 = kc[0], fgk = MB.textoSobre ? MB.textoSobre(k1) : fg;
    const resto = kc.slice(1), faixa = `linear-gradient(110deg, ${k1} 0 62%, ${resto.map((x, i) => `${x} ${(62 + i * 38 / resto.length).toFixed(1)}% ${(62 + (i + 1) * 38 / resto.length).toFixed(1)}%`).join(", ")})`;
    MB.ui.modal(`<div class="anuncio" style="--c1:${k1};--c2:${resto[0] || k1};--fg:${fgk};--faixa-anuncio:${faixa}">
        <div class="anuncio-faixa"><span>${emp ? "CHEGOU POR EMPRÉSTIMO" : livre ? "CONTRATADO" : "REFORÇO ANUNCIADO"}</span><b>É DO ${MB.esc(c.curto.toUpperCase())}!</b></div>
        <div class="anuncio-corpo">
          <div class="anuncio-foto">${MB.avatar(j, c, 150)}<div class="anuncio-num">${MB.ui.escudo(c, 34)}</div></div>
          <div class="anuncio-txt">
            <div class="chapeu">ARQUIBANCADA · ${MB.fmtData(n.data)}</div>
            <h2>${MB.esc(j.n)}</h2>
            <div class="anuncio-dados"><span class="pos ${j.p}">${j.p}</span> ${MB.esc(MB.POS_NOMES[j.p] || j.p)} · ${j.i} anos · ${MB.esc(j.nac || "")} · nível ${MB.ui.ovr(MB.ovr(j))}</div>
            <p class="anuncio-tit">${MB.esc(n.titulo)}</p>
            <p class="peq">${MB.esc(n.texto)}</p>
          </div>
        </div>
        <div class="anuncio-acoes">${M.botao(`MB.midia.ouvirNoticia(${n.id}, this)`, "Ouvir o anúncio")}<button class="btn sec" onclick="MB.ui.fecharModal(true);MB.app.irPara('noticias')">Ver no portal</button><button class="btn" onclick="MB.ui.fecharModal(true)">Fechar</button></div>
      </div>`);
    if (M.auto) M.ouvirNoticia(n.id, document.querySelector(".anuncio .btn-ouvir"));
  };
})();
