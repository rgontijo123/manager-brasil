// FASE 3 da concorrencia (PROMPT_DEVS_concorrencia.md), item 17 (data-f9): lance animado em 2D.
// Um canvas por cima do campinho (partida.js) anima, a 60 quadros por segundo, cada lance que o motor gera:
// troca de passes, cruzamento com altura (bola maior e sombra), chute, goleiro, rede balancando, barreira na falta,
// escanteio, impedimento com a linha. Comeca junto com a narracao do lance (lanceNoCampo) e some no fim,
// deixando o campinho como estava. Liga e desliga no botao do campinho (guardado em localStorage "mb-lance2d").
// Sem biblioteca: Canvas 2D puro. MB.lance2d.fps() mede o desempenho.
(() => {
  if (typeof document === "undefined") return;
  const L = MB.lance2d = {};
  let M = null, cv = null, ctx = null, A = null, raf = 0, escala = 1, ox = 0, oy = 0;
  // bonecos iguais aos do campinho (SVG): sprite de cada time copiado do proprio SVG, numero e nota com o mesmo estilo
  let sprites = [null, null], estiloNum = null;
  const fps = { n: 0, t0: 0, ult: 0 };
  L.ligado = () => localStorage.getItem("mb-lance2d") !== "nao";
  L.fps = () => fps.ult;
  // custo medio de desenhar um quadro (ms): abaixo de 16,7 ms cabe em 60 quadros por segundo
  const custo = { soma: 0, n: 0, max: 0 };
  L.custo = () => ({ media: custo.n ? +(custo.soma / custo.n).toFixed(2) : 0, max: +custo.max.toFixed(2), quadros: custo.n });
  const lerp = (a, b, t) => a + (b - a) * t;
  const ease = t => t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2;
  const cl = (v, a, b) => Math.max(a, Math.min(b, v));
  let sorte = Math.random;   // partida por link: sorteio igual nos dois aparelhos (M.sorte, partida.js)
  const rnd = (a, b) => a + sorte() * (b - a);   // so visual: nao usa o gerador do jogo

  // ---------------- montagem (chamada pelo desenharCampo) ----------------
  L.montar = (Mx, el) => {
    if (M !== Mx) A = null;   // redesenho no meio do lance (alguem entrou): o lance continua
    M = Mx;
    const svg = el.querySelector("svg.campo2d");
    if (!svg) return;
    el.style.position = "relative";
    cv = document.createElement("canvas");
    cv.className = "lance2d";
    el.appendChild(cv);
    ctx = cv.getContext("2d");
    const bt = document.createElement("button");
    bt.className = "lance2d-bt" + (L.ligado() ? " ativo" : "");
    bt.title = "Animar os lances (gols, chances, faltas e escanteios) no campinho";
    bt.textContent = L.ligado() ? "Lance animado: ligado" : "Lance animado: desligado";
    bt.onclick = () => { const on = !L.ligado(); localStorage.setItem("mb-lance2d", on ? "sim" : "nao"); bt.classList.toggle("ativo", on); bt.textContent = on ? "Lance animado: ligado" : "Lance animado: desligado"; if (!on) parar(); };
    el.appendChild(bt);
    ajustar();
    copiarBonecos(svg);
    if (A) cv.classList.add("mostra");
  };
  function copiarBonecos(svg) {
    sprites = [null, null]; estiloNum = null;
    try {
      const t0 = svg.querySelector(".jog .num2d");
      if (t0) { const cs = getComputedStyle(t0); estiloNum = { fam: cs.fontFamily || "sans-serif", peso: cs.fontWeight || "800" }; }
      for (const l of [0, 1]) {
        const g = svg.querySelector(`.jog[data-l="${l}"]`); if (!g) continue;
        let partes = "";
        for (const el of g.children) {
          if (el.matches("text, .nota2d")) continue;
          const c = el.cloneNode(true);
          if (el.tagName.toLowerCase() === "circle") { const cs = getComputedStyle(el); c.setAttribute("stroke", cs.stroke); c.setAttribute("stroke-width", cs.strokeWidth.replace("px", "")); }
          partes += c.outerHTML;
        }
        const txt = g.querySelector("text.num2d");
        const num = txt ? { fill: txt.getAttribute("fill"), stroke: txt.getAttribute("stroke"), sw: parseFloat(getComputedStyle(txt).strokeWidth) || 0.45 } : null;
        const img = new Image();
        img.src = "data:image/svg+xml;charset=utf-8," + encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="-3 -3 6 6" width="192" height="192"><defs><clipPath id="cj2d"><circle r="2.3"/></clipPath></defs>${partes}</svg>`);
        sprites[l] = { img, num };
      }
    } catch (e) { console.error("lance2d bonecos", e); }
  }
  function ajustar() {
    if (!cv || !cv.parentNode) return false;
    const svg = cv.parentNode.querySelector("svg.campo2d"); if (!svg) return false;
    const r = svg.getBoundingClientRect(), pr = cv.parentNode.getBoundingClientRect();
    if (!r.width) return false;
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    cv.style.left = (r.left - pr.left) + "px"; cv.style.top = (r.top - pr.top) + "px";
    cv.style.width = r.width + "px"; cv.style.height = r.height + "px";
    const w = Math.round(r.width * dpr), h = Math.round(r.height * dpr);
    if (cv.width !== w || cv.height !== h) { cv.width = w; cv.height = h; }
    escala = Math.min(cv.width / 104, cv.height / 68);   // viewBox do SVG: -2 -2 104 68, ajustado como o SVG (meet)
    ox = (cv.width - 104 * escala) / 2; oy = (cv.height - 68 * escala) / 2;
    return true;
  }
  // ---------------- roteiro de cada lance ----------------
  const chave = (l, i) => l + "-" + i;
  const vivos = l => M.P.t[l].campo.map((x, i) => ({ x, i })).filter(o => !o.x.saiu);
  const idx = (l, id) => { const i = M.P.t[l].campo.findIndex(x => x.id === id && !x.saiu); return i >= 0 ? i : null; };
  const goleiro = l => { const o = vivos(l).find(o => o.x.pos === "GOL"); return o ? o.i : null; };
  const pos0 = k => M.vis && M.vis[k] ? [M.vis[k].x, M.vis[k].y] : (M.pos2d && M.pos2d[k]) ? M.pos2d[k].slice() : [50, 32];   // onde o boneco esta na tela agora
  function maisPerto(l, p, exc) {
    let b = null, bd = 1e9;
    for (const o of vivos(l)) { if (o.x.pos === "GOL" || (exc && exc.includes(o.i))) continue; const q = pos0(chave(l, o.i)), d = Math.hypot(q[0] - p[0], q[1] - p[1]); if (d < bd) { bd = d; b = o.i; } }
    return b;
  }
  // atores: posicao inicial (do campinho) e alvos no tempo; bola: trechos com altura
  function novoRoteiro(e) {
    const at = e.t, df = 1 - at, dir = at === 0 ? 1 : -1, gx = at === 0 ? 100 : 0;
    const X = d => gx - dir * d;   // d = distancia ate a linha de fundo de quem ataca
    const R = { e, at, dir, gx, t: 0, dur: 0, bola: [], atores: {}, rot: "", rede: 0, linha: null, barreira: [], tags: {}, fim: null };
    const ator = (l, i, alvos) => { if (i == null) return; const k = chave(l, i); R.atores[k] = R.atores[k] || { l, i, p0: pos0(k), alvos: [] }; R.atores[k].alvos.push(...alvos); };
    const bola = (t0, t1, de, para, h = 0, curva = 0) => R.bola.push({ t0, t1, de, para, h, curva });
    const b0 = M.visB ? [cl(M.visB.x, 2, 98), cl(M.visB.y, 2, 62)] : [50, 32];
    // empurra o bloco: quem ataca sobe, quem defende fecha a area
    for (const o of vivos(at)) if (o.x.pos !== "GOL") { const p = pos0(chave(at, o.i)); ator(at, o.i, [{ t0: 0, t1: 0.9, p: [cl(p[0] + dir * 9, 3, 97), p[1]] }]); }
    for (const o of vivos(df)) if (o.x.pos !== "GOL") { const p = pos0(chave(df, o.i)); ator(df, o.i, [{ t0: 0, t1: 0.9, p: [cl(lerp(p[0], X(8), 0.35), 3, 97), lerp(p[1], 32, 0.25)] }]); }
    const gkD = goleiro(df), gkA = goleiro(at);
    // Duas linhas de marcacao e ataque em posicao legal (15/12). Lp: distancia da linha de zaga ao gol quando sai o passe (tp);
    // fim: onde e quando a bola e finalizada. livres: quem tem roteiro proprio. O goleador sai da linha junto com o passe.
    const bloco = (Lp, tp, fim, tf, livres, sh) => {
      const dG = p => Math.abs(gx - p[0]), cada = (l, f) => vivos(l).filter(o => o.x.pos !== "GOL" && !livres.includes(chave(l, o.i))).map(o => ({ i: o.i, p: pos0(chave(l, o.i)), w: MB.mov.pesoLance(M.S, o.x, l === at) - (l === df && sh != null && o.x.ord && o.x.ord.marcar === M.P.t[at].campo[sh].id ? 40 : 0) })).sort((a, b) => dG(a.p) + a.w - dG(b.p) - b.w).forEach(f);   // ficha e ordens decidem quem chega na frente e quem fica
      const novo = (l, i, alvos) => { const k = chave(l, i); R.atores[k] = { l, i, p0: pos0(k), alvos }; };
      const yB = fim[1], dF = dG(fim), yc = 32 + (yB - 32) * 0.3, def = [], t1 = Math.max(0.35, tp - 0.05);
      cada(df, o => def.push(o));
      // quatro mais recuados: linha de zaga, do lado da bola; os dois mais proximos correm com o goleador ate ficar entre ele e o gol
      const zaga = def.slice(0, 4).sort((a, b) => a.p[1] - b.p[1]), n = zaga.length;
      const perto = zaga.map((o, j) => ({ j, d: Math.abs(yc + (j - (n - 1) / 2) * 9.5 - yB) })).sort((a, b) => a.d - b.d).map(o => o.j);
      zaga.forEach((o, j) => {
        const y = cl(yc + (j - (n - 1) / 2) * 9.5, 4, 60), k = perto.indexOf(j), u = k === 0 ? [dF - (dF > 18 ? 3.5 : 1.5), lerp(yB, 32, 0.12) + (y > yB ? 1.5 : -1.5)] : k === 1 ? [Math.max(3.5, Math.min(Lp, dF - 3.2)), lerp(yB, 32, 0.45)] : [Math.max(4, Math.min(Lp, dF + 0.5)), lerp(y, 32, 0.25)];
        novo(df, o.i, [{ t0: 0, t1, p: [X(Lp), y] }, { t0: tp + 0.1, t1: tf + 0.12, p: [X(u[0]), u[1]] }]);
      });
      // meio: segunda linha na frente da area; o resto fica para o contra-ataque
      const meio = def.slice(4, 8).sort((a, b) => a.p[1] - b.p[1]);
      meio.forEach((o, j) => { const y = cl(32 + (yB - 32) * 0.4 + (j - (meio.length - 1) / 2) * 10, 4, 60); novo(df, o.i, [{ t0: 0, t1, p: [X(Lp + 9 + (j % 2) * 1.5), y] }, { t0: tp + 0.15, t1: tf + 0.2, p: [X(Math.max(dF + 4, Lp + 3)), lerp(y, yB, 0.25)] }]); });
      def.slice(8).forEach((o, j) => novo(df, o.i, [{ t0: 0, t1: 0.9, p: [X(Lp + 25 + j * 5), lerp(o.p[1], 32, 0.3)] }]));
      // ataque: um no segundo pau, dois na entrada da area, dois na sobra e a defesa perto do meio
      let a = 0; cada(at, o => {
        const j = a++, lado = yB > 32 ? -1 : 1, v = [[1.2, 32 + lado * 11], [6.5, 32 + lado * 3], [8, 32 - lado * 15], [15, 32 + lado * 17], [17, 32 - lado * 4]][j], d = v ? Lp + v[0] : Lp + 28 + (j - 5) * 3, y = v ? lerp(v[1], o.p[1], 0.25) : o.p[1];
        novo(at, o.i, [{ t0: 0, t1, p: [X(d), y] }, { t0: tp + 0.15, t1: tf + 0.2, p: [X(v ? Math.max(dF + 1.5 + j * 2, d - 4.5) : d - 2), y] }]);
      });
      if (sh != null) novo(at, sh, [{ t0: 0, t1, p: [X(Math.max(Lp + 0.9, dF + 4)), lerp(yB, 32, 0.15)] }, { t0: tp, t1: tf, p: fim }]);
      R.passe = { t: tp, at, df, gx, dir0: dir, exc: ass != null ? chave(at, ass) : null };
    };
    if (gkD != null) ator(df, gkD, [{ t0: 0, t1: 0.6, p: [X(1.2), 32] }]);
    // escanteio: seis atacam a area, cada um com o marcador entre ele e o gol; dois na sobra; um de cada lado no meio
    const marcarArea = (alvo, tc, livres) => {
      const pos = [[5.5, 27], [6.5, 37], [9, 30.5], [10, 35], [12, 25], [18, 32], [22, 42], [40, 24], [44, 40]], tira = l => vivos(l).filter(o => o.x.pos !== "GOL" && !livres.includes(chave(l, o.i))).sort((a, b) => Math.abs(gx - pos0(chave(l, a.i))[0]) - Math.abs(gx - pos0(chave(l, b.i))[0]));
      const por = (l, i, p, q) => { const k = chave(l, i); R.atores[k] = { l, i, p0: pos0(k), alvos: [{ t0: 0, t1: 0.85, p: [X(p[0]), p[1]] }, { t0: tc + 0.1, t1: tc + 0.6, p: [X(q[0]), q[1]] }] }; };
      const puxa = p => [lerp(p[0], Math.abs(gx - alvo[0]), p[0] < 15 ? 0.22 : 0), lerp(p[1], alvo[1], p[0] < 15 ? 0.22 : 0)];
      tira(at).forEach((o, j) => { const p = pos[j] || [46, 32]; por(at, o.i, p, puxa(p)); });
      tira(df).forEach((o, j) => { const b = pos[j] || [34, 32], p = j < 7 ? [Math.max(2.2, b[0] - 1.7), b[1] + (b[1] > 32 ? -1 : 1)] : [b[0] - 10, b[1]]; por(df, o.i, p, puxa(p)); });
    };
    const fin = e.jog != null ? idx(at, e.jog) : null, ass = e.ass != null ? idx(at, e.ass) : null;
    const chute = ["gol", "defesa", "trave", "fora", "bloqueio", "var"].includes(e.tipo);
    if (chute) {
      const sh = fin != null ? fin : maisPerto(at, [X(12), 32]);
      const yAlvo = e.tipo === "trave" ? (sorte() < 0.5 ? 28.6 : 35.4) : e.tipo === "fora" ? (sorte() < 0.5 ? rnd(23, 26.5) : rnd(37.5, 41)) : rnd(29.6, 34.4);
      let pSh, tChute;
      if (e.origem === "penalti") {
        pSh = [X(10.5), 32];
        ator(at, sh, [{ t0: 0, t1: 0.6, p: [X(13), 31] }, { t0: 1.0, t1: 1.25, p: pSh }]);
        bola(0, 0.5, b0, pSh);
        bola(1.25, 1.6, pSh, [X(-1.4), yAlvo], e.tipo === "fora" ? 2.5 : 0.6);
        // regra: todos fora da area e da meia-lua ate a cobranca (so o batedor e o goleiro)
        const fila = [];
        for (const l of [at, df]) for (const o of vivos(l)) if (!(o.x.pos === "GOL" || (l === at && o.i === sh))) fila.push({ l, i: o.i, p: pos0(chave(l, o.i)) });
        fila.sort((a, b) => a.p[1] - b.p[1]).forEach((f, n) => {   // em linha na entrada da area, na ordem em que estavam
          const y = 6 + n * (52 / Math.max(1, fila.length - 1));
          R.atores[chave(f.l, f.i)] = { l: f.l, i: f.i, p0: f.p, alvos: [{ t0: 0, t1: 0.9, p: [X((y > 22 && y < 42 ? 21 : 18.5) + (n % 2) * 3.2 + rnd(0, 1)), y] }] };
        });
        tChute = 1.25; R.rot = "PÊNALTI";
      } else if (e.origem === "falta" || e.origem === "cruzamento") {
        const pF = [X(rnd(19, 26)), rnd(18, 46)];
        // barreira: 4 defensores a 9,15 m (8,7 unidades) da bola, na linha do gol
        const vx = gx - pF[0], vy = 32 - pF[1], n = Math.hypot(vx, vy), ux = vx / n, uy = vy / n;
        const exc = [];
        for (let k = 0; k < 4; k++) { const d = maisPerto(df, pF, exc); if (d == null) break; exc.push(d); const off = (k - 1.5) * 2.4; ator(df, d, [{ t0: 0.2, t1: 0.9, p: [pF[0] + ux * 8.7 - uy * off, pF[1] + uy * 8.7 + ux * off] }]); R.barreira.push(chave(df, d)); }
        const cob = e.origem === "cruzamento" && ass != null ? ass : sh;
        ator(at, cob, [{ t0: 0.2, t1: 0.9, p: [pF[0] - dir * 1.8, pF[1]] }]);
        bola(0, 0.6, b0, pF);
        if (e.origem === "falta") { bola(1.2, 1.85, pF, [X(-1.4), yAlvo], 3.2, (pF[1] < 32 ? 1 : -1) * 5); tChute = 1.2; pSh = pF; }
        else {   // levantada na area: cruzamento e cabecada
          pSh = [X(rnd(5, 9)), rnd(27, 37)];
          ator(at, sh, [{ t0: 0.6, t1: 1.6, p: pSh }]);
          bola(1.2, 1.75, pF, pSh, 6.5);
          bola(1.75, 2.1, pSh, [X(-1.4), yAlvo], 0.8); tChute = 1.75;
        }
        bloco(Math.max(9, Math.min(14, Math.abs(gx - pF[0]) - 9)), 1.2, e.origem === "falta" ? [X(9), 32] : pSh, 1.75, [...R.barreira, chave(at, cob)], e.origem === "falta" ? null : sh);
        R.rot = "FALTA";
      } else if (e.origem === "escanteio") {
        const yc = sorte() < 0.5 ? 0.6 : 63.4, pC = [X(0.6), yc];
        const cob = ass != null ? ass : maisPerto(at, pC, [sh]);
        ator(at, cob, [{ t0: 0, t1: 0.7, p: [X(1.6), yc + (yc < 32 ? 1.4 : -1.4)] }]);
        pSh = [X(rnd(5, 9)), rnd(27, 37)];
        ator(at, sh, [{ t0: 0.5, t1: 1.55, p: pSh }]);
        bola(0, 0.45, b0, pC);
        bola(0.95, 1.6, pC, pSh, 7);
        bola(1.6, 1.95, pSh, [X(-1.4), yAlvo], 0.8); tChute = 1.6;
        marcarArea(pSh, 0.95, [chave(at, cob), chave(at, sh)]);
        R.rot = "ESCANTEIO";
      } else {
        // jogada: um ou dois passes e a finalizacao
        pSh = e.longe ? [X(rnd(21, 27)), rnd(20, 44)] : e.cabeca ? [X(rnd(5, 9)), rnd(27, 37)] : [X(rnd(8, 15)), rnd(22, 42)];
        let t = 0, de = b0;
        if (ass != null && ass !== sh) {
          const pA = e.cabeca ? [X(rnd(8, 16)), sorte() < 0.5 ? rnd(5, 11) : rnd(53, 59)] : [X(rnd(20, 30)), rnd(14, 50)];
          ator(at, ass, [{ t0: 0, t1: 0.75, p: pA }]);
          bola(0, 0.75, de, pA); de = pA; t = 0.75;
          R.tags[chave(at, ass)] = 1;
        }
        ator(at, sh, [{ t0: t * 0.5, t1: t + 0.7, p: pSh }]);
        bola(t + 0.05, t + 0.7, de, pSh, e.cabeca ? 6 : 0.4);
        tChute = t + 0.85;
        if (!t) { R.bola[0].t0 = 0.4; R.bola[0].t1 = 1.05; tChute = 1.2; }   // sem passe antes: um instante para as linhas se formarem
        { const tp = t ? t + 0.05 : 0.4, dF = Math.abs(gx - pSh[0]); bloco(e.longe ? dF - 7 : Math.max(dF + 4.5, e.cabeca ? 10 : 15), tp, pSh, t ? t + 0.7 : 1.05, ass != null && ass !== sh ? [chave(at, ass), chave(at, sh)] : [chave(at, sh)], sh); }
        bola(tChute, tChute + (e.longe ? 0.55 : 0.4), pSh, [X(-1.4), yAlvo], e.longe ? 2.4 : e.cabeca ? 0.6 : 0.5);
      }
      R.tags[chave(at, sh)] = 1;
      const tFim = R.bola[R.bola.length - 1].t1;
      const ultimo = R.bola[R.bola.length - 1];
      R.fimChute = tFim;
      // goleiro: no gol pula para o outro lado (atrasado); na defesa chega na bola; na trave e fora, salta e fica olhando
      if (gkD != null) {
        const yG = e.tipo === "defesa" ? yAlvo : e.tipo === "gol" ? (yAlvo > 32 ? yAlvo - 3.5 : yAlvo + 3.5) : lerp(32, yAlvo, 0.6);
        ator(df, gkD, [{ t0: tChute + 0.08, t1: tFim + 0.05, p: [X(1.4), cl(yG, 27.5, 36.5)] }]);
      }
      if (e.tipo === "defesa") { ultimo.para = [X(1.6), yAlvo]; bola(tFim, tFim + 0.45, ultimo.para, [X(rnd(5, 9)), yAlvo + (yAlvo > 32 ? 8 : -8)], 1.5); R.rot = R.rot || "DEFESA"; }
      else if (e.tipo === "trave") { ultimo.para = [gx, yAlvo]; bola(tFim, tFim + 0.5, [gx, yAlvo], [X(rnd(6, 11)), yAlvo + (yAlvo > 32 ? 6 : -6)], 1.2); R.rot = "NA TRAVE"; }
      else if (e.tipo === "fora") { ultimo.para = [gx + dir * 3, yAlvo]; ultimo.h = Math.max(ultimo.h, sorte() < 0.4 ? 4.5 : 1); R.rot = R.rot === "PÊNALTI" ? "PRA FORA" : "PRA FORA"; }
      else if (e.tipo === "bloqueio") {
        const pB = [lerp(ultimo.de[0], ultimo.para[0], 0.35), lerp(ultimo.de[1], ultimo.para[1], 0.35)];
        const d = maisPerto(df, pB); if (d != null) ator(df, d, [{ t0: ultimo.t0 - 0.3, t1: ultimo.t0 + 0.05, p: pB }]);
        const t1 = ultimo.t0 + (ultimo.t1 - ultimo.t0) * 0.35; ultimo.t1 = t1; ultimo.para = pB; R.fimChute = t1;
        bola(t1, t1 + 0.4, pB, [pB[0] - dir * 6, pB[1] + rnd(-10, 10)], 1.4); R.rot = "TRAVADO";
      } else if (e.tipo === "gol" || e.tipo === "var") {
        R.redeEm = tFim; R.rot = e.tipo === "var" ? "VAR" : "GOL";
        // comemoracao: o time corre para o artilheiro
        const pc = [X(rnd(3, 7)), yAlvo > 32 ? 52 : 12];
        ator(at, sh, [{ t0: tFim + 0.1, t1: tFim + 1.2, p: pc }]);
        if (e.tipo === "gol") for (const o of vivos(at)) if (o.i !== sh && o.x.pos !== "GOL") { const q = pos0(chave(at, o.i)); ator(at, o.i, [{ t0: tFim + 0.3, t1: tFim + 1.6, p: [lerp(q[0], pc[0], 0.65) + rnd(-2, 2), lerp(q[1], pc[1], 0.65) + rnd(-3, 3)] }]); }
      }
      R.dur = R.bola[R.bola.length - 1].t1 + (e.tipo === "gol" ? 1.9 : 0.9);
    } else if (e.tipo === "escanteio") {
      const yc = sorte() < 0.5 ? 0.6 : 63.4, pC = [X(0.6), yc];
      const cb = e.cob != null ? idx(at, e.cob) : null, cob = cb != null ? cb : maisPerto(at, pC, vivos(at).filter(o => o.x.pos === "ATA").map(o => o.i));   // o batedor oficial (motor), nunca o centroavante por estar perto
      ator(at, cob, [{ t0: 0, t1: 0.7, p: [X(1.6), yc + (yc < 32 ? 1.4 : -1.4)] }]);
      bola(0, 0.45, b0, pC);
      const pA = [X(rnd(6, 11)), rnd(26, 38)];
      const zag = maisPerto(df, pA); if (zag != null) ator(df, zag, [{ t0: 0.6, t1: 1.45, p: pA }]);
      marcarArea(pA, 0.95, [chave(at, cob), chave(df, zag)]);
      bola(0.95, 1.55, pC, pA, 7);
      bola(1.55, 1.95, pA, [X(rnd(22, 30)), rnd(16, 48)], 3);
      R.rot = "ESCANTEIO"; R.dur = 2.4;
      if (cob != null) R.tags[chave(at, cob)] = 1;
    } else if (e.tipo === "falta" || e.tipo === "amarelo" || e.tipo === "vermelho") {
      // e.t = quem fez a falta: a bola para, os dois chegam juntos
      const vit = 1 - at, pF = b0;
      const a1 = maisPerto(vit, pF), d1 = maisPerto(at, pF);
      R.atores = {};
      if (a1 != null) ator(vit, a1, [{ t0: 0, t1: 0.35, p: [pF[0], pF[1]] }]);
      if (d1 != null) ator(at, d1, [{ t0: 0, t1: 0.35, p: [pF[0] + 1.6, pF[1] + 0.8] }]);
      bola(0, 0.35, b0, [pF[0] + 0.8, pF[1] - 0.6]);
      R.rot = e.tipo === "falta" ? "FALTA" : e.tipo === "amarelo" ? "AMARELO" : "VERMELHO"; R.dur = 1.4;
      if (d1 != null) R.tags[chave(at, d1)] = 1;
    } else if (e.tipo === "impedimento") {
      const ultDef = vivos(df).filter(o => o.x.pos !== "GOL").map(o => pos0(chave(df, o.i))[0]).sort((a, b) => dir > 0 ? b - a : a - b)[0] || X(20);
      const atac = maisPerto(at, [ultDef, 32]);
      const pAt = [ultDef + dir * 2.5, rnd(22, 42)];
      if (atac != null) ator(at, atac, [{ t0: 0.2, t1: 0.9, p: pAt }]);
      bola(0.35, 0.95, b0, pAt, 1.5);
      R.linha = ultDef; R.rot = "IMPEDIMENTO"; R.dur = 1.8;
      if (atac != null) R.tags[chave(at, atac)] = 1;
    } else return null;
    preparar(R);
    return R;
  }
  // deixa o roteiro continuo: cada movimento parte de onde o anterior estava (antes, dois movimentos sobrepostos faziam
  // o boneco dar um salto) e tem tempo para correr a distancia
  const NOME = { defesa: "DEFENDEU!", trave: "NA TRAVE!", fora: "PRA FORA!", bloqueio: "TRAVADO!", gol: "GOOOL!", var: "VAR", amarelo: "CARTÃO AMARELO", vermelho: "CARTÃO VERMELHO", impedimento: "IMPEDIMENTO", falta: "FALTA" };
  function preparar(R) {
    const e = R.e, chute = ["gol", "defesa", "trave", "fora", "bloqueio", "var"].includes(e.tipo);
    let k = M.vel === "rapido" ? 1.05 : M.vel === "lento" ? 1.7 : 1.35;
    for (const c in R.atores) {
      const a = R.atores[c];
      a.alvos = a.alvos.map((al, n) => ({ al, n })).sort((x, y) => x.al.t0 - y.al.t0 || x.n - y.n).map(o => o.al);
      a.ini = [a.p0];
      for (let j = 1; j < a.alvos.length; j++) a.ini[j] = trecho(a, j - 1, a.alvos[j].t0);
      if (R.tags[c]) a.alvos.forEach((al, j) => { const d = Math.hypot(al.p[0] - a.ini[j][0], al.p[1] - a.ini[j][1]); k = Math.max(k, d / (Math.max(0.2, al.t1 - al.t0) * 34)); });
    }
    R.k = Math.min(k, 2.1);
    R.vis = {};   // posicao desenhada, com a velocidade que o boneco ja tinha
    for (const l of [0, 1]) M.P.t[l].campo.forEach((x, i) => { const c = chave(l, i), p = pos0(c), v = M.vis && M.vis[c]; R.vis[c] = { x: p[0], y: p[1], vx: v ? v.vx : 0, vy: v ? v.vy : 0 }; });
    const ub = R.bola[R.bola.length - 1];
    R.fim = ub ? ub.para : null;
    R.chega = R.redeEm != null ? R.redeEm : chute ? R.fimChute : R.dur * 0.6;
    const orig = R.rot === "VAR" || R.rot === "GOL" || NOME[e.tipo] === R.rot + "!" ? "" : R.rot;
    const time = String(M.P.t[e.tipo === "falta" || e.tipo === "amarelo" || e.tipo === "vermelho" ? 1 - R.at : R.at].nome || "").toUpperCase();
    R.abre = chute ? ({ penalti: "PÊNALTI", falta: "COBRANÇA DE FALTA", cruzamento: "FALTA NA ÁREA", escanteio: "ESCANTEIO" }[e.origem] || "ATAQUE") + " · " + time : e.tipo === "escanteio" ? "ESCANTEIO · " + time : "";
    R.res = e.tipo === "escanteio" ? "" : NOME[e.tipo] || orig;
    R.dur += 0.5 / R.k;
  }

  // ---------------- quadro a quadro ----------------
  const trecho = (a, j, t) => { const al = a.alvos[j], u = ease(cl((t - al.t0) / Math.max(0.01, al.t1 - al.t0), 0, 1)); return [lerp(a.ini[j][0], al.p[0], u), lerp(a.ini[j][1], al.p[1], u)]; };
  function posAtor(a, t) {
    let j = -1;
    while (j + 1 < a.alvos.length && a.alvos[j + 1].t0 <= t) j++;
    return j < 0 ? a.p0.slice() : trecho(a, j, t);
  }
  function posBola(R, t) {
    let b = { x: R.bola.length ? R.bola[0].de[0] : 50, y: R.bola.length ? R.bola[0].de[1] : 32, h: 0 };
    for (const s of R.bola) {
      if (t < s.t0) break;
      const u = cl((t - s.t0) / Math.max(0.01, s.t1 - s.t0), 0, 1), v = s.h > 2 ? u : ease(u);
      // curva (falta com efeito): controle deslocado na perpendicular
      const mx = (s.de[0] + s.para[0]) / 2, my = (s.de[1] + s.para[1]) / 2 + s.curva;
      const x = s.curva ? (1 - v) * (1 - v) * s.de[0] + 2 * (1 - v) * v * mx + v * v * s.para[0] : lerp(s.de[0], s.para[0], v);
      const y = s.curva ? (1 - v) * (1 - v) * s.de[1] + 2 * (1 - v) * v * my + v * v * s.para[1] : lerp(s.de[1], s.para[1], v);
      b = { x, y, h: s.h * 4 * u * (1 - u) };
    }
    return b;
  }
  function quadro(agora) {
    raf = 0;
    if (!A || !cv || !cv.isConnected || !M) { if (cv) cv.classList.remove("mostra"); A = null; return; }
    if (!ajustar()) { A = null; return; }
    // pausa da partida congela o lance
    const dt = Math.min(0.05, (agora - (A.ult || agora)) / 1000); A.ult = agora;
    const anda = dt > 0 && !(M.pausaUsuario || M.congelado || M.parado === "intervalo");
    if (anda) A.t += dt / A.k;
    fps.n++; if (agora - fps.t0 >= 1000) { fps.ult = Math.round(fps.n * 1000 / (agora - fps.t0)); fps.n = 0; fps.t0 = agora; }
    const R = A, t = R.t, c0 = performance.now();
    // campo inteiro sempre a vista: o zoom no lance foi retirado a pedido do Ricardo (12/12)
    const W = cv.width / 2, H = cv.height / 2;
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.clearRect(0, 0, cv.width, cv.height);   // o gramado e o do proprio campinho: aqui so entram bonecos, bola e letreiro
    ctx.setTransform(escala, 0, 0, escala, ox + 2 * escala, oy + 2 * escala);
    // rede (balanca no gol)
    for (const lado of [0, 100]) {
      const fora = lado === 0 ? -1 : 1, bal = R.redeEm != null && lado === R.gx && t > R.redeEm ? Math.sin((t - R.redeEm) * 18) * Math.exp(-(t - R.redeEm) * 2.2) * 0.9 : 0;
      ctx.strokeStyle = "rgba(255,255,255,.55)"; ctx.lineWidth = 0.12;
      for (let k = 0; k <= 6; k++) { const y = 28.5 + k * (7 / 6); ctx.beginPath(); ctx.moveTo(lado, y); ctx.lineTo(lado + fora * (1.6 + bal * (1 - Math.abs(k - 3) / 3)), y); ctx.stroke(); }
      for (let k = 0; k <= 3; k++) { const x = lado + fora * (k * 0.55 + (k ? bal * 0.5 : 0)); ctx.beginPath(); ctx.moveTo(x, 28.5); ctx.lineTo(x, 35.5); ctx.stroke(); }
      ctx.strokeStyle = "#fff"; ctx.lineWidth = 0.35; ctx.beginPath(); ctx.moveTo(lado, 28.5); ctx.lineTo(lado, 35.5); ctx.stroke();
    }
    // linha do impedimento
    if (R.linha != null) { ctx.strokeStyle = "rgba(255,214,10,.85)"; ctx.setLineDash([1, 0.8]); ctx.lineWidth = 0.3; ctx.beginPath(); ctx.moveTo(R.linha, 0); ctx.lineTo(R.linha, 64); ctx.stroke(); ctx.setLineDash([]); }
    // jogadores
    const b = posBola(R, t); R.b = b;
    const kit = M.kit || [{ f: "#e33", b: "#fff" }, { f: "#36c", b: "#fff" }];
    const nomes = [];
    // ate sair o passe, ninguem do ataque passa da linha do penultimo defensor (nem da bola)
    let lim = null;
    if (R.passe && t < R.passe.t) { const q = R.passe, ds = vivos(q.df).map(o => R.vis[chave(q.df, o.i)]).filter(Boolean).map(v => Math.abs(q.gx - v.x)).sort((a, b) => a - b); lim = Math.min(ds[1] == null ? 99 : ds[1], Math.abs(q.gx - b.x)) + 0.3; }
    for (const l of [1 - R.at, R.at]) M.P.t[l].campo.forEach((x, i) => {
      if (x.saiu) return;
      const k = chave(l, i), a = R.atores[k];
      const alvo = a ? posAtor(a, t) : null, v = R.vis[k] = R.vis[k] || { x: pos0(k)[0], y: pos0(k)[1], vx: 0, vy: 0 };
      if (alvo && !R.tags[k]) { const gi = MB.gingado(k, agora / 1000); alvo[0] += gi[0]; alvo[1] += gi[1]; }   // quem nao participa da jogada tambem se mexe
      if (alvo && anda) { const z = R.tags[k] || x.pos === "GOL" ? 1 : MB.mov.rapidez(M.S, x), T = 0.14 / z, vm = R.tags[k] ? 60 : 34 * z; MB.movSuave(v, "x", "vx", alvo[0], T, vm, dt); MB.movSuave(v, "y", "vy", alvo[1], T, vm, dt); }
      if (lim != null && l === R.passe.at && k !== R.passe.exc && x.pos !== "GOL" && Math.abs(R.passe.gx - v.x) < lim) { v.x += (R.passe.gx - R.passe.dir0 * lim - v.x) * Math.min(1, dt * 9); if (v.vx * R.passe.dir0 > 0) v.vx *= 0.5; }
      const p = [v.x, v.y];
      // mesma bolinha do campinho: sprite copiado do SVG (camisa com listras/faixa), sombra igual ao drop-shadow
      const sp = sprites[l];
            if (sp && sp.img.complete && sp.img.naturalWidth) ctx.drawImage(sp.img, p[0] - 3, p[1] - 3, 6, 6);
      else { ctx.fillStyle = kit[l].f; ctx.beginPath(); ctx.arc(p[0], p[1], 2.3, 0, Math.PI * 2); ctx.fill(); ctx.strokeStyle = kit[l].b; ctx.lineWidth = 0.6; ctx.stroke(); }
      if (R.barreira.includes(k)) { ctx.strokeStyle = "#ffd60a"; ctx.lineWidth = 0.6; ctx.beginPath(); ctx.arc(p[0], p[1], 2.3, 0, Math.PI * 2); ctx.stroke(); }
      const j = M.S.jogadores[x.id];
      if (j && j.num) {
        const nm = sp && sp.num, en = estiloNum || { fam: "sans-serif", peso: "800" };
        ctx.font = `${en.peso} 2.3px ${en.fam}`; ctx.textAlign = "center"; ctx.textBaseline = "alphabetic";
        if (nm && nm.stroke) { ctx.strokeStyle = nm.stroke; ctx.lineWidth = nm.sw; ctx.lineJoin = "round"; ctx.strokeText(String(j.num), p[0], p[1] + 0.85); }
        ctx.fillStyle = (nm && nm.fill) || kit[l].b; ctx.fillText(String(j.num), p[0], p[1] + 0.85);
      }
      // nota embaixo, como no campinho
      const nt = R.notas && R.notas[k];
      if (nt) {
        ctx.fillStyle = "rgba(10,14,20,.82)"; ctx.beginPath(); ctx.roundRect ? ctx.roundRect(p[0] - 2.3, p[1] + 2.7, 4.6, 2.5, 0.6) : ctx.rect(p[0] - 2.3, p[1] + 2.7, 4.6, 2.5); ctx.fill();
        ctx.fillStyle = nt.cor; ctx.font = `800 1.75px ${(estiloNum || { fam: "sans-serif" }).fam}`; ctx.textAlign = "center"; ctx.textBaseline = "alphabetic"; ctx.fillText(nt.txt, p[0], p[1] + 4.55);
      }
      if (R.tags[k] && j) nomes.push([p, MB.apelido(j.n)]);
    });
    for (const [p, n] of nomes) {
      ctx.font = "bold 2.2px system-ui, sans-serif"; const w = ctx.measureText(n).width + 1.6, ly = p[1] > 8 ? p[1] - 4.4 : p[1] + 5.2;
      ctx.fillStyle = "rgba(10,14,20,.78)"; ctx.beginPath(); ctx.roundRect ? ctx.roundRect(p[0] - w / 2, ly - 1.6, w, 3.2, 0.8) : ctx.rect(p[0] - w / 2, ly - 1.6, w, 3.2); ctx.fill();
      ctx.fillStyle = "#fff"; ctx.textAlign = "center"; ctx.textBaseline = "middle"; ctx.fillText(n, p[0], ly + 0.1);
    }
    // bola: sombra no chao e a bola subindo (maior quanto mais alta)
    ctx.fillStyle = "rgba(0,0,0,.35)"; ctx.beginPath(); ctx.ellipse(b.x + b.h * 0.25, b.y + 0.4, 1 + b.h * 0.05, 0.6, 0, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = "#fff"; ctx.strokeStyle = "#111"; ctx.lineWidth = 0.3;
    ctx.beginPath(); ctx.arc(b.x, b.y - b.h * 0.7, 1.15 + b.h * 0.07, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    // letreiro: primeiro o que esta acontecendo, depois o resultado
    const saiu = t >= R.chega, rot = saiu ? R.res : R.abre;
    if (rot) {
      const gol = saiu && e2(R) === "gol", tp = saiu ? (t - R.chega) * R.k : t * R.k, fs = (gol ? 8 : 4.2) * (saiu ? lerp(1.35, 1, ease(cl(tp / 0.25, 0, 1))) : 1);
      ctx.setTransform(escala, 0, 0, escala, W - 50 * escala, H - 32 * escala);
      ctx.globalAlpha = cl(tp / 0.2, 0, 1) * cl((R.dur - t) * R.k / 0.4, 0, 1);
      ctx.font = `900 ${fs}px system-ui, sans-serif`; ctx.textAlign = "center"; ctx.textBaseline = "middle";
      const w = ctx.measureText(rot).width + 5;
      ctx.fillStyle = "rgba(8,12,18,.72)"; ctx.beginPath(); ctx.roundRect ? ctx.roundRect(50 - w / 2, 8 - fs * 0.75, w, fs * 1.5, 1.4) : ctx.rect(50 - w / 2, 8 - fs * 0.75, w, fs * 1.5); ctx.fill();
      ctx.fillStyle = gol ? "#ffd60a" : "#fff"; ctx.fillText(rot, 50, 8.2);
      ctx.globalAlpha = 1;
    }
    const gasto = performance.now() - c0; custo.soma += gasto; custo.n++; custo.max = Math.max(custo.max, gasto);
    // entra e sai com transicao suave (css)
    if (t >= R.dur) {
      cv.classList.remove("mostra");
      // a bola do campinho fica onde o lance terminou (o resto o partida.js ja posicionou)
      A = null; return;
    }
    raf = requestAnimationFrame(quadro);
  }
  const e2 = R => R.e.tipo;
  function parar() { if (raf) cancelAnimationFrame(raf); raf = 0; A = null; if (cv) cv.classList.remove("mostra"); }

  // ---------------- entrada: chamado pelo lanceNoCampo, junto com a narracao ----------------
  L.lance = (Mx, e) => {
    M = Mx;
    if (!L.ligado() || !cv || !cv.isConnected || M.pulando || document.hidden) return null;
    const imp = ["gol", "var", "defesa", "trave", "fora", "bloqueio", "escanteio", "falta", "amarelo", "vermelho", "impedimento"];
    if (!imp.includes(e.tipo)) return null;
    // um lance em andamento so e interrompido por um mais importante (o narrado entra na frente do que nao e: senao a voz conta um e a tela mostra outro)
    const peso = x => x === "gol" || x === "var" ? 3 : ["defesa", "trave", "fora", "bloqueio"].includes(x) ? 2 : 1;
    if (A && A.t < A.dur && peso(e.tipo) <= peso(A.e.tipo) && !((e.imp || 0) >= 2 && (A.e.imp || 0) < 2)) return { ignorado: true };
    let R = null;
    sorte = M.sorte ? M.sorte(`l${e.per}.${e.min}.${e.tipo}.${e.t}.${e.jog}`) : Math.random;
    try { R = novoRoteiro(e); } catch (err) { console.error("lance2d", err); }
    if (!R) return null;
    // notas que o campinho mostra embaixo de cada jogador (mesma cor e texto)
    R.notas = {};
    try {
      cv.parentNode.querySelectorAll("svg.campo2d .jog").forEach(g => {
        const n = g.querySelector(".nota2d"), tx = n && n.querySelector("text");
        if (!tx || !tx.textContent || getComputedStyle(n).display === "none" || +getComputedStyle(n).opacity === 0) return;
        R.notas[g.dataset.l + "-" + g.dataset.i] = { txt: tx.textContent, cor: getComputedStyle(tx).fill || "#e8edf3" };
      });
    } catch (err) { }
    R.sobre = !!(A && A.b);
    const vb = M.visB || { x: 50, y: 32 }; R.b = { x: vb.x, y: vb.y };
    A = R; A.ult = 0;
    cv.classList.add("mostra");
    if (!raf) raf = requestAnimationFrame(quadro);
    return R;
  };
  // quantos segundos a bola leva para chegar neste lance (ensaio: nada aparece na tela). Usado para casar a jogada com a narracao.
  L.leva = (Mx, e) => { const m0 = M; M = Mx; try { const s0 = sorte; sorte = Math.random; const R = novoRoteiro(e); sorte = s0; return R ? R.chega * R.k : 0; } catch (err) { return 2.2; } finally { M = m0 || Mx; } };
  // o lance real sai um pouco diferente do ensaio: acerta a velocidade dele para a bola chegar em seg segundos (no maximo 25%)
  L.acertar = (R, seg) => { if (R && R === A && R.t === 0 && R.chega) R.k = cl(seg / R.chega, R.k * 0.8, R.k * 1.3); };
  L.ativo = () => !!A;
  // chance importante: o relogio da partida espera ate pouco depois do chute (senao, no modo rapido, o lance se perde)
  L.segura = () => !!A && A.fimChute != null && (A.e.imp || 0) >= 2 && A.t < A.chega + 0.5;
  // espera a bola chegar (ou o lance ser interrompido; tem prazo, para nunca prender a partida)
  L.ate = R => new Promise(ok => {
    let resta = (R.chega * R.k + 1.5) * 1000, ult = performance.now();
    const f = () => { const ag = performance.now(); if (!(M && (M.pausaUsuario || M.congelado))) resta -= ag - ult; ult = ag; if (A !== R || R.t >= R.chega || resta <= 0 || document.hidden) ok(); else setTimeout(f, 30); };
    f();
  });
  // posicoes do lance, para o campinho por baixo acompanhar (assim a troca de um para o outro nao da salto)
  L.posicoes = () => {
    if (!A || !A.b) return null;
    const j = {}; for (const k in A.vis) j[k] = [A.vis[k].x, A.vis[k].y];
    return { j, b: A.b, opaco: (A.sobre || A.t * A.k > 0.35) && (A.dur - A.t) * A.k > 0.15 };
  };
  L._pos = () => { const p = L.posicoes(); return p && p.j; };   // testes
  L._posAtor = posAtor;   // bola3d.js: quem, pelo roteiro, esta no ponto em que a bola sai
  L._estado = () => A;   // testes
})();
