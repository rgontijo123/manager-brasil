// Partida ao vivo: relogio, lance a lance e narracao sincronizada
var MB = globalThis.MB = globalThis.MB || {};

MB.partida = (() => {
  const VEL = { lento: 3.2, normal: 1.7, rapido: 0.55 };      // segundos reais por minuto de jogo
  const LOOK = 3;                                              // minutos simulados a frente (para a voz ficar pronta)
  let M = null;                                                // estado da partida em andamento

  const rotMin = (min, per) => per === 1 ? (min > 45 ? `45+${min - 45}'` : `${min}'`) : (min > 90 ? `90+${min - 90}'` : `${min}'`);
  const tempo = per => per === 1 ? "1º tempo" : "2º tempo";

  function pararTimers() {
    if (!M) return;
    clearInterval(M.timer); clearInterval(M.tCampo); clearTimeout(M.tTip); clearTimeout(M.tTxt); cancelAnimationFrame(M.raf || 0);
    M.timer = M.tCampo = null;
  }
  function iniciar(S, jogo) {
    if (M) { pararTimers(); MB.audio.calar(); }     // nunca deixar timers de uma partida anterior rodando
    MB.audio.cancelarPendentes && MB.audio.cancelarPendentes();
    const P = MB.novaPartida(S, jogo, { texto: true });
    M = { S, jogo, P, ticks: [{ min: 0, per: 1 }], relogio: 0, mostrados: 0, rodando: false, parado: "inicio",
      vel: P.sala ? "normal" : localStorage.getItem("mb-vel") || "normal", timer: null, ultimo: performance.now(), lado: jogo.m === S.clubeId ? 0 : 1 };
    for (const e of P.ev) { e.tick = 0; if (P.retoma && !e.rot) e.rot = rotMin(e.min, e.per); }
    if (P.retoma) { M.retoma = P.retoma; M.ticks = [P.retoma.tick]; M.mostrados = P.retoma.n; }   // partida ao vivo retomada no meio (sala.js)
    prepararPlantao();
    MB.audio.lotado = !!(jogo.promo && !jogo.neutro);
    MB.audio.ambienteLigar(true);
    render();
    simularAte(LOOK);
    MB.audio.prazoVoz = M.vel === "rapido" ? 1200 : 2500;
    M.timer = setInterval(loop, 100);
    if (MB.audio.lotado && MB.audio.reacao) MB.audio.reacao("entrada");   // casa cheia: a torcida recebe os times
    try { const mm = MB.confrontoDoJogo(S, jogo); if (((mm && mm.final) || MB.audio.lotado) && !M.retoma && MB.audio.fogos) setTimeout(() => M && M.jogo === jogo && MB.audio.fogos(), 900); } catch (e) { /* sem fogos */ }   // final ou jogo promovido pela diretoria: rojao na entrada
    setTimeout(() => { if (!M) return; MB.audio.apito(1, true); M.parado = null; M.mostrados = M.retoma ? M.retoma.n : 1; pararPara(M.retoma ? M.retoma.ev : P.ev[0]); }, MB.audio.lotado ? 2200 : 700);
  }

  // ---- simulacao a frente ----
  function simularTick() {
    const P = M.P;
    if (P.fim) return false;
    if (P.sala && !MB.sala.pode(M)) return false;    // partida por link: o convidado so anda com os minutos que ja chegaram
    const n0 = P.ev.length;
    const rot = { min: P.periodo === 2 && P.min === 45 ? 46 : P.min + 1, per: P.periodo };
    MB.simularMinuto(P);
    plantao(rot);
    M.ticks.push(rot);
    const k = M.ticks.length - 1;
    const novos = P.ev.slice(n0);
    novos.forEach((e, i) => { e.tick = k - 1 + (i + 1) / (novos.length + 1); e.rot = rotMin(e.min, e.per); });
    for (const e of novos) {
      if (narrar(e) && !M.pulando) MB.audio.prefetch(e.narr);
      // lesao no meu time: troca automatica pelo melhor reserva
      if (e.tipo === "lesao" && e.t === M.lado) {
        const tm = P.t[M.lado];
        const x = tm.campo.find(y => y.id === e.jog);
        if (x && x.precisaSair) { tm.cmds.push({ tipo: "sub", sai: x.id, entra: melhorReserva(tm, x.pos) }); x.precisaSair = false; }
      }
    }
    return true;
  }
  // ---- plantao: gols dos outros jogos do dia (ja simulados) no minuto em que aconteceram ----
  function prepararPlantao() {
    const S = M.S, g = M.jogo, eu = S.clubeId;
    const relevante = x => x.comp === g.comp || ((MB.tradicao(S.clubes[x.m]).peso >= 7 || MB.tradicao(S.clubes[x.v]).peso >= 7) && ["A", "CDB", "LIB", "SULA"].includes(x.comp));
    const outros = (S.agenda[S.data] || []).map(id => S.jogos[id]).filter(x => x.jogado && x.id !== g.id && x.m !== eu && x.v !== eu && x.gols && relevante(x));
    const big = c => S.clubes[c].rep;
    M.outros = outros;
    M.fila = [];
    for (const o of outros) {
      const pl = [0, 0];
      const gs = o.gols.slice().sort((a, b) => a.per - b.per || a.min - b.min);
      for (const x of gs) { pl[x.t]++; M.fila.push({ o, x, pl: pl.slice(), mesma: o.comp === g.comp, peso: big(o.m) + big(o.v) }); }
    }
    M.fila.sort((a, b) => a.x.per - b.x.per || a.x.min - b.x.min);
    M.narrPlantao = 0;
  }
  function plantao(rot) {
    const P = M.P, S = M.S;
    while (M.fila.length) {
      const f = M.fila[0];
      if (!(P.fim || f.x.per < P.periodo || (f.x.per === rot.per && f.x.min <= rot.min))) break;
      M.fila.shift();
      const A = S.clubes[f.o.m], B = S.clubes[f.o.v], quem = f.x.t === 0 ? A : B;
      const comp = f.mesma ? "" : ` pela ${MB.COMP_CURTO[f.o.comp]}`;
      const virou = (f.pl[f.x.t] - f.pl[1 - f.x.t]) === 1 && f.pl[1 - f.x.t] > 0;
      const txt = `Plantão${comp}: gol do ${quem.curto}! ${f.x.n ? f.x.n + (f.x.pen ? " de pênalti" : "") + ", aos " + f.x.min + "'. " : ""}${A.curto} ${f.pl[0]} x ${f.pl[1]} ${B.curto}.`;
      // rodada7: gol importante no plantao (classificacao, taca, briga na tabela, classico) ganha comentario e e narrado
      const antes = f.pl.slice(); antes[f.x.t]--;
      const imp = MB.golImportante ? MB.golImportante(S, f.o, antes, f.pl, f.x.t, f.x.min, f.x.per) : null;
      const fImp = imp ? MB.fraseGolImportante(imp, quem.curto, f.x.n || "") : "";
      const narra = (f.mesma || imp) && M.narrPlantao < (imp ? 7 : 5) && (imp || f.peso > 12000 || MB.chance(0.35));
      if (narra) M.narrPlantao++;
      const fala = MB.pick([`Atenção, plantão! Gol do ${quem.curto}!`, `Olha o plantão! Tem gol do ${quem.curto}!`, `Alô, alô, plantão! Balançou a rede: gol do ${quem.curto}!`]) +
        ` ${f.x.n && !imp ? f.x.n + " marcou. " : ""}${virou ? "Virou o jogo! " : ""}${A.curto} ${f.pl[0]}, ${B.curto} ${f.pl[1]}.`;
      const e = { tipo: "plantao", imp: narra ? 2 : 1, txt: txt + (fImp ? " " + fImp : ""), importante: imp ? imp.tipo : null, min: rot.min, per: rot.per,
        narr: narra ? [{ s: "rapido", t: fala }].concat(fImp ? [{ s: "bordao", t: fImp }] : []) : null, seq: P.ev.length };
      if (MB.artigos) { e.txt = MB.artigos(e.txt); if (e.narr) for (const s of e.narr) s.t = MB.artigos(s.t); }
      P.ev.push(e);
    }
  }
  function simularAte(t) { while (M.ticks.length - 1 < t && simularTick()) { } }
  function melhorReserva(tm, pos) {
    let best = null, bv = -1;
    for (const id of tm.reservas) { const j = M.S.jogadores[id]; const v = MB.forcaEm(j, pos); if (v > bv) { bv = v; best = id; } }
    return best;
  }

  // narra este lance?
  function narrar(e) {
    if (!e.narr || !e.narr.length) return false;
    if (M.vel === "rapido") return e.imp >= 3;
    return e.imp >= 2;
  }

  // torcida da casa reage a lances do visitante: cartao vermelho, falta dura (amarelo), "ole" (08/12)
  // no maximo uma reacao a cada 5 s, para nao embolar no modo rapido
  let ultReacao = 0;
  function torcidaReage(e) {
    if (!M || !MB.audio.reacao) return;
    // cartao do time da casa (ou em campo neutro): so o apito do arbitro; a torcida da casa nao protesta contra o proprio time
    // (o falta_dura e o cartao_adversario ja trazem o apito dentro do som)
    if ((e.tipo === "amarelo" || e.tipo === "vermelho") && (e.t === 0 || M.jogo.neutro)) { MB.audio.apito(1); return; }
    if (M.jogo.neutro) return;
    let som = null;
    if (e.t === 1 && e.tipo === "vermelho") som = "cartao";
    else if (e.t === 1 && e.tipo === "amarelo") som = "falta";
    else if (e.tipo === "ambiente" && /ol[ée]/i.test(e.txt || "")) som = "ole";
    if (!som) return;
    const agora = performance.now();
    if (agora - ultReacao < 5000) return;
    ultReacao = agora;
    MB.audio.reacao(som);
  }

  // ---- aplausos (15/12, pedido do Ricardo): a casa aplaude a tentativa de longe que saiu (depois do "uhhh") e o esforco de um jogador ----
  // esforco: defesa dificil do goleiro da casa, zagueiro que trava o chute perigoso, e quem jogou muito e foi substituido. Nunca em campo neutro.
  let ultAplauso = -1e9;
  const tentouDeLonge = e => e.t === 0 && e.longe && (e.tipo === "fora" || e.tipo === "trave");
  const esforco = e => (e.t === 1 && (e.tipo === "defesa" || e.tipo === "bloqueio") && e.imp >= 2) || (e.t === 0 && e.tipo === "sub" && e.notaSai >= 7.3);
  const mereceAplauso = e => !!M && !M.jogo.neutro && (tentouDeLonge(e) || esforco(e));
  function aplaudir(espera) {
    const m = M, agora = performance.now();
    if (agora - ultAplauso < 20000 || !MB.audio.reacao) return false;
    ultAplauso = agora;
    setTimeout(() => { if (M && M === m && !M.pulando && !M.encerrando) MB.audio.reacao("aplauso"); }, espera);
    return true;
  }
  // lance sem narracao: espera a bola chegar ao gol no campinho (ou no 3D), solta o "uhhh" e depois vem o aplauso
  async function reageAoLance(e) {
    if (!mereceAplauso(e) || performance.now() - ultAplauso < 20000) return;
    const m = M;
    if (tentouDeLonge(e)) {
      if (e._anim) await MB.lance2d.ate(e._anim);
      if (M !== m || M.pulando || M.encerrando) return;
      if (aplaudir(2400)) MB.audio.uh();
    } else aplaudir(300);
  }

  // ---- fogos (pedidos do Ricardo, 09/12 e 15/12): final, titulo do dono da casa no proprio estadio e jogo promovido pela diretoria ----
  // jogo promovido (g.promo): so na entrada dos times. Titulo fora de casa nao tem fogos: o estadio e do adversario.
  // final: na entrada dos times, aos 80' do jogo que decide (se alguem vence no agregado) e no titulo.
  // Series A e B: aos 80' se o placar daquele momento ja da o titulo matematico a um dos dois times, e no apito final se deu.
  function placarVisto() { const s = [0, 0]; for (const e of M.P.ev.slice(0, M.mostrados)) if (e.tipo === "gol" && (e.t === 0 || e.t === 1)) s[e.t]++; return s; }
  function campeaoComPlacar(S, g, gm, gv) {
    try {
      const mm = MB.confrontoDoJogo(S, g);
      if (mm) {
        if (!mm.final || !mm.ultimo) return null;
        let ga = 0, gb = 0;
        for (const id of mm.cf.jogos) {
          const j = S.jogos[id], a = id === g.id ? gm : j.gm, b = id === g.id ? gv : j.gv;
          if (id !== g.id && !j.jogado) return null;
          if (j.m === mm.cf.a) { ga += a; gb += b; } else { ga += b; gb += a; }
        }
        return ga === gb ? null : ga > gb ? mm.cf.a : mm.cf.b;
      }
      const comp = S.comps[g.comp];
      if (!comp || !(g.comp === "A" || g.comp === "B") || !comp.rodadas || !comp.rodadas.some(r => r.includes(g.id))) return null;
      // a rodada e simultanea: "antes" = so jogos de dias anteriores; "agora" = tudo o que ja terminou + este placar
      const ids = [].concat(...comp.rodadas);
      const montar = (conta, extra) => {
        const t = {};
        for (const c of comp.clubes) t[c] = { pts: 0, rest: 0 };
        for (const id of ids) {
          const j = S.jogos[id];
          if (!t[j.m] || !t[j.v]) continue;
          const r = extra && id === g.id ? [extra[0], extra[1]] : conta(j) ? [j.gm, j.gv] : null;
          if (!r) { t[j.m].rest++; t[j.v].rest++; continue; }
          t[j.m].pts += r[0] > r[1] ? 3 : r[0] === r[1] ? 1 : 0; t[j.v].pts += r[1] > r[0] ? 3 : r[0] === r[1] ? 1 : 0;
        }
        return t;
      };
      const campeao = (t, c) => t[c] && Object.keys(t).every(o => +o === +c || t[o].pts + 3 * t[o].rest < t[c].pts);
      const antes = montar(j => j.jogado && j.data < g.data && j.id !== g.id);
      const agora = montar(j => j.jogado && j.id !== g.id, [gm, gv]);
      for (const c of [g.m, g.v]) if (!campeao(antes, c) && campeao(agora, c)) return c;
    } catch (e) { /* sem fogos */ }
    return null;
  }
  // apito final: titulo no placar (liga ou final no agregado) ou final decidida nos penaltis
  // jaSabe: id de quem foi campeao com o placar (ou null)
  const campeaoDaFinal = (S, g) => { try { const mm = MB.confrontoDoJogo(S, g); return mm && mm.final && mm.ultimo && mm.decidido ? MB.decidirConfronto(S, mm.cf) : null; } catch (e) { return null; } };
  function fogosNoFim(S, g, jaSabe) {
    if (!MB.audio.fogos) return;
    let ok = jaSabe != null;
    try { if (!ok) { const mm = MB.confrontoDoJogo(S, g); ok = !!(mm && mm.final && mm.ultimo && mm.decidido); } } catch (e) { /* sem fogos */ }
    if (ok && !g.neutro) ok = (campeaoDaFinal(S, g) ?? jaSabe) === g.m;
    if (ok) MB.audio.fogos(true);
  }
  function checarFogos() {
    if (!M || M.fogos80 || !MB.audio.fogos) return;
    const t = M.ticks[Math.min(M.ticks.length - 1, Math.max(0, Math.ceil(M.relogio)))];
    if (!t || t.per !== 2 || t.min < 80) return;
    M.fogos80 = true;
    const s = placarVisto();
    const c = campeaoComPlacar(M.S, M.jogo, s[0], s[1]);
    if (c != null && (M.jogo.neutro || c === M.jogo.m)) MB.audio.fogos();
  }

  // ---- laco principal ----
  function loop() {
    if (!M) return;
    // dt limitado: com a aba em segundo plano o navegador segura o setInterval e o relogio daria um salto enorme
    // (simulando e pedindo a voz de varios minutos de uma vez)
    const agora = performance.now(), dt = Math.min(0.5, (agora - M.ultimo) / 1000);
    M.ultimo = agora;
    if (!M.rodando) { atualizarRelogio(); return; }
    if (MB.lance2d && MB.lance2d.segura()) return;   // chance importante na tela: o relogio espera o chute terminar
    if (MB.visao3d && MB.visao3d.segura && MB.visao3d.segura()) return;   // transmissao 3D: comemoracao e replay do gol
    if (MB.videos && MB.videos.segura && MB.videos.segura()) return;   // gol: o jogo recomeca quando a comemoracao acaba
    if (M.P.sala && MB.sala.espera(M)) { atualizarRelogio(); return; }   // por link: um relogio nao dispara na frente do outro
    M.relogio += dt / VEL[M.vel];
    simularAte(Math.floor(M.relogio) + LOOK);
    const ev = M.P.ev;
    while (M.mostrados < ev.length && ev[M.mostrados].tick <= M.relogio) {
      const e = ev[M.mostrados++];
      if (e.tipo === "inicio") continue;     // ja mostrado
      torcidaReage(e);
      if (narrar(e) || e.tipo === "intervalo" || e.tipo === "fim") { pararPara(e); return; }
      mostrarLance(e);
      reageAoLance(e);
    }
    if (M.P.fim && M.mostrados >= ev.length) { M.rodando = false; encerrar(); }
    checarFogos();
    atualizarRelogio();
  }

  // lance animado (lance2d.js) ligado a narracao. animar: comeca o lance; animarAntes: espera a bola chegar ao gol.
  function animar(e) {
    if (e._anim || !M || M.pulando || !MB.lance2d || !document.querySelector(".campo2d")) return e._anim || null;
    if (M.vel === "rapido" && (e.imp || 0) < 3 && e.tipo !== "vermelho") return null;   // Rapido: so gol, penalti, VAR e expulsao param o relogio
    const R = MB.lance2d.lance(M, e);
    if (R && !R.ignorado) { e._anim = R; aposAnimar(e, R); return R; }
    return null;
  }
  async function animarAntes(e) {
    const m = M, R = animar(e);
    if (R) await MB.lance2d.ate(R);
    if (!M || M !== m) return false;
    if (M.pulando) {   // "Ir para o fim" no meio do lance: o resto do jogo ja foi mostrado
      mostrarLance(e);
      if (e.placar && e.placar[0] + e.placar[1] === M.P.placar[0] + M.P.placar[1]) placar(e);
      return false;
    }
    return true;
  }

  async function pararPara(e) {
    M.rodando = false;
    M.relogio = Math.max(M.relogio, e.tick);
    atualizarRelogio(e);
    if (e.tipo === "intervalo" || e.tipo === "fim") M.apitou = true;   // a bola parou: ninguem corre mais, ja durante a fala do narrador
    if (e.tipo === "intervalo" || e.tipo === "fim") MB.audio.apito(e.tipo === "fim" ? 3 : 2, true);
    // a torcida reage ANTES do lance ser anunciado: o titulo, o placar, o destaque e o campinho
    // so revelam o lance no trecho da narracao em que entra o som (gol ou uuuh)
    let segs = e.narr || [];
    // gol: a torcida explode e aparece "Gol de Fulano!" na hora; depois o narrador grita e conta como foi a jogada
    if (e.tipo === "gol" && narrar(e)) {
      const kg = segs.findIndex(s => s.som === "explosao" || s.som === "vaia");
      if (kg >= 0) {
        const sem = s => Object.assign({}, s, { som: null, grito: s.som });
        // a montagem "vai, vai... bateu!" e do lance ainda rolando: depois do gol anunciado, conta no passado (replay)
        const antes = e.replay ? [{ s: "normal", t: e.replay }] : segs.slice(0, kg).map(s => Object.assign({}, s, { som: null }));
        segs = [sem(segs[kg])].concat(antes, segs.slice(kg + 1).map(s => Object.assign({}, s, { som: null })));
      }
      if (M.vel === "rapido") segs = segs.slice(0, 2);   // Rapido: o grito e como foi a jogada
      // 12/12: primeiro a jogada no campinho; a torcida explode quando a bola entra
      if (!await animarAntes(e)) return;
      const card0 = mostrarLance(e, true, true);
      (e.visitante ? MB.audio.vaia : MB.audio.explosao)();
      await new Promise(r => setTimeout(r, 500));
      if (card0 && card0.revelar) { card0.revelar(); card0.revelar = null; }
      placar(e);
      await new Promise(r => setTimeout(r, 1300));
      if (!M) return;
      const linhas0 = card0 && card0.querySelector(".narr");
      await MB.audio.falar(segs, i => {
        if (!linhas0) return;
        const p = document.createElement("div");
        p.textContent = segs[i].t;
        if (i === 0) p.style.fontWeight = "800";
        linhas0.appendChild(p);
      });
      card0 && card0.querySelector(".falando") && card0.querySelector(".falando").remove();
      if (!M) return;
      M.ultimo = performance.now();
      M.rodando = !M.pausaUsuario;
      return;
    }
    const somDe = s => s.som || (s.s === "gol" ? "explosao" : null);
    const uhSolto = ["defesa", "trave", "fora"].includes(e.tipo) && e.imp >= 2 && e.t === 0 && !M.jogo.neutro;
    if (narrar(e) && uhSolto && !segs.some(somDe) && segs.length) segs = segs.map((s, i) => i === segs.length - 1 ? Object.assign({}, s, { som: "uh" }) : s);
    const kSom = narrar(e) ? segs.findIndex(somDe) : -1;
    if ((kSom === 0 || (!narrar(e) && e.tipo === "gol")) && !await animarAntes(e)) return;
    // trecho da fala em que o desfecho e contado: o do som da torcida ou, sem som (chance do visitante), o ultimo. A bola chega junto com ele.
    const chance = ["gol", "var", "defesa", "trave", "fora", "bloqueio"].includes(e.tipo), kFim = kSom >= 0 ? kSom : narrar(e) && chance && segs.length > 1 ? segs.length - 1 : -1, guia = !M.P.sala && kFim > 0 && chance && !!MB.lance2d && MB.lance2d.ligado();
    const card = mostrarLance(e, true, kFim >= 0 || (!narrar(e) && e.tipo === "gol"));
    const revelar = () => { if (card && card.revelar) { card.revelar(); card.revelar = null; } if (e.tipo === "gol") placar(e); };
    if (narrar(e)) {
      if (kFim < 0) revelar();
      const linhas = card.querySelector(".narr");
      await MB.audio.falar(segs, i => {
        if (!guia && i === kFim - 1) animar(e);   // com guia, a jogada comeca no tempo certo para a bola chegar junto com a fala
        if (i === kFim) revelar();
        const p = document.createElement("div");
        p.textContent = segs[i].t;
        if (segs[i].s === "gol" || segs[i].s === "festa") p.style.fontWeight = "800";
        linhas.appendChild(p);
      }, guia ? { k: kFim, leva: () => M ? MB.lance2d.leva(M, e) : 0, inicia: s => { if (M && !e._anim) MB.lance2d.acertar(animar(e), s); } } : null);
      if (!M) return;   // a partida foi encerrada durante a fala
      revelar();   // falar cancelado no meio: o lance aparece mesmo assim
      card.querySelector(".falando") && card.querySelector(".falando").remove();
    } else if (e.tipo === "gol") { e.visitante ? MB.audio.vaia() : MB.audio.explosao(); await new Promise(r => setTimeout(r, 600)); revelar(); await new Promise(r => setTimeout(r, 900)); }
    else revelar();
    if (!M) return;
    if (uhSolto && !narrar(e)) MB.audio.uh();
    if (mereceAplauso(e)) aplaudir(uhSolto && !narrar(e) ? 2400 : 250);
    // rodada7: se o tecnico abriu Tatica/Substituir durante a fala do intervalo, o intervalo espera esse painel fechar
    // (antes o modal do intervalo tomava o lugar do painel e a pausa dele nunca era desfeita: o 2o tempo nao andava)
    // 09/12: vinheta do intervalo removida a pedido do Ricardo (barulho desagradavel); o intervalo fica so com o apito longo
    if (e.tipo === "intervalo") { M.parado = "intervalo"; if (modalAberto()) { M.intPend = true; return; } mostrarIntervalo(); return; }
    if (e.tipo === "fim") { M.parado = "fim"; encerrar(); return; }
    M.ultimo = performance.now();
    M.rodando = !M.pausaUsuario;
  }

  // ---- desenho ----
  function render() {
    const S = M.S, g = M.jogo, A = S.clubes[g.m], Bc = S.clubes[g.v];
    MB.ui.tela(`
      <div class="placar-vivo tv" style="--cor-m:${A.cor1};--cor-v:${Bc.cor1}">
        <div class="placar-faixa"><span>${MB.esc(MB.COMP_NOMES[g.comp])} · ${MB.esc(g.fase)}</span><span>${g.neutro ? "Campo neutro" : MB.esc(A.estadio || "")} · ${MB.fmtData(g.data)}</span></div>
        <div class="tv-meio">
          <div class="tv-time"><span class="tv-nome">${MB.esc(A.curto)}</span>${MB.ui.escudo(A, 48)}</div>
          <div class="tv-centro"><div class="placar-num"><span id="pl0">0</span><i>–</i><span id="pl1">0</span></div><div id="relogio" class="relogio">0'</div></div>
          <div class="tv-time dir">${MB.ui.escudo(Bc, 48)}<span class="tv-nome">${MB.esc(Bc.curto)}</span></div>
          <div class="tv-art" id="art0"></div><div></div><div class="tv-art dir" id="art1"></div>
        </div>
        <div class="controles">
          <div class="grupo" id="g-vel" title="Velocidade">${["lento", "normal", "rapido"].map(v => `<button data-v="${v}" class="${M.vel === v ? "ativo" : ""}">${{ lento: "Lento", normal: "Normal", rapido: "Rápido" }[v]}</button>`).join("")}</div>
          <div class="grupo"><button id="b-narr" class="ic-btn ${MB.audio.narracao ? "ativo" : ""}" title="Narração">${MB.ic("mic", 16)}</button><button id="b-torc" class="ic-btn ${MB.audio.torcida ? "ativo" : ""}" title="Som da torcida">${MB.ic("torcida", 16)}</button></div>
          <div class="grupo" id="g-est" title="Postura do time">${["def", "eq", "of"].map(v => `<button data-e="${v}" class="${M.P.t[M.lado].estilo === v ? "ativo" : ""}">${MB.ESTILOS[v]}</button>`).join("")}</div>
          <div class="acoes">
            <button class="btn" id="b-tat">${MB.ic("tatica", 16)}Tática</button>
            <button class="btn sec" id="b-sub">${MB.ic("sub", 16)}Substituir</button>
            <button class="btn sec" id="b-cobr" title="Pênaltis, faltas, escanteios e capitão">Batedores</button>
            <button class="btn sec ic-only" id="b-pausa" title="Pausar">${MB.ic("pausa", 16)}</button>
            <button class="btn sec" id="b-fim" title="Simula o resto sem narração">${MB.ic("fim", 16)}Ir para o fim</button>
            <button class="btn sec" id="b-sair" title="Sair da partida">${MB.ic("sair", 16)}Sair</button>
          </div>
        </div>
      </div>
      <div class="grade gpart">
        <div class="arena" style="--cor-m:${A.cor1};--cor-v:${Bc.cor1}">
          <div class="destaque" id="destaque"><span class="tag-l">AO VIVO</span><div class="d-txt">Tudo pronto para a bola rolar ${g.neutro ? "" : "no " + MB.esc(A.estadio || "estádio")}.</div></div>
          <div class="campo2d-wrap"><div id="campo2d"></div></div>
          ${MB.arbitragemHtml(M.arb = MB.arbitragem(g, MB.varAtivo && MB.varAtivo(M.P)))}
          <div class="momentos" id="momentos"></div>
          <div class="pressao-box"><div class="pressao-tit"><span>Pressão</span><span>minuto a minuto</span></div><div id="pressao"></div></div>
        </div>
        <div class="card painel-lado">
          <div class="abas-linha" id="ab-lado"><button data-p="feed" class="ativo">Lance a lance</button><button data-p="notas">Notas</button><button data-p="estat">Estatísticas</button></div>
          <div class="pane" data-pane="feed"><div class="chips" id="ch-feed"><button data-f="tudo" class="ativo">Tudo</button><button data-f="gols">${MB.ic("bola", 14)}Gols</button><button data-f="imp">Lances importantes</button></div><div id="feed" class="feed" data-f="tudo"></div></div>
          <div class="pane oculto" data-pane="notas"><p class="peq suave" style="margin:0 0 8px">Abaixo de 6,0 = rendendo mal · clique num jogador seu para substituir</p><div id="escal" class="notas-2col"></div></div>
          <div class="pane oculto" data-pane="estat"><div id="estat"></div></div>
        </div>
      </div>`);
    document.querySelectorAll("#ab-lado button").forEach(b => b.onclick = () => {
      document.querySelectorAll("#ab-lado button").forEach(x => x.classList.toggle("ativo", x === b));
      document.querySelectorAll(".painel-lado .pane").forEach(x => x.classList.toggle("oculto", x.dataset.pane !== b.dataset.p));
    });
    document.querySelectorAll("#ch-feed button").forEach(b => b.onclick = () => {
      document.querySelectorAll("#ch-feed button").forEach(x => x.classList.toggle("ativo", x === b));
      document.getElementById("feed").dataset.f = b.dataset.f;
    });
    document.querySelectorAll("#g-vel button").forEach(b => b.onclick = () => {
      if (M.vel === b.dataset.v) return;
      M.vel = b.dataset.v; localStorage.setItem("mb-vel", M.vel);
      MB.audio.prazoVoz = M.vel === "rapido" ? 1200 : 2500;
      // no Rapido so os grandes lances sao narrados: as falas pedidas para os outros sao descartadas
      if (M.vel === "rapido") MB.audio.cancelarPendentes();
      document.querySelectorAll("#g-vel button").forEach(x => x.classList.toggle("ativo", x === b));
    });
    document.querySelectorAll("#g-est button").forEach(b => b.onclick = () => {
      M.P.t[M.lado].cmds.push({ tipo: "estilo", estilo: b.dataset.e });
      document.querySelectorAll("#g-est button").forEach(x => x.classList.toggle("ativo", x === b));
      MB.ui.aviso("Instrução passada ao time.");
    });
    document.getElementById("b-narr").onclick = e => { MB.audio.set("narracao", !MB.audio.narracao); e.currentTarget.classList.toggle("ativo", MB.audio.narracao); if (!MB.audio.narracao) MB.audio.calar(); };
    document.getElementById("b-torc").onclick = e => { MB.audio.set("torcida", !MB.audio.torcida); e.currentTarget.classList.toggle("ativo", MB.audio.torcida); };
    document.getElementById("b-pausa").onclick = e => {
      M.pausaUsuario = !M.pausaUsuario;
      syncPausa();
      if (!M.pausaUsuario && !M.parado && !MB.audio.falando) { M.ultimo = performance.now(); M.rodando = true; }
      if (M.pausaUsuario) M.rodando = false;
    };
    document.getElementById("b-sub").onclick = () => modalSub();
    document.getElementById("b-cobr").onclick = () => { modalTatica(); const c = document.getElementById("tv-cobr"); if (c) { c.scrollIntoView({ block: "center" }); c.classList.add("destaque-cobr"); } };
    document.getElementById("b-tat").onclick = () => modalTatica();
    desenharCampo();
    document.getElementById("b-fim").onclick = () => irParaOFim();
    document.getElementById("b-sair").onclick = () => sairDoJogo();
    atualizarPainel();
    if (MB.videos) MB.videos.montar(M);   // clipes do tecnico (videos.js)
  }

  // ---- campinho 2D: os dois times em formacao, a bola e os lances ----
  const corTime = l => { const c = M.S.clubes[M.P.t[l].id]; return { f: c.cor1, b: c.cor2 === c.cor1 ? MB.textoSobre(c.cor1) : c.cor2 }; };
  function desenharCampo() {
    const el = document.getElementById("campo2d");
    if (!el) return;
    const GRAMA = "#1e7642", troca = c => ({ f: c.b, b: c.f });
    let c0 = corTime(0), c1 = corTime(1);
    if (MB.distCor(c0.f, GRAMA) < 90) c0 = troca(c0);
    if (MB.distCor(c1.f, GRAMA) < 90) c1 = troca(c1);
    if (MB.distCor(c0.f, c1.f) < 110) { const t = troca(c1); c1 = MB.distCor(t.f, c0.f) >= 110 && MB.distCor(t.f, GRAMA) >= 90 ? t : { f: MB.textoSobre(c0.f) === "#111111" ? "#151a22" : "#f2f4f7", b: c1.f }; }
    // numero legivel sobre a camisa (contraste AA para texto grande)
    for (const c of [c0, c1]) if (MB.contraste(c.f, c.b) < 3) c.b = MB.textoSobre(c.f) === "#111111" ? "#111111" : "#ffffff";
    M.kit = [c0, c1];
    for (const l of [0, 1]) MB.numeros(M.S, M.P.t[l].id);
    // padrao da camisa dentro da bolinha (so com o uniforme 1; se trocou por causa da cor, fica liso)
    const desenho = (l, cor) => {
      const k = MB.kitDe ? MB.kitDe(M.S.clubes[M.P.t[l].id]) : null;
      if (!k || k.k1.toLowerCase() !== String(cor.f).toLowerCase() || k.tipo === "liso") return "";
      const a = k.k2, b = k.k3 || k.k2;
      const f = { listras: `<rect x="-1.75" y="-3" width=".7" height="6" fill="${a}"/><rect x="-.35" y="-3" width=".7" height="6" fill="${b}"/><rect x="1.05" y="-3" width=".7" height="6" fill="${a}"/>`,
        aros: `<rect x="-3" y="-1.5" width="6" height=".75" fill="${a}"/><rect x="-3" y=".45" width="6" height=".75" fill="${a}"/>`,
        faixa: `<polygon points="-2.6,-1.4 -1.4,-2.6 2.6,1.4 1.4,2.6" fill="${a}"/>`,
        faixaH: k.k3 ? `<rect x="-3" y="-.95" width="6" height=".9" fill="${a}"/><rect x="-3" y="-.05" width="6" height=".9" fill="${k.k3}"/>` : `<rect x="-3" y="-.8" width="6" height="1.5" fill="${a}"/>` }[k.tipo];
      return f ? `<g clip-path="url(#cj2d)">${f}</g>` : "";
    };
    const pontos = (l, cor) => { const d = desenho(l, cor), nf = d ? MB.textoSobre(cor.f) : cor.b; return M.P.t[l].campo.map((x, i) => { const j = M.S.jogadores[x.id];
      return `<g class="jog" data-l="${l}" data-i="${i}"><ellipse class="sombra2d" cx=".15" cy=".55" rx="2.5" ry="2.4" fill="rgba(0,0,0,.38)"/><circle r="2.3" fill="${cor.f}"/>${d}<circle r="2.3" fill="none" stroke="${d ? "rgba(0,0,0,.45)" : cor.b}" stroke-width="${d ? ".25" : ".5"}"/><text class="num2d${d ? " num2d-kit" : ""}" y=".85" text-anchor="middle" fill="${nf}"${d ? ` stroke="${cor.f}"` : ""}>${j && j.num ? j.num : ""}</text><g class="nota2d"><rect x="-2.3" y="2.7" width="4.6" height="2.5" rx=".6"/><text y="4.55" text-anchor="middle">6.0</text></g></g>`; }).join(""); };
    el.innerHTML = `<svg viewBox="-2 -2 104 68" class="campo2d">
      <defs><pattern id="gram" width="10" height="64" patternUnits="userSpaceOnUse"><rect width="5" height="64" fill="#1f7a43"/><rect x="5" width="5" height="64" fill="#1c7140"/></pattern>
        <radialGradient id="luz" cx="50%" cy="0%" r="90%"><stop offset="0" stop-color="#fff" stop-opacity=".10"/><stop offset="1" stop-color="#000" stop-opacity=".25"/></radialGradient></defs>
      <rect x="0" y="0" width="100" height="64" fill="url(#gram)" rx="1"/><rect x="0" y="0" width="100" height="64" fill="url(#luz)"/>
      <g fill="none" stroke="rgba(255,255,255,.55)" stroke-width=".35">
        <rect x="0" y="0" width="100" height="64"/><line x1="50" y1="0" x2="50" y2="64"/><circle cx="50" cy="32" r="8"/>
        <rect x="0" y="15" width="15" height="34"/><rect x="85" y="15" width="15" height="34"/><rect x="0" y="25" width="5" height="14"/><rect x="95" y="25" width="5" height="14"/>
        <path d="M15 26 A 8 8 0 0 1 15 38"/><path d="M85 26 A 8 8 0 0 0 85 38"/></g>
      <rect x="-1.6" y="28.5" width="1.6" height="7" fill="rgba(255,255,255,.8)"/><rect x="100" y="28.5" width="1.6" height="7" fill="rgba(255,255,255,.8)"/>
      <defs><linearGradient id="zg0" x1="0" x2="1"><stop offset="0" stop-color="${c0.f}" stop-opacity="0"/><stop offset="1" stop-color="${c0.f}" stop-opacity=".32"/></linearGradient>
        <linearGradient id="zg1" x1="1" x2="0"><stop offset="0" stop-color="${c1.f}" stop-opacity="0"/><stop offset="1" stop-color="${c1.f}" stop-opacity=".32"/></linearGradient></defs>
      <g id="zona2d" class="zona2d"><rect y="0" height="64"/><text class="zona-txt" y="5"></text></g>
      <g id="g-rede"></g>
      <defs><clipPath id="cj2d"><circle r="2.3"/></clipPath></defs>
      <g id="rastro2d" class="rastro2d"></g>
      <g id="dono2d" class="dono2d"><circle r="3.5"/></g>
      ${pontos(0, c0)}${pontos(1, c1)}
      <g id="donoTxt2d" class="dono-txt2d"><rect rx="1.1" height="3.6" y="-2.6"/><text y="0" text-anchor="middle"></text></g>
      <circle id="bola2d" r="1.15" fill="#fff" stroke="#111" stroke-width=".3" cx="50" cy="32"/>
      <text id="txt2d" x="50" y="8" text-anchor="middle" class="txt2d"></text>
      <g id="tip2d" class="tip2d"><rect rx="1.2" height="5.4"/><text y="3.7"></text></g>
    </svg>`;
    el.querySelectorAll(".jog").forEach(g => g.onclick = () => mostrarJog2d(+g.dataset.l, +g.dataset.i));
    // redesenho no meio do jogo (alguem entrou): bola e bonecos continuam de onde estavam
    if (!M.bola) M.bola = { x: 50, y: 32 };
    if (!M.visB) M.visB = { x: 50, y: 32, vx: 0, vy: 0 };
    M.vis = M.vis || {};
    M.rastro = []; M.elCampo = null;
    posicionar();
    clearInterval(M.tCampo);
    M.sorte = sortear;
    M.tCampo = M.P.sala ? setInterval(passearSala, 200) : setInterval(() => passear(), M.vel === "rapido" ? 1000 : 1400);
    cancelAnimationFrame(M.raf || 0); M.tQ = 0;
    M.raf = requestAnimationFrame(quadroCampo);
    if (MB.lance2d) MB.lance2d.montar(M, el);   // lance animado em canvas (lance2d.js)
    if (MB.visao3d) MB.visao3d.montar(M, el);   // camera 3D opcional (visao3d.js)
  }
  // clique numa bolinha: mostra quem e o jogador
  function mostrarJog2d(l, i) {
    const x = M.P.t[l].campo[i], j = x && M.S.jogadores[x.id], tip = document.getElementById("tip2d"), g = document.querySelector(`.jog[data-l="${l}"][data-i="${i}"]`);
    if (!j || !tip || !g) return;
    const t = tip.querySelector("text"), r = tip.querySelector("rect");
    t.textContent = `${j.num || ""} · ${MB.apelido(j.n)} (${x.pos}) · nota ${x.nota.toFixed(1)}`;
    const w = t.textContent.length * 1.15 + 3;
    const v2 = M.vis && M.vis[l + "-" + i], px = v2 ? [v2.x, v2.y] : M.pos2d[l + "-" + i] || [50, 32];
    const tx = MB.clamp(px[0] - w / 2, 0, 100 - w), ty = px[1] > 10 ? px[1] - 9 : px[1] + 3.5;
    r.setAttribute("width", w.toFixed(1)); r.setAttribute("x", 0); t.setAttribute("x", (w / 2).toFixed(1)); t.setAttribute("text-anchor", "middle");
    tip.setAttribute("transform", `translate(${tx.toFixed(1)},${ty.toFixed(1)})`);
    tip.classList.add("mostra");
    clearTimeout(M.tTip); M.tTip = setTimeout(() => tip.classList.remove("mostra"), 3500);
  }
  // ---- movimento (12/12): posicionar() so define o DESTINO de cada boneco (M.pos2d); quem desenha e o quadroCampo,
  // a cada quadro, levando cada um ate o destino com aceleracao e freio (M.vis). Antes a posicao mudava aos trancos a
  // cada 0,9 s, e o lance animado comecava e terminava em lugares diferentes dos do campinho (os bonecos "pulavam").
  function suave(o, kx, kv, alvo, T, vmax, dt) {   // mola criticamente amortecida, com velocidade maxima
    const w = 2 / T, x = w * dt, ex = 1 / (1 + x + 0.48 * x * x + 0.235 * x * x * x);
    const d = MB.clamp(o[kx] - alvo, -vmax * T, vmax * T), fim = o[kx] - d, tmp = (o[kv] + w * d) * dt;
    o[kv] = (o[kv] - w * tmp) * ex; o[kx] = fim + (d + tmp) * ex;
  }
  MB.movSuave = suave;
  // ninguem fica congelado: cada boneco anda de leve em volta do seu lugar, cada um no seu ritmo
  MB.gingado = (k, seg) => { const f = (+k[0] * 11 + +k.slice(2)) * 1.7; return [Math.sin(seg * 0.9 + f) * 0.8, Math.sin(seg * 0.7 + f * 2.3) * 0.9]; };
  const emLance = () => !!(MB.lance2d && MB.lance2d.ativo()) || (M.lanceAte || 0) > performance.now();
  function quadroCampo(agora) {
    if (!M) return;
    if (!M.elCampo || !M.elCampo.svg.isConnected) {
      const svg = document.querySelector("svg.campo2d");
      if (!svg || !svg.querySelector("#bola2d")) return;
      M.elCampo = { svg, jog: {}, bola: svg.querySelector("#bola2d"), anel: svg.querySelector("#dono2d"), nome: svg.querySelector("#donoTxt2d"), rastro: svg.querySelector("#rastro2d") };
      svg.querySelectorAll(".jog").forEach(g => M.elCampo.jog[g.dataset.l + "-" + g.dataset.i] = g);
    }
    M.raf = requestAnimationFrame(quadroCampo);
    const dt = Math.min(0.05, (agora - (M.tQ || agora)) / 1000); M.tQ = agora;
    const E = M.elCampo, L = MB.lance2d && MB.lance2d.posicoes();
    E.svg.classList.toggle("em-lance", !!(L && L.opaco));   // bonecos do campinho escondidos enquanto o lance animado os desenha
    if (!M.apitou) M.fimPos = null;
    if (!dt || M.pausaUsuario || M.congelado) return;   // congelado: partida por link, o outro tecnico parou o jogo (sala.js)
    const rap = M.vel === "rapido", B = M.visB;
    for (const k in M.pos2d) {
      const gi = M.apitou && !L ? [0, 0] : MB.gingado(k, agora / 1000), p = M.apitou && !L && M.vis[k] ? (M.fimPos = M.fimPos || {}, M.fimPos[k] = M.fimPos[k] || [M.vis[k].x, M.vis[k].y]) : [M.pos2d[k][0] + gi[0], M.pos2d[k][1] + gi[1]], v = M.vis[k] = M.vis[k] || { x: p[0], y: p[1], vx: 0, vy: 0 };
      if (L && L.j[k]) { const q = L.j[k]; v.vx = MB.clamp((q[0] - v.x) / dt, -20, 20); v.vy = MB.clamp((q[1] - v.y) / dt, -20, 20); v.x = q[0]; v.y = q[1]; }
      else { const x = M.P.t[+k[0]].campo[+k.slice(2)], z = x ? MB.mov.rapidez(M.S, x) : 1, T = (rap ? 0.75 : 0.95) * (x ? MB.mov.reacao(M.S, x) : 1), vm = (rap ? 20 : 15) * z; suave(v, "x", "vx", p[0], T, vm, dt); suave(v, "y", "vy", p[1], T, vm, dt); }
      if (!(L && L.opaco) && E.jog[k]) E.jog[k].setAttribute("transform", `translate(${v.x.toFixed(2)},${v.y.toFixed(2)})`);
    }
    if (L) { B.x = L.b.x; B.y = L.b.y; B.vx = B.vy = 0; if (L.opaco) return; }
    else {
      // com a bola dominada, ela anda no pe do dono; solta (chute, gol), vai para o ponto do lance
      const d = M.dono, v = d && M.vis[d.l + "-" + d.i], solta = (M.lanceAte || 0) > performance.now() || !v || M.aposGol;
      const dir = d && d.l === 0 ? 1 : -1;
      suave(B, "x", "vx", solta ? M.bola.x : v.x + dir * 2.3, 0.2, 75, dt);
      suave(B, "y", "vy", solta ? M.bola.y : v.y + 0.9, 0.2, 75, dt);
    }
    E.bola.setAttribute("cx", B.x.toFixed(2)); E.bola.setAttribute("cy", B.y.toFixed(2));
    const ln = E.rastro && E.rastro.lastElementChild;
    if (ln) { ln.setAttribute("x2", B.x.toFixed(1)); ln.setAttribute("y2", B.y.toFixed(1)); }
    marcarDono(E);
  }
  // posicao de cada jogador conforme a formacao e onde esta a bola
  function posicionar() {
    const svg = document.querySelector(".campo2d");
    if (!svg || !M) return;
    // blocos (15/12, queixa do Ricardo: ataque todo na frente, impedido, e ninguem defendendo). Distancias ate o gol de quem defende:
    // a linha de zaga fica entre a bola e o gol; o ataque para na linha de zaga e o resto do time se espalha atras, ate o meio.
    const atq = M.atq == null ? 0 : M.atq, gD = atq === 0 ? 100 : 0, aoGol = x => Math.abs(gD - x);
    const dBola = aoGol(MB.clamp(M.bola.x, 0, 100)), jeito = [0, 1].map(l => MB.mov.time(M.P.t[l].ins, M.P.t[l].estilo)), linha = MB.clamp(4 + dBola * 0.5 + jeito[1 - atq].linha * MB.clamp(dBola / 50, 0.2, 1), 7, 50), vaoD = MB.clamp(15 + dBola * 0.2, 16, 32) * jeito[1 - atq].vaoD, vaoA = MB.clamp(38 + dBola * 0.08, 38, 46);
    for (const l of [0, 1]) {
      const tm = M.P.t[l], coord = tm.coord || MB.formCoord(MB.taticaPadrao(M.S.clubes[tm.id].tatica));
      const cs = tm.campo.map((x, i) => x.pos === "GOL" ? null : (coord[x.slot != null && coord[x.slot] ? x.slot : Math.min(i, coord.length - 1)] || [50, 50])[1]).filter(v => v != null), c0 = Math.min(...cs), c1 = Math.max(...cs, c0 + 1);
      M.pos2d = M.pos2d || {};
      // o time acompanha a jogada: o bloco anda com a bola, quem ataca sobe, quem defende recua e fecha o lado da bola
      // (sem balanco por tempo: os jogadores so se mexem quando a bola se mexe)
      const dir = l === 0 ? 1 : -1, ataca = (M.atq == null ? 0 : M.atq) === l, bx = MB.clamp(M.bola.x, 0, 100), by = M.bola.y;
      const perto = [];
      tm.campo.forEach((x, i) => {
        const el = svg.querySelector(`.jog[data-l="${l}"][data-i="${i}"]`);
        if (!el) return;
        if (x.saiu && !x.entrou) { el.style.opacity = 0; }
        const c = coord[x.slot != null && coord[x.slot] ? x.slot : Math.min(i, coord.length - 1)];
        let px = c[1] * 0.92 + 1, py = 4 + c[0] * 0.56;
        if (l === 1) { px = 100 - px; py = 64 - py; }
        if (x.pos === "GOL") py = 32 + (by - 32) * 0.15;
        else {
          const fundo = (c[1] - c0) / (c1 - c0), d = ataca ? linha + 1 + (1 - fundo) * (vaoA + jeito[l].sobeA) : linha + fundo * vaoD, q = MB.mov.lugar(M.S, x, { d, y: py }, { ataca, fundo, linha, dBola, l, t: jeito[l] });   // fundo: 0 zagueiro, 1 atacante
          px = gD === 100 ? 100 - q.d : q.d; py = q.y;
          py += (by - py) * (ataca ? 0.12 : 0.3);
          if (!x.saiu) perto.push({ i, d: Math.hypot(bx - px, by - py) });
        }
        px = MB.clamp(px, 1.5, 98.5); py = MB.clamp(py, 1.5, 62.5);
        M.pos2d[l + "-" + i] = [px, py];
      });
      // quem esta mais perto vai na bola: no ataque, o dono da bola e um companheiro de apoio; na defesa, o marcador
      // o marcador da vez so muda quando outro esta claramente mais perto (senao os dois ficam trocando de lugar)
      M.marc = M.marc || {};
      perto.sort((a, b) => a.d - b.d - (M.marc[l] === a.i ? 5 : 0) + (M.marc[l] === b.i ? 5 : 0));
      if (!ataca && perto[0]) M.marc[l] = perto[0].i;
      if (ataca) {
        const quer = emLance() ? M.donoLance : M.passe;
        const fixo = quer && quer.l === l ? perto.findIndex(p => p.i === quer.i) : -1;
        if (fixo > 0) perto.unshift(perto.splice(fixo, 1)[0]);
        if (perto[0]) M.dono = { l, i: perto[0].i };
      }
      const ir = (k, alvoX, alvoY, f) => { const p = perto[k] && M.pos2d[l + "-" + perto[k].i]; if (p) { p[0] += (alvoX - p[0]) * f; p[1] += (alvoY - p[1]) * f; } };
      if (ataca) { ir(0, bx - dir * 1.2, by, 0.85); ir(1, bx - dir * 6, by + (by > 32 ? -9 : 9), 0.45); }
      else { ir(0, bx - dir * 2.4, by, jeito[l].caca); ir(1, bx - dir * 7, by + (by > 32 ? -5 : 5), 0.3); }
    }
    for (const l of [0, 1]) M.P.t[l].campo.forEach((x, i) => {   // marcacao individual pedida pelo tecnico
      const id = x.ord && x.ord.marcar; if (!id || x.saiu || l === atq) return;
      const k = M.P.t[1 - l].campo.findIndex(y => y.id === id && !y.saiu), p = M.pos2d[l + "-" + i], q = k >= 0 && M.pos2d[(1 - l) + "-" + k]; if (p && q) MB.mov.marcar(M.S, x, M.P.t[1 - l].campo[k], p, q, gD);
    });
    // separa fichas sobrepostas: a ficha e a bolinha (raio 2.3) com a nota embaixo, entao ocupa mais na vertical (~5 x 7.6)
    const ks = Object.keys(M.pos2d).filter(k => { const [l, i] = k.split("-"), x = M.P.t[l].campo[i]; return x && !x.saiu; });
    const RX = 5, RY = 7.6;
    for (let it = 0; it < 4; it++) for (let a = 0; a < ks.length; a++) for (let b = a + 1; b < ks.length; b++) {
      const p = M.pos2d[ks[a]], q = M.pos2d[ks[b]], dx = (q[0] - p[0]) / RX, dy = (q[1] - p[1]) / RY, d = Math.hypot(dx, dy) || 0.01;
      if (d < 1) { const k = (1 - d) / 2 / d; p[0] -= dx * RX * k; p[1] -= dy * RY * k; q[0] += dx * RX * k; q[1] += dy * RY * k; }
    }
    for (const l of [0, 1]) M.P.t[l].campo.forEach((x, i) => {
      const el = svg.querySelector(`.jog[data-l="${l}"][data-i="${i}"]`), p = M.pos2d[l + "-" + i];
      if (!el || !p) return;
      if (l === atq && x.pos !== "GOL" && dBola > 1) { const lim = Math.min(linha, dBola) + 0.4; if (aoGol(p[0]) < lim && !(M.dono && M.dono.l === l && M.dono.i === i)) p[0] = gD === 100 ? 100 - lim : lim; }   // ninguem espera a bola impedido
      p[0] = MB.clamp(p[0], 1.5, 98.5); p[1] = MB.clamp(p[1], 1.5, 62.5);
      el.style.opacity = x.saiu ? 0 : 1;
    });
    // zona de ataque: faixa na cor de quem tem a bola, da bola ate o gol adversario
    const z = svg.querySelector("#zona2d");
    if (z && M.atq != null) {
      const r = z.querySelector("rect"), t = z.querySelector("text"), bx = MB.clamp(M.bola.x, 0, 100);
      const x0 = M.atq === 0 ? Math.max(0, bx - 14) : 0, w = M.atq === 0 ? 100 - x0 : Math.min(100, bx + 14);
      r.setAttribute("x", x0.toFixed(1)); r.setAttribute("width", w.toFixed(1)); r.setAttribute("fill", `url(#zg${M.atq})`);
      t.textContent = "Ataque · " + M.P.t[M.atq].nome;
      t.setAttribute("x", (M.atq === 0 ? 98 : 2)); t.setAttribute("text-anchor", M.atq === 0 ? "end" : "start");
      z.classList.add("mostra");
    }
    rastro(svg);
  }
  // quem esta com a bola: anel suave em volta da ficha e o nome logo acima (muda quando a bola chega nele)
  function marcarDono(E) {
    const h = E.anel, lb = E.nome, d = M.dono;
    if (!h || !lb) return;
    const x = d && M.P.t[d.l].campo[d.i], p = d && M.vis[d.l + "-" + d.i], j = x && M.S.jogadores[x.id];
    if (!p || !j || x.saiu || M.aposGol || Math.hypot(M.visB.x - p.x, M.visB.y - p.y) > 5) { h.classList.remove("mostra"); lb.classList.remove("mostra"); return; }
    h.setAttribute("transform", `translate(${p.x.toFixed(2)},${p.y.toFixed(2)})`);
    const t = lb.querySelector("text"), r = lb.querySelector("rect"), nome = MB.apelido(j.n);
    if (t.textContent !== nome) {
      t.textContent = nome;
      const w = nome.length * 1.3 + 2.4;
      r.setAttribute("width", w.toFixed(1)); r.setAttribute("x", (-w / 2).toFixed(1));
    }
    const w = +r.getAttribute("width") || 10, lx = MB.clamp(p.x, w / 2, 100 - w / 2), ly = p.y > 8 ? p.y - 3.4 : p.y + 9.6;
    lb.setAttribute("transform", `translate(${lx.toFixed(2)},${ly.toFixed(2)})`);
    h.classList.add("mostra"); lb.classList.add("mostra");
  }
  // seta seguindo a bola: os ultimos trechos do lance, na cor de quem ataca; troca de posse comeca um lance novo
  function rastro(svg) {
    const g = svg.querySelector("#rastro2d");
    if (!g || !M.rastro) return;
    const R = M.rastro, ult = R[R.length - 1], bx = MB.clamp(M.bola.x, -1, 101), by = M.bola.y, t = M.atq == null ? 0 : M.atq;
    if (ult && ult.t !== t) R.length = 0;
    if (!R.length || Math.hypot(bx - R[R.length - 1].x, by - R[R.length - 1].y) > 1.2) R.push({ x: bx, y: by, t });
    if (R.length > 4) R.splice(0, R.length - 4);
    let h = "";
    for (let k = 1; k < R.length; k++) {
      const a = R[k - 1], b = R[k];
      h += `<line x1="${a.x.toFixed(1)}" y1="${a.y.toFixed(1)}" x2="${b.x.toFixed(1)}" y2="${b.y.toFixed(1)}" opacity="${(0.08 + 0.2 * k / (R.length - 1)).toFixed(2)}"/>`;
    }
    g.innerHTML = h;
  }
  // sem lance: o time com a bola troca passes (ou conduz) e de vez em quando perde a posse, na proporcao da posse real
  const acharPerto = (l, x, y, exc) => {
    let m = null, md = 1e9;
    M.P.t[l].campo.forEach((c, i) => { const p = M.pos2d[l + "-" + i]; if (c.saiu || c.pos === "GOL" || i === exc || !p) return; const d = Math.hypot(p[0] - x, p[1] - y); if (d < md) { md = d; m = i; } });
    return m;
  };
  // Partida por link: os dois aparelhos mostram as mesmas jogadas. O sorteio sai do minuto do jogo, e nao do relogio do aparelho;
  // cada bloco de PASSOS passes
  // comeca de um ponto combinado e e refeito desde o inicio a cada passe: gol, fala ou pausa mais longa num aparelho nao desencontra o outro.
  const semente = s => { let h = 2166136261; for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 16777619); return () => { h = h + 0x6D2B79F5 | 0; let t = Math.imul(h ^ h >>> 15, 1 | h); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; };
  const sortear = chave => M && M.P.sala ? semente(M.jogo.id + chave) : Math.random;
  const PASSOS = 10;
  function passearSala() {
    if (!M || !document.querySelector(".campo2d")) { clearInterval(M && M.tCampo); return; }
    if (M.pausaUsuario || M.congelado || M.parado || M.apitou || emLance()) return;
    const k = Math.floor(MB.sala.minuto(M) * VEL.normal / 1.4), ag = performance.now();
    if (M.aposGol && !M.rodando) return;
    if (k !== M.passoK) {
      M.passoK = k; M.passoN = 0; M.passoEm = ag;
      const ini = Math.floor(k / PASSOS) * PASSOS, r = sortear("b" + ini);
      M.atq = null; M.passe = null; M.marc = {}; M.rastro = []; M.bola.x = 34 + r() * 32; M.bola.y = 14 + r() * 36;
      for (let q = ini; q <= k; q++) passear(sortear("p" + q));
    } else if (ag - M.passoEm >= 1900) { M.passoEm = ag; M.passoN++; passear(sortear(`p${k}.${M.passoN}`)); }   // relogio parado na narracao: o time continua tocando a bola
  }
  function passear(sorte) {
    if (!M || !document.querySelector(".campo2d")) { clearInterval(M && M.tCampo); return; }
    if (M.pausaUsuario || M.congelado || M.parado || M.apitou || emLance()) return;
    if (M.aposGol) { if (!M.rodando) return; M.aposGol = false; }   // depois do gol a bola espera no meio ate o jogo recomecar
    const st = M.P.st, po = st.posse[0] / Math.max(1, st.posse[0] + st.posse[1]), R = sorte || Math.random;
    const pos = M.P.sala ? Math.round(po * 5) / 5 : po;   // por link, quem simula esta alguns minutos a frente: a diferenca miuda na posse nao muda o sorteio
    let lado = M.atq == null ? (R() < pos ? 0 : 1) : M.atq, virou = M.atq == null;
    if (!virou && R() < 0.2) { const n = R() < pos ? 0 : 1; virou = n !== lado; lado = n; }
    M.atq = lado;
    const dir = lado === 0 ? 1 : -1, prof = lado === 0 ? M.bola.x : 100 - M.bola.x;
    let i = M.passe && M.passe.l === lado ? M.passe.i : null;
    if (virou || i == null || M.P.t[lado].campo[i].saiu) i = acharPerto(lado, M.bola.x, M.bola.y);
    else if (R() < 0.72) {   // passe: companheiro a uma distancia razoavel; perto da area volta mais, atras avanca mais
      const op = [], pc = M.pos2d[lado + "-" + i] || [M.bola.x, M.bola.y], tras = ["GOL", "ZAG", "LD", "LE", "VOL"].includes(M.P.t[lado].campo[i].pos);
      // adversarios em volta de um ponto (so os que estao a frente dele, se pedido)
      const perto = (x, y, raio, frente) => M.P.t[1 - lado].campo.filter((c, k) => { const q = M.pos2d[(1 - lado) + "-" + k]; return q && !c.saiu && c.pos !== "GOL" && Math.hypot(q[0] - x, q[1] - y) < raio && (!frente || (q[0] - x) * dir > -2); }).length;
      const apertado = perto(pc[0], pc[1], 6, true) > 0;   // marcador chegando pela frente: sem espaco para sair jogando
      // 16/12 (Ricardo): defesa e volante saem para a frente ou para o lado; recuar, so sem espaco
      const rumoDoPasse = (frente, apertado, tras, prof, p) => {
        if (prof > 78) return frente > 0 ? 0.6 : 1.2;   // na porta da area: gira a bola
        const f = frente > 4 ? 1 : frente >= -3 ? 0 : -1;
        if (f > 0) return (tras ? 2.2 : 1.5) * (perto(p[0], p[1], 3.5) ? 0.45 : 1);
        if (!f) return tras ? 1.3 : 1;
        return apertado ? (tras ? 0.45 : 0.5) : tras ? 0.04 : 0.22;
      };
      M.P.t[lado].campo.forEach((c, k) => {
        const p = M.pos2d[lado + "-" + k]; if (c.saiu || k === i || c.pos === "GOL" || !p) return;
        const d = Math.hypot(p[0] - M.bola.x, p[1] - M.bola.y), frente = (p[0] - M.bola.x) * dir;
        const jb = !M.P.sala && M.P.t[lado].campo[i].ord && M.P.t[lado].campo[i].ord.bola, chu = jb === "chutao" && prof < 55;   // "toca curto" e "da chutao": so no desenho; por link fica igual nos dois aparelhos
        op.push([Math.exp(-Math.abs(d - (jb === "curto" ? 9 : chu ? 38 : 15)) / (jb === "curto" ? 6 : chu ? 12 : 10)) * (chu && frente < 12 ? 0.05 : 1) * rumoDoPasse((p[0] - pc[0]) * dir, apertado, tras, prof, p) * (d < 5 ? 0.2 : 1), k]);
      });
      M.ultPasse = { tras, apertado, frente: M.P.t[lado].campo.map((c, k) => { const p = M.pos2d[lado + "-" + k]; return p ? (p[0] - pc[0]) * dir : 0; }) };   // testes
      let s = op.reduce((a, o) => a + o[0], 0) * R();
      for (const o of op) if ((s -= o[0]) <= 0) { i = o[1]; break; }
    }
    if (i == null) return;
    M.passe = { l: lado, i };
    const p = M.pos2d[lado + "-" + i] || [50, 32];
    M.bola.x = MB.clamp(p[0] + dir * (2 + R() * 4), 7, 93); M.bola.y = MB.clamp(p[1] + (R() - 0.5) * 5, 5, 59);
    posicionar();
  }
  // jogador do time do lance citado por ultimo na narracao (quem termina a jogada com a bola)
  function citado(e) {
    // o lance ja diz quem e (gol, cartao): usa direto
    if (e.jog != null && e.tipo !== "amarelo" && e.tipo !== "vermelho") { const i = M.P.t[e.t].campo.findIndex(x => x.id === e.jog); if (i >= 0) return { l: e.t, i }; }
    const txt = String(e.txt || "").replace(/,?\s*com assist[eê]ncia de[^.!]*/gi, "");
    let melhor = null, at = -1;
    M.P.t[e.t].campo.forEach((x, i) => {
      const j = !x.saiu && M.S.jogadores[x.id];
      if (!j) return;
      const k = txt.lastIndexOf(MB.apelido(j.n));
      if (k > at) { at = k; melhor = { l: e.t, i }; }
    });
    return melhor;
  }
  // o lance animado cuida do campinho: aqui so fica decidido como o jogo segue depois dele
  function aposAnimar(e, R) {
    const at = e.t, dir = at === 0 ? 1 : -1, gx = at === 0 ? 100 : 0;
    M.lanceAte = 0; M.donoLance = null; M.rastro = [];
    const segue = (l, x, y) => { M.atq = l; M.bola.x = x; M.bola.y = y; const i = acharPerto(l, x, y); M.passe = i == null ? null : { l, i }; };
    if (e.tipo === "gol") { segue(1 - at, 50, 32); M.aposGol = true; }
    else if (["defesa", "fora", "var"].includes(e.tipo)) segue(1 - at, gx - dir * 16, 24 + sortear(`s${e.per}.${e.min}.${e.tipo}`)() * 16);
    else if (e.tipo === "falta" || e.tipo === "amarelo" || e.tipo === "vermelho") segue(1 - at, M.visB.x, M.visB.y);
    else if (e.tipo === "impedimento") segue(1 - at, MB.clamp(R.linha == null ? 50 : R.linha, 10, 90), 32);
    else segue(e.tipo === "escanteio" ? at : 1 - at, MB.clamp(R.fim ? R.fim[0] : 50, 8, 92), MB.clamp(R.fim ? R.fim[1] : 32, 6, 58));
    posicionar();
  }
  // lances importantes levam a bola para a area de quem ataca
  function lanceNoCampo(e) {
    if (!document.querySelector(".campo2d") || e.t == null || ["inicio", "intervalo", "fim", "plantao", "ambiente", "contexto", "tatica", "sub"].includes(e.tipo)) return;
    if (e._anim || animar(e)) return;             // lance animado (lance2d.js) no comando do campinho
    if (MB.lance2d && MB.lance2d.ativo()) return; // outro lance mais importante ainda esta na tela
    M.aposGol = false;
    const rn = sortear(`c${e.per}.${e.min}.${e.tipo}.${e.t}`);
    const ataca = e.t, gx = ataca === 0 ? 100 : 0, s = ataca === 0 ? -1 : 1;
    if (!["falta", "amarelo", "vermelho"].includes(e.tipo)) M.atq = ataca;
    M.donoLance = citado(e);
    const txt = document.getElementById("txt2d"), rede = document.getElementById("g-rede");
    let x = M.bola.x, y = M.bola.y, rot = "";
    if (["gol", "defesa", "trave", "fora", "bloqueio", "var"].includes(e.tipo)) {
      x = gx + s * (6 + rn() * 10); y = 20 + rn() * 24;
      M.bola.x = x; M.bola.y = y; posicionar();
      setTimeout(() => {
        if (!M || (MB.lance2d && MB.lance2d.ativo())) return;
        if (e.tipo === "gol" || e.tipo === "var") { M.bola.x = ataca === 0 ? 100.8 : -0.8; M.bola.y = 29.5 + rn() * 5; }
        else if (e.tipo === "trave") { M.bola.x = ataca === 0 ? 99.5 : 0.5; M.bola.y = rn() < .5 ? 28.6 : 35.4; }
        else if (e.tipo === "fora") { M.bola.x = ataca === 0 ? 101 : -1; M.bola.y = rn() < .5 ? 22 : 42; }
        else { M.bola.x = gx + s * 3; M.bola.y = 30 + rn() * 4; }
        posicionar();
      }, 450);
      rot = { gol: "", defesa: "DEFESA", trave: "NA TRAVE", fora: "PRA FORA", bloqueio: "TRAVADO", var: "VAR" }[e.tipo];
    } else if (e.tipo === "escanteio") { M.bola.x = ataca === 0 ? 99.5 : 0.5; M.bola.y = rn() < .5 ? 0.5 : 63.5; rot = "ESCANTEIO"; posicionar(); }
    else if (e.tipo === "falta" || e.tipo === "amarelo" || e.tipo === "vermelho") { rot = e.tipo === "falta" ? "FALTA" : e.tipo === "amarelo" ? "AMARELO" : "VERMELHO"; }
    else if (e.tipo === "impedimento") { M.bola.x = ataca === 0 ? 78 : 22; rot = "IMPEDIMENTO"; posicionar(); }
    else if (e.tipo === "passe") { M.bola.x = MB.clamp(M.bola.x - s * (8 + rn() * 14), 8, 92); M.bola.y = 8 + rn() * 48; posicionar(); }
    if (e.tipo === "gol") M.lanceAte = performance.now() + 4500;   // sem letreiro no campinho: a bola fica no gol um tempo
    if (rot) {
      txt.textContent = rot; txt.setAttribute("class", "txt2d mostra" + (e.tipo === "gol" ? " gol" : ""));
      clearTimeout(M.tTxt); M.tTxt = setTimeout(() => { txt.setAttribute("class", "txt2d"); if (rede) rede.innerHTML = ""; }, e.tipo === "gol" ? 4000 : 2200);
      M.lanceAte = performance.now() + (e.tipo === "gol" ? 4500 : 2000);
    }
  }
  // grafico de pressao: barras por minuto (pra cima = mandante, pra baixo = visitante)
  function desenharPressao() {
    const el = document.getElementById("pressao");
    if (!el || !M) return;
    const PESO = { gol: 5, defesa: 3, trave: 3.5, fora: 2, bloqueio: 1.6, var: 2.5, escanteio: 1.2, impedimento: .6, passe: .25, falta: .3 };
    const col = new Array(100).fill(0).map(() => [0, 0]);
    let ultimo = 0;
    for (const e of M.P.ev.slice(0, M.mostrados)) {
      if (e.t == null || !PESO[e.tipo] || e.tipo === "plantao") continue;
      const m = MB.clamp((e.per === 2 ? 45 : 0) + Math.min(e.per === 2 ? e.min - 45 : e.min, 49), 0, 99);
      const quem = e.tipo === "falta" ? 1 - e.t : e.t;
      col[m][quem] += PESO[e.tipo]; ultimo = Math.max(ultimo, m);
    }
    // suaviza
    const v = col.map((c, i) => { let a = 0, b = 0; for (let k = -2; k <= 2; k++) { const q = col[i + k]; if (q) { const w = 1 - Math.abs(k) * 0.3; a += q[0] * w; b += q[1] * w; } } return [a, b]; });
    const max = Math.max(3, ...v.map(x => Math.max(x[0], x[1])));
    const visivel = c => MB.contraste(c, "#0d131c") < 2.2 ? "#e6e9ee" : c;
    const k = M.kit || [corTime(0), corTime(1)];
    let c0 = visivel(k[0].f), c1 = visivel(k[1].f);
    if (MB.distCor(c0, c1) < 60) c1 = visivel(k[1].b);
    const barras = v.slice(0, Math.max(ultimo + 1, 1)).map((x, i) => {
      const h0 = (x[0] / max) * 14, h1 = (x[1] / max) * 14;
      return `${h0 > .2 ? `<rect x="${i}" y="${16 - h0}" width=".8" height="${h0}" fill="${c0}"/>` : ""}${h1 > .2 ? `<rect x="${i}" y="16" width=".8" height="${h1}" fill="${c1}"/>` : ""}`;
    }).join("");
    const gols = M.P.ev.slice(0, M.mostrados).filter(e => e.tipo === "gol").map(e => { const m = MB.clamp((e.per === 2 ? 45 : 0) + Math.min(e.per === 2 ? e.min - 45 : e.min, 49), 0, 99); return `<rect x="${m - 0.15}" y="${e.t === 0 ? 0 : 16}" width=".5" height="16" fill="#fff" opacity=".85"/>`; }).join("");
    el.innerHTML = `<svg viewBox="0 0 96 32" preserveAspectRatio="none" class="pressao-svg"><line x1="0" y1="16" x2="96" y2="16" stroke="rgba(255,255,255,.25)" stroke-width=".2"/><line x1="45" y1="0" x2="45" y2="32" stroke="rgba(255,255,255,.18)" stroke-width=".2" stroke-dasharray="1 1"/>${barras}${gols}</svg>`;
  }

  function placar(e) {
    document.getElementById("pl0").textContent = e.placar[0];
    document.getElementById("pl1").textContent = e.placar[1];
  }

  function atualizarRelogio(e) {
    const el = document.getElementById("relogio");
    if (!el || !M) return;
    let rot;
    if (M.parado === "intervalo") rot = "Intervalo";
    else if (M.parado === "fim") rot = "Encerrado";
    else if (e) rot = e.rot || "0'";
    else { const t = M.ticks[Math.min(M.ticks.length - 1, Math.max(0, Math.ceil(M.relogio)))]; rot = t ? rotMin(t.min, t.per) : "0'"; }
    el.textContent = rot;
    el.classList.toggle("parado", !M.rodando);
    if (Math.random() < 0.15) atualizarPainel();
  }

  const ICONES = { gol: "⚽", defesa: "🧤", trave: "🥅", fora: "↗", bloqueio: "🛡", amarelo: "", vermelho: "", sub: "⇄", lesao: "✚",
    escanteio: "⚑", impedimento: "🚩", inicio: "⏱", intervalo: "⏱", fim: "⏱", var: "📺", penaltis: "⚽", acrescimo: "⏱", tatica: "📋", contexto: "🎙", plantao: "📻", ambiente: "🏟" };
  const TITULOS = { gol: e => { const j = e.jog != null && M.S.jogadores[e.jog]; return j ? `Gol de ${MB.apelido(j.n)}${e.pen ? ", de pênalti" : ""}!` : `Gol do ${M.P.t[e.t].nome}!`; }, vermelho: () => "Cartão vermelho", amarelo: () => "Cartão amarelo",
    defesa: e => e.imp >= 2 ? "Que defesa!" : "", trave: () => "Na trave!", var: e => e.varTit || "VAR: gol anulado", intervalo: () => "Intervalo",
    fim: () => "Fim de jogo", sub: () => "Substituição", lesao: () => "Lesão", penaltis: () => "Pênaltis", inicio: () => "Começa o jogo", plantao: () => "Plantão" };

  const TAGS = { gol: "GOL", defesa: "DEFESA", trave: "NA TRAVE", fora: "FINALIZAÇÃO", bloqueio: "FINALIZAÇÃO", amarelo: "CARTÃO", vermelho: "EXPULSÃO", sub: "SUBSTITUIÇÃO",
    lesao: "LESÃO", var: "VAR", escanteio: "ESCANTEIO", impedimento: "IMPEDIMENTO", falta: "FALTA", inicio: "INÍCIO", intervalo: "INTERVALO", fim: "FIM DE JOGO", plantao: "PLANTÃO", penaltis: "PÊNALTIS" };
  const MOMENTOS = new Set(["gol", "vermelho", "amarelo", "sub", "var", "lesao", "intervalo", "fim", "penaltis"]);
  const perCurto = per => per === 1 ? "1T" : per === 2 ? "2T" : "";
  const textoDe = e => e.txt || (e.narr || []).map(x => x.t).join(" ");
  // oculto: o card entra sem titulo/cor e sem destaque, momentos e campinho; card.revelar() mostra tudo
  // (usado para a torcida reagir antes do lance ser anunciado)
  function mostrarLance(e, comNarracao, oculto) {
    const feed = document.getElementById("feed");
    if (!feed) return null;
    const div = document.createElement("div");
    const leve = e.imp === 0;
    div.className = `lance imp${e.imp}${leve ? " leve" : ""} t-${e.tipo}`;
    const NEUTRO = ["inicio", "intervalo", "fim", "plantao", "ambiente", "contexto", "acrescimo"];
    const clube = e.t != null && M.P.t[e.t] && !NEUTRO.includes(e.tipo) ? M.S.clubes[M.P.t[e.t].id] : null;
    let icone = ICONES[e.tipo] || "";
    if (e.tipo === "amarelo" || e.tipo === "vermelho") icone = `<span class="cartao-ic" style="background:${e.tipo === "amarelo" ? "var(--amarelo)" : "var(--vermelho)"}"></span>`;
    const tit = TITULOS[e.tipo] ? TITULOS[e.tipo](e) : "";
    const corpo = comNarracao && narrar(e) ? `<div class="narr"></div>` : `<div>${MB.esc(e.txt)}</div>`;
    const rot = e.rot || (e.tipo === "inicio" ? "0'" : "");
    const titulo = () => tit ? `<div class="titulo">${icone} ${MB.esc(tit)}${comNarracao && narrar(e) && MB.audio.narracao ? '<span class="falando">🎙</span>' : ""}</div>` : "";
    div.innerHTML = `<div class="l-meta"><b>${rot}</b><small>${perCurto(e.per)}</small></div>
      ${clube && !leve && e.tipo !== "gol" ? `<div class="l-time">${MB.ui.escudo(clube, 20)}<span>${MB.esc(clube.curto)}</span></div>` : ""}
      <div class="txt">${oculto ? "" : titulo()}${corpo}</div>`;
    feed.prepend(div);
    const vestir = () => { if (e.tipo === "gol") { div.classList.add("gol"); if (clube && MB.faixaClube) div.style.setProperty("--faixa-v", MB.faixaClube(clube, 180)); } };
    if (oculto) {
      div.revelar = () => { vestir(); div.querySelector(".txt").insertAdjacentHTML("afterbegin", titulo()); extrasDoLance(e, clube, tit, rot, leve); };
      return div;
    }
    vestir();
    extrasDoLance(e, clube, tit, rot, leve);
    return div;
  }
  // destaque sobre o campo, linha de momentos, artilheiros do placar e campinho
  function extrasDoLance(e, clube, tit, rot, leve) {
    if (!M) return;
    // lance em destaque (o ultimo lance relevante, em cima do campo)
    const d = document.getElementById("destaque");
    if (d && (!leve || MOMENTOS.has(e.tipo)) && !["plantao", "ambiente", "contexto"].includes(e.tipo)) {
      d.className = "destaque t-" + e.tipo;
      d.style.setProperty("--cor-l", clube ? clube.cor1 : "var(--verde)"); d.style.setProperty("--cor-lt", clube ? MB.textoSobre(clube.cor1) : "#fff");
      d.innerHTML = `<span class="tag-l">${TAGS[e.tipo] || "LANCE"}</span><div><div class="d-min">${rot} ${perCurto(e.per)}${clube ? ` · ${MB.esc(clube.curto)}` : ""}</div><div class="d-txt">${tit && !textoDe(e).toLowerCase().startsWith(tit.toLowerCase()) ? `<b>${MB.esc(tit)}${/[.!?]$/.test(tit) ? "" : "."}</b> ` : ""}${MB.esc(textoDe(e))}</div></div>`;
    }
    // linha do tempo de momentos e artilheiros no placar
    const mom = document.getElementById("momentos");
    if (mom && MOMENTOS.has(e.tipo)) {
      const j = e.jog ? M.S.jogadores[e.jog] : null, nome = j ? MB.apelido(j.n) : "";
      const lbl = { gol: nome || "Gol", amarelo: nome, vermelho: nome, sub: "Troca", var: e.varCurto || "VAR", lesao: "Lesão", intervalo: "Intervalo", fim: "Fim", penaltis: "Pênaltis" }[e.tipo];
      const ic = { gol: MB.ic("bola", 18), amarelo: '<span class="cartao-ic" style="background:var(--amarelo)"></span>', vermelho: '<span class="cartao-ic" style="background:var(--vermelho)"></span>', sub: MB.ic("sub", 16), var: MB.ic("tatica", 16), lesao: "✚", intervalo: MB.ic("treino", 16), fim: MB.ic("treino", 16), penaltis: MB.ic("bola", 18) }[e.tipo];
      const c = document.createElement("div");
      c.className = "mom m-" + e.tipo;
      if (e.tipo === "gol" && clube && MB.faixaClube) c.style.setProperty("--faixa-v", MB.faixaClube(clube, 180));
      c.innerHTML = `<b>${["intervalo", "fim"].includes(e.tipo) ? (e.tipo === "fim" ? "90'" : "45'") : rot}</b>${ic}<span>${MB.esc(lbl || "")}</span>${clube && e.tipo !== "gol" ? MB.ui.escudo(clube, 16) : ""}`;
      mom.prepend(c);
    }
    if (e.t != null && (e.tipo === "gol" || e.tipo === "var")) {
      const art = document.getElementById("art" + e.t);
      if (art && e.tipo === "gol") { const j = e.jog ? M.S.jogadores[e.jog] : null; const s = document.createElement("span"); s.innerHTML = `${MB.ic("bola", 12)}${MB.esc(j ? MB.apelido(j.n) : "Gol")} <b>${rot}</b>${e.pen ? " (pên.)" : ""}`; art.appendChild(s); }
      if (art && e.tipo === "var" && art.lastElementChild) art.lastElementChild.remove();
    }
    lanceNoCampo(e);
    if (MB.videos) MB.videos.evento(M, e);
    if (e.tipo === "vermelho" && e.t === M.lado && !M.pulando) avisoExpulsao(e);
  }
  // expulsao no meu time: o jogo para e explica o que da para fazer (antes era dificil descobrir o "Ajustar apos expulsao")
  function avisoExpulsao(e) {
    M.expAvisos = M.expAvisos || {};
    if (M.expAvisos[e.jog]) return;
    M.expAvisos[e.jog] = true;
    setTimeout(() => {
      if (!M || !MB.partida.emAndamento() || M.pulando) return;
      const md = document.getElementById("modal");
      if (md && !md.classList.contains("oculto")) return;
      const j = e.jog != null ? M.S.jogadores[e.jog] : null, nome = j ? MB.apelido(j.n) : "Seu jogador";
      const volta = pausarModal();
      MB.ui.modal(`<div class="aviso-exp"><h2><span class="cartao-ic" style="background:var(--vermelho)"></span> ${MB.esc(nome)} foi expulso</h2>
        <p>O time joga com 10 até o fim: pela regra, ninguém entra no lugar de quem foi expulso.</p>
        <p>O que dá para fazer: <b>recompor as linhas</b> (um jogador do campo vai para a posição que ficou vazia) e, se quiser, <b>trocar alguém</b>, por exemplo, sai um atacante e entra um zagueiro.</p>
        <div class="msg-acoes"><button class="btn grande" id="ex-ajusta">Reorganizar o time</button><button class="btn sec" id="ex-segue">Seguir com 10 assim</button></div></div>`, () => volta());
      document.getElementById("ex-segue").onclick = () => MB.ui.fecharModal();
      document.getElementById("ex-ajusta").onclick = () => {
        MB.ui.fecharModal(true);
        modalTatica(volta);
        setTimeout(() => {
          const b = document.querySelector('#tv-form [data-atalho="exp"]'); if (b) b.click();
          MB.ui.aviso("Linhas recompostas para jogar com 10. Para trocar alguém, toque num reserva e depois em quem sai. No fim, toque em Voltar ao jogo.");
        }, 60);
      };
    }, 1800);
  }

  function barraEst(rot, a, b, pct) {
    const tot = (a + b) || 1, pa = pct ? a : Math.round(100 * a / tot);
    const c0 = M.S.clubes[M.jogo.m].cor1, c1 = M.S.clubes[M.jogo.v].cor1;
    return `<div class="estat"><div class="rot">${rot}</div><b>${a}${pct ? "%" : ""}</b><div class="b"><i style="width:${pa}%;background:${c0}"></i><i style="width:${100 - pa}%;background:${c1 === c0 ? "#999" : c1}"></i></div><b style="text-align:right">${b}${pct ? "%" : ""}</b></div>`;
  }

  function atualizarPainel() {
    if (!M) return;
    const st = M.P.st, el = document.getElementById("estat");
    if (!el) return;
    // estatisticas so ate o lance mostrado
    const pos = Math.round(100 * st.posse[0] / Math.max(1, st.posse[0] + st.posse[1]));
    el.innerHTML = barraEst("Posse de bola", pos, 100 - pos, true) + barraEst("Finalizações", ...contar(["gol", "defesa", "fora", "trave", "bloqueio", "var"]))
      + barraEst("Escanteios", ...contar(["escanteio"])) + barraEst("Faltas", ...contarLado(["falta"])) + barraEst("Cartões", ...contarLado(["amarelo", "vermelho"]));
    // a nota mostrada acompanha o relogio (a simulacao anda alguns minutos a frente)
    const fator = Math.min(1, Math.max(0, M.relogio) / Math.max(1, M.ticks.length - 1));
    M.notaAnt = M.notaAnt || {};
    // quem entrou no jogo ainda nao tem ficha no campinho: redesenha
    if (document.querySelectorAll(".campo2d .jog").length !== M.P.t[0].campo.length + M.P.t[1].campo.length) desenharCampo();
    const clsNota = n => n >= 7.5 ? "n-otimo" : n >= 6.8 ? "n-bom" : n >= 6 ? "n-ok" : n >= 5.4 ? "n-ruim" : "n-pessimo";
    for (const l of [0, 1]) M.P.t[l].campo.forEach((x, i) => {
      const g = document.querySelector(`.campo2d .jog[data-l="${l}"][data-i="${i}"] .nota2d`);
      if (!g) return;
      const n = 6 + (x.nota - 6) * fator;
      g.querySelector("text").textContent = n1(n);
      g.setAttribute("class", "nota2d " + clsNota(n));
    });
    const tabelaNotas = (tm, meu) => { const linhas = tm.campo.slice().sort((a, b) => (a.saiu - b.saiu) || MB.POS_ORDEM.indexOf(a.pos) - MB.POS_ORDEM.indexOf(b.pos)).map(x => {
      const j = M.S.jogadores[x.id];
      const nota = 6 + (x.nota - 6) * fator;
      const ant = M.notaAnt[x.id];
      const seta = ant == null || Math.abs(nota - ant) < 0.05 ? "" : nota > ant ? '<i class="sobe">▲</i>' : '<i class="desce">▼</i>';
      const cls = nota >= 7.5 ? "n-otimo" : nota >= 6.8 ? "n-bom" : nota >= 6 ? "n-ok" : nota >= 5.4 ? "n-ruim" : "n-pessimo";
      const cor = j.cond > 75 ? "var(--verde-claro)" : j.cond > 55 ? "var(--amarelo)" : "var(--vermelho)";
      const alerta = meu && !x.saiu && nota < 6 && M.relogio > 20 ? `<span class="alerta-sub" title="Rendendo abaixo do esperado">!</span>` : "";
      const gols = M.P.ev.slice(0, M.mostrados).filter(e => e.tipo === "gol" && e.jog === x.id).length;
      return `<tr class="${meu && !x.saiu ? "clicavel" : ""}" data-sub="${meu && !x.saiu ? x.id : ""}" style="${x.saiu ? "opacity:.4" : ""}"><td><span class="pos ${x.pos}">${x.pos}</span></td><td class="nome-nota">${MB.esc(MB.apelido(j.n))}${gols ? ` <span title="gols">${"⚽".repeat(Math.min(gols, 3))}</span>` : ""}${x.cartao === 1 ? ' <span class="cartao-ic" style="background:var(--amarelo)"></span>' : ""}${x.expulso ? ' <span class="cartao-ic" style="background:var(--vermelho)"></span>' : ""}${x.entrou ? ' <small class="suave">↑' + x.entrou + "'</small>" : ""} ${alerta}</td><td><span class="barra" style="width:28px" title="físico ${Math.round(j.cond)}%"><i style="width:${j.cond}%;background:${cor}"></i></span></td><td class="num">${seta}<span class="nota-viva ${cls}">${nota.toFixed(1)}</span></td></tr>`;
    });
      return `<div><div class="notas-tit">${MB.esc(tm.nome)} <small class="suave">${MB.esc(tm.form || "")}</small></div><table class="escalacao-vivo">${linhas.join("")}</table></div>`; };
    const tmMeu = M.P.t[M.lado], tmAdv = M.P.t[1 - M.lado];
    const htmlNotas = tabelaNotas(tmMeu, true) + tabelaNotas(tmAdv, false);
    if (!M.ultNota || performance.now() - M.ultNota > 12000) { M.ultNota = performance.now(); for (const tm of M.P.t) for (const x of tm.campo) M.notaAnt[x.id] = 6 + (x.nota - 6) * fator; }
    const ruins = M.P.t[M.lado].campo.filter(x => !x.saiu && 6 + (x.nota - 6) * fator < 6).length;
    const abN = document.querySelector('#ab-lado [data-p="notas"]');
    if (abN) abN.dataset.alerta = M.relogio > 20 && ruins ? ruins : "";
    document.getElementById("escal").innerHTML = htmlNotas + `<div class="peq suave" style="grid-column:1/-1;margin-top:2px">Substituições: ${tmMeu.subs}/5 · clique num jogador seu para tirá-lo</div>`;
    document.querySelectorAll("#escal [data-sub]").forEach(r => { if (r.dataset.sub) r.onclick = () => modalSub(null, +r.dataset.sub); });
    desenharPressao();
  }
  function contar(tipos) { const v = [0, 0]; for (const e of M.P.ev.slice(0, M.mostrados)) if (tipos.includes(e.tipo)) v[e.t]++; return v; }
  function contarLado(tipos) { return contar(tipos); }

  // ---- pausa enquanto um modal de decisao esta aberto ----
  const modalAberto = () => { const m = document.getElementById("modal"); return !!m && !m.classList.contains("oculto"); };
  // botao de pausa sempre igual ao estado real
  function syncPausa() {
    const b = document.getElementById("b-pausa");
    if (!b || !M) return;
    b.innerHTML = MB.ic(M.pausaUsuario ? "play" : "pausa", 16); b.title = M.pausaUsuario ? "Continuar" : "Pausar"; b.classList.toggle("pausado", !!M.pausaUsuario);
  }
  function pausarModal() {
    const antes = M.pausaUsuario;
    M.pausaUsuario = true; M.rodando = false;
    return () => {
      if (!M) return;
      M.pausaUsuario = antes;
      if (M.parado === "intervalo" && M.intPend) { M.intPend = false; mostrarIntervalo(); return; }
      if (!antes && !M.parado && !MB.audio.falando) { M.ultimo = performance.now(); M.rodando = true; }
    };
  }

  // ---- tatica durante o jogo: campinho, banco com fisico/moral/forma, auxiliar e instrucoes ----
  const moralTxt = m => m >= 80 ? "ótima" : m >= 65 ? "boa" : m >= 50 ? "normal" : m >= 35 ? "baixa" : "péssima";
  const moralCls = m => m >= 80 ? "s-otimo" : m >= 65 ? "s-bom" : m >= 50 ? "s-ok" : m >= 35 ? "s-ruim" : "s-pessimo";
  const clsN = n => n >= 7.5 ? "n-otimo" : n >= 6.8 ? "n-bom" : n >= 6 ? "n-ok" : n >= 5.4 ? "n-ruim" : "n-pessimo";
  const formaJ = j => { const u = (j.ult || []).slice(-5); return u.length ? MB.avg(u) : null; };
  const corFis = v => v > 75 ? "var(--verde-claro)" : v > 55 ? "var(--amarelo)" : "var(--vermelho)";
  const n1 = v => v.toFixed(1).replace(".", ",");
  const htmlForma = j => { const u = (j.ult || []).slice(-5);
    return u.length ? `<span class="tv-forma">${u.map(n => `<i class="${clsN(n)}" title="${n1(n)}"></i>`).join("")}</span> <b>${n1(MB.avg(u))}</b>` : '<span class="suave">sem jogos</span>'; };

  // atributos que mais pesam em cada posicao (reaproveitavel pela tela Tatica)
  MB.ATR_CHAVE = MB.ATR_CHAVE || { GOL: ["reflexos", "maos", "umx1", "posic"], ZAG: ["desarme", "marc", "cabec", "forca"],
    LD: ["veloc", "cruz", "desarme", "folego"], LE: ["veloc", "cruz", "desarme", "folego"], VOL: ["desarme", "passe", "marc", "folego"],
    MC: ["passe", "visao", "tecnica", "folego"], MEI: ["passe", "visao", "tecnica", "drible"], PD: ["veloc", "drible", "cruz", "tecnica"],
    PE: ["veloc", "drible", "cruz", "tecnica"], ATA: ["final", "semBola", "cabec", "forca"] };
  const fatorNota = () => Math.min(1, Math.max(0, M.relogio) / Math.max(1, M.ticks.length - 1));
  const notaVis = x => 6 + (x.nota - 6) * fatorNota();
  // o que o jogador fez ate o lance mostrado
  const noJogo = id => {
    const ev = M.P.ev.slice(0, M.mostrados), min = Math.floor(M.relogio);
    const gols = ev.filter(e => e.tipo === "gol" && e.jog === id).length;
    const ass = M.P.gols.filter(g => g.a === id && g.min <= min).length;
    const x = M.P.t.flatMap(t => t.campo).find(y => y.id === id);
    return { gols, ass, chu: x ? (x.chu || 0) : 0 };
  };
  // auxiliar tecnico: quem esta mal e quem do banco resolve (usado no painel tatico e no intervalo)
  function auxiliar(tm, o) {
    const J = id => M.S.jogadores[id], d = [], usados = new Set(o.usados || []);
    const melhorDoBanco = pos => { let b = null, bv = -1; for (const id of o.banco) { if (usados.has(id)) continue; const v = MB.forcaEm(J(id), pos); if (v > bv) { bv = v; b = id; } } return b; };
    for (const x of tm.campo.filter(y => !y.saiu)) {
      if (o.pula && o.pula(x.id)) continue;
      const j = J(x.id), pos = o.posVaga(x.id) || x.pos, motivo = [];
      if (x.lesionado || x.precisaSair) motivo.push("machucado");
      if (j.cond < 62) motivo.push(`cansado (físico ${Math.round(j.cond)}%)`);
      if (M.relogio > 25 && x.nota < 5.8) motivo.push(`mal no jogo (nota ${n1(x.nota)})`);
      if (x.cartao === 1 && ["ZAG", "LD", "LE", "VOL"].includes(pos)) motivo.push("pendurado com amarelo");
      if (MB.encaixe(j, pos) < 0.9) motivo.push(`fora de posição (${j.p} jogando de ${pos})`);
      if (!motivo.length) continue;
      // so sugere reserva se ele render mais (cansado/machucado aceita um pouco menos)
      const urgente = x.lesionado || x.precisaSair || j.cond < 62;
      let alt = melhorDoBanco(pos);
      if (alt != null && MB.forcaEm(J(alt), pos) < MB.forcaEm(j, pos) - (urgente ? 8 : -2)) alt = null;
      if (alt == null && !urgente && !(M.relogio > 25 && x.nota < 5.8)) continue;
      if (alt != null) usados.add(alt);
      d.push({ sai: x.id, alt, txt: `<b>${MB.esc(MB.apelido(j.n))}</b> ${motivo.join(", ")}` });
    }
    const dif = M.P.placar[M.lado] - M.P.placar[1 - M.lado], min = Math.floor(M.relogio);
    if (dif < 0 && min >= 55) d.push({ txt: `Perdendo aos ${min}': vale <b>mais um atacante</b> ou mentalidade ofensiva.` });
    else if (dif < 0 && M.parado === "intervalo") d.push({ txt: "Perdendo no intervalo: dá para voltar <b>mais ofensivo</b> ou trocar já, sem gastar parada." });
    else if (dif > 0 && min >= 75) d.push({ txt: `Vencendo aos ${min}': dá para <b>fechar o time</b> e segurar o resultado.` });
    else if (tm.campo.filter(y => !y.saiu).length < 11) d.push({ txt: "Com um a menos: use <b>Ajustar após expulsão</b> para recompor as linhas." });
    return d.slice(0, 6);
  }

  function modalTatica(retomar, selId) {
    const tm = M.P.t[M.lado], adv = M.P.t[1 - M.lado], clube = M.S.clubes[tm.id], J = id => M.S.jogadores[id];
    const volta = retomar || pausarModal();
    const emCampo = () => tm.campo.filter(x => !x.saiu);
    const xDe = id => tm.campo.find(y => y.id === id && !y.saiu);
    // o jogo esta parado: comandos ainda nao aplicados voltam a ser estado do painel
    const ins = Object.assign({}, tm.ins), subs = [];
    let formSel = tm.form, mapaPend = null, estSel = tm.estilo;
    // batedores e capitao: copia do que vale na carreira; so grava ao voltar ao jogo (o motor le clube.cobr na hora da cobranca)
    const cobr = JSON.parse(JSON.stringify(clube.cobr || {})), ensj = Object.assign({}, clube.ensaiadas), cobr0 = JSON.stringify(cobr), ens0 = JSON.stringify(ensj);
    tm.cmds = tm.cmds.filter(k => {
      if (k.tipo === "ins") { Object.assign(ins, k.ins); return false; }
      if (k.tipo === "form") { formSel = k.form; mapaPend = k.mapa; return false; }
      if (k.tipo === "estilo") { estSel = k.estilo; return false; }
      if (k.tipo === "sub") { if (xDe(k.sai) && tm.reservas.includes(k.entra) && !subs.some(s => s.sai === k.sai || s.entra === k.entra)) subs.push({ sai: k.sai, entra: k.entra }); return false; }
      return true;
    });
    const vagasAtuais = () => { const v = {}; for (const x of emCampo()) v[x.id] = x.slot; return v; };
    let vagas = mapaPend ? MB.vagasFormacao(M.P, tm, formSel, mapaPend) : vagasAtuais();
    let sel = selId != null && xDe(selId) ? { tipo: "campo", id: selId } : null;
    const posDe = f => MB.FORMACOES[f] || (() => { const a = new Array(11).fill(null); for (const x of tm.campo) if (a[x.slot] == null || !x.saiu) a[x.slot] = x.pos; return a; })();
    const coordDe = f => (f === tm.form && tm.coord) ? tm.coord : (MB.COORD[f] || tm.coord);
    const entraDe = id => { const s = subs.find(s => s.sai === id); return s ? s.entra : null; };
    const restam = () => 5 - tm.subs - subs.length;
    const noIntervalo = M.parado === "intervalo";
    const paradasRest = () => 3 - (tm.paradas || 0);
    const banco = () => tm.reservas.filter(id => J(id) && !subs.some(s => s.entra === id))
      .sort((a, b) => MB.POS_ORDEM.indexOf(J(a).p) - MB.POS_ORDEM.indexOf(J(b).p) || MB.ovr(J(b)) - MB.ovr(J(a)));
    const posVaga = id => posDe(formSel)[vagas[id]];

    const fazerSub = (sai, entra) => {
      const s = subs.find(s => s.sai === sai);
      if (s) s.entra = entra;
      else if (restam() <= 0) { MB.ui.aviso(tm.subs >= 5 ? "Você já fez as 5 substituições." : "Só cabem 5 substituições."); return; }
      else if (!noIntervalo && paradasRest() <= 0) { MB.ui.aviso("Você já usou as 3 paradas. Agora só no intervalo (ou não há mais)."); return; }
      else subs.push({ sai, entra });
      sel = { tipo: "campo", id: sai };
    };
    // auxiliar: o que da para melhorar agora
    const dicas = () => auxiliar(tm, { usados: subs.map(s => s.entra), banco: banco(), posVaga, pula: id => entraDe(id) != null });

    const htmlCampo = () => {
      const pos = posDe(formSel), coord = coordDe(formSel), porVaga = {};
      for (const id in vagas) porVaga[vagas[id]] = +id;
      return `<div class="campo tv-campo"><div class="area cima"></div><div class="area baixo"></div>${pos.map((p, i) => {
        const id = porVaga[i], [cx, cy0] = coord[i] || [50, 50], cy = 6 + cy0 * 0.88;
        if (id == null) return `<div class="slot vazio ${sel && sel.tipo === "vaga" && sel.slot === i ? "sel" : ""}" data-vaga="${i}" style="left:${cx}%;bottom:${cy}%" title="Vaga aberta: arraste para cá um jogador do campo (muda de posição) ou um reserva (entra no lugar de alguém)"><div class="ci">+</div><div class="nm">vaga aberta</div><div class="enc">${p}</div></div>`;
        const ent = entraDe(id), jid = ent != null ? ent : id, j = J(jid), x = xDe(id);
        const enc = MB.encaixe(j, p), nota = ent != null ? null : x.nota;
        const ord = ent == null && x.ord && Object.keys(x.ord).length;
        return `<div class="slot ${sel && sel.tipo === "campo" && sel.id === id ? "sel" : ""} ${ent != null ? "entrando" : ""}" data-cid="${id}" style="left:${cx}%;bottom:${cy}%" title="${MB.esc(j.n)} · físico ${Math.round(j.cond)}% · moral ${moralTxt(j.moral)}">
          <div class="ci">${MB.avatar(j, clube, 38)}${nota != null ? `<span class="ci-nota nota-viva ${clsN(nota)}">${n1(nota)}</span>` : ""}${ent == null && x.cartao === 1 ? '<span class="ci-cart"></span>' : ""}${ent == null && (x.lesionado || x.precisaSair) ? '<span class="ci-les">✚</span>' : ""}${ent != null ? '<span class="ci-sub">⇄</span>' : ""}${ord ? '<span class="ci-ord">⚑</span>' : ""}</div>
          <div class="nm">${MB.esc(MB.apelido(j.n))}</div>
          <div class="ind"><span class="fis"><i style="width:${Math.round(j.cond)}%;background:${corFis(j.cond)}"></i></span><span class="mor ${moralCls(j.moral)}"></span></div>
          <div class="enc">${p}${enc < 0.9 ? " ⚠" : ""}</div></div>`;
      }).join("")}</div>
      <p class="peq suave tv-leg"><span class="nota-viva n-bom">6,9</span> nota no jogo · barra = físico · bolinha = moral · ⚠ fora de posição · ⚑ ordem individual · ⇄ vai entrar</p>`;
    };

    const htmlFicha = () => {
      if (sel && sel.tipo === "vaga") {
        const pv = posDe(formSel)[sel.slot], ent = sel.entra != null ? J(sel.entra) : null;
        if (!ent) return `<h3>Vaga aberta: ${pv}</h3><p>Arraste para cá (ou clique e escolha) <b>um jogador do campo</b>, que muda de posição, ou <b>um reserva</b>, que entra no lugar de outro.</p><p class="peq suave">Com a expulsão o time fica com 10: um reserva só entra se alguém sair.</p>`;
        const cands = emCampo().filter(y => entraDe(y.id) == null && (posVaga(y.id) || y.pos) !== "GOL")
          .map(y => { const pv2 = posVaga(y.id) || y.pos, jj = J(y.id); return { y, pv2, peso: (y.nota || 6) + jj.cond / 50 - (["ATA", "PD", "PE", "MEI"].includes(pv2) && !["ATA", "PD", "PE", "MEI"].includes(pv) ? 0.6 : 0) }; })
          .sort((a, b) => a.peso - b.peso).slice(0, 6);
        return `<h3>${MB.esc(ent.n)} na vaga de ${pv}</h3><p class="peq">O time continua com 10: escolha <b>quem sai</b> para ${MB.esc(MB.apelido(ent.n))} entrar. Quem sai deixa a vaga dele aberta.</p>
          <table class="tv-conc"><tr><th>Sai</th><th class="num">Vaga dele</th><th class="num">Nota</th><th class="num">Físico</th><th></th></tr>
          ${cands.map(c => `<tr><td>${MB.esc(MB.apelido(J(c.y.id).n))}</td><td class="num"><span class="pos ${c.pv2}">${c.pv2}</span></td><td class="num">${n1(c.y.nota || 6)}</td><td class="num">${Math.round(J(c.y.id).cond)}%</td><td><button class="btn mini" data-vsai="${c.y.id}">Sai ele</button></td></tr>`).join("")}</table>
          <p class="peq suave">Ordenado pelo auxiliar: primeiro quem está pior no jogo ou mais cansado, e atacantes quando a vaga é de defesa ou meio.</p>
          <button class="btn sec mini" id="tv-limpa">Cancelar</button>`;
      }
      if (!sel) {
        const d = dicas();
        return `<h3>Auxiliar técnico</h3>${d.length ? `<ul class="tv-dicas">${d.map(k => `<li>${k.txt}${k.alt != null && k.sai != null ? ` <button class="btn mini" data-dsai="${k.sai}" data-dent="${k.alt}">Pôr ${MB.esc(MB.apelido(J(k.alt).n))} (${MB.ovr(J(k.alt))})</button>` : ""}</li>`).join("")}</ul>`
          : '<p class="suave">Nada urgente: ninguém muito cansado, machucado ou indo mal.</p>'}
          <p class="peq suave">Clique num jogador para ver a ficha e passar ordem individual. Para trocar, clique nele e depois num reserva, ou arraste um até o outro. Arraste um jogador do campo sobre outro para inverter as posições. Vaga aberta: arraste alguém até ela.</p>`;
      }
      const naoCampo = sel.tipo === "banco", id = naoCampo ? sel.id : (entraDe(sel.id) ?? sel.id), j = J(id);
      const x = naoCampo || entraDe(sel.id) != null ? null : xDe(sel.id), p = naoCampo ? j.p : posVaga(sel.id);
      const temp = j.est && j.est.j ? `${j.est.j} ${j.est.j === 1 ? "jogo" : "jogos"} · ${j.est.g} ${j.est.g === 1 ? "gol" : "gols"} · ${j.est.a || 0} assist. · média ${n1(j.est.notas / j.est.j)}` : "sem jogos na temporada";
      const pAt = p || j.p, chave = (MB.ATR_CHAVE[pAt] || []).map(k => ({ k, v: MB.attr(j, k), nome: MB.AT_NOMES[MB.AT[k]] }));
      const nj = x ? noJogo(id) : null;
      const valor = (jj, pos) => MB.forcaEm(jj, pos) * (0.75 + 0.25 * jj.cond / 100);   // nivel na posicao, descontado o cansaco
      // titular: concorrentes do banco para a vaga dele; reserva: em que vaga do campo ele entraria
      let comp = "", porque = "";
      if (x && restam() > 0) {
        const cands = banco().map(b => J(b)).sort((a, b) => MB.forcaEm(b, p) - MB.forcaEm(a, p)).slice(0, 3);
        const fmJ = formaJ(j), cel = (v, ref, txt) => `<td class="num ${v > ref + 0.05 ? "melhor" : v < ref - 0.05 ? "pior" : ""}">${txt}</td>`;
        if (cands.length) comp = `<h4 class="tv-sub">Concorrentes no banco para ${p}</h4><table class="tv-conc"><tr><th></th><th class="num">Na posição</th><th class="num">Físico</th><th class="num">Forma</th><th></th></tr>
          <tr class="atual"><td>${MB.esc(MB.apelido(j.n))} <small class="suave">em campo</small></td><td class="num">${Math.round(MB.forcaEm(j, p))}</td><td class="num">${Math.round(j.cond)}%</td><td class="num">${fmJ != null ? n1(fmJ) : "—"}</td><td></td></tr>
          ${cands.map(c => { const fm = formaJ(c); return `<tr><td>${MB.esc(MB.apelido(c.n))} <span class="pos ${c.p}">${c.p}</span></td>${cel(MB.forcaEm(c, p), MB.forcaEm(j, p), Math.round(MB.forcaEm(c, p)))}${cel(c.cond, j.cond, Math.round(c.cond) + "%")}${fm != null && fmJ != null ? cel(fm, fmJ, n1(fm)) : `<td class="num">${fm != null ? n1(fm) : "—"}</td>`}<td><button class="btn mini" data-dsai="${sel.id}" data-dent="${c.id}">Trocar</button></td></tr>`; }).join("")}</table>`;
        const melhor = cands[0], vJ = valor(j, p), vM = melhor ? valor(melhor, p) : 0;
        porque = x.lesionado || x.precisaSair ? "Machucado: precisa sair."
          : melhor && vM > vJ + 3 ? `${MB.esc(MB.apelido(melhor.n))} renderia mais na vaga agora (${j.cond < 70 ? "ele está cansado" : "nível maior na posição"}).`
          : !melhor || MB.forcaEm(melhor, p) < MB.forcaEm(j, p) - 6 ? "Sem reserva à altura no banco para essa posição: segure-o."
          : x.nota < 5.8 && M.relogio > 25 ? "Jogando mal, mas o banco não tem alguém claramente melhor."
          : "Vale continuar: é a melhor opção da posição entre os relacionados.";
      } else if (naoCampo && restam() > 0) {
        const vagasOk = emCampo().filter(y => entraDe(y.id) == null).map(y => { const pv = posVaga(y.id) || y.pos, s0 = J(y.id); return { y, pv, ganho: valor(j, pv) - valor(s0, pv) }; })
          .filter(v => (v.pv === "GOL") === (j.p === "GOL")).sort((a, b) => b.ganho - a.ganho).slice(0, 3);
        comp = `<h4 class="tv-sub">Onde ele entraria</h4><table class="tv-conc"><tr><th>Sai</th><th class="num">Vaga</th><th class="num">Ele na vaga</th><th class="num">Ganho</th><th></th></tr>
          ${vagasOk.map(v => `<tr><td>${MB.esc(MB.apelido(J(v.y.id).n))} <small class="suave">${Math.round(J(v.y.id).cond)}%</small></td><td class="num"><span class="pos ${v.pv}">${v.pv}</span></td><td class="num">${Math.round(MB.forcaEm(j, v.pv))}</td><td class="num ${v.ganho > 0.5 ? "melhor" : v.ganho < -0.5 ? "pior" : ""}">${v.ganho > 0 ? "+" : ""}${Math.round(v.ganho)}</td><td><button class="btn mini" data-dsai="${v.y.id}" data-dent="${id}">Pôr aqui</button></td></tr>`).join("")}</table>`;
      }
      return `<div class="tv-cab">${MB.avatar(j, clube, 52)}<div><h3>${MB.esc(j.n)} <span class="pos ${j.p}">${j.p}</span></h3>
          <div class="peq suave">${j.i} anos · força ${MB.ovr(j)}${p && p !== j.p ? ` · jogando de ${p}: <b>${Math.round(MB.forcaEm(j, p))}</b>` : ""}</div></div></div>
        <div class="tv-dados">
          ${x ? `<div><span>Nota no jogo</span><b class="nota-viva ${clsN(x.nota)}">${n1(x.nota)}</b></div>` : `<div><span>Situação</span><b>${naoCampo ? "no banco" : "vai entrar"}</b></div>`}
          <div><span>Físico</span><b style="color:${corFis(j.cond)}">${Math.round(j.cond)}%</b></div>
          <div><span>Moral</span><b class="sat ${moralCls(j.moral)}">${moralTxt(j.moral)}</b></div>
          <div class="larga"><span>Forma (últimos jogos)</span>${htmlForma(j)}</div>
          ${nj ? `<div class="larga"><span>No jogo</span><b class="peq">${nj.gols ? `${nj.gols} ${nj.gols === 1 ? "gol" : "gols"} · ` : ""}${nj.ass ? `${nj.ass} ${nj.ass === 1 ? "assistência" : "assistências"} · ` : ""}${nj.chu} ${nj.chu === 1 ? "finalização" : "finalizações"}${x.entrou ? ` · entrou aos ${x.entrou}'` : ""}</b></div>` : ""}
          <div class="larga"><span>Temporada</span><b class="peq">${temp}</b></div>
          <div class="larga tv-chave"><span>Chave em ${pAt}</span>${chave.map(c => `<i>${c.nome} <b class="${c.v >= 15 ? "bom" : c.v <= 9 ? "fraco" : ""}">${c.v}</b></i>`).join("")}</div>
          ${x && x.cartao === 1 ? '<div class="larga"><span>Cartão</span><b style="color:var(--amarelo)">amarelado: cuidado com o segundo</b></div>' : ""}
          ${x && (x.lesionado || x.precisaSair) ? '<div class="larga"><span>Lesão</span><b style="color:var(--vermelho)">sentiu e precisa sair</b></div>' : ""}
        </div>
        ${porque ? `<p class="tv-porque">🧢 <b>Auxiliar:</b> ${porque}</p>` : ""}${comp}
        <div class="tv-acoes"><button class="btn sec mini" id="tv-ordem">${x ? "Ordem individual" : "Ordem individual (vale quando ele entrar)"}</button>${!naoCampo && entraDe(sel.id) != null ? `<button class="btn sec mini" id="tv-desfaz">Desfazer troca</button>` : ""}<button class="btn sec mini" id="tv-limpa">Fechar ficha</button></div>
        <p class="peq suave">${naoCampo ? "Agora clique no titular que vai sair." : "Clique num reserva para colocá-lo no lugar dele, ou em outro titular para trocarem de posição."}</p>`;
    };

    const htmlBanco = () => {
      const pRef = sel && sel.tipo === "campo" ? posVaga(sel.id) : null;
      return `<h3>Banco <small class="suave">${banco().length} no banco · ${restam() > 0 ? `${restam()} ${restam() === 1 ? "troca restante" : "trocas restantes"}` : "sem trocas"} · ${noIntervalo ? "intervalo: não gasta parada" : `${Math.max(0, paradasRest())} ${paradasRest() === 1 ? "parada" : "paradas"}`}${pRef ? ` · força como ${pRef}` : ""}</small></h3>
        <table class="tv-banco"><tr><th>Pos</th><th>Jogador</th><th class="num" title="${MB.NIVEL_DICA}">Nível</th><th>Físico</th><th>Moral</th><th>Forma</th></tr>${banco().map(id => { const j = J(id), f = pRef ? Math.round(MB.forcaEm(j, pRef)) : MB.ovr(j), fm = formaJ(j);
          return `<tr class="clicavel ${sel && sel.tipo === "banco" && sel.id === id ? "meu" : ""}" data-bid="${id}"><td><span class="pos ${j.p}">${j.p}</span></td><td>${MB.esc(MB.apelido(j.n))} <small class="suave">${j.i}a</small></td><td class="num">${MB.ui.ovr(f)}</td>
            <td><span class="barra"><i style="width:${Math.round(j.cond)}%;background:${corFis(j.cond)}"></i></span></td><td><span class="sat ${moralCls(j.moral)}">${moralTxt(j.moral)}</span></td><td>${fm != null ? `<span class="nota-viva ${clsN(fm)}">${n1(fm)}</span>` : '<span class="suave">—</span>'}</td></tr>`; }).join("") || '<tr><td colspan="6" class="suave">Ninguém no banco.</td></tr>'}</table>
        ${subs.length ? `<div class="tv-pend"><b>Trocas pedidas:</b> ${subs.map(s => `<span>sai ${MB.esc(MB.apelido(J(s.sai).n))} → entra ${MB.esc(MB.apelido(J(s.entra).n))} <button class="lnk" data-desf="${s.sai}" title="Desfazer">✕</button></span>`).join("")}</div>` : ""}`;
    };

    // quem pode bater: quem esta em campo, ja contando as trocas pedidas neste painel
    const noCampo = () => emCampo().map(x => entraDe(x.id) ?? x.id);
    const htmlCobr = () => {
      const ids = noCampo(), sug = MB.sugestaoCobradores(M.S, ids);
      const opts = (tipo, ord) => {
        const at = (cobr[tipo] || [])[ord], fora = at != null && !ids.includes(at) && J(at);
        const attr = { pen: "penalti", falta: "falta", esc: "cruz" }[tipo];
        const lst = ids.map(J).filter(j => tipo === "cap" || j.p !== "GOL" || j.id === at).sort((a, b) => attr ? MB.attr(b, attr) - MB.attr(a, attr) : sug.cap.indexOf(b.id) - sug.cap.indexOf(a.id));
        return `<select data-tvcobr="${tipo}" data-ord="${ord}"><option value="">Auxiliar escolhe</option>${fora ? `<option value="${at}" selected>${MB.esc(MB.apelido(fora.n))} (fora do campo)</option>` : ""}${lst.map(j => `<option value="${j.id}" ${at === j.id ? "selected" : ""}>${MB.esc(MB.apelido(j.n))} · ${j.p}${attr ? ` · ${MB.attr(j, attr)}` : ""}${(sug[tipo] || [])[0] === j.id ? " ★" : ""}</option>`).join("")}</select>`;
      };
      const linha = (tipo, nome) => `<div class="cobr-lin"><span>${nome}</span>${opts(tipo, 0)}${opts(tipo, 1)}</div>`;
      return `<h3>Batedores e capitão</h3><div class="cobr-cab"><span></span><small>1ª opção</small><small>2ª opção</small></div>
        ${linha("pen", "Pênaltis")}${linha("falta", "Faltas")}${linha("esc", "Escanteios")}${linha("cap", "Capitão")}
        ${Object.entries(MB.ENSAIADAS || {}).map(([k, d]) => { const at = ensj[k] || Object.keys(d.op)[0]; return `<div class="instr-lin"><span>${d.nome}</span><div class="seg">${Object.entries(d.op).map(([v, n]) => `<button data-tvens="${k}" data-v="${v}" class="${at === v ? "ativo" : ""}">${n}</button>`).join("")}</div></div>`; }).join("")}
        <div class="linha-ctrl" style="margin:10px 0 0"><button class="btn sec mini" id="tv-cobr-sug">Sugestão do auxiliar</button><small class="suave">O número é a qualidade do jogador naquela cobrança; ★ = indicado pelo auxiliar. Se a 1ª opção sair, bate a 2ª. A escolha vale também para os próximos jogos.</small></div>`;
    };
    const ligarCobr = () => {
      const refaz = () => { document.getElementById("tv-cobr").innerHTML = htmlCobr(); ligarCobr(); };
      document.querySelectorAll("[data-tvcobr]").forEach(x => x.onchange = () => {
        const t = x.dataset.tvcobr, o = +x.dataset.ord, l = [0, 1].map(k => (cobr[t] || [])[k] ?? null), v = x.value ? +x.value : null;
        if (v != null && l[1 - o] === v) l[1 - o] = l[o];   // ja era a outra opcao: as duas trocam de lugar
        l[o] = v;
        if (l[0] == null && l[1] == null) delete cobr[t]; else cobr[t] = l;
        refaz();
      });
      document.querySelectorAll("[data-tvens]").forEach(b => b.onclick = () => { ensj[b.dataset.tvens] = b.dataset.v; refaz(); });
      document.getElementById("tv-cobr-sug").onclick = () => { Object.assign(cobr, MB.sugestaoCobradores(M.S, noCampo())); refaz(); };
    };

    const forms = (MB.FORMACOES[tm.form] ? [] : [tm.form]).concat(Object.keys(MB.FORMACOES));
    const htmlForm = () => `<div class="tv-linform"><div class="seg tv-forms">${forms.map(f => `<button data-form="${MB.esc(f)}" class="${formSel === f ? "ativo" : ""}">${MB.esc(f)}</button>`).join("")}</div>
      <div class="atalhos-form"><button class="btn sec mini" data-atalho="abrir">Mais um atacante</button><button class="btn sec mini" data-atalho="fechar">Fechar o time</button>${emCampo().length < 11 ? '<button class="btn sec mini" data-atalho="exp">Ajustar após expulsão</button>' : ""}</div></div>`;

    const placarTxt = `${M.P.placar[M.lado]} x ${M.P.placar[1 - M.lado]}`;
    MB.ui.modal(`<div class="tv"><div class="tv-topo"><h2>Tática · ${MB.esc(tm.nome)} ${placarTxt} ${MB.esc(adv.nome)} <small class="suave">${Math.floor(M.relogio)}'</small></h2>
        <p class="suave peq">O jogo fica pausado. As mudanças valem a partir do próximo lance; as trocas entram na próxima parada.</p></div>
      <div class="tv-grade">
        <div><div id="tv-form">${htmlForm()}</div><div id="tv-campo">${htmlCampo()}</div></div>
        <div class="tv-dir"><div class="card tv-ficha" id="tv-ficha">${htmlFicha()}</div><div class="card" id="tv-banco">${htmlBanco()}</div></div>
      </div>
      <div class="card bola-parada" id="tv-cobr">${htmlCobr()}</div>
      <div class="card"><h3>Instruções para o time</h3><div class="instr tv-instr">
        <div class="instr-lin"><span>Mentalidade</span><div class="seg">${["def", "eq", "of"].map(v => `<button data-est="${v}" class="${estSel === v ? "ativo" : ""}">${MB.ESTILOS[v]}</button>`).join("")}</div></div>
        ${Object.entries(MB.INSTRUCOES).map(([k, d], i, arr) => `${MB.grupoInstr ? MB.grupoInstr(arr, i) : ""}<div class="instr-lin"><span>${d.nome}</span><div class="seg">${Object.entries(d.op).map(([v, n]) => `<button data-mins="${k}" data-v="${v}" class="${ins[k] === v ? "ativo" : ""}">${n}</button>`).join("")}</div></div>`).join("")}</div></div>
      <div style="display:flex;gap:10px;margin-top:12px"><button class="btn grande" id="mt-ok">Voltar ao jogo</button></div></div>`, () => { gravar(false); volta(); });

    // grava o estado do painel como comandos (formacao antes das trocas: quem entra herda a vaga de quem sai)
    function gravar(silencioso) {
      const av = [];
      const mud = {};
      for (const k in ins) if (ins[k] !== tm.ins[k]) mud[k] = ins[k];
      if (Object.keys(mud).length) { tm.cmds.push({ tipo: "ins", ins: mud }); av.push("instruções passadas"); }
      if (estSel !== tm.estilo) {
        tm.cmds.push({ tipo: "estilo", estilo: estSel }); av.push(`time ${MB.ESTILOS[estSel].toLowerCase()}`);
        document.querySelectorAll("#g-est button").forEach(b => b.classList.toggle("ativo", b.dataset.e === estSel));
      }
      const atuais = vagasAtuais();
      if (formSel !== tm.form || Object.keys(vagas).some(id => vagas[id] !== atuais[id])) {
        tm.cmds.push({ tipo: "form", form: formSel, mapa: Object.assign({}, vagas) });
        av.push(formSel !== tm.form ? `formação ${formSel}` : "posições trocadas");
      }
      if (JSON.stringify(cobr) !== cobr0 || JSON.stringify(ensj) !== ens0) { clube.cobr = cobr; clube.ensaiadas = ensj; av.push("batedores definidos"); }
      for (const s of subs) tm.cmds.push({ tipo: "sub", sai: s.sai, entra: s.entra, intervalo: noIntervalo });
      if (subs.length) av.push(subs.length === 1 ? "1 substituição pedida" : `${subs.length} substituições pedidas`);
      if (!silencioso && av.length) MB.ui.aviso(av.join(" · ").replace(/^./, c => c.toUpperCase()) + ".");
    }
    const redesenhar = () => {
      document.getElementById("tv-form").innerHTML = htmlForm();
      document.getElementById("tv-campo").innerHTML = htmlCampo();
      document.getElementById("tv-ficha").innerHTML = htmlFicha();
      document.getElementById("tv-banco").innerHTML = htmlBanco();
      document.getElementById("tv-cobr").innerHTML = htmlCobr();
      ligar();
    };
    // vaga aberta (expulsao): jogador do campo muda de posicao; reserva entra no lugar de alguem, que deixa a vaga dele
    function soltarNaVaga(slot, origem) {
      if (origem && origem.tipo === "campo") { vagas[origem.id] = slot; sel = null; MB.ui.aviso(`${MB.apelido(J(entraDe(origem.id) ?? origem.id).n)} vai para a vaga aberta (${posDe(formSel)[slot]}).`); }
      else if (origem && origem.tipo === "banco") sel = { tipo: "vaga", slot, entra: origem.id };
      else sel = sel && sel.tipo === "vaga" && sel.slot === slot ? null : { tipo: "vaga", slot };
      redesenhar();
    }
    function entrarNaVaga(sai) {
      const v = sel, n0 = subs.length;
      fazerSub(sai, v.entra);
      if (subs.length > n0 || subs.some(s => s.sai === sai && s.entra === v.entra)) { vagas[sai] = v.slot; MB.ui.aviso(`${MB.apelido(J(v.entra).n)} entra na vaga de ${posDe(formSel)[v.slot]} no lugar de ${MB.apelido(J(sai).n)}.`); }
      sel = null;
    }
    // arrastar e soltar: reserva ou jogador do campo ate a vaga aberta, um titular ou um reserva
    function ligarArrasto() {
      const fontes = [...document.querySelectorAll("#tv-campo [data-cid], #tv-banco [data-bid]")];
      fontes.forEach(el => el.addEventListener("pointerdown", ev => {
        if (ev.button !== 0) return;
        const origem = el.dataset.cid ? { tipo: "campo", id: +el.dataset.cid } : { tipo: "banco", id: +el.dataset.bid };
        const x0 = ev.clientX, y0 = ev.clientY; let fant = null;
        const mover = e => {
          if (!fant && Math.hypot(e.clientX - x0, e.clientY - y0) < 6) return;
          if (!fant) { fant = document.createElement("div"); fant.className = "fantasma-arr"; { const jg = J(origem.tipo === "campo" ? (entraDe(origem.id) ?? origem.id) : origem.id); fant.innerHTML = `<div class="ci">${MB.avatar(jg, clube, 44)}</div><div class="nm">${MB.esc(MB.apelido(jg.n))}</div>`; } document.body.appendChild(fant); document.body.classList.add("arrastando"); }
          fant.style.left = e.clientX + "px"; fant.style.top = e.clientY + "px";
          fant.style.display = "none"; const alvo = document.elementFromPoint(e.clientX, e.clientY); fant.style.display = "";
          document.querySelectorAll("#tv-campo .slot").forEach(s => s.classList.toggle("alvo-arr", !!alvo && alvo.closest(".slot") === s));
        };
        const soltar = e => {
          document.removeEventListener("pointermove", mover); document.removeEventListener("pointerup", soltar); document.removeEventListener("pointercancel", cancelar);
          if (!fant) return;   // foi clique: o onclick cuida
          fant.style.display = "none"; const alvo = document.elementFromPoint(e.clientX, e.clientY); fant.remove();
          document.body.classList.remove("arrastando");
          const bloq = ev2 => { ev2.stopPropagation(); ev2.preventDefault(); };
          document.addEventListener("click", bloq, { capture: true, once: true }); setTimeout(() => document.removeEventListener("click", bloq, { capture: true }), 50);
          const vg = alvo && alvo.closest("[data-vaga]"), cp = alvo && alvo.closest("#tv-campo [data-cid]"), bc = alvo && alvo.closest("#tv-banco [data-bid]");
          if (vg) return soltarNaVaga(+vg.dataset.vaga, origem);
          if (cp && origem.tipo === "banco") { fazerSub(+cp.dataset.cid, origem.id); sel = null; return redesenhar(); }
          if (cp && origem.tipo === "campo" && +cp.dataset.cid !== origem.id) { const a = +cp.dataset.cid, t = vagas[a]; vagas[a] = vagas[origem.id]; vagas[origem.id] = t; sel = null; return redesenhar(); }
          if (bc && origem.tipo === "campo") { fazerSub(origem.id, +bc.dataset.bid); sel = null; return redesenhar(); }
          redesenhar();
        };
        // rolagem do dedo cancela o arraste: tira o fantasma (o nome ficava preso na tela)
        const cancelar = () => { document.removeEventListener("pointermove", mover); document.removeEventListener("pointerup", soltar); document.removeEventListener("pointercancel", cancelar); if (fant) fant.remove(); document.body.classList.remove("arrastando"); document.querySelectorAll("#tv-campo .alvo-arr").forEach(s => s.classList.remove("alvo-arr")); };
        document.addEventListener("pointermove", mover); document.addEventListener("pointerup", soltar); document.addEventListener("pointercancel", cancelar);
      }));
    }
    function ligar() {
      ligarCobr();
      document.querySelectorAll("#tv-form [data-form]").forEach(b => b.onclick = () => { formSel = b.dataset.form; vagas = MB.vagasFormacao(M.P, tm, formSel, formSel === tm.form ? vagasAtuais() : null); sel = null; redesenhar(); });
      document.querySelectorAll("#tv-form [data-atalho]").forEach(b => b.onclick = () => {
        const a = b.dataset.atalho, ataques = f => posDe(f).filter(p => p === "ATA").length;
        if (a === "abrir") { formSel = ataques(formSel) < 2 ? "4-4-2" : "3-5-2"; estSel = "of"; }
        else if (a === "fechar") { formSel = "5-3-2"; estSel = "def"; }
        else formSel = "4-4-2";
        document.querySelectorAll("[data-est]").forEach(x => x.classList.toggle("ativo", x.dataset.est === estSel));
        vagas = MB.vagasFormacao(M.P, tm, formSel); sel = null; redesenhar();
      });
      document.querySelectorAll("#tv-campo [data-vaga]").forEach(el => el.onclick = () => soltarNaVaga(+el.dataset.vaga, sel));
      document.querySelectorAll("[data-vsai]").forEach(b => b.onclick = () => { entrarNaVaga(+b.dataset.vsai); redesenhar(); });
      ligarArrasto();
      document.querySelectorAll("#tv-campo [data-cid]").forEach(el => el.onclick = () => {
        const id = +el.dataset.cid;
        if (sel && sel.tipo === "vaga" && sel.entra == null) { vagas[id] = sel.slot; sel = null; MB.ui.aviso(`${MB.apelido(J(id).n)} vai para a vaga aberta.`); }
        else if (sel && sel.tipo === "banco") fazerSub(id, sel.id);
        else sel = sel && sel.tipo === "campo" && sel.id === id ? null : { tipo: "campo", id };   // outro jogador: abre a ficha dele (inverter posicoes e arrastando um sobre o outro)
        redesenhar();
      });
      document.querySelectorAll("#tv-banco [data-bid]").forEach(el => el.onclick = () => {
        const id = +el.dataset.bid;
        if (sel && sel.tipo === "vaga") sel = { tipo: "vaga", slot: sel.slot, entra: id };
        else if (sel && sel.tipo === "campo") fazerSub(sel.id, id);
        else sel = sel && sel.tipo === "banco" && sel.id === id ? null : { tipo: "banco", id };
        redesenhar();
      });
      document.querySelectorAll("[data-desf]").forEach(b => b.onclick = ev => { ev.stopPropagation(); const k = subs.findIndex(s => s.sai === +b.dataset.desf); if (k >= 0) subs.splice(k, 1); redesenhar(); });
      document.querySelectorAll("[data-dsai]").forEach(b => b.onclick = () => { fazerSub(+b.dataset.dsai, +b.dataset.dent); redesenhar(); });
      const by = id => document.getElementById(id);
      if (by("tv-limpa")) by("tv-limpa").onclick = () => { sel = null; redesenhar(); };
      if (by("tv-desfaz")) by("tv-desfaz").onclick = () => { const k = subs.findIndex(s => s.sai === sel.id); if (k >= 0) subs.splice(k, 1); redesenhar(); };
      if (by("tv-ordem")) by("tv-ordem").onclick = () => {
        const banco = sel.tipo === "banco", id = banco ? sel.id : (entraDe(sel.id) ?? sel.id), pos = banco ? J(id).p : posVaga(sel.id);
        gravar(true); MB.ui.fecharModal(true); modalOrdem(id, volta, pos);
      };
    }
    ligar();
    document.querySelectorAll("[data-est]").forEach(b => b.onclick = () => {
      estSel = b.dataset.est;
      document.querySelectorAll("[data-est]").forEach(x => x.classList.toggle("ativo", x === b));
    });
    document.querySelectorAll("[data-mins]").forEach(b => b.onclick = () => {
      ins[b.dataset.mins] = b.dataset.v;
      document.querySelectorAll(`[data-mins="${b.dataset.mins}"]`).forEach(x => x.classList.toggle("ativo", x === b));
    });
    document.getElementById("mt-ok").onclick = () => MB.ui.fecharModal();
  }
  function modalOrdem(id, volta, posFora) {
    const tm = M.P.t[M.lado], adv = M.P.t[1 - M.lado];
    const x = tm.campo.find(y => y.id === id && !y.saiu), j = M.S.jogadores[id];
    const clube = M.S.clubes[tm.id];
    const pend = tm.cmds.filter(c => c.tipo === "ordem" && c.id === id).pop();
    // quem ainda vai entrar (ou esta no banco): a ordem fica guardada e vale quando ele entrar
    const ord = Object.assign({}, pend ? pend.ord : x ? x.ord : (clube.ordens || {})[id]);
    const posO = x ? x.pos : (posFora || j.p);
    const emAdv = adv.campo.filter(y => !y.saiu && y.pos !== "GOL");
    const alvos = emAdv.map(y => M.S.jogadores[y.id]);
    const posDe = {}, ordDe = {};
    for (const y of emAdv) { posDe[y.id] = y.pos; ordDe[y.id] = y.ord; }
    MB.ui.modal(MB.telas.htmlOrdens(j, posO, ord, alvos, posDe, ordDe) + (x ? "" : `<p class="peq suave">${MB.esc(MB.apelido(j.n))} ainda não está em campo: a ordem vale a partir do momento em que ele entrar.</p>`) + `<div style="display:flex;gap:10px;margin-top:14px"><button class="btn" id="mo-ok">Passar a ordem</button><button class="btn sec" id="mo-volta">Voltar</button></div>`,
      () => modalTatica(volta));   // volta ao painel sem ninguem marcado: o proximo clique abre a ficha de quem foi clicado
    MB.telas.ligarOrdens(j, alvos, ord);
    document.getElementById("mo-ok").onclick = () => {
      if (x) tm.cmds.push({ tipo: "ordem", id, ord: Object.assign({}, ord) });
      const c = clube; c.ordens = c.ordens || {};
      if (Object.keys(ord).length) c.ordens[id] = Object.assign({}, ord); else delete c.ordens[id];
      MB.ui.aviso(`${MB.apelido(j.n)} recebeu a instrução.`);
      MB.ui.fecharModal();
    };
    document.getElementById("mo-volta").onclick = () => MB.ui.fecharModal();
  }

  // ---- substituicao: abre o mesmo painel, com o jogador ja marcado ----
  function modalSub(depois, saiId) { modalTatica(depois, saiId); }

  // estatisticas do jogo ate o lance mostrado (ou finais, no pos-jogo)
  function htmlEstat(final) {
    const st = M.P.st, pos = Math.round(100 * st.posse[0] / Math.max(1, st.posse[0] + st.posse[1]));
    const v = (k, tipos) => final ? st[k] : contar(tipos);
    const chu = v("chutes", ["gol", "defesa", "fora", "trave", "bloqueio", "var"]), alvo = v("alvo", ["gol", "defesa"]);
    const cart = final ? [st.am[0] + st.vm[0], st.am[1] + st.vm[1]] : contar(["amarelo", "vermelho"]);
    return barraEst("Posse de bola", pos, 100 - pos, true) + barraEst("Finalizações", ...chu) + barraEst("No alvo", ...alvo)
      + barraEst("Escanteios", ...v("esc", ["escanteio"])) + (final ? barraEst("Faltas", ...st.faltas) : "") + barraEst("Cartões", ...cart);
  }
  function mostrarIntervalo() {
    const g = M.jogo, tm = M.P.t[M.lado], J = id => M.S.jogadores[id];
    const vivos = tm.campo.filter(x => !x.saiu);
    const piores = vivos.slice().sort((a, b) => notaVis(a) - notaVis(b)).slice(0, 3);
    const amarelos = vivos.filter(x => x.cartao === 1);
    const d = auxiliar(tm, { banco: tm.reservas, posVaga: id => (tm.campo.find(y => y.id === id) || {}).pos });
    const nome = x => MB.esc(MB.apelido(J(x.id).n));
    MB.ui.modal(`<div class="int"><h2>Intervalo · ${MB.esc(M.S.clubes[g.m].curto)} ${M.P.placar[0]} x ${M.P.placar[1]} ${MB.esc(M.S.clubes[g.v].curto)}</h2>
      <div class="int-grade">
        <div class="card"><h3>Primeiro tempo</h3>${htmlEstat(false)}</div>
        <div class="card"><h3>Seu time</h3>
          <div class="int-lista"><b>Piores notas</b>${piores.map(x => `<div><span class="pos ${x.pos}">${x.pos}</span> ${nome(x)} <span class="nota-viva ${clsN(notaVis(x))}">${n1(notaVis(x))}</span> <small class="suave">${Math.round(J(x.id).cond)}%</small></div>`).join("")}</div>
          <div class="int-lista"><b>Com amarelo</b>${amarelos.length ? amarelos.map(x => `<div><span class="cartao-ic" style="background:var(--amarelo)"></span> ${nome(x)} <small class="suave">${x.pos}</small></div>`).join("") : '<div class="suave">ninguém pendurado no jogo</div>'}</div>
          <h3 style="margin-top:10px">Auxiliar técnico</h3>${d.length ? `<ul class="tv-dicas">${d.map(k => `<li>${k.txt}${k.alt != null && k.sai != null ? ` <button class="btn mini" data-isai="${k.sai}">Ver troca: ${MB.esc(MB.apelido(J(k.alt).n))}</button>` : ""}</li>`).join("")}</ul>` : '<p class="suave peq">Nada urgente: ninguém muito cansado, machucado ou indo mal.</p>'}
          <p class="peq suave">Trocas no intervalo não gastam uma das 3 paradas.</p>
        </div>
      </div>
      <p class="suave">Converse com o time: ajuste a postura, faça substituições e volte para o segundo tempo.</p>
      <div style="display:flex;gap:10px;flex-wrap:wrap;margin:14px 0">
        <button class="btn sec" data-p="calma">Pedir calma e paciência</button>
        <button class="btn sec" data-p="cobrar">Cobrar mais raça</button>
        <button class="btn sec" data-p="elogiar">Elogiar o time</button>
        <button class="btn sec" id="i-sub">⇄ Tática e substituições</button>
      </div>
      <div class="int-rodape"><button class="btn grande" id="i-volta">Começar o 2º tempo</button><button class="btn sec" id="i-sair">Sair do jogo</button></div></div>`, () => voltarDoIntervalo());
    if (MB.videos) MB.videos.intervalo();
    if (M.falouIntervalo) document.querySelectorAll("[data-p]").forEach(x => x.disabled = true);
    document.querySelectorAll("[data-p]").forEach(b => b.onclick = () => {
      M.falouIntervalo = true;
      const dif = M.P.placar[M.lado] - M.P.placar[1 - M.lado];
      const efeito = { calma: dif >= 0 ? 4 : -1, cobrar: dif < 0 ? 6 : -3, elogiar: dif > 0 ? 6 : -2 }[b.dataset.p];
      for (const x of M.P.t[M.lado].campo) { const j = M.S.jogadores[x.id]; j.moral = MB.clamp(j.moral + efeito, 10, 100); }
      MB.ui.aviso(efeito > 0 ? "O time voltou motivado." : "O vestiário não reagiu bem.");
      document.querySelectorAll("[data-p]").forEach(x => x.disabled = true);
    });
    document.getElementById("i-sub").onclick = () => { MB.ui.fecharModal(true); modalSub(() => mostrarIntervalo()); };
    document.querySelectorAll("[data-isai]").forEach(b => b.onclick = () => { MB.ui.fecharModal(true); modalSub(() => mostrarIntervalo(), +b.dataset.isai); });
    document.getElementById("i-volta").onclick = () => MB.ui.fecharModal();
    document.getElementById("i-sair").onclick = () => { MB.ui.fecharModal(true); sairDoJogo(() => mostrarIntervalo()); };
  }

  // ---- rodada7: sair do jogo. A partida nao fica pela metade: o resto e simulado com a escalacao e as ordens atuais ----
  function sairDoJogo(retomar) {
    if (!M || M.encerrando) return;
    const volta = retomar || pausarModal();
    const g = M.jogo, A = M.S.clubes[g.m], B = M.S.clubes[g.v];
    MB.ui.modal(`<div class="sair-jogo"><h2>Sair do jogo</h2>
      <p class="suave">${MB.esc(A.curto)} ${M.P.placar[0]} x ${M.P.placar[1]} ${MB.esc(B.curto)} · ${rotulo()}. O jogo não fica pela metade: o tempo que falta é simulado com a escalação, a postura e as ordens que estão valendo agora.</p>
      <div class="sair-ops">
        <button class="btn grande" id="sj-ver">Simular o resto e ver o resultado<small>notas, estatísticas e coletiva, como no fim normal</small></button>
        <button class="btn grande sec" id="sj-sair">Sair para o Início<small>sem pós-jogo; a súmula fica em Jogos</small></button>
        <button class="btn sec" id="sj-nao">Continuar assistindo</button>
      </div></div>`, volta);
    document.getElementById("sj-nao").onclick = () => MB.ui.fecharModal();
    document.getElementById("sj-ver").onclick = () => { MB.ui.fecharModal(true); M.parado = null; M.apitou = false; M.pausaUsuario = false; irParaOFim(); };
    document.getElementById("sj-sair").onclick = () => { MB.ui.fecharModal(true); sairDireto(); };
  }
  const rotulo = () => { const r = document.getElementById("relogio"); return r ? r.textContent : ""; };
  function sairDireto() {
    MB.audio.calar(); MB.audio.cancelarPendentes();
    M.pulando = true; M.rodando = false; M.encerrando = true;
    clearInterval(M.timer);
    while (simularTick()) { }
    const S = M.S, P = M.P, g = M.jogo;
    const fogos = campeaoComPlacar(S, g, P.placar[0], P.placar[1]);
    MB.finalizarPartida(S, P);
    const res = MB.depoisDoMeuJogo(S, g, P);
    MB.audio.ambienteLigar(false);
    fogosNoFim(S, g, fogos);
    // classificou no mata-mata (ou foi campeao numa final): a torcida faz festa
    try {
      for (const comp of Object.values(S.comps)) {
        const fases = (comp.fases || []).concat(comp.pre ? comp.pre.fases : []);
        const cf = fases.flatMap(f => f.confrontos || []).find(c => (c.jogos || []).includes(g.id));
        if (cf && MB.decidirConfronto(S, cf) === S.clubeId && MB.audio.reacao) { MB.audio.reacao("festa"); break; }
      }
    } catch (e) { /* sem festa */ }
    MB.app.salvarAuto();
    const msg = `Fim de jogo: ${S.clubes[g.m].curto} ${g.gm} x ${g.gv} ${S.clubes[g.v].curto}${g.pm != null ? ` (pên. ${g.pm} x ${g.pv})` : ""}.`;
    fechar(res);
    MB.ui.aviso(msg);
  }
  function voltarDoIntervalo() {
    if (!M || M.parado !== "intervalo") return;
    M.parado = null; M.apitou = false; M.intPend = false; MB.audio.apito(1, true);
    // "Comecar o 2o tempo" e uma ordem explicita de continuar: desfaz qualquer pausa que tenha ficado presa
    M.pausaUsuario = false; syncPausa();
    M.ultimo = performance.now(); M.rodando = !MB.audio.falando;
    if (!M.rodando) { const t0 = performance.now(); const esp = setInterval(() => { if (!M || M.parado) return clearInterval(esp); if (!MB.audio.falando || performance.now() - t0 > 8000) { clearInterval(esp); if (!M.pausaUsuario) { M.ultimo = performance.now(); M.rodando = true; } } }, 200); }
  }

  function irParaOFim() {
    MB.audio.calar();
    MB.audio.cancelarPendentes();
    M.pulando = true;
    M.rodando = false;
    while (simularTick()) { }
    const ev = M.P.ev;
    while (M.mostrados < ev.length) { const e = ev[M.mostrados++]; if (e.tipo !== "inicio") mostrarLance(e); if (e.tipo === "gol") placar(e); }
    M.relogio = Math.max(M.relogio, M.ticks.length - 1);
    atualizarPainel();
    M.parado = "fim";
    encerrar();
  }

  // ---- fim: penaltis (se precisar) e pos-jogo ----
  async function encerrar() {
    if (!M || M.encerrando) return;
    M.encerrando = true;
    clearInterval(M.timer);
    const S = M.S, P = M.P, g = M.jogo;
    atualizarRelogio();
    if (MB.precisaPenaltis(S, P)) await penaltis();
    const fogos = campeaoComPlacar(S, g, P.placar[0], P.placar[1]);   // antes de finalizar: a tabela ainda nao tem este jogo
    MB.finalizarPartida(S, P);
    const res = MB.depoisDoMeuJogo(S, g, P);
    MB.audio.ambienteLigar(false);
    fogosNoFim(S, g, fogos);
    // classificou no mata-mata (ou foi campeao numa final): a torcida faz festa
    try {
      for (const comp of Object.values(S.comps)) {
        const fases = (comp.fases || []).concat(comp.pre ? comp.pre.fases : []);
        const cf = fases.flatMap(f => f.confrontos || []).find(c => (c.jogos || []).includes(g.id));
        if (cf && MB.decidirConfronto(S, cf) === S.clubeId && MB.audio.reacao) { MB.audio.reacao("festa"); break; }
      }
    } catch (e) { /* sem festa */ }
    MB.app.salvarAuto();
    const lado = M.lado;
    const tm = P.t[lado];
    const noticia = S.noticias.find(n => n.jogo === g.id);
    const notas = tm.campo.map(x => ({ x, j: S.jogadores[x.id] })).sort((a, b) => b.x.nota - a.x.nota);
    MB.ui.modal(`<h2>${MB.esc(S.clubes[g.m].curto)} ${g.gm} x ${g.gv} ${MB.esc(S.clubes[g.v].curto)}${g.pm != null ? ` <span class="suave">(pên. ${g.pm} x ${g.pv})</span>` : ""}</h2>
      ${noticia ? `<div class="noticia"><div class="chapeu">Arquibancada · pós-jogo</div><div class="tit">${MB.esc(noticia.titulo)}</div><div class="lf">${MB.esc(noticia.texto)}</div></div>` : ""}
      ${M.outros && M.outros.length ? `<h3 style="margin-top:14px">Outros jogos do dia</h3><div class="outros">${M.outros.map(o => `<div>${MB.ui.escudo(S.clubes[o.m], 18)} ${MB.esc(S.clubes[o.m].curto)} <b>${o.gm} x ${o.gv}</b> ${MB.esc(S.clubes[o.v].curto)} ${MB.ui.escudo(S.clubes[o.v], 18)} <span class="suave peq">${MB.esc(MB.COMP_CURTO[o.comp])}</span></div>`).join("")}</div>` : ""}
      ${(() => {
        const todos = P.t.flatMap(t => t.campo.map(x => ({ x, t })));
        const top = todos.sort((a, b) => b.x.nota - a.x.nota || P.gols.filter(k => k.j === b.x.id).length - P.gols.filter(k => k.j === a.x.id).length)[0];
        if (!top) return "";
        const j = S.jogadores[top.x.id], c = S.clubes[top.t.id], gl = P.gols.filter(k => k.j === top.x.id).length, as = P.gols.filter(k => k.a === top.x.id).length;
        return `<div class="pj-grade"><div class="card pj-melhor"><h3>Melhor em campo</h3><div class="pj-craque">${MB.avatar(j, c, 64)}<div>
          <div class="nome">${MB.esc(j.n)}</div><div class="suave peq">${MB.ui.escudo(c, 16)} ${MB.esc(c.curto)} · <span class="pos ${top.x.pos}">${top.x.pos}</span></div>
          <div class="peq">${gl ? `${gl} ${gl === 1 ? "gol" : "gols"}` : ""}${gl && as ? " · " : ""}${as ? `${as} ${as === 1 ? "assistência" : "assistências"}` : ""}${!gl && !as && top.x.chu ? `${top.x.chu} ${top.x.chu === 1 ? "finalização" : "finalizações"}` : ""}</div></div>
          <b class="nota-viva ${clsN(top.x.nota)} pj-nota">${n1(top.x.nota)}</b></div></div>
          <div class="card"><h3>Estatísticas</h3>${htmlEstat(true)}</div></div>`;
      })()}
      <h3 style="margin-top:14px">Notas do seu time</h3>
      <table>${notas.map(({ x, j }) => `<tr><td><span class="pos ${x.pos}">${x.pos}</span></td><td>${MB.esc(j.n)}</td><td class="num"><span class="nota-viva ${clsN(x.nota)}">${n1(x.nota)}</span></td></tr>`).join("")}</table>
      <div style="margin-top:16px;display:flex;gap:10px"><button class="btn grande" id="pj-col">🎤 Coletiva de imprensa</button><button class="btn grande sec" id="pj-ok">Pular e continuar</button></div>`, () => fechar(res));
    if (MB.videos) MB.videos.fim(g);
    document.getElementById("pj-ok").onclick = () => MB.ui.fecharModal();
    document.getElementById("pj-col").onclick = () => { MB.ui.fecharModal(true); MB.coletiva({ tipo: "pos", g, P, res: res === "demitido" ? "d" : res }, () => fechar(res)); };
    if (MB.album) MB.album.posJogo(g, res, () => fechar(res));   // desafio, pacote de figurinhas e Proximo jogo (album.js)
  }

  async function penaltis() {
    const P = M.P;
    MB.disputaPenaltis(P);
    const feed = document.getElementById("feed");
    const gols = [0, 0];
    const box = document.createElement("div");
    box.className = "lance imp2";
    box.innerHTML = `<div class="min">Pên.</div><div class="txt"><div class="titulo">Disputa de pênaltis</div><div class="narr"></div></div>`;
    feed.prepend(box);
    const lin = box.querySelector(".narr");
    await MB.audio.falar([{ s: "tensao", t: "Vamos para os pênaltis! Haja coração!" }], () => {});
    for (const k of P.penSeq) {
      if (!M) return;
      if (k.ok) gols[k.t]++;
      const time = P.t[k.t].nome;
      const fala = k.ok ? `${k.nome} bate... gol do ${time}!` : `${k.nome} bate... ${MB.chance(.6) ? "defendeu o goleiro!" : "pra fora!"}`;
      const d = document.createElement("div");
      d.innerHTML = `${k.ok ? "⚽" : "❌"} ${MB.esc(fala)} <b>${gols[0]} x ${gols[1]}</b>`;
      lin.appendChild(d);
      await MB.audio.falar([{ s: k.ok ? "bordao" : "lamento", t: fala }], () => {});
    }
    const fim = P.ev[P.ev.length - 1];
    if (fim && fim.tipo === "penaltis") { mostrarLance(fim); await MB.audio.falar(fim.narr, () => {}); }
  }

  function fechar(res) {
    pararTimers();
    MB.audio.cancelarPendentes();
    M = null;
    if (MB.videos) MB.videos.fechar();
    if (res === "demitido") return MB.app.demitido();
    MB.app.irPara("painel");
  }

  return { iniciar, abandonar: () => M && (MB.audio.calar(), MB.audio.ambienteLigar(false), fechar(null)), emAndamento: () => !!M, _estado: () => M, _posicionar: posicionar, _passear: passear, _desenhar: () => desenharCampo(), _campeaoComPlacar: campeaoComPlacar, _fogosNoFim: fogosNoFim, _pausar: pausarModal, _mereceAplauso: mereceAplauso };   // _campeaoComPlacar: so para os testes
})();
