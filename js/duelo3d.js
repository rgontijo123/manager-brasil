// DISPUTA PELA BOLA (PROMPT_DEVS_jogabilidade_real.md, fase 1). So na transmissao 3D. O resultado continua sendo do motor: quando ele mantem a
// bola com o time, o marcador leva o drible; quando ele troca a posse, alguem toma a bola (bote ou carrinho); quando da falta, o carrinho pega o homem.
// Nada aqui muda placar, cartao, lesao ou nota. corre3d pergunta a mover(); bola3d chama tentar() e respeita D.A (duelo em andamento).
(() => {
  if (typeof document === "undefined") return;
  const cl = (v, a, b) => Math.max(a, Math.min(b, v)), R_ = Math.random, un = (x, z) => { const n = Math.hypot(x, z) || 1; return [x / n, z / n]; };
  MB.duelo3d = (campoY, B) => {
    const D = { A: null, n: { duelo: 0, drible: 0, carrinho: 0, queda: 0, espirra: 0, bote: 0, por: {} } }; let descanso = 1.5, canetas = 0;
    const X = (M, k) => M.P.t[+k[0]].campo[+k.slice(2)], at = (M, k, a) => { const x = X(M, k), j = x && M.S.jogadores[x.id], v = j ? MB.attr(j, a) : 10; return Number.isFinite(v) ? v : 10; };
    const gesto = (q, t, l, vel) => { q.mov = { t, u: 0, l: l || 1, v: (vel || 1) / MB.gestos3d.MOV[t].dur }; };
    const conta = n => { D.n[n]++; }, som = t => { if (B.som) B.som(t); };
    // quem esta no chao: escorrega perdendo velocidade e so volta ao jogo quando levanta
    const derruba = (q, t, vx, vz, l, atr, ate) => { gesto(q, t, l); q.livre = { vx, vz, atr, ate, ang: Math.atan2(-vz, vx) }; if (Math.hypot(vx, vz) < .5) q.livre.ang = q.s.ang; };
    const cair = (q, vx, vz, l) => { const v = Math.hypot(vx, vz); conta("queda"); derruba(q, "cai", vx * (v > 6 ? .8 : 1), vz * (v > 6 ? .8 : 1), l, 1.7, .9); som("queda"); };
    const carrinho = (q, alvo, l) => { const dx = alvo.x - q.s.x, dz = alvo.z - q.s.z, d = Math.hypot(dx, dz) || 1, v = cl(d / .4, 5.5, 12.5); conta("carrinho"); derruba(q, "car", dx / d * v, dz / d * v, l, 0, .86); q.livre.freia = .42; som("carrinho"); };
    D.noChao = q => !!(q && q.livre);
    D.parar = (jog, ess) => { D.A = null; for (const k in jog) { const q = jog[k]; q.vd = null; if (!ess || ess.has(k)) { q.livre = null; if (q.mov) q.mov.some = true; } } };
    // ---------- comeco ----------
    function abrir(tipo, jog, M, a, m, E) {
      const A = jog[a], Z = jog[m], dir = a[0] === "0" ? 1 : -1, f = un(dir * 1, (32 - A.s.z) * .006), e = [-f[1], f[0]], lm = Math.sign((Z.s.x - A.s.x) * e[0] + (Z.s.z - A.s.z) * e[1]) || 1;
      let l = -lm; if (A.s.z + e[1] * l * 7 < 4 || A.s.z + e[1] * l * 7 > 60) l = -l;   // sai para o lado livre, sem sair do campo
      D.A = { tipo, t: 0, a, m, f, e, l, p: 0, va: [A.mv.vx || 0, A.mv.vy || 0], vm: [Z.mv.vx || 0, Z.mv.vy || 0] }; conta("duelo"); D.n.por[tipo] = (D.n.por[tipo] || 0) + 1; A.vd = Z.vd = null;
      if (["corte", "pedalada", "vaca", "giro", "caneta", "pulou"].includes(tipo)) conta("drible"); if (tipo === "caneta") canetas++;
      return true;
    }
    // chamado com a bola no pe de k e ninguem passando. alvo: quem o motor quer com a bola agora. Devolve true se a disputa comecou
    D.tentar = (jog, M, E, alvo, dt) => {
      if (D.A) return true; descanso -= dt; const k = E.k, q = jog[k]; if (!q || q.gk || q.livre || q.mov || M.vel === "rapido" && R_() < .5) return false;
      let m = null, md = 1e9; for (const j in jog) { const o = jog[j], x = X(M, j); if (o.l === q.l || o.gk || o.livre || o.mov || !x || x.saiu) continue; const d = Math.hypot(o.s.x - q.s.x, o.s.z - q.s.z); if (d < md) { md = d; m = j; } }
      if (!m) return false;
      if (alvo && alvo[0] !== k[0]) {   // o motor tirou a bola deste time: alguem toma
        if (md > 5.2) { E.espera = (E.espera || 0) + dt; return E.espera < .8 ? "espera" : false; }
        return abrir(md > 3.6 || R_() < .12 + at(M, m, "desarme") * .012 ? "carrinho" : "bote", jog, M, k, m, E);
      }
      if (md > 3.8 || E.posse < .22 || descanso > 0) return false;
      const dr = at(M, k, "drible"), prof = k[0] === "0" ? q.s.x : 100 - q.s.x, zaga = ["ZAG", "VOL"].includes(X(M, k).pos) || prof < 25; descanso = 1.4 + R_() * 2;
      if (R_() > (zaga ? .4 : .62 + dr * .02)) { descanso *= .5; return false; }
      const P = zaga ? [["giro", 2], ["corte", 1]] : [["corte", 2.2], ["pedalada", Math.max(0, (dr - 8) / 4)], ["vaca", at(M, k, "veloc") / 11], ["giro", .9], ["pulou", .5 + at(M, m, "desarme") / 22], ["caneta", dr >= 14 && !canetas ? .35 : 0]];
      let s = R_() * P.reduce((n, p) => n + p[1], 0); for (const [t, w] of P) if ((s -= w) <= 0) return abrir(t, jog, M, k, m, E); return false;
    };
    D._forcar = (tipo, jog, M) => { const E = B.estado(), k = E.k, q = jog[k]; if (D.A || E.modo !== "dono" || !q || q.gk || q.livre || q.mov) return false; let m = null, md = 6; for (const j in jog) { const o = jog[j]; if (o.l === q.l || o.gk || o.livre) continue; const d = Math.hypot(o.s.x - q.s.x, o.s.z - q.s.z); if (d < md) { md = d; m = j; } } return !!m && abrir(tipo, jog, M, k, m, E); };   // testes
    // ---------- a cada quadro ----------
    const vai = (q, v, dt, k) => { q.vd = { v, k: k || 9 }; };
    const solta = (E, vx, vz, vh) => { E.modo = "solta"; E.k = E.busca = null; E.vx = vx; E.vz = vz; E.vh = vh || 0; if (vh) B.h = Math.max(B.h, .02); E.duelo = true; };
    function fase(jog, M, dt) {
      const C = D.A, a = jog[C.a], m = jog[C.m], E = B.estado(); if (!a || !m) return fim(E, C.a); C.t += dt; const t = C.t, { f, e, l } = C, V = (x, y) => [f[0] * x + e[0] * l * y, f[1] * x + e[1] * l * y], uma = n => C.p < n ? (C.p = n, true) : false;
      const tipo = C.tipo, corre_ = 1 + (at(M, C.a, "veloc") - 10) * .02;
      if (tipo === "corte" || tipo === "pedalada") {
        const t0 = tipo === "pedalada" ? (C.duas == null ? (C.duas = at(M, C.a, "drible") >= 15 && R_() < .6 ? 2 : 1) : C.duas) * .5 : 0, u = t - t0;
        if (u < 0) { vai(a, V(3.2, 0), dt); const n = Math.floor(t / .5); if (uma(n + 1)) gesto(a, "ped", (n + C.duas) % 2 ? l : -l); vai(m, V(1.6, Math.sin(t * 9) * 1.2), dt); return; }
        if (uma(5)) { gesto(a, "cor", l); gesto(m, "bob", l); som("conducao"); }
        if (u < .26) { vai(a, V(2.6, -3), dt, 12); vai(m, V(-.6, -3.6), dt, 9); } else { if (uma(6)) som("conducao"); vai(a, V(5 * corre_, u < .62 ? 9 : 5.5), dt, 11); vai(m, V(-.4, u < .6 ? -2.2 : 1.5), dt, 7); }
        if (u > .95) fim(E, C.a); return;
      }
      if (tipo === "giro") { if (uma(1)) { gesto(m, "omb", -l); C.ang = a.s.ang; } C.gira = C.ang - l * Math.PI * 2 * cl(t / .72, 0, 1); vai(a, V(t < .4 ? 1 : 4.5, t < .4 ? 3 : 5.5), dt); vai(m, V(-1, -.8), dt, 6); if (t > .95) fim(E, C.a); return; }
      if (tipo === "vaca" || tipo === "caneta") {
        if (uma(1)) { const reta = tipo === "caneta", dx = m.s.x + e[0] * l * (reta ? 0 : 1.5) - B.x, dz = m.s.z + e[1] * l * (reta ? 0 : 1.5) - B.y, [ux, uz] = un(dx, dz); solta(E, ux * 12.5, uz * 12.5, 0); som("passe"); gesto(m, "bob", reta ? l : -l, .85); C.lado = -l; a.ges = { tipo: "chu", u: .3, v: 1.7, pas: 1 }; }
        const pass = (a.s.x - m.s.x) * f[0] + (a.s.z - m.s.z) * f[1] > .2, wx = m.s.x + e[0] * C.lado * 1.9, wz = m.s.z + e[1] * C.lado * 1.9, bx = B.x + (E.vx || 0) * .25, bz = B.y + (E.vz || 0) * .25, [ux, uz] = pass ? un(bx - a.s.x, bz - a.s.z) : un(wx - a.s.x, wz - a.s.z), d = Math.hypot(B.x - a.s.x, B.y - a.s.z);
        vai(a, [ux * 10.5 * corre_, uz * 10.5 * corre_], dt, 10); vai(m, t < .75 ? V(-.3, -l * C.lado * -1.2) : V(5, 0), dt, 6);
        if (pass && d < 1.15 || t > 1.9) { som("dominio"); fim(E, C.a); } return;
      }
      if (tipo === "pulou") {
        if (uma(1)) { const v = C.va, al = { x: a.s.x + (f[0] * 4 + v[0] * .3) * .42, z: a.s.z + (f[1] * 4 + v[1] * .3) * .42 }; carrinho(m, al, l); }
        if (t > .2 && uma(2)) { gesto(a, "pul", l); }
        vai(a, V(6.2 * corre_, t < .5 ? 1.5 : 3.5), dt, 8); if (t > .95) fim(E, C.a); return;
      }
      if (tipo === "bote") {
        if (uma(1)) gesto(m, "bot", l); const [ux, uz] = un(B.x - m.s.x, B.y - m.s.z), d = Math.hypot(B.x - m.s.x, B.y - m.s.z);
        if (C.p < 2) { vai(a, V(3.4, 1), dt); vai(m, [ux * cl(d * 5, 1, 9), uz * cl(d * 5, 1, 9)], dt, 12); if (t > .24 && d < 1.5 || t > .55) { C.p = 2; C.tc = t; conta("bote"); const w = un((m.s.x - a.s.x) * .4 - f[0], (m.s.z - a.s.z) * .4 + e[1] * l * .8); solta(E, w[0] * 5.5, w[1] * 5.5, R_() < .4 ? 3 : 0); som("disputa"); if (R_() < .75) gesto(a, "tro", l); } return; }
        vai(a, V(1.2, .4), dt, 4); vai(m, [ux * 8, uz * 8], dt, 9); if (t > C.tc + .32 && d < 1.2 && B.h < .5 || t > 1.5) fim(E, C.m); return;
      }
      if (tipo === "carrinho") {
        if (uma(1)) { const v = [a.mv.vx || 0, a.mv.vy || 0]; carrinho(m, { x: B.x + v[0] * .35, z: B.y + v[1] * .35 }, l); }
        if (C.p < 2) { vai(a, V(4.2, 1), dt); const d = Math.hypot(B.x - m.s.x, B.y - m.s.z); if (t > .2 && d < 1.5 || t > .5) { C.p = 2; conta("espirra"); const g = m.livre || { vx: 0, vz: 0 }, [ux, uz] = un(g.vx + e[0] * l * 4 * (R_() - .3), g.vz + e[1] * l * 4); solta(E, ux * (6 + R_() * 3), uz * (6 + R_() * 3), 2.5 + R_() * 3); som("disputa"); const v = [a.mv.vx || 0, a.mv.vy || 0]; if (Math.hypot(...v) > 2.2 && R_() < .85) cair(a, v[0], v[1], l); else gesto(a, "tro", l); } return; }
        if (!a.livre) vai(a, V(1, .3), dt, 4); if (t > .95) fim(E, null); return;
      }
      fim(E, C.a);
    }
    let uh = 0;
    function fim(E, k) { const C = D.A; D.A = null; if (C && k === C.a && C.a[0] === "0" && ["pedalada", "vaca", "caneta", "pulou"].includes(C.tipo) && performance.now() - uh > 40000 && !MB.audio.falando && !document.hidden && MB.audio.uh) { uh = performance.now(); MB.audio.uh(); }   // a torcida da casa gosta do drible
      E.duelo = false; E.espera = 0; if (k) { E.k = k; if (E.modo === "solta" && C && k === C.a) { E.modo = "dono"; E.f = .9; E.l = 0; E.posse = .25; E.vx = E.vz = 0; } } descanso = Math.max(descanso, 1.2 + R_() * 1.6); }
    // falta marcada pelo motor: quem fez vai no carrinho, quem sofreu cai rolando
    function falta(jog, M, R) {
      if (R._falta === 2 || !["falta", "amarelo", "vermelho"].includes(R.e.tipo)) return;
      const ks = Object.keys(R.atores || {}), f = ks.find(k => +k[0] === R.at), v = ks.find(k => +k[0] !== R.at), q = jog[f], o = jog[v]; if (!q || !o || q.gk || o.gk) { R._falta = 2; return; }
      const seg = performance.now() / 1000;
      if (!R._falta) { const d = Math.hypot(q.s.x - o.s.x, q.s.z - o.s.z); if (R.t < .12 || d > 4.6 && R.t < .34) return; R._falta = 1; R._fs = seg; R._fl = R_() < .5 ? 1 : -1; if (R_() < .72 || R.e.tipo !== "falta") carrinho(q, { x: o.s.x, z: o.s.z }, R._fl); else gesto(q, "omb", R._fl); return; }
      if (seg - R._fs > .34) { R._falta = 2; const vx = o.mv.vx || 0, vz = o.mv.vy || 0, g = q.livre || { vx: 0, vz: 0 }; cair(o, vx * .6 + g.vx * .4 + (o.l ? -1 : 1) * 2.2, vz * .6 + g.vz * .4, R._fl); o.mov.dor = R.e.tipo === "falta" ? .5 : 1.3; som("disputa"); }
    }
    D.passo = (jog, M, R, dt) => {
      if (!dt) return; if (D.A && (R || M.apitou || M.aposGol || M.parado)) { const E = B.estado(); D.A = null; E.duelo = false; for (const k in jog) jog[k].vd = null; }
      if (R) falta(jog, M, R);
      for (const k in jog) { const q = jog[k]; q.vd = null; }
      if (D.A) fase(jog, M, dt);
      for (const k in jog) {
        const q = jog[k], g = q.mov, s = q.s; if (!g) { s.mov = null; continue; }
        if (g.dor && g.u > .68 && g.t === "cai") { g.dor -= dt; if (g.dor <= 0) g.dor = 0; } else g.u += dt * g.v;
        g.w = cl((g.w || 0) + dt * (g.some ? -7 : 11), 0, 1); const w = Math.min(g.w, cl((1 - g.u) / .1, 0, 1));
        if (g.u >= 1 || g.some && g.w <= 0) { q.mov = null; q.livre = null; s.mov = null; } else { s.mov = { t: g.t, u: g.u, w, l: g.l }; if (q.livre && g.u > q.livre.ate) q.livre = null; }
      }
    };
    // corre3d: este jogador esta na disputa (ou no chao)? Anda por aqui, com a velocidade que ele tinha
    D.mover = (q, dt) => {
      const L = q.livre, V = q.vd, v = q.mv; if (!L && !V) { q.duel = false; return false; } if (!q.duel) { q.duel = true; v.x += 0; q.wx = q.s.x; q.wz = q.s.z; q.vx = v.vx || 0; q.vz = v.vy || 0; q.off = { x: 0, z: 0 }; }
      if (dt) {
        if (L) { if (L.freia != null) { L.freia -= dt; if (L.freia < 0) { L.freia = null; L.atr = 3.4; } } const r = Math.exp(-dt * L.atr); L.vx *= r; L.vz *= r; q.vx = L.vx; q.vz = L.vz; }
        else { const w = Math.min(1, dt * V.k); q.vx += (V.v[0] - q.vx) * w; q.vz += (V.v[1] - q.vz) * w; }
        q.wx = cl(q.wx + q.vx * dt, -3, 103); q.wz = cl(q.wz + q.vz * dt, -1.5, 65.5);
      }
      v.x = q.wx; v.y = campoY(q.wx, q.wz); v.vx = q.vx; v.vy = q.vz; q.base = { x: q.wx, z: q.wz }; q.off.x = q.off.z = 0; return true;
    };
    // para onde cada um olha
    D.olhar = jog => {
      const C = D.A; for (const k in jog) { const q = jog[k]; if (q.livre) { q.d.ang = q.livre.ang; q.d.giro = 18; } else if (q.vd && C) { const v = Math.hypot(q.vx, q.vz); if (k === C.a) { if (C.gira != null) { q.d.ang = C.gira; q.d.giro = 30; } else if (v > 1) { q.d.ang = Math.atan2(-q.vz, q.vx); q.d.giro = 11; } } else if (k === C.m) { q.d.ang = C.p >= 5 && C.t > 1.2 ? null : Math.atan2(-(B.y - q.wz), B.x - q.wx); q.d.giro = 6; } } }
    };
    return D;
  };
})();
