// Competicoes no formato brasileiro + calendario
var MB = globalThis.MB = globalThis.MB || {};

MB.COMP_NOMES = { A: "Brasileirão Série A", B: "Brasileirão Série B", C: "Brasileirão Série C",
  CDB: "Copa do Brasil", LIB: "Libertadores", SULA: "Sul-Americana" };
MB.COMP_CURTO = { A: "Série A", B: "Série B", C: "Série C", CDB: "Copa do Brasil", LIB: "Libertadores", SULA: "Sul-Americana" };
// zonas da tabela: [de, ate, classe css, legenda]
MB.ZONAS = {
  A: [[1, 4, "z-lib", "Libertadores (fase de grupos)"], [5, 6, "z-prelib", "Libertadores (pré)"],
      [7, 12, "z-sula", "Sul-Americana"], [17, 20, "z-reb", "Rebaixamento"]],
  B: [[1, 4, "z-acesso", "Acesso à Série A"], [17, 20, "z-reb", "Rebaixamento"]],
  C: [[1, 4, "z-acesso", "Acesso à Série B"], [17, 20, "z-reb", "Rebaixamento"]],
};

// ---------- datas da temporada ----------
// Calendario real de 2026 (CBF, Conmebol e FPF; rodada 8, item 10). Fontes: tabela basica da Serie A 2026 (CBF, PDF de 15/12/2025),
// CNN Brasil "Veja todas as datas do novo calendario do futebol brasileiro em 2026", Band/Terra (datas da Copa do Brasil 2026),
// ESPN/Soccerway (calendario Conmebol 2026), Lance/Band (Paulistao 2026). Nos anos seguintes o jogo repete o mesmo desenho,
// no mesmo dia da semana.
// Serie A: 28/jan a 2/dez, 38 rodadas; pausa da Copa do Mundo depois da 18a (31/mai) e volta na 19a (22/jul).
// Rodadas de fim de semana ficam no domingo. A 37a (sabado 28/11 na tabela) vai para domingo 29/11 por causa da final da Libertadores.
MB.DATAS_A_2026 = [["01-28", 3], ["02-04", 3], ["02-11", 3], ["02-25", 3], ["03-11", 3], ["03-15", 0], ["03-18", 3], ["03-22", 0], ["04-01", 3], ["04-05", 0],
  ["04-12", 0], ["04-19", 0], ["04-26", 0], ["05-03", 0], ["05-10", 0], ["05-17", 0], ["05-24", 0], ["05-31", 0], ["07-22", 3], ["07-26", 0],
  ["07-29", 3], ["08-09", 0], ["08-16", 0], ["08-23", 0], ["08-30", 0], ["09-06", 0], ["09-13", 0], ["09-20", 0], ["10-07", 3], ["10-11", 0],
  ["10-18", 0], ["10-25", 0], ["10-28", 3], ["11-04", 3], ["11-18", 3], ["11-22", 0], ["11-29", 0], ["12-02", 3]];
// confrontos reais da Serie A 2026 (mandante, visitante) por rodada, ids do banco; usados em 2026 se os 20 clubes forem os mesmos
MB.TABELA_A_2026 = [[[4092,4586],[1783,2833],[9442,4058],[2727,1227],[7408,1663],[1016,8542],[5396,1021],[2733,1818],[2552,9475],[2412,5473]],[[4058,5396],[1663,2412],[5473,9442],[8542,2552],[1818,1016],[2833,2733],[4586,1783],[1021,2727],[1227,4092],[9475,7408]],[[4092,1783],[1663,1227],[9442,4586],[2727,1818],[7408,2833],[1016,9475],[5396,8542],[1021,5473],[2552,4058],[2412,2733]],[[4058,7408],[1783,2552],[5473,1663],[8542,4092],[1818,1021],[2833,2727],[4586,1016],[2733,9442],[1227,2412],[9475,5396]],[[4058,2833],[1663,8542],[9442,2412],[2727,2733],[7408,5473],[1016,5396],[4586,1818],[1021,1783],[1227,2552],[9475,4092]],[[4092,1021],[1783,4058],[5473,2727],[8542,7408],[1818,9442],[2833,1663],[5396,1227],[2733,9475],[2552,1016],[2412,4586]],[[4058,9475],[1663,4092],[5473,5396],[8542,1783],[7408,2733],[1016,9442],[4586,2552],[1021,2833],[1227,1818],[2412,2727]],[[4092,1016],[1663,4586],[9442,8542],[2727,4058],[1818,1783],[2833,5473],[5396,2412],[1021,2733],[2552,7408],[9475,1227]],[[4092,2727],[1783,7408],[5473,9475],[8542,4586],[1818,4058],[2833,2552],[5396,9442],[2733,1663],[1227,1021],[2412,1016]],[[4058,5473],[1663,1783],[9442,2833],[2727,5396],[7408,1818],[1016,1021],[4586,9475],[2733,4092],[1227,8542],[2412,2552]],[[4092,4058],[1783,2733],[5473,1016],[2727,8542],[7408,1227],[2833,1818],[5396,4586],[1021,2412],[2552,9442],[9475,1663]],[[4058,1227],[1663,9442],[5473,4092],[8542,1021],[1818,9475],[2833,4586],[5396,7408],[2733,1016],[2552,2727],[2412,1783]],[[4092,2412],[1783,5396],[9442,7408],[2727,1663],[1818,8542],[1016,4058],[4586,2733],[1021,2552],[1227,5473],[9475,2833]],[[4058,1663],[1783,9475],[9442,1227],[8542,5473],[7408,2727],[2833,1016],[5396,4092],[1021,4586],[2552,2733],[2412,1818]],[[4092,2552],[1663,1021],[5473,1818],[2727,9442],[7408,2412],[1016,1783],[4586,4058],[2733,5396],[1227,2833],[9475,8542]],[[4092,9442],[1783,2727],[5473,2733],[8542,2833],[1818,2552],[1016,7408],[5396,1663],[1021,4058],[1227,4586],[2412,9475]],[[4058,8542],[1663,1818],[9442,1783],[2727,1016],[7408,4092],[2833,2412],[4586,5473],[2733,1227],[2552,5396],[9475,1021]],[[4058,2733],[1663,1016],[5473,2552],[8542,2412],[1818,5396],[2833,4092],[4586,2727],[1021,7408],[1227,1783],[9475,9442]],[[4092,1818],[1783,5473],[9442,1021],[2727,9475],[7408,4586],[1016,1227],[5396,2833],[2733,8542],[2552,1663],[2412,4058]],[[4058,9442],[1663,7408],[5473,2412],[8542,1016],[1818,2733],[2833,1783],[4586,4092],[1021,5396],[1227,2727],[9475,2552]],[[4092,1227],[1783,4586],[9442,5473],[2727,1021],[7408,9475],[1016,1818],[5396,4058],[2733,2833],[2552,8542],[2412,1663]],[[4058,2552],[1783,4092],[5473,1021],[8542,5396],[1818,2727],[2833,7408],[4586,9442],[2733,2412],[1227,1663],[9475,1016]],[[4092,8542],[1663,5473],[9442,2733],[2727,2833],[7408,4058],[1016,4586],[5396,9475],[1021,1818],[2552,1783],[2412,1227]],[[4092,9475],[1783,1021],[5473,7408],[8542,1663],[1818,4586],[2833,4058],[5396,1016],[2733,2727],[2552,1227],[2412,9442]],[[4058,1783],[1663,2833],[9442,1818],[2727,5473],[7408,8542],[1016,2552],[4586,2412],[1021,4092],[1227,5396],[9475,2733]],[[4092,1663],[1783,8542],[9442,1016],[2727,2412],[1818,1227],[2833,1021],[5396,5473],[2733,7408],[2552,4586],[9475,4058]],[[4058,2727],[1783,1818],[5473,2833],[8542,9442],[7408,2552],[1016,4092],[4586,1663],[2733,1021],[1227,9475],[2412,5396]],[[4058,1818],[1663,2733],[9442,5396],[2727,4092],[7408,1783],[1016,2412],[4586,8542],[1021,1227],[2552,2833],[9475,5473]],[[4092,2733],[1783,1663],[5473,4058],[8542,1227],[1818,7408],[2833,9442],[5396,2727],[1021,1016],[2552,2412],[9475,4586]],[[4058,4092],[1663,9475],[9442,2552],[8542,2727],[1818,2833],[1016,5473],[4586,5396],[2733,1783],[1227,7408],[2412,1021]],[[4092,5473],[1783,2412],[9442,1663],[2727,2552],[7408,5396],[1016,2733],[4586,2833],[1021,8542],[1227,4058],[9475,1818]],[[4058,1016],[1663,2727],[5473,1227],[8542,1818],[7408,9442],[2833,9475],[5396,1783],[2733,4586],[2552,1021],[2412,4092]],[[4092,5396],[1663,4058],[5473,8542],[2727,7408],[1818,2412],[1016,2833],[4586,1021],[2733,2552],[1227,9442],[9475,1783]],[[4058,4586],[1783,1016],[9442,2727],[8542,9475],[1818,5473],[2833,1227],[5396,2733],[1021,1663],[2552,4092],[2412,7408]],[[4058,1021],[1663,5396],[9442,4092],[2727,1783],[7408,1016],[2833,8542],[4586,1227],[2733,5473],[2552,1818],[9475,2412]],[[4092,7408],[1783,9442],[5473,4586],[8542,4058],[1818,1663],[1016,2727],[5396,2552],[1021,9475],[1227,2733],[2412,2833]],[[4092,2833],[1783,1227],[9442,9475],[2727,4586],[7408,1021],[1016,1663],[5396,1818],[2733,4058],[2552,5473],[2412,8542]],[[4058,2412],[1663,2552],[5473,1783],[8542,2733],[1818,4092],[2833,5396],[4586,7408],[1021,9442],[1227,1016],[9475,2727]]];
MB.datasTemporada = ano => {
  // primeiro dia com o dia da semana pedido a partir de mm-dd (em 2026 cai na data exata)
  const dia = (m, wd) => { let d = `${ano}-${m}`; while (MB.diaSemana(d) !== wd) d = MB.addDias(d, 1); return d; };
  const Y = m => dia(m, 3), Q = m => dia(m, 4), SAB = m => dia(m, 6), DOM = m => dia(m, 0), TER = m => dia(m, 2);
  const D = {
    // Libertadores (quarta) e Sul-Americana (quinta): grupos de 8/abr a 27/mai; oitavas 12 e 19/ago; quartas 9 e 16/set;
    // semifinais 14 e 21/out; finais em jogo unico: Sul-Americana 21/nov, Libertadores 28/nov
    lib: { grupos: [Y("04-08"), Y("04-15"), Y("04-29"), Y("05-06"), Y("05-20"), Y("05-27")],
      oitavas: [Y("08-12"), Y("08-19")], quartas: [Y("09-09"), Y("09-16")], semi: [Y("10-14"), Y("10-21")], final: [SAB("11-28")],
      // pre-Libertadores (Conmebol 2026): Fase 2 em 18 e 25/fev, Fase 3 em 4 e 11/mar (a Fase 1 so tem clubes de paises menores)
      pre: { f2: [Y("02-18"), Y("02-25")], f3: [Y("03-04"), Y("03-11")] } },
    sula: { grupos: [Q("04-09"), Q("04-16"), Q("04-30"), Q("05-07"), Q("05-21"), Q("05-28")],
      oitavas: [Q("08-13"), Q("08-20")], quartas: [Q("09-10"), Q("09-17")], semi: [Q("10-15"), Q("10-22")], final: [SAB("11-21")] },
    // Copa do Brasil 2026: 5a fase (entrada da Serie A) 22/abr e 13/mai; oitavas 2 e 5/ago; quartas 26/ago e 2/set;
    // semifinais 1 e 8/nov; final em jogo unico, campo neutro, 6/dez. As fases previas do jogo (3a e 4a) em marco.
    cdb: { f1: [Y("03-11")], f4: [Y("03-25")], f2: [Y("04-22"), Y("05-13")], oitavas: [DOM("08-02"), Y("08-05")], quartas: [Y("08-26"), Y("09-02")],
      semi: [DOM("11-01"), DOM("11-08")], final: [DOM("12-06")] },
  };
  // estaduais: 11 datas, de 11/jan a 8/mar (Paulistao: 8 rodadas, quartas 22/fev, semifinal 1/mar, final 8/mar)
  D.estaduais = MB.datasEstaduais(ano);
  D.liga = MB.DATAS_A_2026.map(([m, wd]) => dia(m, wd));
  // Serie B: 21/mar a meados de novembro (sabados, com 3 rodadas de terca), playoff de acesso 22 e 28/nov
  const sabs = []; for (let d = SAB("03-21"); sabs.length < 35; d = MB.addDias(d, 7)) sabs.push(d);
  D.ligaB = sabs.concat([TER("05-26"), TER("07-14"), TER("09-29")]).sort();
  D.playoffB = [DOM("11-22"), SAB("11-28")];
  // Serie C: 1a fase de 4/abr (19 sabados), quadrangulares de 22/ago a 26/set, final 17 e 24/out
  const c1 = []; for (let d = SAB("04-04"); c1.length < 19; d = MB.addDias(d, 7)) c1.push(d);
  const cq = []; for (let d = SAB("08-22"); cq.length < 6; d = MB.addDias(d, 7)) cq.push(d);
  D.ligaC = c1.concat(cq, [SAB("10-17"), SAB("10-24")]);
  return D;
};

// ---------- jogos ----------
MB.novoJogo = (S, comp, fase, data, m, v, extra = {}) => {
  const id = S.proxJogo++;
  S.jogos[id] = Object.assign({ id, comp, fase, data, m, v, gm: null, gv: null, jogado: false }, extra);
  (S.agenda[data] = S.agenda[data] || []).push(id);
  return id;
};

// tabela de pontos corridos: turno e returno (metodo do circulo)
MB.roundRobin = clubes => {
  const t = clubes.slice();
  if (t.length % 2) t.push(null);
  const n = t.length, rod = [];
  for (let r = 0; r < n - 1; r++) {
    const jogos = [];
    for (let i = 0; i < n / 2; i++) {
      const a = t[i], b = t[n - 1 - i];
      if (a != null && b != null) jogos.push(r % 2 === 0 ? [a, b] : [b, a]);
    }
    rod.push(jogos);
    t.splice(1, 0, t.pop());
  }
  return rod.concat(rod.map(js => js.map(([a, b]) => [b, a])));
};

MB.criarLiga = (S, id, clubes, datas, real) => {
  // tabela real (Serie A 2026), se os clubes forem exatamente os mesmos; senao, sorteio
  const ok = real && real.length && new Set(real[0].flat()).size === clubes.length && real[0].flat().every(c => clubes.includes(c));
  const rr = ok ? real.map(r => r.map(p => p.slice())) : MB.roundRobin(MB.shuffle(clubes.slice()));
  const comp = { id, nome: MB.COMP_NOMES[id], tipo: "liga", clubes: clubes.slice(), rodadas: [] };
  rr.forEach((jogos, r) => comp.rodadas.push(jogos.map(([m, v]) => MB.novoJogo(S, id, `${r + 1}ª rodada`, datas[r], m, v, { rodada: r + 1 }))));
  S.comps[id] = comp;
};

MB.tabela = (S, compId, clubesFiltro, jogosFiltro) => {
  const comp = S.comps[compId];
  const lista = clubesFiltro || comp.clubes;
  const t = {};
  for (const c of lista) t[c] = { c, j: 0, v: 0, e: 0, d: 0, gp: 0, gc: 0, pts: 0, ult: [] };
  const ids = jogosFiltro || [].concat(...comp.rodadas);
  for (const id of ids) {
    const g = S.jogos[id];
    if (!g.jogado || !t[g.m] || !t[g.v]) continue;
    const A = t[g.m], B = t[g.v];
    A.j++; B.j++; A.gp += g.gm; A.gc += g.gv; B.gp += g.gv; B.gc += g.gm;
    if (g.gm > g.gv) { A.v++; B.d++; A.pts += 3; A.ult.push("v"); B.ult.push("d"); }
    else if (g.gm < g.gv) { B.v++; A.d++; B.pts += 3; A.ult.push("d"); B.ult.push("v"); }
    else { A.e++; B.e++; A.pts++; B.pts++; A.ult.push("e"); B.ult.push("e"); }
  }
  return Object.values(t).sort((a, b) => b.pts - a.pts || b.v - a.v || (b.gp - b.gc) - (a.gp - a.gc) || b.gp - a.gp
    || (S.clubes[b.c].rep - S.clubes[a.c].rep));
};

// ---------- mata-mata ----------
// confronto: {a, b, jogos:[ids], unico:bool, vencedor}; mandante da volta = b (melhor campanha)
MB.criarConfrontos = (S, compId, faseNome, pares, datas, opts = {}) => {
  const conf = pares.map(([a, b]) => {
    const jogos = [];
    if (datas.length === 1) jogos.push(MB.novoJogo(S, compId, faseNome, datas[0], opts.neutro ? b : a, opts.neutro ? a : b, { unico: true, neutro: !!opts.neutro }));
    else {
      jogos.push(MB.novoJogo(S, compId, faseNome + " (ida)", datas[0], a, b));
      jogos.push(MB.novoJogo(S, compId, faseNome + " (volta)", datas[1], b, a, { volta: true }));
    }
    return { a, b, jogos, vencedor: null };
  });
  return { nome: faseNome, confrontos: conf };
};

// decide quem passa num confronto (soma dos placares; empate -> penaltis no ultimo jogo)
MB.decidirConfronto = (S, cf) => {
  const gs = cf.jogos.map(id => S.jogos[id]);
  if (!gs.every(g => g.jogado)) return null;
  let ga = 0, gb = 0;
  for (const g of gs) { if (g.m === cf.a) { ga += g.gm; gb += g.gv; } else { ga += g.gv; gb += g.gm; } }
  if (ga !== gb) cf.vencedor = ga > gb ? cf.a : cf.b;
  else {
    const ult = gs[gs.length - 1];
    cf.vencedor = ult.pm > ult.pv ? ult.m : ult.v;
  }
  cf.agregado = [ga, gb];
  return cf.vencedor;
};

// grupos de 4 (potes por forca) de uma copa continental
MB.criarGruposCont = (S, id, lista, datas) => {
  lista = lista.slice().sort((a, b) => S.clubes[b].rep - S.clubes[a].rep);
  const potes = [0, 1, 2, 3].map(k => lista.slice(k * 8, k * 8 + 8));
  potes.forEach(MB.shuffle);
  const grupos = [];
  for (let g = 0; g < 8; g++) {
    const cl = [potes[0][g], potes[1][g], potes[2][g], potes[3][g]];
    const nome = "ABCDEFGH"[g];
    const jogos = [];
    // 6 rodadas: cada um joga 2x contra cada adversario
    const rodadas = [[[0, 1], [2, 3]], [[3, 0], [1, 2]], [[0, 2], [3, 1]], [[2, 0], [1, 3]], [[1, 0], [3, 2]], [[0, 3], [2, 1]]];
    rodadas.forEach((r, k) => r.forEach(([x, y]) => jogos.push(MB.novoJogo(S, id, `Grupo ${nome} · ${k + 1}ª rodada`, datas.grupos[k], cl[x], cl[y], { grupo: nome }))));
    grupos.push({ nome, clubes: cl, jogos });
  }
  return grupos;
};

// muda a data de um jogo (agenda junto)
MB.remarcarJogo = (S, id, nova) => {
  const g = S.jogos[id];
  if (!g || g.jogado || g.data === nova) return;
  S.agenda[g.data] = (S.agenda[g.data] || []).filter(x => x !== id);
  if (!S.agenda[g.data].length) delete S.agenda[g.data];
  g.dataOrig = g.dataOrig || g.data; g.data = nova; g.adiado = true;
  (S.agenda[nova] = S.agenda[nova] || []).push(id);
};
// datas da pre-Libertadores ainda por jogar (as fases 2 e 3 so sao criadas depois)
const L0 = S => { const L = S.comps.LIB; return L && L.datas && L.datas.pre ? Object.values(L.datas.pre).flat() : []; };
// jogo da pre-Libertadores colado num jogo do Brasileirao do mesmo clube: o do Brasileirao e adiado (como na vida real)
MB.liberarDatasPre = (S, fase) => {
  // datas das fases de grupos (sorteadas so depois da pre): o jogo adiado nao pode cair perto delas
  // (e as da Copa do Brasil, cujas fases tambem so sao criadas mais tarde)
  const cdb = S.comps.CDB && S.comps.CDB.datas ? Object.values(S.comps.CDB.datas).flat() : [];
  const datasCont = ["LIB", "SULA"].map(k => S.comps[k] && S.comps[k].datas && S.comps[k].datas.grupos || []).flat().concat(cdb);
  const ocupado = (c, d, ignora) => Object.values(S.jogos).some(g => g.id !== ignora && (g.m === c || g.v === c) && Math.abs(MB.difDias(g.data, d)) <= 2);
  for (const cf of fase.confrontos) for (const id of cf.jogos) {
    const p = S.jogos[id];
    for (const c of [p.m, p.v]) {
      if (!S.clubes[c] || S.clubes[c].pais !== "Brasil") continue;
      const choque = Object.values(S.jogos).filter(g => !g.jogado && g.comp !== "LIB" && (g.m === c || g.v === c) && Math.abs(MB.difDias(g.data, p.data)) <= 2);
      for (const g of choque) {
        // estadual e Copa do Nordeste: o jogo do grupo tem de caber ANTES do mata-mata. Adiado para o meio do ano, a fase seguinte
        // nascia com data no passado e a copa ficava sem campeao. Vai para o dia livre mais perto da data original.
        const tor = S.comps[g.comp];
        if (tor && tor.tipo === "estadual" && tor.datas) {
          const lim = Object.values(tor.datas).flat().filter(x => x > g.data).sort()[0];
          let melhor = null;
          if (lim) for (const folga of [2, 1]) {
            for (let k = 1; k < 45 && !melhor; k++) for (const s of [k, -k]) {
              const d = MB.addDias(g.data, s);
              if (d <= MB.addDias(S.data, 3) || d >= MB.addDias(lim, -1)) continue;
              if ([g.m, g.v].some(c2 => Object.values(S.jogos).some(x => x.id !== g.id && (x.m === c2 || x.v === c2) && Math.abs(MB.difDias(x.data, d)) < folga))) continue;
              if (L0(S).some(x => Math.abs(MB.difDias(x, d)) < folga)) continue;
              melhor = d; break;
            }
            if (melhor) break;
          }
          if (melhor) { MB.remarcarJogo(S, g.id, melhor); continue; }
        }
        // primeira quarta ou quinta livre, para os dois clubes, a partir de uma semana depois
        // depois da pre inteira (a Fase 3 termina em L.datas.pre.f3[1]), para nao cair em outra data dela
        const L = S.comps.LIB, fimPre = L && L.datas && L.datas.pre ? L.datas.pre.f3[1] : p.data;
        let d = MB.addDias(fimPre > p.data ? fimPre : p.data, 3);
        for (let k = 0; k < 120; k++, d = MB.addDias(d, 1)) {
          const wd = MB.diaSemana(d);
          if ((wd === 3 || wd === 4) && !ocupado(g.m, d, g.id) && !ocupado(g.v, d, g.id) && !datasCont.some(x => Math.abs(MB.difDias(x, d)) <= 2)) break;
        }
        MB.remarcarJogo(S, g.id, d);
      }
    }
  }
};
MB.difDias = (a, b) => Math.round((Date.parse(a + "T12:00:00Z") - Date.parse(b + "T12:00:00Z")) / 864e5);

// libera as datas da pre logo depois de criar a temporada (ja com estaduais e regionais criados)
MB.prepararPre = S => {
  const L = S.comps && S.comps.LIB;
  if (L && L.pre && !L.pre.liberou) { L.pre.liberou = true; MB.liberarDatasPre(S, L.pre.fases[0]); }
};
// avanca a pre-Libertadores; true enquanto ela ainda segura os grupos
MB.avancarPre = (S, novos) => {
  const L = S.comps.LIB;
  if (!L || !L.pre || L.pre.fim) return false;
  MB.prepararPre(S);
  const fase = L.pre.fases[L.pre.fases.length - 1];
  if (!fase.confrontos.every(cf => cf.vencedor || MB.decidirConfronto(S, cf))) return true;
  const venc = fase.confrontos.map(cf => cf.vencedor), perd = fase.confrontos.map(cf => cf.vencedor === cf.a ? cf.b : cf.a);
  const br = c => S.clubes[c] && S.clubes[c].pais === "Brasil";
  if (L.pre.fases.length === 1) {
    for (const c of perd.filter(br)) MB.noticia(S, "continental", `${S.clubes[c].curto} cai na pré-Libertadores`, `O ${S.clubes[c].curto} foi eliminado na Fase 2 da pré-Libertadores e está fora das competições da Conmebol no ano. Um golpe duro no planejamento.`, { clube: c });
    const v = venc.slice().sort((a, b) => S.clubes[b].rep - S.clubes[a].rep), pares = [];
    for (let k = 0; k < v.length / 2; k++) pares.push([v[v.length - 1 - k], v[k]]);
    L.pre.fases.push(MB.criarConfrontos(S, "LIB", "Pré-Libertadores · Fase 3", pares, L.datas.pre.f3));
    MB.liberarDatasPre(S, L.pre.fases[1]);
    novos.push(["LIB", "Pré-Libertadores · Fase 3"]);
    return true;
  }
  // fim da pre: vencedores para os grupos da Libertadores, perdedores da Fase 3 para a Sul-Americana
  L.pre.fim = true; L.pre.vagas = venc; L.pre.paraSula = perd;
  for (const c of venc.filter(br)) MB.noticia(S, "continental", `${S.clubes[c].curto} passa pela pré e está na fase de grupos da Libertadores`, `Missão cumprida: o ${S.clubes[c].curto} venceu as duas fases preliminares e entra no sorteio dos grupos da Libertadores.`, { clube: c });
  for (const c of perd.filter(br)) MB.noticia(S, "continental", `${S.clubes[c].curto} cai na pré-Libertadores e vai para a Sul-Americana`, `Eliminado na Fase 3 da pré-Libertadores, o ${S.clubes[c].curto} disputa a fase de grupos da Sul-Americana.`, { clube: c });
  const sula = S.comps.SULA;
  const grpL = L.clubes.filter(c => !L.pre.fases[0].confrontos.some(cf => cf.a === c || cf.b === c)).concat(venc);
  L.grupos = MB.criarGruposCont(S, "LIB", grpL, L.datas); L.aguardaPre = false;
  if (sula) {
    sula.clubes = sula.clubes.concat(perd.filter(c => !sula.clubes.includes(c)));
    sula.grupos = MB.criarGruposCont(S, "SULA", sula.clubes.slice(0, 32), sula.datas); sula.aguardaPre = false;
  }
  novos.push(["LIB", "grupos"]);
  for (const c of [S.clubeId]) {
    if (venc.includes(c)) MB.mensagem(S, "Diretoria", "Estamos na fase de grupos!", "Passamos pela pré-Libertadores. O torcedor está em festa e o patrocinador também. Agora é fazer uma boa fase de grupos.");
    else if (perd.includes(c)) MB.mensagem(S, "Diretoria", "Fora da Libertadores", "Cair na pré-Libertadores dói no bolso e na imagem. Vamos disputar a Sul-Americana, e lá a cobrança vai ser por título.");
  }
  return false;
};

// ---------- temporada ----------
MB.criarTemporada = (S, ano, qual) => {
  const D = MB.datasTemporada(ano);
  S.jogos = {}; S.agenda = {}; S.comps = {}; S.proxJogo = 1;
  const por = div => Object.values(S.clubes).filter(c => c.div === div).map(c => c.id);
  MB.criarLiga(S, "A", por("A"), D.liga, ano === 2026 ? MB.TABELA_A_2026 : null);
  MB.criarLiga(S, "B", por("B"), D.ligaB || D.liga);
  MB.criarLiga(S, "C", por("C"), D.ligaC || D.liga);
  if (MB.criarEstaduais) MB.criarEstaduais(S, D.estaduais);

  // Copa do Brasil (formato 2026, regulamento CBF): os 20 da Serie A so entram na 5a fase (ida e volta).
  // No jogo, Series B e C fazem as fases previas: 3a fase (40 -> 20, jogo unico), 4a fase (16 jogam, 4 de maior
  // ranking passam direto -> 12), e os 12 encaram os 20 da Serie A na 5a fase (32 -> oitavas).
  const cdbClubes = por("A").concat(por("B"), por("C"));
  const cabecas = por("A");
  const resto = MB.shuffle(cdbClubes.filter(c => !cabecas.includes(c)));
  const pares1 = [];
  for (let i = 0; i + 1 < resto.length; i += 2) pares1.push(S.clubes[resto[i]].rep < S.clubes[resto[i + 1]].rep ? [resto[i + 1], resto[i]] : [resto[i], resto[i + 1]]);
  S.comps.CDB = { id: "CDB", nome: MB.COMP_NOMES.CDB, tipo: "mata", clubes: cdbClubes, cabecas, datas: D.cdb, f2026: true,
    fases: [MB.criarConfrontos(S, "CDB", "3ª fase", pares1.map(([a, b]) => [b, a]), D.cdb.f1)],
    proximas: ["4ª fase", "5ª fase", "Oitavas de final", "Quartas de final", "Semifinal", "Final"], chaves: ["f4", "f2", "oitavas", "quartas", "semi", "final"] };

  // continentais (com pre-Libertadores: os grupos de LIB e SULA so sao sorteados quando a pre termina, em marco)
  const comPre = !!(qual.pre && qual.pre.length);
  for (const [id, lista, datas] of [["LIB", qual.lib, D.lib], ["SULA", qual.sula, D.sula]]) {
    S.comps[id] = { id, nome: MB.COMP_NOMES[id], tipo: "continental", clubes: lista.slice(), grupos: comPre ? [] : MB.criarGruposCont(S, id, lista, datas), fases: [], datas,
      proximas: ["Oitavas de final", "Quartas de final", "Semifinal", "Final"], chaves: ["oitavas", "quartas", "semi", "final"] };
    if (comPre) S.comps[id].aguardaPre = true;
  }
  if (comPre) {
    const L = S.comps.LIB, pre = qual.pre.slice().sort((a, b) => S.clubes[b].rep - S.clubes[a].rep);
    L.clubes = L.clubes.concat(pre);
    // Fase 2: o mais forte pega o mais fraco; a volta e na casa do mais forte
    const n = pre.length, pares = [];
    for (let k = 0; k < n / 2; k++) pares.push([pre[n - 1 - k], pre[k]]);
    L.pre = { fases: [MB.criarConfrontos(S, "LIB", "Pré-Libertadores · Fase 2", pares, D.lib.pre.f2)], fim: false };
  }
  S.temporada = { ano, fim: D.liga[37], campeoes: {} };
};

// apos cada dia: avanca fases de copas que terminaram
MB.atualizarCopas = S => {
  const novos = MB.atualizarEstaduais ? MB.atualizarEstaduais(S) : [];
  for (const id of ["CDB", "LIB", "SULA"]) {
    const comp = S.comps[id];
    if (!comp || comp.campeao) continue;
    if (id === "LIB" && MB.avancarPre(S, novos)) continue;
    if (comp.aguardaPre || (comp.tipo === "continental" && !comp.grupos.length)) continue;
    if (comp.tipo === "continental" && comp.fases.length === 0) {
      const todos = [].concat(...comp.grupos.map(g => g.jogos));
      if (!todos.every(j => S.jogos[j].jogado)) continue;
      const prim = [], seg = [];
      for (const g of comp.grupos) {
        const t = MB.tabela(S, id, g.clubes, g.jogos);
        prim.push(t[0].c); seg.push(t[1].c);
        g.final = t.map(x => x.c);
      }
      MB.shuffle(seg);
      // evita reencontro do mesmo grupo
      for (let i = 0; i < 8; i++) if (comp.grupos[i].clubes.includes(seg[i])) { const k = (i + 1) % 8; [seg[i], seg[k]] = [seg[k], seg[i]]; }
      comp.fases.push(MB.criarConfrontos(S, id, comp.proximas[0], prim.map((p, i) => [seg[i], p]), comp.datas[comp.chaves[0]]));
      novos.push([id, comp.proximas[0]]);
      continue;
    }
    const fase = comp.fases[comp.fases.length - 1];
    if (!fase || !fase.confrontos.every(cf => cf.vencedor || MB.decidirConfronto(S, cf))) continue;
    let venc = fase.confrontos.map(cf => cf.vencedor);
    const idx = comp.tipo === "mata" ? comp.fases.length - 1 : comp.fases.length;
    if (venc.length === 1) {
      comp.campeao = venc[0];
      const cf = fase.confrontos[0];
      comp.vice = cf.a === venc[0] ? cf.b : cf.a;
      S.temporada.campeoes[id] = comp.campeao;
      novos.push([id, "campeao"]);
      continue;
    }
    if (comp.f2026) {
      // 4a fase: os 4 de maior ranking passam direto; 5a fase: entram os 20 da Serie A
      if (comp.fases.length === 1) { comp.byes = venc.slice().sort((a, b) => S.clubes[b].rep - S.clubes[a].rep).slice(0, Math.max(0, venc.length - 16)); venc = venc.filter(c => !comp.byes.includes(c)); }
      else if (comp.fases.length === 2) venc = venc.concat(comp.byes || [], comp.cabecas);
    } else if (comp.tipo === "mata" && comp.fases.length === 1) venc = venc.concat(comp.cabecas);
    const nome = comp.proximas[idx];
    const datas = comp.datas[comp.chaves[idx]];
    MB.shuffle(venc);
    const pares = [];
    for (let i = 0; i < venc.length; i += 2) {
      const [a, b] = S.clubes[venc[i]].rep > S.clubes[venc[i + 1]].rep ? [venc[i + 1], venc[i]] : [venc[i], venc[i + 1]];
      pares.push([a, b]);
    }
    comp.fases.push(MB.criarConfrontos(S, id, nome, pares, datas, { neutro: datas.length === 1 && (comp.tipo === "continental" || (id === "CDB" && nome === "Final")) }));
    novos.push([id, nome]);
  }
  return novos;
};

// em que competicoes o clube esta (para a tela inicial)
MB.compsDoClube = (S, c) => Object.values(S.comps).filter(k => k.clubes.includes(c)).map(k => k.id);

MB.proximoJogoDoClube = (S, c, aPartir) => {
  const datas = Object.keys(S.agenda).filter(d => d >= aPartir).sort();
  for (const d of datas) for (const id of S.agenda[d]) { const g = S.jogos[id]; if (!g.jogado && (g.m === c || g.v === c)) return g; }
  return null;
};

MB.jogosDoClube = (S, c) => Object.values(S.jogos).filter(g => g.m === c || g.v === c).sort((a, b) => a.data < b.data ? -1 : 1);

// classificados para a proxima temporada
MB.classificacao = S => {
  const tA = MB.tabela(S, "A").map(x => x.c), tB = MB.tabela(S, "B").map(x => x.c), tC = MB.tabela(S, "C").map(x => x.c);
  const lib = [];
  const add = (lista, c) => { if (c != null && !lista.includes(c)) lista.push(c); };
  const campLib = S.comps.LIB && S.comps.LIB.campeao, campSula = S.comps.SULA && S.comps.SULA.campeao, campCdb = S.comps.CDB && S.comps.CDB.campeao;
  // regra 2026: G5 da Serie A + campeao e vice da Copa do Brasil (7 vagas) + campeoes brasileiros de Libertadores e Sul-Americana (vaga extra).
  // Os campeoes vao mesmo se estiverem na Serie B. Vaga repetida passa ao proximo colocado da Serie A.
  const br = c => c != null && S.clubes[c] && S.clubes[c].pais === "Brasil";
  const vicCdb = S.comps.CDB && S.comps.CDB.vice;
  const total = 7 + (br(campLib) ? 1 : 0) + (br(campSula) ? 1 : 0);
  for (const c of [campLib, campSula, campCdb, vicCdb]) if (br(c)) add(lib, c);
  for (const c of tA.slice(0, 5)) add(lib, c);
  for (const c of tA.slice(5, 16)) { if (lib.length >= total) break; add(lib, c); }
  const sula = [];
  for (const c of tA) { if (sula.length >= 6) break; if (!lib.includes(c) && !tA.slice(16).includes(c)) add(sula, c); }
  return { lib, sula, sobemA: tB.slice(0, 4), caemB: tA.slice(16), sobemB: tC.slice(0, 4), caemC: tB.slice(16), caemD: tC.slice(16),
    campeoes: { A: tA[0], B: tB[0], C: tC[0] } };
};

// quem vai para a pre-Libertadores: os 2 piores colocados do Brasileirao entre os que se classificaram pela tabela
// (campeoes de Libertadores, Sul-Americana e Copa do Brasil e o vice da Copa do Brasil vao direto aos grupos)
MB.preDaClassificacao = (S, lib) => {
  if (lib.length < 7) return [];
  const diretos = ["LIB", "SULA", "CDB"].map(k => S.comps[k] && S.comps[k].campeao).concat([S.comps.CDB && S.comps.CDB.vice]);
  const tA = (MB.tabela(S, "A") || []).map(x => x.c);
  const pelaTabela = lib.filter(c => !diretos.includes(c) && tA.includes(c)).sort((a, b) => tA.indexOf(a) - tA.indexOf(b));
  return pelaTabela.slice(-2);
};

// monta os 32 de cada continental: brasileiros + estrangeiros por reputacao (com sorteio)
// preBR (opcional): brasileiros que jogam a pre-Libertadores. Ai a pre tem 8 clubes (Fase 2 -> Fase 3 -> 2 vagas nos grupos),
// os grupos da Libertadores ficam com 30 diretos + 2 da pre e a Sul-Americana com 30 + os 2 eliminados na Fase 3.
MB.montarContinentais = (S, libBR, sulaBR, preBR = []) => {
  const ext = Object.values(S.clubes).filter(c => c.div === "EXT" && c.cont !== 0)   // fase1: clubes das ligas de fora da America do Sul (cont 0) nao jogam a Libertadores
    .map(c => [c.rep * (0.85 + MB.rnd() * 0.3), c.id]).sort((a, b) => b[0] - a[0]).map(x => x[1]);
  const diretos = libBR.filter(c => !preBR.includes(c));
  const nPre = preBR.length ? 8 : 0, vagasPre = preBR.length ? 2 : 0;
  const nLibExt = 32 - diretos.length - vagasPre;
  const libExt = ext.slice(0, nLibExt);
  const preExt = ext.slice(nLibExt, nLibExt + Math.max(0, nPre - preBR.length));
  const usadosExt = nLibExt + preExt.length;
  const vagasSula = 32 - vagasPre;
  let sulaExt = ext.slice(usadosExt, usadosExt + vagasSula - sulaBR.length);
  // a base tem um numero fixo de estrangeiros: se faltar, a Sul-Americana completa com brasileiros da Serie A
  if (sulaBR.length + sulaExt.length < vagasSula) {
    const usados = new Set(libBR.concat(sulaBR));
    let ordemA = [];
    try { ordemA = (MB.tabela(S, "A") || []).map(x => x.c); } catch (e) { ordemA = []; }
    // depois do sobe-e-desce a tabela velha nao tem os promovidos: completa com a Serie A atual por reputacao
    ordemA = ordemA.concat(Object.values(S.clubes).filter(c => c.div === "A" && !ordemA.includes(c.id)).sort((a, b) => b.rep - a.rep).map(c => c.id));
    const extraBR = ordemA.filter(c => !usados.has(c) && S.clubes[c] && S.clubes[c].div === "A");
    sulaBR = sulaBR.concat(extraBR.slice(0, vagasSula - sulaBR.length - sulaExt.length));
  }
  const ordenar = l => l.sort((a, b) => S.clubes[b].rep - S.clubes[a].rep);
  return { lib: ordenar(diretos.concat(libExt)), sula: ordenar(sulaBR.concat(sulaExt)), pre: preBR.length ? ordenar(preBR.concat(preExt)) : [] };
};
