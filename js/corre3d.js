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
    C.saltar = (jog, M, B) => { for (const k in jog) por(jog[k], lugar(M, k), M, B); };
    C.mover = (jog, M, R, dt, seg, B) => {
      const PL = C.PL && C.PL.R === R ? C.PL : null; let cortou = false;
      if (!R) C.PL = null;
      if (PL && PL.corte && !PL.feito && R.t >= PL.tc) { PL.feito = cortou = true; for (const k in jog) por(jog[k], PL.P[k] ? ponto(PL.P[k], R.t) : lugar(M, k), M, B); }
      for (const k in jog) {
        const q = jog[k]; if (!q.mv) { const v = M.vis && M.vis[k], p = v ? [v.x, v.y] : lugar(M, k); q.mv = { x: p[0], y: p[1], vx: 0, vy: 0 }; }
        const v = q.mv, vm = VM * rap(M, k) * (M.vel === "rapido" && !R ? 1.25 : 1), ess = PL && PL.ess.has(k), o = PL && PL.P[k];
        let p, T = .8, lim = vm;
        if (o && (!PL.corte || PL.feito)) { p = ponto(o, R.t); T = PL.corte ? .16 : .35; lim = vm * 1.25; if (ess) { T = .12; lim = 30; const d = PL.de[k]; if (d && !PL.corte) { const w = 1 - sua(R.t / .7); p[0] += d[0] * w; p[1] += d[1] * w; } } }
        else if (M.apitou && !R) { q.fim = q.fim || [v.x + v.vx * .35, v.y + v.vy * .35]; p = q.fim.slice(); T = .5; }   // o juiz apitou o fim do tempo: freia e fica parado
        else p = lugar(M, k);
        if (!M.apitou) q.fim = null;
        if (!M.apitou && M.parado !== "inicio" && !ess && !(R && R.barreira && R.barreira.includes(k))) { const g = MB.gingado(k, seg); p[0] += g[0]; p[1] += g[1]; }
        if (dt) { const x = v.x, y = v.y; MB.movSuave(v, "x", "vx", p[0], T, lim, dt); MB.movSuave(v, "y", "vy", p[1], T, lim, dt); const d = Math.hypot(v.x - x, v.y - y), m = lim * dt; if (d > m) { v.x = x + (v.x - x) * m / d; v.y = y + (v.y - y) * m / d; const e = Math.hypot(v.vx, v.vy); if (e > lim) { v.vx *= lim / e; v.vy *= lim / e; } } }
        q.base = { x: v.x, z: abre(v.x, v.y) };
      }
      return cortou;
    };
    return C;
  };
})();
