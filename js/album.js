"use strict";
// SO MAIS UM JOGO (PROMPT_DEVS_so_mais_um.md): desafio em cada partida, album de figurinhas e o botao "Proximo jogo".
// Nada aqui muda resultado, dinheiro, moral ou confianca, e nada usa MB.rnd/Math.random (sorteio proprio, guardado no save).
// Estado: S.album (temporada atual), S.albuns (anteriores: ano, quantas, completo), g.des (desafio do jogo).
// Carregado por ultimo: embrulha depoisDoMeuJogo, novaTemporada, preJogo, painel, o menu e a Galeria. partida.js chama MB.album.posJogo.
(() => {
  const POR = 11, EXTRA = 3, TROCA = 3;
  // quem joga menos partidas na temporada recebe pacotes maiores: Serie A 5, Serie B 7, Serie C e abaixo 10; o desafio da mais 3
  const pacote = (S, des) => (S.album.pg.some(p => p.c === S.clubeId) ? 5 : S.clubes[S.clubeId].div === "B" ? 7 : 10) + (des ? EXTRA : 0);
  const esc = t => MB.esc(t), C = (S, id) => S.clubes[id];
  const hash = s => { let h = 2166136261; for (const ch of String(s)) h = Math.imul(h ^ ch.charCodeAt(0), 16777619); h = Math.imul(h ^ (h >>> 15), 2246822507); return (h ^ (h >>> 13)) >>> 0; };
  const sorte = A => { A.sem = (A.sem + 0x6D2B79F5) >>> 0; let t = A.sem; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };

  // ================= album =================
  // pagina: { c: clube, f: [[id, posicao, forca, nome, nacionalidade] x 11], b: a brilhante }. tem[i] = quantas copias da figurinha i
  const ORD = ["GOL", "LD", "ZAG", "LE", "VOL", "MC", "MEI", "PD", "PE", "ATA"];
  const pagina = (S, cid) => {
    const porForca = MB.elenco(S, cid).slice().sort((a, b) => MB.ovr(b) - MB.ovr(a) || a.id - b.id), os = new Set();
    const gol = porForca.find(j => j.p === "GOL"); if (gol) os.add(gol);
    const nd = { ZAG: 2, LD: 1, LE: 1 };
    for (const p in nd) porForca.filter(j => j.p === p).slice(0, nd[p]).forEach(j => os.add(j));
    for (const j of porForca) { if (os.size >= POR) break; if (j.p !== "GOL") os.add(j); }
    const L = [...os].sort((a, b) => ORD.indexOf(a.p) - ORD.indexOf(b.p) || MB.ovr(b) - MB.ovr(a));
    const f = L.map(j => [j.id, j.p, MB.ovr(j), MB.apelido(j.n), j.nac || "Brasil"]);
    return { c: cid, f, b: f.reduce((m, x, i) => x[2] > f[m][2] ? i : m, 0) };
  };
  const estado = S => {
    if (!S || !S.comps || !S.comps.A) return null;
    if (!S.album || S.album.ano !== S.ano) {
      const cl = S.comps.A.clubes.filter(c => C(S, c) && MB.elenco(S, c).length >= POR).sort((a, b) => C(S, a).curto.localeCompare(C(S, b).curto, "pt-BR"));
      S.album = { v: 1, ano: S.ano, sem: hash((S.slotAuto || "x") + S.ano), pg: cl.map(c => pagina(S, c)), tem: {}, pac: [], ex: null, exTem: {}, novas: [], cheio: null, j: 0, des: 0 };
    }
    const A = S.album;
    // time fora da Serie A: uma pagina a mais, que nao conta para fechar o album
    if (!A.pg.some(p => p.c === S.clubeId) && (!A.ex || A.ex.c !== S.clubeId) && MB.elenco(S, S.clubeId).length >= POR) { A.ex = pagina(S, S.clubeId); A.exTem = {}; }
    return A;
  };
  const total = A => A.pg.length * POR;
  const coladas = A => Object.keys(A.tem).length;
  const repetidas = A => Object.values(A.tem).reduce((s, n) => s + n - 1, 0);
  const naPag = (A, p) => { let n = 0; for (let i = 0; i < POR; i++) if (A.tem[p * POR + i]) n++; return n; };
  // figurinha: numero de 0 a 219, ou "x0".."x10" na pagina extra
  const fig = (A, i) => { const x = typeof i === "string", n = x ? +i.slice(1) : i, pg = x ? A.ex : A.pg[Math.floor(n / POR)], k = x ? n : n % POR; return pg && pg.f[k] && { i, pg, k, x, f: pg.f[k], b: pg.b === k, tem: x ? A.exTem[k] : A.tem[n] }; };

  const colar = (A, figs) => figs.map(i => {
    if (typeof i === "string") { const k = i.slice(1), n = !A.exTem[k]; A.exTem[k] = 1; return n; }
    const n = !A.tem[i]; A.tem[i] = (A.tem[i] || 0) + 1; return n;
  });
  const darPacote = (S, A, g, ok) => {
    const N = total(A), figs = []; if (!N) return null;
    for (let k = 0; k < pacote(S, ok); k++) figs.push(Math.floor(sorte(A) * N));
    if (A.ex && A.ex.c === S.clubeId) {
      const ja = new Set([].concat(...A.pac.map(p => p.f))), falta = A.ex.f.map((_, k) => "x" + k).filter(x => !A.exTem[x.slice(1)] && !ja.has(x));
      if (falta.length) figs.push(falta[Math.floor(sorte(A) * falta.length)]);
    }
    const p = { g: g.id, f: figs, ok: !!ok }; A.pac.push(p); return p;
  };
  // abre um pacote: cola tudo e diz o que era novo e que pagina fechou
  const abrir = (S, p) => {
    const A = S.album, i = A.pac.indexOf(p); if (i < 0) return null;
    const antes = A.pg.map((_, k) => naPag(A, k)), exA = Object.keys(A.exTem).length;
    A.pac.splice(i, 1);
    const novas = colar(A, p.f);
    A.novas = p.f.filter((_, k) => novas[k]);
    const r = { figs: p.f, novas, pags: A.pg.filter((_, k) => antes[k] < POR && naPag(A, k) === POR).map(x => x.c) };
    if (A.ex && exA < POR && Object.keys(A.exTem).length === POR) r.pags.push(A.ex.c);
    if (!A.cheio && coladas(A) === total(A)) { A.cheio = S.data; r.cheio = true; }
    return r;
  };
  // 3 repetidas viram a figurinha que falta
  const trocar = (S, i) => {
    const A = S.album; if (typeof i !== "number" || A.tem[i] || repetidas(A) < TROCA) return null;
    for (let k = 0; k < TROCA; k++) { const m = Object.keys(A.tem).reduce((a, b) => A.tem[b] > A.tem[a] ? b : a); A.tem[m]--; }
    const p = Math.floor(i / POR); A.tem[i] = 1; A.novas = [i];
    const r = { pags: naPag(A, p) === POR ? [A.pg[p].c] : [] };
    if (!A.cheio && coladas(A) === total(A)) { A.cheio = S.data; r.cheio = true; }
    return r;
  };
  const fecharAno = S => {
    const A = S.album; if (!A || A.ano === S.ano) return;
    while (A.pac.length) abrir(S, A.pac[0]);
    if (A.j) (S.albuns = S.albuns || []).push({ ano: A.ano, n: coladas(A), t: total(A), cheio: !!A.cheio });
    S.album = null; estado(S);
  };

  // ================= desafio do jogo =================
  const meusJogos = S => MB.jogosDoClube(S, S.clubeId).filter(x => x.jogado && x.gm != null && x.comp !== "AMI");
  const resDe = (x, c) => { const eu = x.m === c, a = eu ? x.gm : x.gv, b = eu ? x.gv : x.gm; return a > b ? "v" : a < b ? "d" : "e"; };
  // chances do jogo: gols esperados medidos em 459 partidas do motor, pela diferenca de forca (d) e pelo mando (h)
  const chance = (S, g) => {
    const eu = S.clubeId, casa = g.m === eu, d = MB.forcaTime(S, eu) - MB.forcaTime(S, casa ? g.v : g.m), h = g.neutro ? 0 : casa ? 1 : -1;
    const dist = l => { const r = [Math.exp(-l)]; for (let k = 1; k < 9; k++) r[k] = r[k - 1] * l / k; return r; };
    const F = dist(Math.exp(.197 + .025 * d + .107 * h)), L = dist(Math.exp(.113 - .029 * d - .096 * h)), p = { d, v: 0, e: 0, v2: 0, g1: 1 - F[0], g2: 1 - F[0] - F[1], s0: L[0] };
    F.forEach((a, x) => L.forEach((b, y) => { if (x > y) p.v += a * b; if (x === y) p.e += a * b; if (x - y >= 2) p.v2 += a * b; }));
    return p;
  };
  // pior caso na tabela: todo mundo que joga ate a data do meu jogo vence. So promete o que a vitoria garante.
  const naTabela = (S, g) => {
    if (!["A", "B", "C"].includes(g.comp) || !S.comps[g.comp]) return null;
    const comp = S.comps[g.comp], t = MB.tabela(S, g.comp), eu = t.find(x => x.c === S.clubeId); if (!eu || eu.j < 4) return null;
    const agora = {}, pior = {}; for (const x of t) agora[x.c] = pior[x.c] = x.pts;
    for (const id of [].concat(...comp.rodadas)) {
      const x = S.jogos[typeof id === "object" ? id.id : id]; if (!x || x.id === g.id || x.data > g.data) continue;
      for (const c of [x.m, x.v]) {
        if (!(c in pior)) continue;
        if (!x.jogado) pior[c] += 3;
        else if (x.data === g.data) { const r = resDe(x, c), p = r === "v" ? 3 : r === "e" ? 1 : 0; agora[c] -= p; pior[c] += 3 - p; }   // placar de hoje: nao entrega
      }
    }
    const lugar = (m, pts) => 1 + t.filter(x => x.c !== S.clubeId && m[x.c] >= pts).length;
    return { hoje: 1 + t.filter(x => x.c !== S.clubeId && agora[x.c] > agora[S.clubeId]).length, vence: lugar(pior, eu.pts + 3), empata: lugar(pior, eu.pts + 1), n: t.length };
  };
  const ORDF = ["", "primeira", "segunda", "terceira", "quarta", "quinta", "sexta", "sétima", "oitava", "nona", "décima"];
  const ordf = n => ORDF[n] || n + "ª";

  // c: v vencer | i nao perder | v2 vencer por 2 | g2 fazer 2 gols | g1 fazer gol | s0 nao levar gol | j gol do jogador | m passar de fase
  const candidatos = (S, g) => {
    const eu = S.clubeId, adv = g.m === eu ? g.v : g.m, N = esc(C(S, adv).curto), casa = g.m === eu && !g.neutro, p = chance(S, g), L = [], por = (k, c, t, pr, a) => L.push({ k, c, t, p: pr, a });
    const inv = Math.min(.95, p.v + p.e), nos = x => Math.min(.9, Math.max(.1, x));
    const mm = MB.confrontoDoJogo ? MB.confrontoDoJogo(S, g) : null;
    if (mm && mm.ultimo) {
      const ida = mm.idaVolta ? S.jogos[mm.cf.jogos[0]] : null, sal = ida && ida.jogado ? (ida.m === eu ? ida.gm - ida.gv : ida.gv - ida.gm) : 0;
      const pr = nos(p.v + p.e / 2 + sal * .18);
      L.push({ k: "mata", c: "m", p: pr, fixo: pr >= .15, t: mm.final ? "Vale taça: seja campeão hoje" : sal > 0 ? "Você tem a vantagem da ida: confirme a vaga" : sal < 0 ? "Vire o confronto e passe de fase" : "Hoje vale vaga: passe de fase" });
    } else if (mm && mm.idaVolta) por("ida", "v", "Jogo de ida: vença e leve a vantagem para a volta", p.v);
    const z = naTabela(S, g);
    if (z) {
      const z4 = z.n - 4;
      if (z.hoje > 1 && z.vence === 1) por("tab", "v", "Vença e assuma a liderança", p.v);
      else if (g.comp === "A" && z.hoje > 6 && z.vence <= 6) por("tab", "v", "Vença e entre no G-6", p.v);
      else if (g.comp !== "C" && z.hoje > z4 && z.empata <= z4) por("tab", "i", "Um empate já tira o time do Z-4", inv);
      else if (g.comp !== "C" && z.hoje > z4 && z.vence <= z4) por("tab", "v", "Vença e saia do Z-4", p.v);
    }
    const js = meusJogos(S), r = js.map(x => resDe(x, eu)).reverse(), ate = f => { const i = r.findIndex(x => !f(x)); return i < 0 ? r.length : i; };
    const vit = ate(x => x === "v"), invi = ate(x => x !== "d"), jejum = ate(x => x !== "v");
    if (MB.classico && MB.classico(eu, adv)) por("cla", "v", `Clássico contra o ${N}: é jogo para ganhar`, p.v);
    if (jejum >= 3) por("jej", "v", `São ${jejum} jogos sem vencer: acabe com o jejum`, p.v);
    if (vit >= 2) por("seq", "v", `Você venceu ${vit} seguidas: busque a ${ordf(vit + 1)}`, p.v);
    if (invi >= 4 && vit < 2) por("inv", "i", `Não perde há ${invi} jogos: segure mais um`, inv);
    const ult = js.filter(x => x.m === adv || x.v === adv).pop();
    if (ult && resDe(ult, eu) === "d" && ult.pm == null) por("rev", "v", `O ${N} ganhou a última (${Math.max(ult.gm, ult.gv)} a ${Math.min(ult.gm, ult.gv)}): dê o troco`, p.v);
    if (p.d <= -4) por("pon", "i", casa ? `O ${N} é mais forte: não perca em casa` : `O ${N} é mais forte: arranque um ponto lá`, inv);
    else if (p.v < .36 && !casa) por("fora", "i", "Jogo duro fora de casa: volte com pelo menos um ponto", inv);
    // artilheiros provaveis
    const xi = (C(S, eu).escalacao || []).length === 11 ? C(S, eu).escalacao : MB.autoEscalar(S, eu), ok = j => j && (MB.dispNaData ? MB.dispNaData(S, j, g) : MB.disponivel(j));
    const goleador = xi.map(id => S.jogadores[id]).filter(j => ok(j) && j.c === eu && j.est && j.est.g >= 2 && j.est.j >= 4).sort((a, b) => b.est.g - a.est.g || a.id - b.id)[0];
    if (goleador) {
      const me = goleador.est.g / goleador.est.j, pr = nos((1 - Math.exp(-me)) * .65), nome = esc(MB.apelido(goleador.n));
      const lst = S.comps[g.comp] && ["A", "B", "C"].includes(g.comp) && MB.artilheiros ? MB.artilheiros(S, g.comp) : [], topo = lst[0] && lst[0].n, dele = lst.find(x => x.id === goleador.id);
      if (dele && topo >= 4 && dele.n === topo - 1) por("art", "j", `Um gol de ${nome} e ele alcança a artilharia`, pr, goleador.id);
      else if (dele && topo >= 4 && dele.n === topo) por("art", "j", `${nome} está na ponta da artilharia: mais um gol dele`, pr, goleador.id);
      else if (hash("g" + g.id) % 3 === 0) por("gol", "j", `Gol de ${nome}`, pr, goleador.id);
    }
    if (p.d >= 8) por("gol2", "v2", "Você é favorito: vença por 2 gols ou mais", p.v2);
    // simples, sempre possiveis
    const base = [["s0", "s0", "Não leve gol", p.s0], ["g2", "g2", "Faça 2 gols ou mais", p.g2], ["ven", "v", casa ? "Vença em casa" : "Vença fora de casa", p.v], ["g1", "g1", "Faça pelo menos 1 gol", p.g1]];
    const de = hash("b" + g.id) % 3; for (let k = 0; k < 4; k++) { const b = base[k === 3 ? 3 : (de + k) % 3]; por(b[0], b[1], b[2], b[3]); }
    return L;
  };
  const gerar = (S, g) => {
    const A = estado(S), L = candidatos(S, g), bom = x => x.fixo || (x.p >= (x.c === "j" ? .2 : .36) && x.p <= .74), ult = A && A.ultK;
    const d = L.find(x => bom(x) && (x.fixo || x.k !== ult)) || L.filter(x => x.k !== ult).sort((a, b) => Math.abs(a.p - .5) - Math.abs(b.p - .5))[0] || L[L.length - 1];
    const o = { k: d.k, c: d.c, t: MB.artigos ? MB.artigos(d.t) : d.t, p: Math.round(d.p * 100) }; if (d.a != null) o.a = d.a; return o;
  };
  const valeJogo = (S, g) => !!g && !g.desafio && !MB._jogoSel && !!S.jogos[g.id] && g.comp !== "AMI" && (g.m === S.clubeId || g.v === S.clubeId);
  const desafio = (S, g) => {
    if (!valeJogo(S, g) || !estado(S)) return null;
    if (g.jogado) return g.des || null;
    if (g.des && g.des.cl !== S.clubeId) g.des = null;                      // trocou de clube (ou outro tecnico no mesmo save)
    if (g.des && g.des.a != null) { const j = S.jogadores[g.des.a]; if (!j || j.c !== S.clubeId || !(MB.dispNaData ? MB.dispNaData(S, j, g) : MB.disponivel(j))) g.des = null; }
    if (g.des && !["tab", "mata"].includes(g.des.k)) { const n = gerar(S, g); if (n.k === "tab" || n.k === "mata") g.des = null; }   // a tabela andou: a vitoria passou a valer mais
    if (!g.des) { g.des = gerar(S, g); g.des.cl = S.clubeId; }
    return g.des;
  };
  const cumpriu = (S, g, P, d, eu) => {
    const lado = g.m === eu ? 0 : 1, gp = lado ? g.gv : g.gm, gc = lado ? g.gm : g.gv;
    if (d.c === "v") return gp > gc; if (d.c === "i") return gp >= gc; if (d.c === "v2") return gp - gc >= 2;
    if (d.c === "g2") return gp >= 2; if (d.c === "g1") return gp >= 1; if (d.c === "s0") return gc === 0;
    if (d.c === "j") return P.gols.some(k => k.j === d.a && k.t === lado);
    if (d.c === "m") { const mm = MB.confrontoDoJogo(S, g); return !!mm && MB.decidirConfronto(S, mm.cf) === eu; }
    return false;
  };

  // ================= ganchos da logica =================
  const depOrig = MB.depoisDoMeuJogo;
  MB.depoisDoMeuJogo = function (S, g, P) {
    let d = null, eu = S && S.clubeId;
    try { d = desafio(S, g) || (g.des && g.des.cl === eu ? g.des : null); if (!d && valeJogo(S, g) && estado(S)) { d = null; } } catch (e) { console.error("album", e); }
    const r = depOrig.apply(this, arguments);
    try {
      if (g && !g.desafio && !MB._jogoSel && S.jogos[g.id] && g.comp !== "AMI" && estado(S)) {
        const A = S.album; if (d) { d.ok = cumpriu(S, g, P, d, eu); A.ultK = d.k; }
        A.j++; if (d && d.ok) A.des++;
        darPacote(S, A, g, d && d.ok);
      }
    } catch (e) { console.error("album", e); }
    return r;
  };
  const ntOrig = MB.novaTemporada;
  MB.novaTemporada = function (S) { const r = ntOrig.apply(this, arguments); try { fecharAno(S); } catch (e) { console.error("album", e); } return r; };

  MB.album = { estado, desafio, gerar, chance, candidatos, abrir, trocar, coladas, total, repetidas, naPag, fig, darPacote, pacote, POR, TROCA };
  if (typeof document === "undefined" || !MB.telas || !MB.app || !MB.ui) return;

  // ================= telas =================
  const S_ = () => MB.app.S, T = MB.telas, U = { pg: null };
  let tSalva;
  const salvar = () => { clearTimeout(tSalva); tSalva = setTimeout(() => { if (MB.app.S) MB.app.salvarAuto(); }, 800); };
  const IC = '<svg class="ic" viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 6c-2-1.600-5-2-9-2v14c4 0 7 .4 9 2 2-1.600 5-2 9-2V4c-4 0-7 .4-9 2Z"/><path d="M12 6v14"/></svg>';
  const ALVO = '<svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="2"><circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="5"/><circle cx="12" cy="12" r="1.200" fill="currentColor"/></svg>';
  const num = x => x.x ? "Extra" : "Nº " + (x.i + 1);
  const cartao = (S, x, cls = "") => {
    const [id, pos, ov, nome, nac] = x.f, c = C(S, x.pg.c), kit = MB.kitDe(c), j = S.jogadores[id] || { id, nac, n: nome, idade: 26 };
    return `<span class="al-fig ${x.b ? "bri" : ""} ${cls}" style="--c1:${kit.k1};--c2:${kit.k2}"><i class="al-topo"><b>${ov}</b><em>${pos}</em></i><span class="al-rosto">${MB.avatar(j, c, 70, { uid: "al" + x.i + (cls ? "n" : "") })}</span><b class="al-nome">${esc(nome)}</b><small>${esc(c.curto)}</small></span>`;
  };
  const vazio = (x, pode) => `<${pode ? `button onclick="MB.album.pedir(${x.i})" title="Trocar ${TROCA} repetidas por esta"` : "span"} class="al-fig falta"><i>${num(x)}</i><em>${x.f[1]}</em><b class="al-nome">${esc(x.f[3])}</b>${pode ? "<small>trocar</small>" : "<small>falta</small>"}</${pode ? "button" : "span"}>`;
  const barra = A => { const n = coladas(A), t = total(A); return `<div class="al-prog"><div><b>${n}</b><span>de ${t}</span><em>${Math.floor(100 * n / t)}%</em></div><div class="barra"><i style="width:${100 * n / t}%"></i></div></div>`; };

  const tela = () => {
    const S = S_(), A = estado(S); if (!A) return;
    const rep = repetidas(A), ex = A.ex && A.ex.c === S.clubeId, meu = A.pg.findIndex(p => p.c === S.clubeId);
    if (U.pg == null || (U.pg === "x" && !ex) || U.ano !== A.ano) U.pg = ex ? "x" : Math.max(0, meu);
    U.ano = A.ano;
    const pg = U.pg === "x" ? A.ex : A.pg[U.pg], c = C(S, pg.c), novas = new Set(A.novas || []);
    const figs = pg.f.map((_, k) => fig(A, U.pg === "x" ? "x" + k : U.pg * POR + k)), n = figs.filter(x => x.tem).length;
    const chip = (k, p, q) => `<button class="al-chip ${U.pg === k ? "ativo" : ""} ${q === POR ? "cheia" : ""}" onclick="MB.album.pagina(${k === "x" ? "'x'" : k})" title="${esc(C(S, p.c).curto)}: ${q} de ${POR}">${MB.ui.escudo(C(S, p.c), 26)}<small>${q}/${POR}</small></button>`;
    MB.ui.tela(`<div class="cab-tela"><h1>Álbum ${A.ano}</h1>${A.cheio ? '<span class="al-selo">Álbum completo</span>' : ""}</div>
      <div class="al-cab card">${barra(A)}<div class="al-rep"><b>${rep}</b><span>${rep === 1 ? "repetida" : "repetidas"}</span></div>
        ${A.pac.length ? `<button class="btn grande" onclick="MB.album.abrirProximo()">Abrir ${A.pac.length === 1 ? "o pacote" : `pacote (${A.pac.length})`}</button>` : `<p class="peq suave">${A.j ? "O próximo pacote vem no fim do próximo jogo." : "O primeiro pacote vem no fim do próximo jogo."}</p>`}
        ${rep >= TROCA && !A.cheio ? `<p class="al-dica">Você pode trocar ${TROCA} repetidas por uma que falta. Toque na vaga que quiser.</p>` : ""}</div>
      <div class="al-chips">${ex ? chip("x", A.ex, Object.keys(A.exTem).length) : ""}${A.pg.map((p, k) => chip(k, p, naPag(A, k))).join("")}</div>
      <div class="card al-pag ${n === POR ? "cheia" : ""}"><h3>${MB.ui.escudo(c, 26)} ${esc(c.curto)} <small class="suave">${n} de ${POR}${U.pg === "x" ? " · página extra do seu clube" : ""}</small>${n === POR ? '<span class="al-selo">Página completa</span>' : ""}</h3>
        <div class="al-figs">${figs.map(x => x.tem ? cartao(S, x, novas.has(x.i) ? "nova" : "") : vazio(x, !x.x && rep >= TROCA)).join("")}</div></div>
      <details class="card al-regras"><summary>Como funciona</summary><p class="peq">Todo jogo oficial do seu time dá um pacote com ${pacote(S)} figurinhas, ganhando ou perdendo. Se você cumprir o desafio do jogo, vêm ${pacote(S, true)}.</p>
        <p class="peq">Todas têm a mesma chance de sair, inclusive as brilhantes. ${TROCA} repetidas valem uma que falta. Os jogadores são os do começo do álbum: se alguém trocar de clube, a figurinha continua aqui.</p>${A.ex ? '<p class="peq">Seu clube não está na Série A, então ele tem uma página extra. Cada pacote traz uma figurinha dele, e essa página não conta para completar o álbum.</p>' : ""}
        <p class="peq">Cada temporada tem um álbum novo. Os antigos ficam na Galeria. O álbum não muda nada nos jogos.</p></details>`);
    const at = document.querySelector(".al-chip.ativo"), fx = at && at.parentNode; if (fx) fx.scrollLeft = at.offsetLeft - fx.offsetLeft - (fx.clientWidth - at.offsetWidth) / 2;
  };
  MB.album.tela = tela;
  MB.album.pagina = k => { U.pg = k; const y = window.scrollY; tela(); window.scrollTo(0, y); };
  const festa = (S, r) => r.cheio ? `<p class="al-festa"><b>Álbum completo!</b> As ${total(S.album)} figurinhas de ${S.album.ano} são suas. A taça já está na Galeria.</p>` : r.pags.length ? `<p class="al-festa"><b>Página completa:</b> ${r.pags.map(c => esc(C(S, c).curto)).join(", ")}</p>` : "";
  MB.album.pedir = i => {
    const S = S_(), A = estado(S), x = fig(A, i);
    MB.ui.modal(`<h2>Trocar repetidas</h2><p>Entregar ${TROCA} das suas ${repetidas(A)} repetidas e colar <b>${esc(x.f[3])}</b>, do ${esc(C(S, x.pg.c).curto)}?</p><div class="al-um">${cartao(S, x)}</div><div class="al-bts"><button class="btn grande" onclick="MB.album.confirmar(${i})">Trocar</button><button class="btn sec" onclick="MB.ui.fecharModal()">Agora não</button></div>`);
  };
  MB.album.confirmar = i => {
    const S = S_(), r = trocar(S, i); if (!r) return MB.ui.fecharModal(true);
    salvar(); MB.ui.fecharModal(true); MB.album.pagina(U.pg);
    if (r.cheio || r.pags.length) MB.ui.modal(`<h2>Colou!</h2>${festa(S, r)}<button class="btn grande" onclick="MB.ui.fecharModal()">Ver o álbum</button>`);
  };

  // ---- abrir o pacote: as figurinhas viram uma a uma; um toque mostra todas ----
  const fechado = p => `<button class="al-pacote" data-abre><span class="al-env"><b>MB</b><em>${p.f.length}</em></span><span><b>Abrir o pacote</b><small>${p.f.length} figurinhas</small></span></button>`;
  const revelar = (S, alvo, p, fim) => {
    const r = abrir(S, p); if (!r) return; salvar(); MB.app.atualizarMenu && !MB.partida.emAndamento() && MB.app.atualizarMenu();
    const A = S.album, q = r.novas.filter(Boolean).length;
    const ord = r.figs.map((i, k) => ({ x: fig(A, i), nova: r.novas[k] }));
    alvo.innerHTML = `<div class="al-abre">${ord.map(({ x, nova }, k) => `<span class="al-vira" style="--k:${k}"><span class="al-verso">MB</span><span class="al-frente">${cartao(S, x, "ab" + k)}<u class="${nova ? "nova" : ""}">${nova ? "Nova" : "Repetida"}</u></span></span>`).join("")}</div>
      <div class="al-saldo">${festa(S, r)}<p><b>${q === 0 ? "Só repetidas desta vez" : MB.pl(q, "nova", "novas")}</b> · álbum com ${coladas(A)} de ${total(A)}${repetidas(A) >= TROCA && !A.cheio ? ` · <span class="al-dica">você já pode trocar repetidas</span>` : ""}</p></div>`;
    const cx = alvo.querySelector(".al-abre"); cx.onclick = () => cx.classList.add("ja");
    if (fim) fim(r);
  };
  MB.album.abrirProximo = () => {
    const S = S_(), A = estado(S), p = A.pac[0]; if (!p) return;
    MB.ui.modal(`<h2>Pacote de figurinhas</h2><div id="al-area"></div><div class="al-bts" id="al-mais"></div>`, () => { if (MB.app.atual === "album") MB.album.pagina(U.pg); });
    revelar(S, document.getElementById("al-area"), p, () => {
      document.getElementById("al-mais").innerHTML = `${A.pac.length ? `<button class="btn grande" onclick="MB.album.abrirProximo()">Abrir outro (${A.pac.length})</button>` : ""}<button class="btn ${A.pac.length ? "sec" : "grande"}" onclick="MB.ui.fecharModal()">Ver o álbum</button>`;
    });
  };

  // ---- pos-jogo: desafio, pacote e o proximo jogo (chamado por partida.js) ----
  const cardDes = (d, rotulo = "Desafio do jogo") => `<div class="al-des"><span class="al-alvo">${ALVO}</span><span><small>${rotulo}</small><b>${d.t}</b></span></div>`;
  MB.album.posJogo = (g, res, fechar) => {
    try {
      const S = S_(), A = S && S.album, h2 = document.querySelector("#modal-conteudo h2"); if (!A || !h2 || g.desafio || MB._jogoSel) return;
      const p = A.pac.find(x => x.g === g.id), d = g.des; if (!p) return;
      const nx = res === "demitido" ? null : MB.proximoJogoDoClube(S, S.clubeId, S.data), dn = nx && desafio(S, nx), casa = nx && nx.m === S.clubeId, adv = nx && C(S, casa ? nx.v : nx.m);
      h2.insertAdjacentHTML("afterend", `<div class="al-pos">${d ? `<div class="al-des ${d.ok ? "ok" : "nao"}"><span class="al-alvo">${d.ok ? "✓" : ALVO}</span><span><small>${d.ok ? "Desafio cumprido: 3 figurinhas a mais" : "Desafio: não deu desta vez"}</small><b>${d.t}</b></span></div>` : ""}
        <div id="al-area">${fechado(p)}</div>
        ${nx ? `<div class="al-prox"><div>${MB.ui.escudo(adv, 40)}<span><small>${esc(MB.COMP_CURTO[nx.comp] || MB.COMP_NOMES[nx.comp] || "")} · ${MB.DIAS[MB.diaSemana(nx.data)]}, ${MB.fmtData(nx.data).split(" ").slice(0, 2).join(" ")}</small><b>Próximo: ${esc(adv.curto)}, ${nx.neutro ? "campo neutro" : casa ? "em casa" : "fora"}</b>${dn ? `<em>${dn.t}</em>` : ""}</span></div>
          <button class="btn grande" id="al-ir">Próximo jogo</button></div>` : ""}</div>`);
      const area = document.getElementById("al-area"); area.querySelector("[data-abre]").onclick = () => revelar(S, area, p);
      const ir = document.getElementById("al-ir");
      if (ir) ir.onclick = () => { MB.ui.fecharModal(true); fechar(); const s = S_(); if (s && !(s.festa && s.festa.length) && MB.app.atual === "painel") MB.app.continuar(); };   // titulo ou fase decisiva: a festa vem antes
      const ok = document.getElementById("pj-ok"); if (ok) ok.textContent = "Voltar ao Início";
    } catch (e) { console.error("album", e); }
  };

  // ---- pre-jogo: desafio e o botao de jogar logo no alto ----
  const preOrig = T.preJogo;
  T.preJogo = function (g) {
    const r = preOrig.apply(this, arguments);
    try {
      const d = desafio(S_(), g), sep = document.querySelector("#tela .card .linha-sep"), ir = document.getElementById("pj-ir");
      if (d && sep && ir) {
        sep.insertAdjacentHTML("beforebegin", `<div class="al-pre">${cardDes(d, `Desafio do jogo · vale ${pacote(S_(), true)} figurinhas em vez de ${pacote(S_())}`)}<button class="btn grande" id="al-joga">Bola rolando!</button></div>`);
        document.getElementById("al-joga").onclick = () => ir.click();
      }
    } catch (e) { console.error("album", e); }
    return r;
  };

  // ---- menu, Inicio e Galeria ----
  const irOrig = MB.app.irPara;
  MB.app.irPara = k => {
    if (k === "album") { if (MB.partida.emAndamento()) return MB.ui.aviso("A partida está em andamento."); irOrig("album"); U.pg = null; return tela(); }
    const r = irOrig(k);
    if (k === "galeria") try {
      const S = S_(), L = (S.albuns || []).slice(), A = S.album; if (A && A.j) L.push({ ano: A.ano, n: coladas(A), t: total(A), cheio: !!A.cheio, at: true });
      const h = document.querySelector("#tela h1");
      if (h && L.length) h.parentNode.insertAdjacentHTML("beforeend", `<div class="card al-gal"><h3>Álbuns de figurinhas</h3><div>${L.reverse().map(x => `<${x.at ? `button onclick="MB.app.irPara('album')"` : "span"} class="${x.cheio ? "cheio" : ""}">${IC}<b>${x.ano}</b><small>${x.cheio ? "completo" : `${x.n} de ${x.t}`}</small></${x.at ? "button" : "span"}>`).join("")}</div></div>`);
    } catch (e) { console.error("album", e); }
    return r;
  };
  const menuOrig = MB.app.atualizarMenu;
  MB.app.atualizarMenu = () => {
    menuOrig();
    const ref = document.querySelector('#menu button[data-k="craques"]') || document.querySelector('#menu button[data-k="tabelas"]');
    if (!ref || document.querySelector('#menu button[data-k="album"]')) return;
    const b = document.createElement("button"), A = S_() && S_().album, n = A ? A.pac.length : 0;
    b.dataset.k = "album"; b.className = MB.app.atual === "album" ? "ativo" : "";
    b.innerHTML = `${IC}<span>Álbum</span>${n ? `<span class="badge">${n}</span>` : ""}`;
    b.onclick = () => MB.app.irPara("album");
    ref.after(b);
  };
  const painelOrig = T.painel;
  T.painel = function () {
    const r = painelOrig.apply(this, arguments);
    try {
      const S = S_(), A = estado(S), conf = document.querySelector("#tela .grade.g21 .confronto"), nx = MB.proximoJogoDoClube(S, S.clubeId, S.data), d = nx && desafio(S, nx);
      if (conf && d) { const bt = conf.parentNode.querySelector(".btn.grande"); if (bt) bt.parentNode.insertAdjacentHTML("beforebegin", cardDes(d)); }
      const alvo = document.querySelector("#tela .grade.g21 .card-dir");
      if (A && A.j && alvo) alvo.insertAdjacentHTML("afterend", `<div class="card al-res clicavel" onclick="MB.app.irPara('album')"><h3>Álbum ${A.ano}</h3>${barra(A)}${A.pac.length ? `<p class="al-dica">${MB.pl(A.pac.length, "pacote")} para abrir</p>` : ""}</div>`);
    } catch (e) { console.error("album", e); }
    return r;
  };
})();
