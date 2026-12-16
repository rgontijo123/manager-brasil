// A BOLA SO ANDA QUANDO ALGUEM TOCA NELA (PROMPT_DEVS_bola_no_pe.md, 15/12). So na transmissao 3D: o jogo e o campinho nao mudam.
// Estados: "dono" (no pe, com toques no ritmo da passada), "voo" (saiu de um pe ou de uma cabeca) e "solta" (alguem vai buscar).
// visao3d chama antes() (o que cada jogador faz: q.d e gestos) e, com os bonecos ja no lugar, depois() (onde esta a bola).
(() => {
  if (typeof document === "undefined") return;
  const lerp = (a, b, u) => a + (b - a) * u, cl = (v, a, b) => Math.max(a, Math.min(b, v)), sua = u => { u = cl(u, 0, 1); return u * u * (3 - 2 * u); };
  const saida = u => u * (1.22 - .22 * u);   // a bola sai rapida do pe e vai perdendo forca
  const CHU = .4, CAB = .5, DUR = .6;        // instante do contato dentro do gesto; duracao do gesto em segundos
  MB.bola3d = (ESC, abre, aoTrocar, corre, aoFundir) => {
    const B = { x: 50, y: 32, h: 0 };
    let E = { modo: "solta", k: null, f: .6, l: 0, posse: 0, para: 0 }, RA = null, N = 0, prep = null, volta = null;
    const A = MB.atleta3d, raio = .16;
    // a bola pinga: cai, sobe um terco, pinga de novo e chega rolando. u: 0 a 1 do caminho
    const quica = u => u < .6 ? 4 * (u / .6) * (1 - u / .6) : u < .88 ? .3 * 4 * ((u - .6) / .28) * (1 - (u - .6) / .28) : .07 * 4 * ((u - .88) / .12) * (1 - (u - .88) / .12);
    const anda = u => u < .6 ? u / .6 * .72 : .72 + .28 * saida((u - .6) / .4);   // perde velocidade em cada pingo
    const pingo = (o, u) => { const n = u < .6 ? 0 : u < .88 ? 1 : 2; if (n > (o.np || 0)) { o.np = n; if (B.som) B.som("quique"); } };
    const mundo = (s, f, l) => ({ x: s.x + Math.cos(s.ang) * f + Math.sin(s.ang) * l, z: s.z - Math.sin(s.ang) * f + Math.cos(s.ang) * l });
    const rumo = (x0, z0, x1, z1) => Math.atan2(-(z1 - z0), x1 - x0);
    const pe = q => A.contato(q.id, "pe"), testa = q => A.contato(q.id, "testa");
    const gesto = (q, tipo, u, seg, pas) => { q.ges = { tipo, u, v: 1 / (seg || DUR), pas: pas || 0 }; };
    const chaveDono = M => { const d = M.dono, k = d && d.l + "-" + d.i; return M.aposGol || M.parado === "intervalo" ? null : k; };
    const toque = (tipo, k) => { if (B.som) B.som(tipo); if (B.diario) B.diario.push({ t: performance.now(), tipo, k, h: B.h, d: B.medir ? B.medir(B, k, tipo) : null }); };   // testes
    B.estado = () => E;
    // a bola sai do pe (ou da cabeca) de E.k para o jogador k
    function lancar(jog, k, M, alto) {
      const q = jog[k], s = q.s, d = Math.hypot(s.x - B.x, s.z - B.y), longe = d > 22, r = M.vel === "rapido" ? 1.35 : 1;
      toque(alto ? "cabeca" : "passe", E.k);
      E = { modo: "voo", de: { x: B.x, z: B.y, h: B.h }, para: k, t: 0, dur: cl(d / ((longe ? 23 : 21) * r), .3, 1.6), arco: longe ? Math.min(4.2, d * .11) : alto ? .5 : 0, cab: longe && !q.gk && ++N % 3 === 0, f: .6, sorte: Math.random(), l: 0, posse: 0 };
    }
    // ---------- lance do motor: cada trecho da bola ganha quem toca nela ----------
    function roteiro(R, jog, M) {
      const k0 = R.k, pos = MB.lance2d._posAtor, parada = ["penalti", "falta", "cruzamento", "escanteio"].includes(R.e.origem) || R.e.tipo === "escanteio", mao = R.e.tipo === "defesa", f = Math.abs(Math.sin(R.bola.length ? R.bola[R.bola.length - 1].para[1] * 91.7 : 1));
      const S = R.bola.map((b, n) => ({ t0: b.t0, t1: b.t1, de: { x: b.de[0], z: abre(b.de[0], b.de[1]) }, para: { x: b.para[0], z: abre(b.para[0], b.para[1]) }, h0: 0, h1: 0, arco: b.h > 2 ? Math.max(2.4, b.h * .5) : b.h > 1 ? .9 : 0, curva: b.curva, quem: null, como: "pe" }));
      S.forEach((b, n) => {
        const ori = R.bola[n], fim = R.fimChute != null && ori.t0 >= R.fimChute - 1e-6;
        if (n && !fim) {   // quem, pelo roteiro, esta no ponto de saida
          let m = 5; for (const k in R.atores) { const q = jog[k]; if (!q || q.gk) continue; const p = pos(R.atores[k], ori.t0), d = Math.hypot(p[0] - ori.de[0], p[1] - ori.de[1]); if (d < m) { m = d; b.quem = k; } }
          const a = R.bola[n - 1]; if (a.h >= 5 && ori.t0 - a.t1 < .2 && b.quem) { b.como = "testa"; b.h0 = S[n - 1].h1 = testa(jog[b.quem]).h; }
        }
        if (!n && parada) b.fixa = true;
        if (fim) b.h0 = S[n - 1].h1;
        else if (R.fimChute != null && Math.abs(ori.t1 - R.fimChute) < 1e-6) {   // a finalizacao: altura com que chega ao gol
          b.chute = true; const c = b.como === "testa"; b.h1 = R.e.tipo === "trave" ? .5 + f * 1.6 : R.e.tipo === "fora" ? (ori.h >= 4 ? 4.3 : .5 + f * 1.2) : R.e.tipo === "bloqueio" ? .7 : c ? .5 + f * 1.3 : .25 + f * 2.3;
          if (R.e.tipo === "fora" && ori.h >= 4) b.arco = .6; if (R.e.origem === "falta") b.arco = 2.5; if (mao) b.mao = true;
        }
        const d = Math.hypot(b.para.x - b.de.x, b.para.z - b.de.z); if (!b.fixa && !b.chute && !fim && d > 22) b.arco = Math.max(b.arco, d * .1);
      });
      RA = { R, S, i: -1, parada };
      const u0 = S[S.length - 1]; S.forEach((b, n) => { const o = R.bola[n]; b.pinga = !b.chute && b.como !== "testa" && (b === u0 && n > 0 && o.h > 0 || b.arco > 1 && !(S[n + 1] && S[n + 1].como === "testa")); if (b.chute && b.como !== "testa" && b.h1 < 1 && !b.mao && f > .35) b.rasteiro = true; });
      if (parada) { const pl = corre.planejar(R, jog, M, S, true); aoTrocar(R.at); pl.tc = RA.corta = .24 / k0; prep = null; return; }
      const b = S[0]; if (!b) return;
      if (E.modo === "voo") { const r = Math.min(E.dur - E.t, .32); E.dur = E.t + Math.max(.06, r); E.cab = false; b.quem = E.para; b.t0 = b.t0 + r / k0 + .04; }
      else if (E.modo === "dono") b.quem = E.k;
      else {   // bola parada no gramado: o atacante mais perto chega nela e toca
        let m = 25; for (const k in jog) { const q = jog[k], d = Math.hypot(q.s.x - B.x, q.s.z - B.y); if (q.l === R.at && !q.gk && d < m) { m = d; b.quem = k; } }
        if (b.quem) { b.vai = true; b.de = { x: B.x, z: B.y }; b.t0 = Math.max(b.t0, R.t + Math.min(.5, .24 + m * .03) / k0); }
      }
      if (b.quem && (!jog[b.quem] || ["falta", "amarelo", "vermelho"].includes(R.e.tipo))) b.quem = null;
      if (b.quem) b.t0 = Math.max(b.t0, R.t + (prep ? Math.max(0, .24 - prep.t) : .24) / k0);
      b.t1 = Math.max(b.t1, b.t0 + .25);
      // quem participa esta longe demais para chegar correndo: a TV corta e a jogada abre ja perto da area, com a bola no pe de um companheiro
      const pl = corre.planejar(R, jog, M, S, false);
      if (b.vai && b.quem && Math.hypot(jog[b.quem].s.x - B.x, jog[b.quem].s.z - B.y) > 5) pl.corte = true;   // bola solta longe de todos: ninguem chega nela num piscar de olhos
      if (pl.corte) {
        if (["falta", "amarelo", "vermelho"].includes(R.e.tipo)) pl.corte = false;
        else {
          const s1 = S[1]; let z = s1 && !s1.chute && s1.quem;
          if (z) { b.fixa = true; b.quem = null; b.vai = false; }
          else { let m = 1e9; const q1 = s1 && s1.quem; for (const k in pl.P) { if (k === q1 || +k[0] !== R.at || !jog[k] || jog[k].gk || R.tags[k]) continue; const p = corre.onde(k, .2), d = Math.abs(Math.hypot(p[0] - b.para.x, p[1] - b.para.z) - 15); if (d < m) { m = d; z = k; } } b.vai = false; b.quem = z || null; b.t0 = Math.max(R.bola[0].t0, .36); b.t1 = Math.max(R.bola[0].t1, b.t0 + .25); }
          if (z) { pl.ess.add(z); pl.tc = RA.corta = R.t; RA.leva = z; aoFundir(); } else pl.corte = false;
        }
      }
      prep = null;
    }
    const tec = (b, R) => (R.t - b.t0) * R.k;   // segundos ate (negativo) ou desde o contato
    B.abrir = (jog, M, R) => { if (R && (!RA || RA.R !== R)) roteiro(R, jog, M); };   // antes de calcular onde cada um esta
    B.antes = (jog, M, R, dt) => {
      for (const k in jog) { const q = jog[k]; q.d = { ang: null, giro: 12 }; q.off = q.off || { x: 0, z: 0 }; q.alvoOff = null; }
      B.abrir(jog, M, R);
      if (!R && RA) {   // acabou o lance: com quem (ou onde) a bola fica
        const r = RA.R, t = r.e.tipo; RA = null; prep = null; E = { modo: "solta", f: .6, l: 0, posse: 0 };
        if (t === "gol") { E.troca = { x: 50, z: 32, quando: M.vel === "rapido" ? .25 : 0 }; if (aoTrocar(1 - r.at, M.vel !== "rapido")) E.troca.quando = .25; }
        else if (t === "fora" || t === "var") { const g = Object.keys(jog).find(k => jog[k].gk && jog[k].l !== r.at); E.troca = { x: r.gx - r.dir * 5.2, z: 32 + (B.y > 32 ? 5 : -5), quando: .25 }; E.k = g; aoTrocar(1 - r.at); }
        else if (t === "defesa") E.k = Object.keys(jog).find(k => jog[k].gk && jog[k].l !== r.at && Math.hypot(jog[k].base.x - B.x, jog[k].base.z - B.y) < 9) || null;
      }
      if (R) noLance(jog, R); else livre(jog, M, dt);
      // gestos em andamento
      for (const k in jog) { const q = jog[k], g = q.ges, s = q.s; s.chu = s.cab = s.dom = s.pas = 0; if (g) { if (!g.fixo) g.u += dt * g.v; g.fixo = false; if (g.u >= 1) q.ges = null; else if (g.u > 0) { s[g.tipo] = g.u; s.pas = g.pas; } }
        // quem vai ate a bola corre; depois volta para o lugar dele sem salto
        const o = q.off, a = q.alvoOff; if (a && a.exato) { o.x = a.x; o.z = a.z; } else { const dx = (a ? a.x : 0) - o.x, dz = (a ? a.z : 0) - o.z, d = Math.hypot(dx, dz), m = (a ? 8 : 4) * dt, u = d > m ? m / d : 1; o.x += dx * u; o.z += dz * u; } }
    };
    function noLance(jog, R) {
      const c = RA.S.find(b => b.chute), g = c && Object.keys(jog).find(k => jog[k].gk && jog[k].l !== R.at);
      if (g) {   // o goleiro cai para o lado da bola; na defesa, as maos dele chegam no ponto dela
        const q = jog[g], d = c.para.z - 32, t = (R.t - R.fimChute) * R.k; q.ladoBola = Math.abs(d) > .5 ? Math.sign(d) : 1;
        if (c.mao && t > -.5 && t < .55) { if (q.lanceB !== c) { q.lanceB = c; q.off0 = { x: q.off.x, z: q.off.z }; } const w = t < 0 ? sua((t + .5) / .45) : 1 - sua((t - .1) / .45), az = cl(c.para.z - q.ladoBola * 1.9, 32 - 3.4, 32 + 3.4) - q.base.z; q.alvoOff = { x: lerp(q.off0.x, 0, w), z: t < 0 ? lerp(q.off0.z, az, w) : az * w, exato: true }; }
      }
      for (const b of RA.S) {
        if (!b.quem) continue; const q = jog[b.quem]; if (!q) continue; const t = tec(b, R); if (t < -.9 || t > .5) continue;
        if (RA.S.some(o => o !== b && o.quem === b.quem && Math.abs(tec(o, R)) < Math.abs(t))) continue;   // dois toques seguidos do mesmo jogador: um de cada vez (senao ele treme entre os dois pontos)
        const ang = rumo(b.de.x, b.de.z, b.para.x, b.para.z), primeiro = b === RA.S[0] && !b.vai, c = b.como === "testa" ? testa(q) : pe(q);
        if (t > -.55) { q.d.ang = ang; q.d.giro = 16; }
        const u = (b.como === "testa" ? CAB : CHU) + t / DUR; if (u > 0 && u < 1) { gesto(q, b.como === "testa" ? "cab" : "chu", u, DUR, b.chute ? 0 : 1); q.ges.fixo = true; }
        if (primeiro) continue;   // ja esta com a bola: ela e que vai no pe dele
        if (q.lanceB !== b) { q.lanceB = b; q.off0 = { x: q.off.x, z: q.off.z }; q.tIni = Math.min(-.15, t); }
        const p = mundo({ x: 0, z: 0, ang }, c.f, c.l), w = t < 0 ? sua((t - q.tIni) / (-.05 - q.tIni)) : 1 - sua(t / .5), ax = b.de.x - p.x - q.base.x, az = b.de.z - p.z - q.base.z;
        if (t < 0) { q.alvoOff = { x: lerp(q.off0 ? q.off0.x : 0, ax, w), z: lerp(q.off0 ? q.off0.z : 0, az, w), exato: true }; q.sai = [ax, az]; } else if (q.sai) q.alvoOff = { x: q.sai[0] * w, z: q.sai[1] * w, exato: true };
      }
      if (E.modo === "voo" && RA.i < 0 && jog[E.para]) { const q = jog[E.para]; q.d.ang = q.d.ang == null ? rumo(q.base.x, q.base.z, B.x, B.y) : q.d.ang; }
    }
    function livre(jog, M, dt) {
      const alvo = chaveDono(M), tem = k => k && jog[k];
      if (E.modo === "voo") {
        const q = jog[E.para]; if (!q) { E = { modo: "solta", f: .6, l: 0, posse: 0 }; return; }
        const falta = E.dur - E.t; q.d.ang = rumo(q.s.x, q.s.z, B.x, B.y); if (falta < .1) q.d.ang = null; q.d.giro = 10;
        if (E.cab) { if (falta < CAB * DUR && !q.ges) gesto(q, "cab", CAB - falta / DUR, DUR); } else if (falta < .2 && !q.ges) gesto(q, "dom", .02, .42);
        return;
      }
      if (E.modo === "solta") {
        prep = null; if (E.troca) { if ((E.troca.quando -= dt) > 0) return; B.x = E.troca.x; B.y = E.troca.z; B.h = 0; E.troca = null; B.salta = true; return; }
        const k = tem(E.k) ? E.k : alvo, q = jog[k]; if (!q || B.h > .5) return;
        const ang = rumo(q.s.x, q.s.z, B.x, B.y), p = mundo({ x: 0, z: 0, ang }, .6, 0), d = Math.hypot(B.x - q.s.x, B.y - q.s.z);
        if (d > .7) q.d.ang = ang; q.alvoOff = { x: B.x - p.x - q.base.x, z: B.y - p.z - q.base.z };
        if (d < 1) { E = { modo: "dono", k, f: d, l: 0, posse: 0 }; toque("busca", k); gesto(q, "dom", .3, .4); }
        return;
      }
      const q = jog[E.k]; if (!q) { E = { modo: "solta", f: .6, l: 0, posse: 0 }; prep = null; return; }
      E.posse += dt;
      if (!prep && tem(alvo) && alvo !== E.k && E.posse > .22) prep = { t: 0, k: alvo };
      if (prep) {
        const r = jog[prep.k]; if (!r || (alvo && alvo !== prep.k && prep.t < .06)) { prep = null; return; }
        prep.t += dt; q.d.ang = rumo(q.s.x, q.s.z, r.s.x, r.s.z); q.d.giro = 15;
        const longe = Math.hypot(r.s.x - q.s.x, r.s.z - q.s.z) > 22; gesto(q, "chu", Math.min(CHU, prep.t / .24 * CHU), DUR, longe ? 0 : 1); q.ges.fixo = prep.t < .24;
      }
    }
    // ---------- com os bonecos no lugar: onde esta a bola ----------
    function noPe(q, dt) {
      const s = q.s, amp = s.amp, c = pe(q), al = A.alcance(amp), g = q.ges && q.ges.tipo === "chu" ? sua(q.ges.u / CHU) : 0;
      const ph = (s.fase - al.fase + 10) % 1, ad = cl((q.vel || 0) / 9, 0, 1) * .85 * 4 * ph * (1 - ph);   // toque quando o pe direito chega na frente; ela se adianta e ele alcanca
      if (E.ph != null && ph < E.ph - .5 && amp > .12) toque("conducao", E.k); E.ph = ph;
      const f = lerp(al.f + raio + ad, c.f, g), l = lerp(al.l * .6, c.l, g), v = Math.min(1, dt * 16); E.f += (f - E.f) * v; E.l += (l - E.l) * v; if (g >= 1) { E.f = c.f; E.l = c.l; }
      const p = mundo(s, E.f, E.l); B.x = p.x; B.y = p.z; B.h = 0;
    }
    function voar(jog, M, dt) {
      const q = jog[E.para]; E.t += dt; if (!q) return; const u = Math.min(1, E.t / E.dur), c = E.cab ? testa(q) : pe(q), p = mundo(q.s, c.f, c.l), pg = E.arco > 1 && !E.cab && E.sorte < .62, v = pg ? anda(u) : E.arco > 1 ? u : saida(u);
      B.x = lerp(E.de.x, p.x, v); B.y = lerp(E.de.z, p.z, v); B.h = lerp(E.de.h, E.cab ? c.h : 0, u) + (pg ? E.arco * quica(u) : E.arco * 4 * u * (1 - u)) + (!E.arco && !E.cab && E.sorte < .5 && E.dur > .42 ? .2 * Math.abs(Math.sin(u * Math.PI * 3)) * (1 - u) : 0); if (pg) pingo(E, u);   // bola longa pinga antes de chegar; passe rasteiro as vezes vem quicando baixinho
      if (u < 1) return; const k = E.para;
      if (E.cab && M) {   // escora de cabeca para o companheiro mais perto
        let m = 18, r = null; for (const j in jog) { const o = jog[j], d = Math.hypot(o.s.x - q.s.x, o.s.z - q.s.z); if (j !== k && o.l === q.l && !o.gk && d > 4 && d < m) { m = d; r = j; } }
        E.k = k; if (r) { lancar(jog, r, M, true); E.cab = false; return; }
        B.h = 0;
      }
      toque("dominio", k); E = { modo: "dono", k, f: c.f, l: c.l, posse: 0 };
    }
    // rede de seguranca: uma conta errada nunca some com a bola
    B.depois = (jog, M, R, dt) => { const x = B.x, y = B.y; andar(jog, M, R, dt); if (!isFinite(B.x + B.y + B.h)) { B.x = isFinite(x) ? x : 50; B.y = isFinite(y) ? y : 32; B.h = 0; B.falhas = (B.falhas || 0) + 1; E = { modo: "solta", f: .6, l: 0, posse: 0 }; } return B; };
    const andar = (jog, M, R, dt) => {
      if (!dt) return B;
      if (!R) {
        if (E.modo === "dono" && jog[E.k]) { noPe(jog[E.k], dt); if (prep && prep.t >= .24) { const k = prep.k; prep = null; lancar(jog, k, M); } }
        else if (E.modo === "voo") voar(jog, M, dt);
        else cair(dt);
        return B;
      }
      if (!RA) return B;
      if (RA.corta != null) { if (R.t < RA.corta) { if (E.modo === "dono" && jog[E.k]) noPe(jog[E.k], dt); return B; } RA.corta = null; const b = RA.S[0]; if (RA.leva && jog[RA.leva]) { E = { modo: "dono", k: RA.leva, f: .6, l: 0, posse: 0 }; RA.i = b.fixa ? 0 : -1; noPe(jog[RA.leva], dt); return B; } B.x = b.para.x; B.y = b.para.z; B.h = 0; E = { modo: "solta", f: .6, l: 0, posse: 0 }; RA.i = 0; }
      let i = RA.i; while (i + 1 < RA.S.length && R.t >= RA.S[i + 1].t0) { i++; const b = RA.S[i]; if (!b.fixa) { b.de = i && b.quem ? b.de : { x: B.x, z: B.y }; if (!i) b.h0 = B.h; else if (!b.quem) b.h0 = B.h; if (b.quem) toque(b.como === "testa" ? "cabeca" : b.chute ? "chute" : "passe", b.quem); else toque(i ? R.e.tipo : E.modo === "voo" || ["falta", "amarelo", "vermelho"].includes(R.e.tipo) ? "disputa" : "SOZINHA", null); } }
      RA.i = i;
      if (i < 0) { if (E.modo === "voo") voar(jog, null, dt); else if (E.modo === "dono" && jog[E.k]) noPe(jog[E.k], dt); else cair(dt); return B; }
      const b = RA.S[i]; if (b.fixa) { if (E.modo === "dono" && jog[E.k]) noPe(jog[E.k], dt); return B; }
      const u = (R.t - b.t0) / Math.max(.01, b.t1 - b.t0);
      if (u <= 1) {
        E = { modo: "solta", f: .6, l: 0, posse: 0 }; const v = b.pinga ? anda(u) : b.arco > 1 ? u : saida(u), px = B.x, pz = B.y; let a = b.para, h1 = b.h1;
        if (b.mao) { const g = Object.keys(jog).find(k => jog[k].gk && jog[k].l !== R.at), o = g && jog[g].mao && jog[g].mao(); if (o) { const w = sua((u - .35) / .6); a = { x: lerp(a.x, o.x, w), z: lerp(a.z, o.z, w) }; h1 = lerp(h1, Math.max(0, o.y - raio), w); } }
        if (b.curva) { const mx = (b.de.x + a.x) / 2, mz = (b.de.z + a.z) / 2 + b.curva, w = 1 - v; B.x = w * w * b.de.x + 2 * w * v * mx + v * v * a.x; B.y = w * w * b.de.z + 2 * w * v * mz + v * v * a.z; } else { B.x = lerp(b.de.x, a.x, v); B.y = lerp(b.de.z, a.z, v); }
        B.h = b.pinga ? lerp(b.h0, h1, sua(u / .6)) + Math.max(b.arco, .7) * quica(u) : b.rasteiro ? (u < .72 ? .5 * 4 * (u / .72) * (1 - u / .72) : h1 * sua((u - .72) / .28)) : lerp(b.h0, h1, u) + b.arco * 4 * u * (1 - u); if (b.pinga) pingo(b, u); b.vx = (B.x - px) / dt; b.vz = (B.y - pz) / dt; E.vh = 0;
      } else if (i === RA.S.length - 1 || R.redeEm != null && b.chute) {   // fim da linha: cai na rede, ou segue e para
        if (b.vx && (b.chute && R.e.tipo === "fora" || b.pinga)) { const r = Math.exp(-dt * 4); B.x += b.vx * dt * .5; B.y += b.vz * dt * .5; b.vx *= r; b.vz *= r; }
        cair(dt);
      } else if (RA.S[i + 1] && RA.S[i + 1].como !== "testa") cair(dt);
      return B;
    };
    function cair(dt) { if (B.h > 0) { E.vh = (E.vh || 0) - 26 * dt; B.h += E.vh * dt; if (B.h <= 0) { B.h = 0; if (E.vh < -4 && B.som) B.som("quique"); E.vh = E.vh < -2.4 ? -E.vh * .58 : 0; if (E.vh) B.h = .01; } } }
    return B;
  };
})();
