// NINGUEM APARECE DO NADA (PROMPT_DEVS_critica_3d.md, 15/12). So na transmissao 3D: onde cada jogador esta, com velocidade de gente.
// Jogada: o caminho e calculado de tras para a frente (do toque na bola para o comeco), com limite de velocidade. Se quem participa
// esta longe demais para chegar correndo, a TV corta a imagem (como na transmissao de verdade) e o lance ja abre com ele em posicao.
// Fora dos lances: corre para o lugar dele (M.pos2d), tambem com limite.
(() => {
  if (typeof document === "undefined") return;
  const VM = 9.8, H = .04;   // 1 unidade = 0,75 m (jogador de 2,4): 9,8 por segundo e um pique de 26 km/h
  MB.corre3d = abre => {
    const C = { PL: null }, x_ = (M, k) => M.P.t[+k[0]].campo[+k.slice(2)], rap = (M, k) => { const x = x_(M, k); return Math.max(.8, x ? MB.mov.rapidez(M.S, x) : 1); };
    const sua = u => { u = Math.max(0, Math.min(1, u)); return u * u * (3 - 2 * u); };
    const lugar = (M, k) => { const p = M.pos2d && M.pos2d[k], v = M.vis && M.vis[k]; return p ? [p[0], p[1]] : v ? [v.x, v.y] : [50, 32]; };
    // anda de p em direcao a (x, y), no maximo m
    const passo = (p, x, y, m) => { const dx = x - p[0], dy = y - p[1], d = Math.hypot(dx, dy), u = d > m ? m / d : 1; return [p[0] + dx * u, p[1] + dy * u]; };
    // bola parada: sobem para a area trotando (parada), nunca num pique do campo inteiro
    C.planejar = (R, jog, M, S, parada) => {
      const n = Math.ceil(R.dur / H) + 2, pos = MB.lance2d._posAtor, P = {}, ess = new Set(Object.keys(R.tags)); let longe = 0;
      for (const b of S) if (b.quem) ess.add(b.quem);
      for (const k in jog) {
        const a = R.atores[k], q = jog[k]; if (!a) continue;
        const ct = S.filter(b => b.quem === k).map(b => b.t0), tK = ct.length ? Math.max(...ct) : R.fimChute || R.chega, iK = Math.max(0, Math.min(n - 1, Math.round(tK / H))), lim = VM * rap(M, k) * (ess.has(k) ? 1.1 : 1) * (parada ? .7 : 1) * R.k * H, o = P[k] = new Array(n);
        o[iK] = pos(a, iK * H);
        for (let i = iK - 1; i >= 0; i--) { const p = pos(a, i * H); o[i] = passo(o[i + 1], p[0], p[1], lim); }
        for (let i = iK + 1; i < n; i++) { const p = pos(a, i * H); o[i] = passo(o[i - 1], p[0], p[1], lim); }
        if (ess.has(k) && q.mv) longe = Math.max(longe, Math.hypot(q.mv.x - o[0][0], q.mv.y - o[0][1]));
      }
      C.PL = { R, P, ess, longe, corte: parada || longe > 3.5, tc: null, de: {} };
      for (const k of ess) if (P[k] && jog[k] && jog[k].mv) C.PL.de[k] = [jog[k].mv.x - P[k][0][0], jog[k].mv.y - P[k][0][1]];
      return C.PL;
    };
    const ponto = (o, t) => { const f = Math.max(0, Math.min(o.length - 1.001, t / H)), i = Math.floor(f), u = f - i; return [o[i][0] + (o[i + 1][0] - o[i][0]) * u, o[i][1] + (o[i + 1][1] - o[i][1]) * u]; };
    C.onde = (k, t) => C.PL && C.PL.P[k] ? ponto(C.PL.P[k], t) : null;
    const por = (q, p, M, B) => { q.mv = { x: p[0], y: p[1], vx: 0, vy: 0 }; q.off = { x: 0, z: 0 }; q.lanceB = null; q.vel = 0; if (q.s) { q.s.x = null; q.s.ang = Math.atan2(-((B ? B.y : 32) - p[1]), (B ? B.x : 50) - p[0]); } };
    // depois de um corte de imagem: todos ja no lugar deles
    C.saltar = (jog, M, B) => { if (B && B.duelo) B.duelo.parar(jog); for (const k in jog) por(jog[k], lugar(M, k), M, B); };
    // A BOLA E UM IMA (PROMPT_DEVS_bola_ima.md, 16/12: "os jogadores sempre vao atras dela e nao fogem dela"). Bola rolando: quem recebe vem ao
    // encontro do passe; o marcador mais perto aperta e outros dois fecham atras dele; dois companheiros encostam para receber; o resto do
    // bloco se aproxima, e perto da bola ninguem corre para longe dela. Devolve o destino de cada um (no campo, como M.pos2d).
    const campoY = (x, z) => { let a = -12, b = 76; for (let i = 0; i < 14; i++) { const m = (a + b) / 2; if (abre(x, m) < z) a = m; else b = m; } return (a + b) / 2; };
    const semFugir = (p, v, bx, by, f, r0, r1) => { const dx = bx - v.x, dy = by - v.y, d = Math.hypot(dx, dy); if (d < .5 || d > r1) return; const r = ((p[0] - v.x) * dx + (p[1] - v.y) * dy) / d; if (r < 0) { const w = f * (d < r0 ? 1 : (r1 - d) / (r1 - r0)); p[0] -= dx / d * r * w; p[1] -= dy / d * r * w; } };
    const cl_ = (v, a, b) => Math.max(a, Math.min(b, v));
    C.papel = {};
    const ima = (jog, M, B) => {
      const E = B && B.estado && B.estado(), dk = E && (E.modo === "dono" ? E.k : E.modo === "voo" ? E.para : E.k || E.busca || (M.dono && M.dono.l + "-" + M.dono.i));
      if (!E || E.troca || M.apitou || M.aposGol || M.parado || !dk || !jog[dk] || !jog[dk].mv) { C.papel = {}; return null; }
      const voo = E.modo === "voo", bx = B.x, by = campoY(B.x, B.y), px = voo ? jog[dk].mv.x : bx, py = voo ? jog[dk].mv.y : by, la = +dk[0], velho = C.papel, papel = C.papel = {}, T = {};
      for (const l of [0, 1]) {
        const at = l === la, L = [];
        for (const k in jog) { const q = jog[k], x = x_(M, k); if (+k[0] !== l || q.gk || k === dk || !q.mv || !x || x.saiu || q.livre) continue; L.push({ k, d: Math.hypot(q.mv.x - px, q.mv.y - py) - (velho[k] ? 2.5 : 0) }); }
        L.sort((a, b) => a.d - b.d).slice(0, at ? 2 : 3).forEach((o, n) => { if (o.d < (at ? 34 : n ? 26 : 99)) papel[o.k] = (at ? "apoio" : "marca") + (n + 1); });
      }
      for (const k in jog) {
        const q = jog[k], v = q.mv; if (q.gk || !v) continue;
        const l = +k[0], at = l === la, p = lugar(M, k), pl = papel[k], gx = l ? 100 : 0;
        if (k === dk) {
          if (voo && E.fuga) { const z = E.fugaP = E.fugaP || [cl_(v.x + E.fuga.x, 2, 98), cl_(v.y + E.fuga.y, 2, 62)]; p[0] = z[0]; p[1] = z[1]; }   // passe no espaco: corre para ele
          else if (voo) { const dx = bx - v.x, dy = by - v.y, d = Math.hypot(dx, dy) || 1, a = Math.min(2.2, d * .3); p[0] = v.x + dx / d * a; p[1] = v.y + dy / d * a; }   // vem buscar o passe
          else if (E.modo === "solta") { p[0] = bx; p[1] = by; }
          T[k] = [p, voo ? (E.fuga ? .4 : .7) : .5, E.modo === "solta" ? .4 : 1]; continue;
        }
        if (pl && !at) {   // entre a bola e o gol dele
          const n = +pl[5], ux = gx - px, uy = 32 - py, u = Math.hypot(ux, uy) || 1, r = n === 1 ? 2 : n === 2 ? 5.5 : 8.5, sl = n === 1 ? 0 : (n === 2 ? 1 : -1) * (velho[k] === pl && q.ladoIma || (q.ladoIma = (v.y > py ? 1 : -1) * (n === 2 ? 1 : -1))) * (n === 2 ? 3.5 : 5);
          p[0] = px + ux / u * r - uy / u * sl; p[1] = py + uy / u * r + ux / u * sl; T[k] = [p, n === 1 ? .4 : .6]; if (n > 1) semFugir(p, v, px, py, .7, 10, 16); continue;
        }
        if (pl) {   // companheiro: encosta e se oferece
          const dx = p[0] - px, dy = p[1] - py, d = Math.hypot(dx, dy) || 1, r = pl[5] === "1" ? 9 : 13; if (d > r) { p[0] = px + dx / d * r; p[1] = py + dy / d * r; }
          semFugir(p, v, px, py, .7, 12, 20); T[k] = [p, .7]; continue;
        }
        p[0] += (px - p[0]) * (at ? .14 : .1); p[1] += (py - p[1]) * (at ? .14 : .22);
        semFugir(p, v, px, py, .85, 14, 26); T[k] = [p, .8];
      }
      const ks = Object.keys(T); for (let a = 0; a < ks.length; a++) for (let b = a + 1; b < ks.length; b++) {   // ombro a ombro, nunca um dentro do outro
        const A = jog[ks[a]].mv, D = jog[ks[b]].mv, dx = D.x - A.x, dy = D.y - A.y, d = Math.hypot(dx, dy) || .01; if (d > 2.2) continue;
        const f = (2.2 - d) * 1.8 / d, wa = ks[a] === dk ? 0 : ks[b] === dk ? 1 : .5; T[ks[a]][0][0] -= dx * f * wa * 2; T[ks[a]][0][1] -= dy * f * wa * 2; T[ks[b]][0][0] += dx * f * (1 - wa) * 2; T[ks[b]][0][1] += dy * f * (1 - wa) * 2;
      }
      return T;
    };
    C.mover = (jog, M, R, dt, seg, B) => {
      const DU = B && B.duelo; if (DU) { if (R && C.PL && C.PL.R === R && !R._limpo) { R._limpo = true; if (!["falta", "amarelo", "vermelho"].includes(R.e.tipo)) DU.parar(jog, C.PL.ess); } DU.passo(jog, M, R, dt); }
      const IM = R ? null : ima(jog, M, B);
      const PL = C.PL && C.PL.R === R ? C.PL : null; let cortou = false;
      if (!R) C.PL = null;
      if (PL && PL.corte && !PL.feito && R.t >= PL.tc) { PL.feito = cortou = true; if (B && B.duelo) B.duelo.parar(jog); for (const k in jog) por(jog[k], PL.P[k] ? ponto(PL.P[k], R.t) : lugar(M, k), M, B); }
      for (const k in jog) {
        const q = jog[k]; if (!q.mv) { const v = M.vis && M.vis[k], p = v ? [v.x, v.y] : lugar(M, k); q.mv = { x: p[0], y: p[1], vx: 0, vy: 0 }; }
        if (DU && DU.mover(q, dt)) { q.fim = null; continue; }
        const v = q.mv, vm = VM * rap(M, k) * (M.vel === "rapido" && !R ? 1.25 : 1), ess = PL && PL.ess.has(k), o = PL && PL.P[k];
        let p, T = .8, lim = vm;
        if (o && (!PL.corte || PL.feito)) { p = ponto(o, R.t); T = PL.corte ? .16 : .35; lim = vm * 1.25; if (ess) { T = .12; lim = 30; const d = PL.de[k]; if (d && !PL.corte) { const w = 1 - sua(R.t / .7); p[0] += d[0] * w; p[1] += d[1] * w; } } }
        else if (M.apitou && !R) { q.fim = q.fim || [v.x + v.vx * .35, v.y + v.vy * .35]; p = q.fim.slice(); T = .5; }   // o juiz apitou o fim do tempo: freia e fica parado
        else if (IM && IM[k]) { p = IM[k][0]; T = IM[k][1]; lim *= IM[k][2] || 1; }
        else p = lugar(M, k);
        if (R && o && !ess && !q.gk && B && B.estado && !(R.barreira && R.barreira.includes(k))) semFugir(p, v, B.x, campoY(B.x, B.y), .7, 9, 16);   // na jogada, quem esta em volta tambem nao foge
        if (!M.apitou) q.fim = null;
        if (!M.apitou && M.parado !== "inicio" && !ess && !(R && R.barreira && R.barreira.includes(k))) { const g = MB.gingado(k, seg), w = IM ? .4 : 1; p[0] += g[0] * w; p[1] += g[1] * w; }
        if (dt) { const x = v.x, y = v.y; MB.movSuave(v, "x", "vx", p[0], T, lim, dt); MB.movSuave(v, "y", "vy", p[1], T, lim, dt); const d = Math.hypot(v.x - x, v.y - y), m = lim * dt; if (d > m) { v.x = x + (v.x - x) * m / d; v.y = y + (v.y - y) * m / d; const e = Math.hypot(v.vx, v.vy); if (e > lim) { v.vx *= lim / e; v.vy *= lim / e; } } }
        q.base = { x: v.x, z: abre(v.x, v.y) };
      }
      return cortou;
    };
    return C;
  };
})();
