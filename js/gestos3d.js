// GESTOS DE DISPUTA (PROMPT_DEVS_jogabilidade_real.md, 16/12): carrinho, queda com rolamento, tropeco, pedalada, corte, bote e ombro.
// Poses-chave no esqueleto do atleta (atleta3d.js chama aplicar e assentar). Angulos em radianos; frente positivo.
// pit: tronco inteiro para a frente; rol: para o lado; yaw: vira no chao; spin: roda no proprio eixo (rolar); ar: altura do pulo.
// coxa [frente, abre, torce], canela dobra, coluna/peito/cabeca [frente, lado], braco [x, y, z do braco, x, y, z do antebraco] (x para fora).
(() => {
  const G = MB.gestos3d = {}, T2 = Math.PI * 2, SOLTO = [.35, -1, .1, .25, -.8, .5], ABRE = [1, -.1, .1, 1, .25, .35];
  G.MOV = {
    car: { dur: 1.55, k: [
      [0, { coxaR: [.3, 0, 0], canelaR: .4, coxaL: [.1, 0, 0], canelaL: .5, coluna: [.1, 0], bracoL: SOLTO, bracoR: SOLTO }],
      [.1, { pit: -.25, rol: .12, coxaR: [.95, 0, 0], canelaR: .5, coxaL: [.55, .1, .4], canelaL: 1.35, coluna: [.25, 0], bracoL: ABRE, bracoR: ABRE }],
      [.2, { pit: -1.02, rol: .2, coxaR: [.5, .04, 0], canelaR: .06, coxaL: [.62, .4, 1.35], canelaL: 1.95, coluna: [.3, 0], cabeca: [.35, 0], bracoL: [.6, -.75, -.75, .15, -1, -.2], bracoR: [1, .15, .35, .7, .6, .4] }],
      [.58, { pit: -1.1, rol: .22, coxaR: [.42, .06, 0], canelaR: .05, coxaL: [.55, .42, 1.4], canelaL: 2.05, coluna: [.38, 0], cabeca: [.4, 0], bracoL: [.7, -.7, -.8, .15, -1, -.2], bracoR: [1, -.05, .3, .8, .4, .5] }],
      [.74, { pit: -.45, rol: .12, coxaR: [.95, .05, 0], canelaR: .95, coxaL: [1.05, .25, .9], canelaL: 2.05, coluna: [.4, 0], cabeca: [.15, 0], bracoL: [.5, -.95, -.2, .2, -1, .2], bracoR: [.4, -.5, .8, .1, -.2, 1] }],
      [.88, { pit: .38, coxaR: [1.45, .05, 0], canelaR: 1.45, coxaL: [.25, .05, .1], canelaL: 1.3, coluna: [.25, 0], bracoL: [.3, -.9, .4, .1, -.4, 1], bracoR: [.3, -.9, .5, .1, -.5, 1] }],
      [1, { pit: .05, coxaR: [.15, 0, 0], canelaR: .25, coxaL: [0, 0, 0], canelaL: .15, bracoL: SOLTO, bracoR: SOLTO }]] },
    cai: { dur: 2.3, k: [
      [0, { coxaR: [.3, 0, 0], canelaR: .5, coxaL: [-.1, 0, 0], canelaL: .4, bracoL: SOLTO, bracoR: SOLTO }],
      [.08, { pit: .55, ar: .5, coxaR: [-.25, 0, 0], canelaR: 1.0, coxaL: [.5, 0, 0], canelaL: 1.1, coluna: [.1, 0], bracoL: [.6, -.1, 1, .3, .2, 1], bracoR: [.6, .1, 1, .3, .3, 1] }],
      [.16, { pit: 1.3, ar: .35, yaw: .15, coxaR: [-.1, .05, 0], canelaR: .7, coxaL: [.15, .05, 0], canelaL: .55, coluna: [-.12, 0], cabeca: [-.4, 0], bracoL: [.55, .5, 1, .2, .7, .7], bracoR: [.55, .5, 1, .2, .7, .7] }],
      [.24, { pit: 1.52, yaw: .6, spin: .35, coxaR: [.1, .08, 0], canelaR: .5, coxaL: [.25, .05, 0], canelaL: .5, coluna: [.05, 0], cabeca: [-.15, 0], bracoL: [.6, -.2, .8, -.6, .4, .7], bracoR: [.6, -.2, .8, -.6, .4, .7] }],
      [.62, { pit: 1.55, yaw: 1.5, spin: T2 + .2, coxaR: [.45, .05, 0], canelaR: .7, coxaL: [.3, .05, 0], canelaL: .6, coluna: [.2, 0], cabeca: [.15, 0], bracoL: [.5, -.5, .7, -.7, .2, .7], bracoR: [.5, -.5, .7, -.7, .2, .7] }],
      [.7, { pit: 1.5, yaw: 1.5, spin: T2 + .75, coxaR: [.8, .05, 0], canelaR: 1.2, coxaL: [.55, .05, 0], canelaL: 1.1, coluna: [.3, 0], cabeca: [.2, 0], bracoL: [.4, -.4, .9, -.4, -.4, .9], bracoR: [.4, -.4, .9, -.4, -.4, .9] }],
      [.82, { pit: .95, yaw: .75, spin: T2, coxaR: [1.35, .1, 0], canelaR: 1.95, coxaL: [.95, .1, 0], canelaL: 1.8, coluna: [.15, 0], cabeca: [-.3, 0], bracoL: [.4, -.4, 1, .1, -.2, 1], bracoR: [.4, -.4, 1, .1, -.2, 1] }],
      [.91, { pit: .42, yaw: .2, spin: T2, coxaR: [1.4, .05, 0], canelaR: 1.4, coxaL: [.2, .05, 0], canelaL: 1.25, coluna: [.2, 0], bracoL: [.3, -.9, .4, .1, -.4, 1], bracoR: [.3, -.8, .6, -.2, -.7, .7] }],
      [1, { pit: .05, yaw: 0, spin: T2, coxaR: [.15, 0, 0], canelaR: .25, coxaL: [0, 0, 0], canelaL: .15, bracoL: SOLTO, bracoR: SOLTO }]] },
    tro: { dur: .85, k: [
      [0, {}], [.25, { pit: .55, coluna: [.15, .1], cabeca: [-.2, 0], bracoL: [1, .3, .5, .7, .6, .5], bracoR: [.8, -.3, .9, .3, .2, 1] }],
      [.55, { pit: .42, rol: .12, coluna: [.1, -.1], bracoL: [.8, -.4, -.3, .6, -.5, .4], bracoR: [1, .35, .3, .7, .7, .4] }], [1, { bracoL: SOLTO, bracoR: SOLTO }]] },
    ped: { dur: .62, k: [   // a perna contorna a bola por cima, de dentro para fora
      [0, {}], [.22, { pit: .12, rol: .1, coxaR: [.75, -.28, 0], canelaR: .75, coxaL: [.3, .06, 0], canelaL: .55, coluna: [.12, .1], bracoL: ABRE, bracoR: [.9, -.3, .5, .6, .1, .8] }],
      [.45, { pit: .1, rol: .02, coxaR: [1.0, .1, 0], canelaR: .5, coxaL: [.32, .06, 0], canelaL: .6, coluna: [.15, 0], bracoL: ABRE, bracoR: ABRE }],
      [.7, { pit: .1, rol: -.2, coxaR: [.6, .55, 0], canelaR: .55, coxaL: [.3, .1, 0], canelaL: .6, coluna: [.12, -.18], bracoL: [1, .1, .2, .8, .4, .4], bracoR: ABRE }], [1, { coxaR: [.2, .15, 0], canelaR: .3, coxaL: [0, 0, 0], canelaL: .2, bracoL: SOLTO, bracoR: SOLTO }]] },
    cor: { dur: .6, k: [   // finge para um lado, planta o pe e sai para o outro
      [0, {}], [.3, { pit: .12, rol: .34, coluna: [.12, .2], bracoL: ABRE, bracoR: ABRE, coxaL: [.35, .12, 0], canelaL: .75, coxaR: [.1, .42, 0], canelaR: .2 }],
      [.62, { pit: .22, rol: -.36, coluna: [.12, -.2], bracoL: [1, .1, .2, .8, .35, .4], bracoR: ABRE, coxaL: [.1, .38, 0], canelaL: .2, coxaR: [.6, .1, 0], canelaR: .85 }], [1, { pit: .12 }]] },
    bob: { dur: .95, k: [   // o marcador comprou o drible: peso no pe errado, pernas abertas
      [0, {}], [.28, { pit: .22, rol: .3, coluna: [.15, .15], coxaL: [.35, .5, 0], canelaL: .85, coxaR: [.1, .5, 0], canelaR: .25, bracoL: ABRE, bracoR: ABRE }],
      [.62, { pit: .3, rol: .16, coluna: [.15, -.2], coxaL: [.5, .35, 0], canelaL: .95, coxaR: [.3, .4, 0], canelaR: .5, bracoL: [1, .25, .2, .8, .6, .3], bracoR: [.8, -.5, .3, .6, -.1, .7] }], [1, {}]] },
    bot: { dur: .65, k: [   // desarme em pe: estica a perna na bola
      [0, {}], [.4, { pit: .1, rol: -.08, coluna: [.2, 0], coxaR: [1.05, .12, 0], canelaR: .35, coxaL: [.1, .08, 0], canelaL: .95, bracoL: ABRE, bracoR: [.9, -.2, -.3, .8, 0, .3] }], [1, {}]] },
    pul: { dur: .62, k: [   // pula por cima do carrinho
      [0, {}], [.2, { pit: .2, ar: 0, coxaL: [.6, 0, 0], canelaL: 1, coxaR: [.5, 0, 0], canelaR: 1 }], [.5, { pit: .22, ar: 4.2, coxaL: [1.15, .1, 0], canelaL: 1.5, coxaR: [.75, .1, 0], canelaR: 1.7, bracoL: ABRE, bracoR: ABRE }],
      [.82, { pit: .12, ar: .4, coxaL: [.6, .05, 0], canelaL: .5, coxaR: [.1, .05, 0], canelaR: .6, bracoL: ABRE, bracoR: ABRE }], [1, {}]] },
    omb: { dur: .7, k: [   // ombro com ombro
      [0, {}], [.35, { pit: .14, rol: .26, coluna: [.1, .14], bracoL: [.55, -.8, .2, .1, -.5, 1], bracoR: [.8, -.3, -.2, .7, 0, .5] }], [.7, { pit: .16, rol: .1, bracoL: SOLTO, bracoR: [.9, -.2, .2, .7, .2, .5] }], [1, {}]] }
  };
  const sua = u => u * u * (3 - 2 * u), ax = (x, y, z, g) => { const s = Math.sin(g / 2); return [x * s, y * s, z * s, Math.cos(g / 2)]; };
  const mul = (a, b) => [a[3] * b[0] + a[0] * b[3] + a[1] * b[2] - a[2] * b[1], a[3] * b[1] - a[0] * b[2] + a[1] * b[3] + a[2] * b[0], a[3] * b[2] + a[0] * b[1] - a[1] * b[0] + a[2] * b[3], a[3] * b[3] - a[0] * b[0] - a[1] * b[1] - a[2] * b[2]];
  const conj = q => [-q[0], -q[1], -q[2], q[3]], un = v => { const l = Math.hypot(...v) || 1; return v.map(x => x / l); };
  const entre = (a, b) => { b = un(b); return un([a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0], 1 + a[0] * b[0] + a[1] * b[1] + a[2] * b[2]]); };
  const NUM = ["pit", "rol", "yaw", "spin", "ar"];
  // quais ossos cada gesto comanda: os que aparecem em alguma pose; onde uma pose nao diz nada, vale o movimento de baixo (correr, parado)
  for (const n in G.MOV) { const m = G.MOV[n]; m.ossos = [...new Set(m.k.flatMap(([, p]) => Object.keys(p)))].filter(o => !NUM.includes(o)); }
  let dirs = null;
  const troca = o => /L$/.test(o) ? o.slice(0, -1) + "R" : /R$/.test(o) ? o.slice(0, -1) + "L" : o;
  // q: giro de cada osso; D: dados do esqueleto; mov { t, u (0 a 1), w (peso), l (lado: 1 ou -1) }. Devolve o pulo (ar)
  G.aplicar = (q, D, mov) => {
    const m = G.MOV[mov.t]; if (!m) return 0; const u = Math.max(0, Math.min(1, mov.u)), l = mov.l < 0 ? -1 : 1, K = m.k;
    if (!dirs) { const O = D.ossos, I = D.I, d = (a, b) => un([0, 1, 2].map(k => O[I[b]][k + 2] - O[I[a]][k + 2])); dirs = { L: [d("bracoL", "anteL"), d("anteL", "maoL")], R: [d("bracoR", "anteR"), d("anteR", "maoR")] }; }
    let i = 0; while (i < K.length - 2 && u > K[i + 1][0]) i++;
    const A = K[i], B = K[i + 1], f0 = Math.max(0, Math.min(1, (u - A[0]) / (B[0] - A[0]))), f = mov.t === "cai" && A[0] >= .24 && A[0] < .6 ? 1 - Math.pow(1 - f0, 1.5) : sua(f0), w = mov.w == null ? 1 : mov.w;
    const num = n => (A[1][n] || 0) * (1 - f) + (B[1][n] || 0) * f;
    const mistura = (osso, b, p) => { const k = D.I[osso] * 4, n = Math.hypot(q[k], q[k + 1], q[k + 2], q[k + 3]) || 1, sg = q[k] * b[0] + q[k + 1] * b[1] + q[k + 2] * b[2] + q[k + 3] * b[3] < 0 ? -1 : 1; for (let j = 0; j < 4; j++) q[k + j] = q[k + j] / n * (1 - p) + b[j] * sg * p; };
    for (const o of m.ossos) {
      const a = A[1][o], b = B[1][o]; if (a == null && b == null) continue;
      const p = w * (a != null && b != null ? 1 : a != null ? 1 - f : f), x = a == null ? b : a, y = b == null ? a : b, v = typeof x === "number" ? x * (1 - f) + y * f : x.map((c, j) => c * (1 - f) + y[j] * f), alvo = l < 0 ? troca(o) : o, e = /L$/.test(alvo) ? 1 : -1;
      if (o.startsWith("coxa")) mistura(alvo, mul(mul(ax(1, 0, 0, -v[0]), ax(0, 0, 1, v[1] * e)), ax(0, 1, 0, v[2] * e)), p);
      else if (o.startsWith("canela")) mistura(alvo, ax(1, 0, 0, v), p);
      else if (o.startsWith("braco")) { const s = alvo.slice(-1), b1 = entre(dirs[s][0], [v[0] * e, v[1], v[2]]), a1 = entre(dirs[s][1], [v[3] * e, v[4], v[5]]); mistura("braco" + s, b1, p); mistura("ante" + s, mul(conj(b1), a1), p); }
      else mistura(o, mul(ax(1, 0, 0, v[0]), ax(0, 0, 1, -v[1] * l)), p);
    }
    // o corpo inteiro gira pela bacia
    const sp = num("spin"), W = mul(mul(mul(ax(0, 1, 0, num("yaw") * l * w), ax(0, 0, 1, -num("rol") * l * w)), ax(1, 0, 0, num("pit") * w)), ax(0, 1, 0, (w < 1 ? sp % T2 * w : sp) * l));
    const k = D.I.quadril * 4, n = Math.hypot(q[k], q[k + 1], q[k + 2], q[k + 3]) || 1, r = mul(W, [q[k] / n, q[k + 1] / n, q[k + 2] / n, q[k + 3] / n]); for (let j = 0; j < 4; j++) q[k + j] = r[j];
    return num("ar") * w;
  };
  G.inclinar = (q, D, p, r) => { const v = (o, f) => { const k = D.I[o] * 4, n = Math.hypot(q[k], q[k + 1], q[k + 2], q[k + 3]) || 1, g = mul(mul(ax(0, 0, 1, -r * f), ax(1, 0, 0, p * f)), [q[k] / n, q[k + 1] / n, q[k + 2] / n, q[k + 3] / n]); for (let j = 0; j < 4; j++) q[k + j] = g[j]; }; v("quadril", .55); v("coluna", .45); };
  // espessura do corpo em volta de cada junta: a parte mais baixa encosta na grama
  const GROSSO = { quadril: 1.15, coluna: 1, peito: 1.05, pescoco: .7, cabeca: .95, braco: .55, ante: .42, mao: .3, coxa: .85, canela: .55, pe: .55, dedo: .22, clav: .5 };
  G.assentar = (P, D) => { let m = 1e9; for (const o in D.I) { const y = P[D.I[o] * 3 + 1] - (GROSSO[o] || GROSSO[o.replace(/[LR]$/, "")] || .4); if (y < m) m = y; } return -m; };
})();
