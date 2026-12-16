// Manager Brasil como site (para mandar a amigos): roda sem o servidor do PC.
// So liga quando o index.html tem <meta name="mb-web">, que o montar_site.py coloca na versao do site.
// No PC (servidor.py) este arquivo nao faz nada.
// - saves no proprio aparelho (IndexedDB), com exportar/importar arquivo
// - narrador, noticias e coletiva com a voz do aparelho (speechSynthesis, pt-BR)
// - app instalavel e que abre sem internet (manifest + service worker)
// Carregado ANTES de todos os outros scripts.
var MB = globalThis.MB = globalThis.MB || {};

MB.web = (() => {
  const W = { ativo: !!document.querySelector('meta[name="mb-web"]') };
  if (!W.ativo) return W;

  // ---------------- versao nova do site ----------------
  // O jogo fica guardado no aparelho. O service worker (montar_site.py, avisar) pergunta a versao desta pagina e diz "mb-nova" quando ha outra.
  // Na capa a pagina recarrega sozinha; no meio da carreira aparece um botao; durante uma partida ou sala, espera.
  const metaV = document.querySelector('meta[name="mb-web"]');
  W.versao = metaV.content; W.dia = metaV.dataset.dia || "";
  let nova = null, registro = null, procurei = 0;
  const ocupado = () => !!(MB.partida && MB.partida.emAndamento() || MB.sala && MB.sala._sala() || document.body.classList.contains("on-convite"));
  const naCapa = () => { const m = document.getElementById("modal"); return !!document.querySelector("#tela .capa") && !(m && !m.classList.contains("oculto")); };
  function haNova() {
    if (nova) return; nova = setInterval(ver, 1500); ver();
    function ver() {
      let b = document.getElementById("web-nova");
      if (ocupado()) { if (b) b.remove(); return; }
      if (naCapa()) { clearInterval(nova); return location.reload(); }
      if (b) return;
      b = document.createElement("button"); b.id = "web-nova"; b.className = "btn"; b.textContent = "Versão nova do jogo. Tocar para atualizar";
      b.onclick = async () => { b.disabled = true; b.textContent = "Salvando e atualizando…"; try { if (MB.app.S) await MB.app.salvarAuto(); } catch (e) { } setTimeout(() => location.reload(), 800); };
      document.body.appendChild(b);
    }
  }
  const procurar = () => { if (registro && Date.now() - procurei > 60000) { procurei = Date.now(); registro.update().catch(() => {}); } };
  // pagina que ficou aberta no celular: ao voltar para ela, procura a versao nova
  document.addEventListener("visibilitychange", () => { if (!document.hidden) procurar(); });
  addEventListener("pageshow", e => { if (e.persisted) procurar(); });
  if (navigator.serviceWorker) { navigator.serviceWorker.addEventListener("message", e => { if (e.data === "mb-versao" && e.ports[0]) e.ports[0].postMessage({ v: W.versao }); else if (e.data === "mb-nova") haNova(); }); navigator.serviceWorker.startMessages && navigator.serviceWorker.startMessages(); }

  // ---------------- saves no aparelho ----------------
  let dbP = null;
  const db = () => dbP || (dbP = new Promise((res, rej) => {
    const r = indexedDB.open("manager-brasil", 1);
    r.onupgradeneeded = () => r.result.createObjectStore("saves", { keyPath: "slot" });
    r.onsuccess = () => res(r.result); r.onerror = () => rej(r.error);
  }));
  const tx = async (modo, fn) => { const d = await db(); return new Promise((res, rej) => { const t = d.transaction("saves", modo); const st = t.objectStore("saves"); const out = fn(st); t.oncomplete = () => res(out && out.result !== undefined ? out.result : out); t.onerror = () => rej(t.error); }); };
  W.listar = () => tx("readonly", st => st.getAll());
  W.ler = slot => tx("readonly", st => st.get(slot));
  W.gravar = reg => tx("readwrite", st => st.put(reg));
  W.apagar = slot => tx("readwrite", st => st.delete(slot));
  // o save termina com "meta":{...}}: le so esse pedaco em vez de interpretar megabytes
  const metaDe = txt => { const i = txt.lastIndexOf('"meta":'); try { return JSON.parse(txt.slice(i + 7, -1)); } catch (e) { try { return JSON.parse(txt).meta || {}; } catch (e2) { return {}; } } };
  const limpaSlot = s => String(s || "").replace(/[^\w\- ]/g, "");
  if (navigator.storage && navigator.storage.persist) navigator.storage.persist().catch(() => {});

  // ---------------- voz do aparelho ----------------
  const falas = new Map();   // blob: URL -> {t, s}
  const criaURL = URL.createObjectURL.bind(URL);
  const TIPO = "audio/x-mb-fala";
  URL.createObjectURL = obj => {
    if (obj && obj._url) return obj._url;   // voz que mora em outro endereco: toca direto de la
    const u = criaURL(obj);
    if (obj && obj.type === TIPO && obj._fala) falas.set(u, obj._fala);
    return u;
  };
  // voz do narrador:
  // - padrao: "voz do jogo" = o Antonio da versao PC, gerado pela funcao do Netlify (netlify_funcoes/tts.mjs) em /api/tts
  // - sem internet ou se a funcao falhar: a voz do aparelho (a escolhida pelo jogador; senao, uma masculina)
  const NUVEM = "__jogo";
  const CHAVE_VOZ = "mb-voz-site";
  const escolha = () => localStorage.getItem(CHAVE_VOZ) || NUVEM;
  const SERVICO = ((document.querySelector('meta[name="mb-servico"]') || {}).content || "").replace(/\/$/, "");
  const nuvem = { falhas: 0, pausaAte: 0 };
  const vozFalhou = () => { if (++nuvem.falhas >= 3) { nuvem.falhas = 0; nuvem.pausaAte = Date.now() + 120000; } };
  W.usaNuvem = () => escolha() === NUVEM && Date.now() > nuvem.pausaAte;
  let vozPt = null;
  // nomes comparados sem acento ("Antônio" do Edge)
  const RX_MASC = /antonio|daniel|felipe|ricardo|thiago|fabio|humberto|donato|julio|valerio|nicolau|duarte|male|mascul|ptd|ptb/i;
  const semAc = t => String(t || "").normalize("NFD").replace(/[̀-ͯ]/g, "");
  const MASC = { test: nome => RX_MASC.test(semAc(nome)) };
  W.vozes = () => ((window.speechSynthesis && speechSynthesis.getVoices()) || []).filter(v => /^pt/i.test(v.lang))
    .sort((a, b) => (/^pt[-_]BR/i.test(b.lang) - /^pt[-_]BR/i.test(a.lang)) || (MASC.test(b.name) - MASC.test(a.name)));
  const escolherVoz = () => {
    const pt = W.vozes(), salva = escolha() !== NUVEM ? escolha() : null;
    const br = pt.filter(v => /^pt[-_]BR/i.test(v.lang));
    vozPt = (salva && pt.find(v => v.name === salva)) || br.find(v => /antonio/i.test(semAc(v.name))) || br.find(v => MASC.test(v.name))
      || br.find(v => /natural|online/i.test(v.name)) || br[0] || pt[0] || null;
  };
  W.usarVoz = nome => { localStorage.setItem(CHAVE_VOZ, nome || NUVEM); nuvem.falhas = 0; nuvem.pausaAte = 0; escolherVoz(); };
  W.vozAtual = () => vozPt;
  if (window.speechSynthesis) { escolherVoz(); speechSynthesis.onvoiceschanged = escolherVoz; }
  // [velocidade, tom] por estilo da fala; o "jeito" do locutor (Clube > Narracao) multiplica: radio animado, tv grave, limpa
  const JEITO = { festa: [1.42, 1.18], tensao: [1.32, 1.08], normal: [1.22, 1.0], noticia: [1.08, 1.0], reporter: [1.08, 1.05], tecnico: [1.0, 0.92] };
  const LOCUTOR = { radio: [1.0, 1.0], tv: [0.9, 0.82], original: [0.88, 1.0] };
  class Fala {
    constructor(d) { this.d = d; this.volume = 1; this.currentTime = 0; this.duration = Math.max(1, d.t.length * 0.068); this.onended = null; this.onerror = null; this.paused = true; }
    play() {
      if (!window.speechSynthesis) { setTimeout(() => this.onerror && this.onerror(), 0); return Promise.resolve(); }
      if (!vozPt) escolherVoz();
      if (!vozPt && speechSynthesis.getVoices().length) {   // aparelho sem voz em portugues: so o texto. Nunca narrar com voz de outra lingua (16/12)
        this.paused = false; const ms = Math.min(4500, 700 + this.d.t.length * 45), t1 = performance.now();
        this._iv = setInterval(() => { this.currentTime = (performance.now() - t1) / 1000; }, 100);
        this._vigia = setTimeout(() => { clearInterval(this._iv); this.paused = true; this.currentTime = this.duration; this.onended && this.onended(); }, ms);
        return Promise.resolve();
      }
      const u = new SpeechSynthesisUtterance(this.d.t);
      u.lang = "pt-BR"; if (vozPt) u.voice = vozPt;
      const [rate, pitch] = JEITO[this.d.s] || JEITO.normal;
      const narra = !["noticia", "reporter", "tecnico"].includes(this.d.s);
      const [mr, mp] = narra ? (LOCUTOR[(MB.audio && MB.audio.voz) || "radio"] || LOCUTOR.radio) : [1, 1];
      u.rate = Math.min(2, rate * mr); u.pitch = Math.max(0.5, Math.min(2, pitch * mp)); u.volume = Math.max(0, Math.min(1, this.volume));
      const t0 = performance.now();
      this._iv = setInterval(() => { this.currentTime = (performance.now() - t0) / 1000; if (this.currentTime > this.duration - 0.2) this.duration = this.currentTime + 0.6; }, 100);
      let acabou = false;
      const fim = ok => { if (acabou) return; acabou = true; clearInterval(this._iv); clearTimeout(this._vigia); this.paused = true; this.currentTime = this.duration; const f = ok ? this.onended : (this.onerror || this.onended); f && f(); };
      u.onend = () => fim(true); u.onerror = () => fim(false);
      // alguns aparelhos nunca avisam o fim da fala: a partida nao pode ficar esperando
      this._vigia = setTimeout(() => { try { speechSynthesis.cancel(); } catch (e) { } fim(true); }, Math.max(3000, this.d.t.length * 90));
      this._fim = fim;
      speechSynthesis.speak(u); this.paused = false;
      return Promise.resolve();
    }
    pause() { if (!this.paused) { clearInterval(this._iv); clearTimeout(this._vigia); this.paused = true; speechSynthesis.cancel(); } }
    addEventListener(ev, fn) { if (ev === "ended") this.onended = fn; if (ev === "error") this.onerror = fn; }
    removeEventListener() { }
  }
  const AudioOrig = window.Audio;
  window.Audio = function (src) {
    if (src && falas.has(src)) return new Fala(falas.get(src));
    const a = new AudioOrig(src);
    if (src && SERVICO && String(src).startsWith(SERVICO)) { a.addEventListener("error", vozFalhou, { once: true }); a.addEventListener("playing", () => { nuvem.falhas = 0; }, { once: true }); }
    return a;
  };
  window.Audio.prototype = AudioOrig.prototype;
  // celular so libera a voz depois de um toque: o primeiro toque "acorda" o sintetizador
  const acordar = () => { try { const u = new SpeechSynthesisUtterance(" "); u.volume = 0; speechSynthesis.speak(u); } catch (e) { } document.removeEventListener("pointerdown", acordar, true); };
  if (window.speechSynthesis) document.addEventListener("pointerdown", acordar, true);

  // ---------------- a API do servidor, respondida aqui mesmo ----------------
  const fetchOrig = window.fetch.bind(window);
  const json = (obj, status = 200) => new Response(JSON.stringify(obj), { status, headers: { "Content-Type": "application/json" } });
  // o jogo pode morar num lugar que so guarda paginas (GitHub): ai as salas, a voz e as noticias ficam no endereco da meta "mb-servico"
  const daRede = (url, init) => fetchOrig(SERVICO + url.pathname + url.search, init);
  window.fetch = async (input, init = {}) => {
    const url = new URL(typeof input === "string" ? input : input.url, location.href);
    if (url.origin !== location.origin || !url.pathname.startsWith("/api/")) return fetchOrig(input, init);
    const q = url.searchParams;
    switch (url.pathname) {
      case "/api/noticias": return daRede(url, init);   // manchetes do ge (novidades.js)
      case "/api/sala": return daRede(url, init);   // desafio por link (online.js)
      case "/api/ping": return json({ ok: true, web: true });
      case "/api/escudos": return json({ lista: [] });
      case "/api/aovivo": return daRede(url, init);   // partida ao vivo por link (sala.js, aovivo.mjs)
      case "/api/gravacoes": return json({ lista: [], itens: [] });
      case "/api/saves": return json((await W.listar()).map(r => ({ slot: r.slot, meta: r.meta, quando: r.quando })));
      case "/api/salvar": {
        const txt = typeof init.body === "string" ? init.body : await new Response(init.body).text();
        await W.gravar({ slot: limpaSlot(q.get("slot")) || "auto", meta: metaDe(txt), quando: Date.now() / 1000, dados: txt });
        return json({ ok: true });
      }
      case "/api/carregar": {
        const r = await W.ler(limpaSlot(q.get("slot")));
        return r ? new Response(r.dados, { headers: { "Content-Type": "application/json" } }) : json({ erro: "save nao encontrado" }, 404);
      }
      case "/api/tts": {
        // 1) a voz do jogo (Antonio), gerada na internet
        if (W.usaNuvem()) {
          const ctl = new AbortController();
          const dele = init.signal;
          if (dele) { if (dele.aborted) ctl.abort(); else dele.addEventListener("abort", () => ctl.abort(), { once: true }); }
          const tm = setTimeout(() => ctl.abort(), 8000);
          try {
            if (SERVICO) {   // outro endereco (site no GitHub): o navegador nao deixa LER o som sem autorizacao, mas deixa TOCAR. Aqui so espera ele ficar pronto
              await fetchOrig(SERVICO + url.pathname + url.search, { signal: ctl.signal, mode: "no-cors" });
              clearTimeout(tm);
              return { ok: true, status: 200, blob: async () => ({ _url: SERVICO + url.pathname + url.search }) };
            }
            const r = await daRede(url, { signal: ctl.signal });
            clearTimeout(tm);
            if (r.ok && /audio/.test(r.headers.get("Content-Type") || "")) { nuvem.falhas = 0; return r; }
          } catch (e) {
            clearTimeout(tm);
            if (dele && dele.aborted) throw e;   // o jogo desistiu desta fala: nao troca de voz
          }
          // 3 falhas seguidas (sem internet, servico fora): usa a voz do aparelho por 2 minutos
          vozFalhou();
        }
        // 2) a voz do aparelho
        if (!window.speechSynthesis) return json({ erro: "sem voz" }, 503);
        const b = new Blob([""], { type: TIPO });
        b._fala = { t: q.get("t") || "", s: q.get("s") || "normal" };
        return { ok: true, status: 200, blob: async () => b };
      }
      default: return json({ erro: "indisponivel no site" }, 404);
    }
  };

  // ---------------- exportar / importar a carreira ----------------
  W.exportar = async () => {
    const S = MB.app && MB.app.S; if (!S) return;
    await MB.app.salvar(S.slotAuto || "auto", true);
    const r = await W.ler(limpaSlot(S.slotAuto || "auto"));
    if (!r) return MB.ui.aviso("Não achei o save para exportar.");
    const a = document.createElement("a");
    a.href = criaURL(new Blob([r.dados], { type: "application/json" }));
    a.download = `manager-brasil_${limpaSlot(S.clubes[S.clubeId].curto)}_${S.data}.json`.replace(/\s+/g, "-");
    document.body.appendChild(a); a.click(); a.remove();
  };
  W.importar = () => {
    const inp = document.createElement("input");
    inp.type = "file"; inp.accept = ".json,application/json";
    inp.onchange = async () => {
      const f = inp.files[0]; if (!f) return;
      const txt = await f.text(), meta = metaDe(txt);
      if (!meta || !meta.clube) return MB.ui.aviso("Este arquivo não é um save do Manager Brasil.");
      const slot = limpaSlot(`importado_${meta.clube}_${Date.now()}`).replace(/\s+/g, "-");
      await W.gravar({ slot, meta, quando: Date.now() / 1000, dados: txt });
      MB.ui.aviso(`Carreira do ${meta.clube} importada.`);
      if (MB.app && MB.app.S) return;
      MB.telas.inicio();
    };
    inp.click();
  };

  // ---------------- escolher o narrador (1a vez que abre o site) ----------------
  const opcoesVoz = () => {
    const vs = W.vozes(), atual = escolha();
    return `<option value="${NUVEM}" ${atual === NUVEM ? "selected" : ""}>Voz do jogo: Antônio, a mesma do PC (usa internet)</option>`
      + vs.map(v => `<option value="${MB.esc(v.name)}" ${v.name === atual ? "selected" : ""}>Voz do aparelho: ${MB.esc(v.name)} (${MB.esc(v.lang)})${MASC.test(v.name) ? " · masculina" : ""}</option>`).join("");
  };
  const AJUDA_VOZ = `A voz do jogo precisa de internet; sem internet, a narração usa a voz do aparelho. Para ter voz masculina no aparelho: no Android, abra <b>Configurações › Gerenciamento geral (ou Sistema) › Idioma › Saída de texto para voz › Google › Instalar dados de voz › Português (Brasil)</b> e escolha uma voz masculina; no iPhone, <b>Ajustes › Acessibilidade › Conteúdo Falado › Vozes › Português (Brasil)</b>. No PC, o navegador Edge tem a mesma voz da versão PC (Antônio).`;
  W.dialogoVoz = () => {
    if (!MB.ui || !MB.audio) return;
    const jeitos = [["radio", "Rádio · rápido e vibrante"], ["tv", "TV · voz grave"], ["original", "Voz limpa"]];
    MB.ui.modal(`<div class="voz-aparelho dlg-voz">
        <h2>Escolha o narrador</h2>
        <p class="peq suave">O padrão é a voz do jogo, o mesmo locutor da versão PC. Ouça antes de jogar. Dá para trocar depois em <b>Clube › Narração</b>.</p>
        <label class="peq">Voz<select id="dv-voz">${opcoesVoz()}</select></label>
        <div class="seg" id="dv-jeito">${jeitos.map(([k, n]) => `<button data-voz="${k}" class="${MB.audio.voz === k ? "ativo" : ""}">${n}</button>`).join("")}</div>
        <div style="display:flex;gap:10px;flex-wrap:wrap;margin:12px 0"><button class="btn sec" id="dv-ouvir">Ouvir amostra</button><button class="btn" id="dv-ok">Pronto, jogar</button></div>
        <details class="peq suave"><summary>Quero outra voz no aparelho</summary><p>${AJUDA_VOZ}</p></details></div>`, () => localStorage.setItem("mb-voz-ok2", "1"));
    const sel = document.getElementById("dv-voz");
    const ouvir = () => { MB.audio.testarVoz(MB.audio.voz); };
    sel.onchange = () => { W.usarVoz(sel.value); ouvir(); };
    document.querySelectorAll("#dv-jeito button").forEach(b => b.onclick = () => {
      document.querySelectorAll("#dv-jeito button").forEach(x => x.classList.toggle("ativo", x === b));
      MB.audio.testarVoz(b.dataset.voz);
    });
    document.getElementById("dv-ouvir").onclick = ouvir;
    document.getElementById("dv-ok").onclick = () => { localStorage.setItem("mb-voz-ok2", "1"); W.usarVoz(sel.value); MB.ui.fecharModal(true); };
    // as vozes chegam devagar em alguns navegadores: atualiza a lista quando aparecerem
    const recarrega = () => { const s = document.getElementById("dv-voz"); if (s) s.innerHTML = opcoesVoz(); else speechSynthesis.removeEventListener("voiceschanged", recarrega); };
    if (window.speechSynthesis) speechSynthesis.addEventListener("voiceschanged", recarrega);
  };

  // ---------------- ajustes de tela e app instalavel ----------------
  window.addEventListener("DOMContentLoaded", () => {
    document.body.classList.add("modo-web");
    // janela "Salvar" ganha exportar/importar (para levar a carreira a outro aparelho)
    const T = MB.telas;
    if (T && T.menuJogo) {
      const mj = T.menuJogo;
      T.menuJogo = (...a) => {
        const r = mj.apply(T, a);
        const cx = document.getElementById("modal-conteudo");
        if (cx && !cx.querySelector(".web-arq")) {
          const d = document.createElement("div");
          d.className = "web-arq";
          d.innerHTML = `<div class="linha-sep"></div><p class="peq suave">Os jogos ficam salvos neste aparelho e neste navegador. Para levar a carreira a outro aparelho, ou guardar uma cópia, exporte o arquivo.</p>
            <div style="display:flex;gap:10px;flex-wrap:wrap"><button class="btn sec" onclick="MB.web.exportar()">Exportar carreira</button><button class="btn sec" onclick="MB.web.importar()">Importar carreira</button></div>`;
          cx.appendChild(d);
        }
        return r;
      };
    }
    // na capa, importar uma carreira recebida
    const ini = T && T.inicio;
    if (ini) T.inicio = async (...a) => {
      const r = await ini.apply(T, a);
      const capa = document.querySelector("#tela .capa");
      if (capa && !capa.querySelector(".web-imp")) {
        const b = document.createElement("button");
        b.className = "btn sec web-imp"; b.textContent = "Importar carreira (arquivo)";
        b.style.marginTop = "10px"; b.onclick = W.importar;
        const alvo = capa.querySelector(".btn.grande");
        (alvo && alvo.parentElement || capa).appendChild(b);
      }
      if (capa && W.dia && !capa.querySelector(".web-ver")) { const v = document.createElement("p"); v.className = "peq suave web-ver"; v.textContent = `Versão de ${W.dia}`; const b = capa.querySelector(".web-imp"); b ? b.after(v) : capa.appendChild(v); }
      // primeira vez no site: escolher e ouvir o narrador antes de jogar
      if (capa && !localStorage.getItem("mb-voz-ok2") && !W._dlgVoz) { W._dlgVoz = true; setTimeout(W.dialogoVoz, 300); }
      return r;
    };
    // Clube > Narracao: escolher a voz do aparelho (a da versao PC nao existe no site)
    const cl = T && T.clube;
    if (cl) T.clube = (...a) => {
      const r = cl.apply(T, a);
      const seg = document.getElementById("vozes");
      if (seg && !document.getElementById("voz-aparelho")) {
        const d = document.createElement("div");
        d.className = "voz-aparelho";
        d.innerHTML = `<label class="peq">Voz do narrador neste aparelho
            <select id="voz-aparelho">${opcoesVoz()}</select></label>
          <p class="peq suave">A versão site usa as vozes instaladas no aparelho. ${AJUDA_VOZ}</p>`;
        seg.parentElement.insertBefore(d, seg);
        document.getElementById("voz-aparelho").onchange = e => { W.usarVoz(e.target.value); MB.audio.testarVoz(MB.audio.voz); };
      }
      return r;
    };
    if ("serviceWorker" in navigator && location.protocol === "https:") navigator.serviceWorker.register("sw.js", { updateViaCache: "none" }).then(r => { registro = r; procurei = Date.now(); }).catch(() => {});
  });
  return W;
})();
