// Narrador: voz (gerada pelo servidor com edge-tts), torcida e apito
var MB = globalThis.MB = globalThis.MB || {};

MB.audio = (() => {
  const cache = new Map();           // chave -> Promise<url>
  const cfg = JSON.parse(localStorage.getItem("mb-audio") || "{}");
  const A = {
    narracao: cfg.narracao !== false, torcida: cfg.torcida !== false, volume: cfg.volume ?? 1, voz: cfg.voz || "radio",
    falando: false, ambiente: null, golSom: null, ctx: null, atual: null, cancelado: 0,
  };
  const salvar = () => localStorage.setItem("mb-audio", JSON.stringify({ narracao: A.narracao, torcida: A.torcida, volume: A.volume, voz: A.voz, vozGravada: A.minhaVoz }));
  A.set = (k, v) => { A[k] = v; salvar(); if (k === "torcida") A.ambienteLigar(!!A._ambOn); };

  // falhas seguidas da voz: depois de FALHAS_MAX a voz fica desligada nesta sessao (aviso uma vez so)
  const FALHAS_MAX = 5;
  A.falhas = 0; A.vozOff = false;
  const pendentes = new Map();       // chave -> AbortController dos pedidos ainda em andamento
  const falhou = e => {
    if (e && e.name === "AbortError") return;
    A.falhas++;
    if (A.falhas >= FALHAS_MAX && !A.vozOff) {
      A.vozOff = true;
      console.warn("voz desligada depois de falhas seguidas");
      MB.ui && MB.ui.aviso && MB.ui.aviso("A voz do narrador não está respondendo (internet ou gerador de voz). A partida segue com a narração em texto.");
    }
  };
  A.url = (texto, estilo) => {
    if (A.vozOff) return Promise.resolve(null);
    const k = A.voz + "|" + estilo + "|" + texto;
    if (!cache.has(k)) {
      const ctl = new AbortController();
      pendentes.set(k, ctl);
      const p = fetch(`/api/tts?v=${A.voz}&s=${encodeURIComponent(estilo)}&t=${encodeURIComponent(texto)}`, { signal: ctl.signal })
        .then(r => { if (!r.ok) throw new Error("tts " + r.status); return r.blob(); })
        .then(b => { A.falhas = 0; return URL.createObjectURL(b); })
        .catch(e => { cache.delete(k); falhou(e); return null; })
        .finally(() => pendentes.delete(k));
      cache.set(k, p);
    }
    return cache.get(k);
  };
  // desiste das falas ainda nao geradas (troca para "Rapido", "Ir para o fim", fim da partida)
  A.cancelarPendentes = () => { for (const ctl of pendentes.values()) ctl.abort(); pendentes.clear(); };
  // espera a voz no maximo ms; se nao chegou, segue sem ela (a fala continua sendo gerada para a proxima vez)
  const comPrazo = (p, ms) => Promise.race([p, new Promise(r => setTimeout(() => r(null), ms))]);
  A.prefetch = segs => { if (A.narracao) for (const s of segs || []) for (const p of A.partes(s)) if (!p.clip) A.url(p.t, s.s); };

  // ---- minha voz: bordoes gravados pelo usuario (voz/processar.py gera sons/minha_voz/indice.json) ----
  // um trecho da fala que bate com um bordao gravado toca a gravacao; o resto (nomes, placar) segue na voz sintetica
  A.minhaVoz = cfg.vozGravada === true;   // 15/12: vem desligada ("ficou muito ruim, nao quero"); nome novo para desligar tambem em quem ja tinha ligado
  A.gravados = { itens: [], regras: [], porId: {} };
  const dobrar = t => Array.from(t, c => c.normalize("NFD")[0].toLowerCase()).join("");   // sem acento, mesmo tamanho
  const ultimoClip = {};
  const clipDe = it => {
    const l = it.arquivos.length > 1 ? it.arquivos.filter(a => a !== ultimoClip[it.id]) : it.arquivos;
    const a = l[Math.floor(Math.random() * l.length)];
    ultimoClip[it.id] = a;
    return "sons/minha_voz/" + a;
  };
  A.carregarGravados = d => {
    if (!d || !d.itens) return;
    const G = A.gravados = { itens: [], regras: [], porId: {} };
    G.itens = d.itens;
    for (const it of d.itens) {
      G.porId[it.id] = it;
      if (it.especial) continue;
      const pal = dobrar(it.frase).match(/[a-z0-9]+/g);
      if (!pal) continue;
      // comeca no inicio ou depois de fim de frase; termina antes de pontuacao forte ou do fim do texto
      G.regras.push({ it, tam: pal.length, re: new RegExp("(^|[.!?…]\\s+)(" + pal.join("[^a-z0-9]+") + "(?:[!.?…]+(?=\\s|$)|$))", "g") });
    }
    G.regras.sort((a, b) => b.tam - a.tam);
  };
  if (typeof fetch === "function") fetch("sons/minha_voz/indice.json", { cache: "no-cache" }).then(r => r.ok ? r.json() : null).then(A.carregarGravados).catch(() => {});
  A.temMinhaVoz = () => A.gravados.itens.length > 0;
  // divide um segmento em partes: { clip } (gravacao) ou { t } (voz sintetica)
  A.partes = s => {
    const G = A.gravados;
    if (!A.minhaVoz || !G.itens.length || !s || !s.t) return [{ t: s && s.t }];
    const txt = s.t, low = dobrar(txt), usados = [];
    for (const r of G.regras) {
      r.re.lastIndex = 0;
      let m;
      while ((m = r.re.exec(low))) {
        const ini = m.index + m[1].length, fim = ini + m[2].length;
        if (!usados.some(u => ini < u.fim && fim > u.ini)) usados.push({ ini, fim, it: r.it });
      }
    }
    usados.sort((a, b) => a.ini - b.ini);
    const partes = [];
    // grito de gol antes do "Ta la! Gol do X!": longo para o mandante, curto para o visitante
    const gs = s.grito || s.som;   // grito: o som da torcida ja tocou antes (gol anunciado primeiro)
    if (s.s === "festa" && (gs === "explosao" || gs === "vaia")) {
      const g = G.porId[gs === "vaia" ? "grito_curto" : "grito_longo"] || G.porId.grito_longo || G.porId.grito_curto;
      if (g) partes.push({ clip: clipDe(g) });
    }
    let pos = 0;
    const sintetica = t => { t = t.trim(); if (/[a-z0-9]/i.test(dobrar(t))) partes.push({ t }); };
    for (const u of usados) { sintetica(txt.slice(pos, u.ini)); partes.push({ clip: clipDe(u.it) }); pos = u.fim; }
    sintetica(txt.slice(pos));
    return partes.length ? partes : [{ t: txt }];
  };

  // ---- torcida ----
  // on = existe partida em andamento; o botao "torcida" (A.torcida) decide se toca
  A.ambienteLigar = on => {
    A._ambOn = on;
    if (on) { A.preCarregarGol(); if (A.treino) A.treino(false); }
    // estadio lotado (jogo promovido): outro fundo, com mais canto e mais gente; o arquivo e ~6 dB mais baixo
    const src = A.lotado ? "sons/estadio_lotado.mp3" : "sons/estadio_loop.mp3";
    if (!A.ambiente || A._ambSrc !== src) { if (A.ambiente) A.ambiente.pause(); A.ambiente = new Audio(src); A.ambiente.loop = true; A._ambSrc = src; }
    A.ambiente.volume = volAmb(false);
    // segunda camada (08/12): murmurio real de estadio (51 s) por baixo da batucada (67 s): com tamanhos diferentes, a repeticao nao fica perceptivel
    if (!A.camada) { A.camada = new Audio("sons/estadio_camada.mp3"); A.camada.loop = true; }
    A.camada.volume = volCamada(A.ambiente.volume);
    if (on && A.torcida) { A.ambiente.play().catch(() => {}); A.camada.play().catch(() => {}); } else { A.ambiente.pause(); A.camada.pause(); }
  };
  function volAmb(baixo) { const k = A._ambSrc === "sons/estadio_lotado.mp3" ? 2 : 1; return Math.min(1, (baixo ? 0.09 : A.lotado ? 0.32 : 0.22) * k * A.volume); }
  // duck do ambiente com rampa (sem degrau): true = narrador falando; "tensao" = lance de perigo sendo narrado,
  // a torcida cresce por baixo da voz (fica mais alta que o duck normal, mas abaixo do volume cheio)
  let rampa = null;
  const volCamada = v => Math.min(1, v * (A._ambSrc === "sons/estadio_lotado.mp3" ? 0.5 : 1));
  const duck = v => {
    if (!A.ambiente) return;
    const a = A.ambiente, alvo = v === "tensao" ? Math.min(volAmb(false), volAmb(true) * 1.9) : volAmb(v), v0 = a.volume, t0 = performance.now(), ms = v === "tensao" ? 900 : 350;
    clearInterval(rampa);
    rampa = setInterval(() => { const k = Math.min(1, (performance.now() - t0) / ms); a.volume = Math.max(0, Math.min(1, v0 + (alvo - v0) * k)); if (A.camada) A.camada.volume = volCamada(a.volume); if (k >= 1) clearInterval(rampa); }, 30);
  };
  A.explosao = () => {
    if (!A.torcida) return;
    // entra baixinho e vai crescendo (fade-in de ~1,3 s)
    // o fade conta a partir de quando o som COMECA de fato (no 1o gol o arquivo ainda carrega e o som entrava cortado)
    const alvo = Math.min(1, 0.85 * A.volume), dur = 1300;
    const g = tocarReacao("explosao", "sons/meu_gol.mp3", 0);   // canal de reacoes: o gol tira qualquer outra reacao com fade
    if (!g) return;
    g.volume = 0;
    g.addEventListener("playing", () => {
      const t0 = performance.now();
      const sobe = setInterval(() => {
        const k = Math.min(1, (performance.now() - t0) / dur);
        g.volume = Math.max(0, alvo * k * k);
        if (k >= 1) clearInterval(sobe);
      }, 30);
    }, { once: true });
  };
  // deixa o grito da torcida ja baixado quando a partida comeca (o 1o gol sai sem atraso)
  A.preCarregarGol = () => {
    if (A._golPre) return;
    A._golPre = new Audio("sons/meu_gol.mp3"); A._golPre.preload = "auto"; A._golPre.load();
  };
  // gol do visitante (08/12): a torcida visitante vibra "de longe" (trecho 3s-10s, ja com fade no arquivo)
  // reacoes da torcida da casa: cartao para o visitante, falta dura do visitante, ole
  const REACAO = { vaia: ["gol_visitante", 0.7], cartao: ["cartao_adversario", 0.6], falta: ["falta_dura", 0.4], ole: ["ole", 0.55],
    // 08/12: vinheta no intervalo, entrada dos times em jogo lotado, festa quando o time se classifica ou e campeao
    vinheta: ["vinheta", 0.3], entrada: ["entrada_times", 0.8], festa: ["festa_classificacao", 0.5],
    aplauso: ["aplausos", 0.6] };   // 15/12 (som do Ricardo): a casa aplaude a tentativa de longe e o esforco de um jogador
  // ---- canal de reacoes (rodada de som, 08/12): um som de torcida por vez ----
  // o novo entra e o anterior sai com fade (nada de dois sons empilhados); um som de prioridade menor
  // nao corta um maior que ainda esta tocando (o "ole" nao interrompe o grito de gol).
  // Com o narrador falando, as reacoes pequenas descem ~2,5 dB para a voz ficar clara.
  const PRIO = { explosao: 3, festa: 3, cartao: 2, vaia: 2, entrada: 2, vinheta: 1, falta: 1, ole: 1, uh: 1, aplauso: 1 };
  let canal = null;
  const fadeOut = (a, ms = 350) => {
    const v0 = a.volume, t0 = performance.now();
    const iv = setInterval(() => { const k = Math.min(1, (performance.now() - t0) / ms); a.volume = Math.max(0, v0 * (1 - k)); if (k >= 1) { clearInterval(iv); a.pause(); } }, 30);
  };
  const tocando = c => c && !c.a.paused && !c.a.ended && performance.now() < c.fim;
  const tocarReacao = (nome, url, vol) => {
    const p = PRIO[nome] || 1;
    if (tocando(canal) && canal.prio > p) return null;
    if (tocando(canal)) fadeOut(canal.a);
    const g = new Audio(url), t0 = performance.now();
    g.volume = Math.min(1, vol * (p === 1 && A.falando ? 0.75 : 1));
    canal = { a: g, prio: p, fim: t0 + 8000 };
    const meu = canal;
    g.addEventListener("loadedmetadata", () => { if (g.duration) meu.fim = t0 + g.duration * 1000 + 300; }, { once: true });
    g.play().catch(() => {});
    return g;
  };
  A.reacao = nome => {
    const r = REACAO[nome];
    if (!A.torcida || !r) return;
    tocarReacao(nome, `sons/${r[0]}.mp3`, r[1] * (A.lotado ? 1.15 : 1) * A.volume);   // os arquivos ja tem fade de entrada e de saida
  };
  A.vaia = () => A.reacao("vaia");
  // fogos: final, titulo do dono da casa no proprio estadio e jogo promovido pela diretoria (quem decide e o partida.js).
  // Camada propria, fora do canal de reacoes: o rojao estoura por baixo da torcida e nao corta o grito de gol.
  // Som escolhido pelo Ricardo (15/12), no lugar do primeiro; origem em sons/CREDITOS.txt.
  A.fogos = (forcar = false) => {
    if (!A.torcida) return;
    const t = performance.now();
    if (!forcar && A._fogosT && t - A._fogosT < 20000) return;
    A._fogosT = t;
    const f = new Audio("sons/fogos.mp3");
    f.volume = Math.min(1, 0.45 * A.volume);
    f.play().catch(() => {});
  };
  // som de fundo do CT na tela de treino (baixinho, em loop); segue o botao de torcida
  A.treino = on => {
    if (on && A.torcida) {
      if (!A._treino) { A._treino = new Audio("sons/treino_ambiente.mp3"); A._treino.loop = true; }
      A._treino.volume = Math.min(1, 0.08 * A.volume);
      A._treino.play().catch(() => {});
    } else if (A._treino) A._treino.pause();
  };
  A.uh = () => {   // "uuuh" da torcida: repique curto e baixo do estouro de torcida
    if (!A.torcida) return;
    tocarReacao("uh", "sons/uh_torcida.mp3", (A.lotado ? 0.75 : 0.6) * A.volume);   // o arquivo ja tem o fade no final
  };

  // ---- toque na bola (15/12, sons do Ricardo): chute, passe, dominio, conducao e cabecada, na hora do contato (bola3d.js) ----
  // Web Audio, e nao new Audio(): sem atraso entre o pe e o som. Cada toque sai um pouco mais grave ou agudo, para nao soar repetido.
  const TOQUE = { chute: ["bola_chute", .62, 1], passe: ["bola_passe", .42, 1], cabeca: ["bola_passe", .4, .78], dominio: ["bola_passe", .17, .9], conducao: ["bola_passe", .1, 1.1], busca: ["bola_passe", .1, .95], quique: ["bola_passe", .13, .72], defesa: ["bola_passe", .5, .66], bloqueio: ["bola_chute", .35, 1.1], disputa: ["bola_passe", .48, .7], queda: ["bola_chute", .3, .42], carrinho: ["grama", .5, 1] };   // grama: chiado do deslize, feito aqui mesmo
  let cxT = null, saiT = null; const bufT = {};
  A.prepararToques = () => {
    if (cxT) { if (cxT.state === "suspended") cxT.resume().catch(() => {}); return; }
    const C = window.AudioContext || window.webkitAudioContext; if (!C) return;
    cxT = new C(); saiT = cxT.createGain(); saiT.connect(cxT.destination);
    { const n = Math.floor(cxT.sampleRate * .75), b = cxT.createBuffer(1, n, cxT.sampleRate), d = b.getChannelData(0); let g = 0, h = 0; for (let i = 0; i < n; i++) { const u = i / n, r = Math.random() * 2 - 1; g += (r - g) * .22; h += (g - h) * .04; d[i] = (g - h) * 1.5 * Math.min(1, u / .06) * Math.pow(1 - u, 1.6); } bufT.grama = b; }
    for (const n of ["bola_chute", "bola_passe"]) fetch(`sons/${n}.wav`).then(r => r.arrayBuffer()).then(b => new Promise((ok, no) => cxT.decodeAudioData(b, ok, no))).then(b => bufT[n] = b).catch(() => {});
  };
  A.toqueBola = (tipo, perto) => {   // perto: camera na beira do campo, o toque chega mais forte
    const t = TOQUE[tipo]; if (!A.torcida || !t || !cxT || cxT.state !== "running" || !bufT[t[0]]) return false;
    const s = cxT.createBufferSource(), g = cxT.createGain(); s.buffer = bufT[t[0]]; s.playbackRate.value = t[2] * (.94 + Math.random() * .12);
    g.gain.value = Math.min(1, t[1] * (perto ? 1.35 : 1) * (A.falando ? .7 : 1) * (.85 + Math.random() * .3) * A.volume); s.connect(g); g.connect(saiT); s.start(); return true;
  };

  // ---- apito do arbitro: gravacao real (CC0, splicesound), sopro curto; o ultimo pode ser longo ----
  // se o arquivo nao tocar (navegador sem mp3, arquivo faltando), cai no apito sintetizado
  A.apito = (vezes = 1, longo = false) => {
    if (A._apitoSint) return apitoSint(vezes, longo);
    let t = 0;
    for (let i = 0; i < vezes; i++) {
      const ult = longo && i === vezes - 1;
      setTimeout(() => {
        const a = new Audio(ult ? "sons/apito_longo.mp3" : "sons/apito_curto.mp3");
        a.volume = Math.min(1, 0.4 * A.volume);
        a.play().catch(() => { A._apitoSint = true; apitoSint(1, ult); });
      }, t);
      t += 520;
    }
  };
  const apitoSint = (vezes = 1, longo = false) => {
    try {
      A.ctx = A.ctx || new (window.AudioContext || window.webkitAudioContext)();
      const ctx = A.ctx;
      let t = ctx.currentTime + 0.02;
      for (let i = 0; i < vezes; i++) {
        const dur = longo && i === vezes - 1 ? 1.1 : 0.32;
        const o = ctx.createOscillator(), g = ctx.createGain(), lfo = ctx.createOscillator(), lg = ctx.createGain();
        o.type = "square"; o.frequency.value = 2900;
        lfo.frequency.value = 28; lg.gain.value = 120; lfo.connect(lg); lg.connect(o.frequency);
        g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(0.05 * A.volume, t + 0.02);
        g.gain.setValueAtTime(0.05 * A.volume, t + dur - 0.05); g.gain.linearRampToValueAtTime(0, t + dur);
        o.connect(g); g.connect(ctx.destination);
        o.start(t); lfo.start(t); o.stop(t + dur); lfo.stop(t + dur);
        t += dur + 0.12;
      }
    } catch (e) { /* sem som */ }
  };

  // ---- fala sincronizada ----
  // toca os segmentos em sequencia; onSeg(i) e chamado quando cada um comeca (para mostrar o texto junto)
  // sons da torcida ligados a um trecho da fala: entram ANTES do narrador falar
  const somDe = s => s.som || (s.s === "gol" ? "explosao" : null);
  const disparar = som => { if (som === "vaia") A.vaia(); else if (som === "explosao") A.explosao(); else if (som === "uh") A.uh(); else A.reacao(som); };
  // marco (15/12, "o lance do video esta atrasado em relacao a narracao"): { k, leva, inicia }. A bola tem de chegar junto com a fala k.
  // Mede quanto duram as falas antes dela; a jogada comeca "leva" segundos antes. Se as falas forem curtas demais, a jogada abre primeiro
  // e o narrador espera o que falta.
  const antes = som => som === "explosao" ? 0.7 : som ? 1.0 : 0;
  const duracao = url => new Promise(ok => { const a = new Audio(); a.preload = "metadata"; const t = setTimeout(() => ok(null), 900), fim = v => { clearTimeout(t); ok(v); }; a.onloadedmetadata = () => fim(isFinite(a.duration) ? a.duration : null); a.onerror = () => fim(null); a.src = url; });
  const mudo = s => Math.min(4500, 700 + s.t.length * 45) / 1000;
  async function cronometrar(segs, k) {
    const d = await Promise.all(segs.slice(0, k).map(async s => {
      if (!A.narracao) return mudo(s);
      const us = (await Promise.all(A.partes(s).map(p => p.clip ? p.clip : comPrazo(A.url(p.t, s.s), A.prazoVoz || 2500)))).filter(Boolean);
      if (!us.length) return mudo(s);
      const v = await Promise.all(us.map(duracao)); return v.reduce((a, x) => a + (x == null ? mudo(s) / us.length : x) + .08, 0);
    }));
    const som = somDe(segs[k]); return Math.max(0, d.reduce((a, b) => a + b, 0) - (som ? antes(som) - .35 : -.1));
  }
  A.falar = async (segs, onSeg, marco) => {
    const meu = ++A.cancelado;
    A.falando = true; duck(true);
    const disparado = new Set();
    try {
      if (marco && marco.k > 0) {
        const total = await cronometrar(segs, marco.k); if (meu !== A.cancelado) return false;
        const leva = marco.leva(), folga = total - leva, comeca = () => { if (meu === A.cancelado) marco.inicia(Math.max(.5, leva + Math.min(0, folga + espera))); }, espera = Math.max(0, Math.min(2.6, -folga));
        if (folga > .05) setTimeout(comeca, folga * 1000); else { comeca(); if (espera > .05) await esperar(espera * 1000, meu); }
      }
      for (let i = 0; i < segs.length; i++) {
        if (meu !== A.cancelado) return false;
        const s = segs[i], prox = segs[i + 1];
        // cada segmento pode virar varias partes (gravacao do usuario + voz sintetica)
        const urls = A.narracao ? (await Promise.all(A.partes(s).map(p => p.clip ? p.clip : comPrazo(A.url(p.t, s.s), A.prazoVoz || 2500)))).filter(Boolean) : [];
        if (meu !== A.cancelado) return false;
        // se a torcida ainda nao reagiu (nao deu para antecipar), ela reage e o narrador entra logo depois
        const som = somDe(s);
        if (som && !disparado.has(i)) { disparado.add(i); disparar(som); await esperar(som === "explosao" ? 900 : 450, meu); }
        duck(s.s === "tensao" ? "tensao" : true);   // a torcida cresce junto com o ataque
        onSeg && onSeg(i);
        // o som do proximo trecho (gol, uuuh) comeca no finalzinho deste: a torcida explode junto com a bola entrando
        const antecipa = prox && somDe(prox) ? () => { if (!disparado.has(i + 1)) { disparado.add(i + 1); disparar(somDe(prox)); } } : null;
        if (antecipa) antecipa.antes = somDe(prox) === "explosao" ? 0.7 : 1.0;   // o uuuh vem no chute, antes do narrador contar o lance
        if (urls.length) {
          for (let k = 0; k < urls.length; k++) {
            if (meu !== A.cancelado) return false;
            await tocar(urls[k], meu, k === urls.length - 1 ? antecipa : null);
          }
        }
        else {   // sem voz: a torcida tambem reage um pouquinho antes do texto do lance aparecer
          const ms = Math.min(4500, 700 + s.t.length * 45);
          if (antecipa) { await esperar(Math.max(0, ms - 700), meu); antecipa(); await esperar(700, meu); }
          else await esperar(ms, meu);
        }
      }
      return true;
    } finally {
      if (meu === A.cancelado) { A.falando = false; duck(false); }
    }
  };
  const tocar = (url, meu, noFinal) => new Promise(res => {
    const a = new Audio(url);
    a.volume = Math.min(1, A.volume);
    A.atual = a;
    let avisou = false;
    const avisa = () => { if (!avisou && noFinal) { avisou = true; noFinal(); } };
    const fim = () => { clearInterval(chk); avisa(); res(); };
    const chk = setInterval(() => {
      if (meu !== A.cancelado) { a.pause(); fim(); return; }
      if (a.duration && a.duration - a.currentTime <= (noFinal && noFinal.antes || 0.7)) avisa();
    }, 50);
    a.onended = fim; a.onerror = fim;
    a.play().catch(fim);
  });
  const esperar = (ms, meu) => new Promise(res => {
    const t0 = Date.now();
    const chk = setInterval(() => { if (meu !== A.cancelado || Date.now() - t0 >= ms) { clearInterval(chk); res(); } }, 50);
  });
  // amostra para escolher a voz do locutor
  A.testarVoz = voz => {
    A.voz = voz; salvar(); A.calar();
    return A.falar([{ s: "tensao", t: "Lá vai o Flamengo! Arrascaeta carrega... tocou pro Pedro... Pedro dominou... bateu!" },
      { s: "festa", t: "Tá lá! Gol do Flamengo! Marcou Pedro!", som: "explosao" }, { s: "festa", t: "Bateu cruzado, sem chance! Pode correr pro abraço!" }]);
  };
  A.calar = () => { A.cancelado++; if (A.atual) A.atual.pause(); A.falando = false; duck(false); };
  return A;
})();
