// Copa Sao Paulo de Futebol Junior ("Copinha"), sub-20, de 2 a 25 de janeiro (aniversario da cidade de Sao Paulo).
// O time profissional nao joga: a copa roda em segundo plano, sem motor de partida, e mostra quem tem base forte.
// Formato (edicao 2026, a 56a): 128 clubes, 32 grupos de 4 em turno unico (passam 2), depois mata-mata em jogo unico
// com penaltis no empate. Em 2026 o resultado e o real: Cruzeiro campeao, 2 x 1 no Sao Paulo, no Pacaembu.
var MB = globalThis.MB = globalThis.MB || {};

(() => {
  const CRUZEIRO = 2833, SAO_PAULO = 9442;
  const DATAS = { grupos: ["01-02", "01-05", "01-08"], fases: [["2ª fase", "01-11"], ["3ª fase", "01-13"], ["Oitavas de final", "01-15"], ["Quartas de final", "01-18"], ["Semifinal", "01-21"], ["Final", "01-25"]] };
  const qb = (S, c) => MB.qBase ? MB.qBase(S.clubes[c]) : 4;
  const nome = (S, c) => (S.clubes[c] && S.clubes[c].curto) || "?";
  const poisson = l => { let k = 0, p = Math.exp(-l), s = p; const u = MB.rnd(); while (u > s && k < 9) { k++; p *= l / k; s += p; } return k; };

  // os 128 (ou 64): Series A, B e C, depois os paulistas, depois o resto por reputacao
  const participantes = S => {
    const br = Object.values(S.clubes).filter(c => c.pais === "Brasil");
    const uf = c => (MB.ufDoClube ? MB.ufDoClube(c) : "");
    const peso = c => ("ABC".includes(c.div) ? 0 : uf(c) === "SP" ? 1 : 2);
    const lista = br.sort((a, b) => peso(a) - peso(b) || b.rep - a.rep).map(c => c.id);
    const n = lista.length >= 128 ? 128 : lista.length >= 64 ? 64 : 32;
    return lista.slice(0, n);
  };

  MB.criarCopinha = (S, ano) => {
    const cl = participantes(S), nG = cl.length / 4;
    // potes pela qualidade da base; em 2026 Cruzeiro no 1o grupo e Sao Paulo no ultimo (lados opostos da chave)
    const ord = cl.slice().sort((a, b) => qb(S, b) - qb(S, a) || S.clubes[b].rep - S.clubes[a].rep);
    const potes = [0, 1, 2, 3].map(k => MB.shuffle(ord.slice(k * nG, k * nG + nG)));
    const real = ano === 2026 && cl.includes(CRUZEIRO) && cl.includes(SAO_PAULO);
    if (real) for (const [c, alvo] of [[CRUZEIRO, 0], [SAO_PAULO, nG - 1]]) {
      const p = potes.find(x => x.includes(c)), i = p.indexOf(c);
      [p[i], p[alvo]] = [p[alvo], p[i]];
    }
    const grupos = [];
    for (let g = 0; g < nG; g++) {
      const cs = [potes[0][g], potes[1][g], potes[2][g], potes[3][g]];
      const jogos = [[[0, 1], [2, 3]], [[0, 2], [1, 3]], [[0, 3], [1, 2]]].flatMap((r, k) => r.map(([x, y]) => ({ d: `${ano}-${DATAS.grupos[k]}`, m: cs[x], v: cs[y] })));
      grupos.push({ nome: g < 26 ? "ABCDEFGHIJKLMNOPQRSTUVWXYZ"[g] : "A" + "ABCDEFGHIJKLMNOPQRSTUVWXYZ"[g - 26], clubes: cs, jogos });
    }
    S.copinha = { ano, edicao: ano - 1970, real, clubes: cl, grupos, fases: [], campeao: null, vice: null, avisos: {} };
    criarGarotos(S);
  };

  const tabelaGrupo = g => {
    const t = {};
    for (const c of g.clubes) t[c] = { c, p: 0, j: 0, v: 0, gp: 0, gc: 0, r: MB.rnd() };
    for (const x of g.jogos) if (x.gm != null) {
      const a = t[x.m], b = t[x.v];
      a.j++; b.j++; a.gp += x.gm; a.gc += x.gv; b.gp += x.gv; b.gc += x.gm;
      if (x.gm > x.gv) { a.p += 3; a.v++; } else if (x.gm < x.gv) { b.p += 3; b.v++; } else { a.p++; b.p++; }
    }
    return Object.values(t).sort((a, b) => b.p - a.p || (b.gp - b.gc) - (a.gp - a.gc) || b.gp - a.gp || b.v - a.v || a.r - b.r);
  };
  MB.copinhaTabela = tabelaGrupo;

  const jogar = (S, x, mata, final) => {
    const K = S.copinha;
    const fa = qb(S, x.m) + MB.rnd() * 2.5, fb = qb(S, x.v) + MB.rnd() * 2.5;
    x.gm = poisson(2.6 * fa / (fa + fb)); x.gv = poisson(2.6 * fb / (fa + fb));
    if (K.real) {   // 2026: o caminho real do Cruzeiro e do Sao Paulo ate a final
      if (final) { x.gm = x.m === CRUZEIRO ? 2 : 1; x.gv = x.v === CRUZEIRO ? 2 : 1; }
      else for (const c of [CRUZEIRO, SAO_PAULO]) {
        if (x.m === c && x.gm <= x.gv) x.gm = x.gv + 1;
        if (x.v === c && x.gv <= x.gm) x.gv = x.gm + 1;
      }
    }
    if (mata && x.gm === x.gv) {
      x.pm = 3 + MB.rint(0, 2); x.pv = x.pm + (MB.rnd() < fb / (fa + fb) ? 1 : -1);
      if (x.pv < 0) x.pv = 0;
    }
    golsGarotos(S, x);
    x.venc = !mata ? null : x.gm > x.gv || (x.gm === x.gv && x.pm > x.pv) ? x.m : x.v;
  };

  // ---------- garotos da Copinha: os destaques de cada base, que o usuario pode levar para o time dele ----------
  // Ficam guardados em S.copinha.garotos [{j: jogador completo, c: clube, g: gols, jg: jogos}] e so entram no mundo quando alguem contrata.
  // Atleta da base ainda nao tem contrato profissional: pode assinar em qualquer epoca, mesmo com a janela fechada.
  const PESO_GOL = { ATA: 5, PD: 3, PE: 3, MEI: 2.5, MC: 1.2, VOL: .6, LD: .5, LE: .5, ZAG: .5, GOL: 0 };
  const criarGarotos = S => {
    const K = S.copinha; K.garotos = [];
    for (const c of K.clubes) {
      const n = c === S.clubeId ? 5 : qb(S, c) >= 8 ? 3 : qb(S, c) >= 5 ? 2 : 1, pos = MB.shuffle(["ZAG", "MC", "ATA", "VOL", "LD", "LE", "MEI", "GOL", "PD", "PE", "ATA", "MEI"]);
      for (let k = 0; k < n; k++) {
        const j = MB.garotoBase(S, S.clubes[c], pos[k]); j.i = MB.rint(16, 19); j.copinha = K.ano;
        delete S.jogadores[j.id]; S.porClube[c] = S.porClube[c].filter(id => id !== j.id);   // fica fora do elenco ate assinar
        K.garotos.push({ j, c, g: 0, jg: 0 });
      }
    }
  };
  const golsGarotos = (S, x) => {
    for (const [c, n] of [[x.m, x.gm], [x.v, x.gv]]) {
      const l = (S.copinha.garotos || []).filter(g => g.c === c); if (!l.length) continue;
      for (const g of l) g.jg++;
      for (let k = 0; k < n; k++) if (MB.chance(.3 + .14 * l.length)) { const g = MB.weighted(l.map(g => [PESO_GOL[g.j.p] * (1 + MB.pot(g.j) / 100), g]).concat([[.4, null]])); if (g) g.g++; }
    }
  };
  // save antigo, com a Copinha ja jogada: cria os garotos e distribui os gols que cada time fez
  MB.garantirGarotos = S => {
    const K = S && S.copinha; if (!K || K.garotos || !MB.garotoBase) return;
    criarGarotos(S);
    for (const x of K.grupos.flatMap(g => g.jogos).concat(K.fases.flatMap(f => f.jogos))) if (x.gm != null) golsGarotos(S, x);
  };
  // potencial: faixa do observador, que erra; depois de 3 dias observando fica exato. No proprio clube e sempre exato.
  const faixa = (S, g) => { const p = MB.pot(g.j); if (g.c === S.clubeId || (g.obs && g.obs <= S.data)) return [p, p]; const e = 7, d = (g.j.id * 7919) % (2 * e + 1) - e; return [Math.max(35, Math.min(p, p + d - e)), Math.min(97, Math.max(p, p + d + e))]; };
  const meio = (S, g) => { const [a, b] = faixa(S, g); return (a + b) / 2; };
  // o clube dono tem a avaliacao dele (erra ate 4 pontos): observar o garoto nao muda o preco, e da para achar pechincha
  const preco = (S, g) => { const p = MB.pot(g.j) + (g.j.id * 104729) % 9 - 4, v = 3e5 * Math.pow(1.15, p - 60) * (1 + Math.min(.5, g.g * .06)) * (.7 + qb(S, g.c) / 18); return Math.max(5e4, v > 1e6 ? Math.round(v / 1e5) * 1e5 : Math.round(v / 1e4) * 1e4); };
  const salario = g => Math.max(5000, MB.salario(g.j));
  MB.copinhaOferta = (S, g) => ({ preco: g.c === S.clubeId ? 0 : preco(S, g), sal: salario(g) });
  MB.assinarGaroto = (S, id) => {
    const K = S.copinha, g = K && (K.garotos || []).find(x => x.j.id === id), eu = S.clubes[S.clubeId]; if (!g || !eu) return { ok: false, msg: "Esse garoto já acertou com outro clube." };
    const casa = g.c === S.clubeId, of = MB.copinhaOferta(S, g), dono = S.clubes[g.c], j = g.j;
    if (MB.elenco(S, S.clubeId).length >= 40) return { ok: false, msg: "Elenco cheio (máximo 40). Venda, empreste ou rescinda com alguém antes." };
    if (!casa && of.preco > eu.caixa) return { ok: false, msg: `Falta dinheiro: o ${dono.curto} pede ${MB.dinheiro(of.preco)} e o caixa tem ${MB.dinheiro(eu.caixa)}.` };
    if (!casa && eu.rep < dono.rep * .5 && meio(S, g) >= 72) return { ok: false, msg: `${j.n} prefere ficar no ${dono.curto}: só troca por um clube do mesmo tamanho.` };
    if (!casa) { eu.caixa -= of.preco; dono.caixa += of.preco; }
    K.garotos = K.garotos.filter(x => x !== g);
    j.c = S.clubeId; j.sal = of.sal; j.contrato = S.ano + 3; j.moral = 90; j.desde = S.ano;
    S.jogadores[j.id] = j; (S.porClube[S.clubeId] = S.porClube[S.clubeId] || []).push(j.id); (K.levei = K.levei || []).push(j.id);
    MB.noticia(S, casa ? "promocao" : "transferencia", casa ? `${eu.curto} promove ${j.n}, destaque da Copinha` : `${eu.curto} contrata ${j.n}, revelação da Copinha`,
      casa ? `O garoto de ${j.i} anos sobe para o elenco profissional.` : `O ${eu.curto} pagou ${MB.dinheiro(of.preco)} ao ${dono.curto} pelo garoto de ${j.i} anos.`, { jogador: j.id, clube: S.clubeId });
    return { ok: true, msg: casa ? `${j.n} subiu para o profissional! Contrato até ${j.contrato}.` : `${j.n} é do ${eu.curto}! Contrato até ${j.contrato}.`, id: j.id };
  };
  // virada do ano: quem ninguem levou e tem futuro sobe no proprio clube e passa a aparecer no mercado
  const sobrou = S => {
    const K = S.copinha; if (!K || !K.garotos) return;
    for (const g of K.garotos) if (g.c !== S.clubeId && S.clubes[g.c] && MB.pot(g.j) >= 76 && MB.elenco(S, g.c).length < 36) { const j = g.j; j.i++; j.c = g.c; j.contrato = S.ano + 2; S.jogadores[j.id] = j; S.porClube[g.c].push(j.id); }
    K.garotos = [];
  };
  const avisar = (S, titulo, abre) => {
    const K = S.copinha, l = (K.garotos || []).filter(g => g.c !== S.clubeId && MB.copinhaOferta(S, g).preco <= S.clubes[S.clubeId].caixa).sort((a, b) => meio(S, b) + b.g * 1.5 - meio(S, a) - a.g * 1.5).slice(0, 4), meu = (K.garotos || []).filter(g => g.c === S.clubeId).sort((a, b) => MB.pot(b.j) - MB.pot(a.j))[0];
    if (!l.length && !meu) return;
    MB.mensagem(S, "Coordenador da base", titulo, `${abre} ${l.length ? `Cabem no nosso caixa: ${l.map(g => `${g.j.n} (${g.j.p}, ${g.j.i} anos, ${nome(S, g.c)}${g.g ? `, ${g.g} ${g.g > 1 ? "gols" : "gol"}` : ""})`).join("; ")}.` : ""}${meu ? ` Da nossa base, o melhor é ${meu.j.n} (${meu.j.p}).` : ""}`);
    S.caixaEntrada[0].copinha = 1;
  };
  MB._copinhaGarotos = { faixa, meio, sobrou };   // telas e testes

  const proxFase = S => {
    const K = S.copinha, k = K.fases.length;
    let vivos;
    if (k === 0) {
      vivos = [];
      for (let g = 0; g < K.grupos.length; g += 2) {
        const a = tabelaGrupo(K.grupos[g]), b = tabelaGrupo(K.grupos[g + 1]);
        K.grupos[g].final = a.map(x => x.c); K.grupos[g + 1].final = b.map(x => x.c);
        vivos.push(a[0].c, b[1].c, b[0].c, a[1].c);
      }
    } else vivos = K.fases[k - 1].jogos.map(x => x.venc);
    // mesmo tamanho da chave: com 64 ou 32 participantes a copa comeca mais adiante
    const nomes = DATAS.fases.slice(DATAS.fases.length - Math.log2(vivos.length));
    const [nomeF, dia] = nomes[0];
    const jogos = [];
    for (let i = 0; i < vivos.length; i += 2) jogos.push({ d: `${K.ano}-${dia}`, m: vivos[i], v: vivos[i + 1] });
    K.fases.push({ nome: nomeF, jogos });
  };

  const noticias = (S, fase) => {
    const K = S.copinha, eu = S.clubeId;
    const minha = fase.jogos.find(x => x.m === eu || x.v === eu);
    if (minha && ["Quartas de final", "Semifinal", "Final"].includes(fase.nome)) {
      const ganhou = minha.venc === eu, adv = nome(S, minha.m === eu ? minha.v : minha.m);
      if (fase.nome === "Final") return;
      MB.mensagem(S, "Coordenador da base", ganhou ? `Copinha: nossa base passou ${fase.nome === "Semifinal" ? "da semifinal e está na final" : "das quartas"}!` : `Copinha: a base parou ${fase.nome === "Semifinal" ? "na semifinal" : "nas quartas"}`,
        ganhou ? `Os garotos venceram o ${adv}. Vale acompanhar de perto: tem gente aí pronta para subir.` : `Perdemos para o ${adv}, mas a campanha mostrou que a base está trabalhando bem.`);
    }
    // uma zebra por edicao: base fraca eliminando base forte no mata-mata
    if (!K.avisos.zebra) {
      const z = fase.jogos.find(x => { const p = x.venc === x.m ? x.v : x.m; return qb(S, x.venc) <= 3 && qb(S, p) >= 8; });
      if (z) {
        K.avisos.zebra = true;
        const p = z.venc === z.m ? z.v : z.m;
        MB.noticia(S, "base", `Zebra na Copinha: ${nome(S, z.venc)} elimina o ${nome(S, p)}`, `Pela ${fase.nome.toLowerCase()} da Copa São Paulo de Futebol Júnior, o ${nome(S, z.venc)} venceu ${z.m === z.venc ? `por ${z.gm} x ${z.gv}` : `por ${z.gv} x ${z.gm}`}${z.pm != null ? " nos pênaltis" : ""} e despachou a forte base do ${nome(S, p)}.`, { clube: z.venc });
      }
    }
  };

  // joga tudo o que estiver marcado ate a data d (inclusive) e avanca as fases
  MB.copinhaAte = (S, d) => {
    const K = S.copinha;
    if (!K || K.campeao != null) return;
    for (let guarda = 0; guarda < 12; guarda++) {
      let algo = false;
      for (const g of K.grupos) for (const x of g.jogos) if (x.gm == null && x.d <= d) { jogar(S, x, false); algo = true; }
      const f = K.fases[K.fases.length - 1];
      if (f) for (const x of f.jogos) if (x.gm == null && x.d <= d) { jogar(S, x, true, f.nome === "Final"); algo = true; }
      const gruposOk = K.grupos.every(g => g.jogos.every(x => x.gm != null));
      const faseOk = f && f.jogos.every(x => x.gm != null);
      if (gruposOk && !K.fases.length) { avisar(S, "Copinha: garotos para ficar de olho", "Acabou a fase de grupos da Copinha e já dá para escolher."); proxFase(S); continue; }
      if (faseOk) {
        noticias(S, f);
        if (f.jogos.length === 1) { fim(S, f.jogos[0]); return; }
        proxFase(S); continue;
      }
      if (!algo) return;
    }
  };

  const fim = (S, x) => {
    const K = S.copinha;
    K.campeao = x.venc; K.vice = x.venc === x.m ? x.v : x.m;
    const pl = x.venc === x.m ? `${x.gm} x ${x.gv}` : `${x.gv} x ${x.gm}`;
    (S.copinhaHist = S.copinhaHist || []).push({ ano: K.ano, edicao: K.edicao, campeao: K.campeao, vice: K.vice, placar: pl + (x.pm != null ? " (pên.)" : "") });
    const titulos = S.copinhaHist.filter(h => h.campeao === K.campeao).length;
    MB.noticia(S, "base", `${nome(S, K.campeao)} é campeão da Copa São Paulo de Futebol Júnior`,
      `No aniversário da cidade de São Paulo, o ${nome(S, K.campeao)} venceu o ${nome(S, K.vice)} por ${pl}${x.pm != null ? " nos pênaltis" : ""} na final ${K.real ? "no Pacaembu " : ""}e levou a ${K.edicao}ª Copinha${K.real ? ", o 2º título do clube na competição" : titulos > 1 ? `, o ${titulos}º título do clube no jogo` : ""}. Sinal de base forte: vale ficar de olho nesses garotos.`, { clube: K.campeao });
    if (K.campeao === S.clubeId) MB.mensagem(S, "Coordenador da base", "Somos campeões da Copinha!", `A base venceu o ${nome(S, K.vice)} na final (${pl}). É título do clube e vitrine para os garotos: alguns já estão prontos para treinar com o profissional.`);
    else if (K.vice === S.clubeId) MB.mensagem(S, "Coordenador da base", "Vice-campeões da Copinha", `Perdemos a final para o ${nome(S, K.campeao)}, mas chegar à decisão mostra a força da nossa base.`);
    avisar(S, "Copinha: hora de contratar os destaques", "A Copinha acabou. Os garotos podem assinar com a gente até dezembro, mesmo com a janela fechada.");
  };

  // liga a Copinha na criacao de cada temporada e no avanco dos dias
  const criarTempOrig = MB.criarTemporada;
  MB.criarTemporada = function (S, ano) {
    const r = criarTempOrig.apply(this, arguments);
    try { sobrou(S); MB.criarCopinha(S, ano); MB.copinhaAte(S, S.data && S.data.slice(0, 4) === String(ano) ? S.data : `${ano}-01-05`); } catch (e) { console.warn("copinha", e); }
    return r;
  };
  const fimDiaOrig = MB.fimDoDia;
  MB.fimDoDia = function (S) {
    const r = fimDiaOrig.apply(this, arguments);
    try { if (S.copinha && !S.copinha.campeao) MB.copinhaAte(S, S.data); } catch (e) { console.warn("copinha", e); }
    return r;
  };
  // saves antigos: cria a edicao do ano se ainda estamos em janeiro
  MB.garantirCopinha = S => {
    if (!S || S.copinha && S.copinha.ano === S.ano) return;
    if (S.data && S.data <= `${S.ano}-01-25`) { MB.criarCopinha(S, S.ano); MB.copinhaAte(S, S.data); }
  };

  // ---------- tela ----------
  const estrelas = p => p >= 86 ? 5 : p >= 80 ? 4 : p >= 73 ? 3 : p >= 65 ? 2 : 1;
  const htmlPot = (S, g) => { const [a, b] = faixa(S, g).map(estrelas); return `<span class="estrelas" title="${a === b ? `Potencial: ${a} de 5 estrelas` : `Estimativa: de ${a} a ${b} estrelas. Observe para ter certeza.`}">${"★".repeat(a)}${b > a ? `<i class="rd-faixa">${"★".repeat(b - a)}</i>` : ""}${"☆".repeat(5 - b)}</span>`; };
  // as posicoes mais carentes do elenco aparecem marcadas
  const carencia = S => { const n = {}; for (const j of MB.elenco(S, S.clubeId)) n[j.p] = (n[j.p] || 0) + 1; return new Set(Object.entries(MB.MINIMO_POS || {}).filter(([p, q]) => (n[p] || 0) <= q).map(([p]) => p)); };
  const htmlGarotos = S => {
    const K = S.copinha, esc = MB.esc, eu = S.clubes[S.clubeId], falta = carencia(S), todos = K.garotos || [];
    const l = todos.filter(g => (!filtro.pos || g.j.p === filtro.pos) && (!filtro.quem || (filtro.quem === "meu" ? g.c === S.clubeId : filtro.quem === "cabe" ? MB.copinhaOferta(S, g).preco <= eu.caixa : filtro.quem === "falta" ? falta.has(g.j.p) : g.obs)))
      .sort((a, b) => meio(S, b) + b.g * 1.2 - meio(S, a) - a.g * 1.2);
    const op = (v, t, x) => `<option value="${v}" ${v === x ? "selected" : ""}>${t}</option>`;
    return `<div class="card"><h3>Garotos da Copinha ${K.ano}</h3><p class="peq suave" style="margin:0 0 10px">Toque em um garoto para ver os atributos e levar para o seu time. Eles podem assinar em qualquer época do ano, mesmo com a janela fechada. Em dezembro, quem sobrar segue a vida no próprio clube. Caixa: <b>${MB.dinheiro(eu.caixa)}</b></p>
      <div class="linha-ctrl cop-filtros"><label>Posição<select onchange="MB.copinhaFiltro('pos',this.value)">${op("", "Todas", filtro.pos)}${MB.POS_ORDEM.map(p => op(p, `${p}${falta.has(p) ? " (falta no elenco)" : ""}`, filtro.pos)).join("")}</select></label>
      <label>Mostrar<select onchange="MB.copinhaFiltro('quem',this.value)">${[["", "Todos os garotos"], ["cabe", "Cabem no meu caixa"], ["falta", "Posições em que falta gente"], ["meu", "Da minha base"], ["obs", "Que estou observando"]].map(([v, t]) => op(v, t, filtro.quem)).join("")}</select></label></div>
      <div class="cop-lista">${l.slice(0, 60).map(g => { const o = MB.copinhaOferta(S, g), casa = g.c === S.clubeId; return `<button class="cop-g ${casa ? "meu" : ""}" onclick="MB.copinhaGaroto(${g.j.id})"><span class="pos ${g.j.p}">${g.j.p}</span><span class="cop-n"><b>${esc(g.j.n)}</b><small>${MB.ui.escudo(S.clubes[g.c], 16)} ${esc(nome(S, g.c))} · ${g.j.i} anos${falta.has(g.j.p) ? " · <em>falta no elenco</em>" : ""}</small></span><span class="cop-d">${htmlPot(S, g)}<small>${g.jg} ${g.jg === 1 ? "jogo" : "jogos"}${g.g ? ` · ${g.g} ${g.g > 1 ? "gols" : "gol"}` : ""}</small></span><b class="cop-p">${casa ? "da casa" : MB.dinheiro(o.preco)}</b></button>`; }).join("") || `<p class="suave">${todos.length ? "Nenhum garoto com esse filtro." : "Os garotos desta edição já seguiram a vida. A próxima Copinha começa em 2 de janeiro."}</p>`}</div>${l.length > 60 ? `<p class="peq suave">Mostrando os 60 melhores de ${l.length}. Use o filtro de posição para ver mais.</p>` : ""}</div>`;
  };
  const voltar = () => MB.telas.tabelas("COPINHA");
  MB.copinhaAba = a => { aba = a; voltar(); };
  MB.copinhaFiltro = (k, v) => { filtro[k] = v; voltar(); };
  MB.abrirCopinha = () => { aba = "garotos"; if (MB.app.S && MB.ui.fecharModal) MB.ui.fecharModal(true); MB.app.irPara("tabelas"); voltar(); };
  MB.copinhaGaroto = id => {
    const S = MB.app.S, g = (S.copinha.garotos || []).find(x => x.j.id === id); if (!g) return;
    const j = g.j, esc = MB.esc, casa = g.c === S.clubeId, o = MB.copinhaOferta(S, g), dono = S.clubes[g.c], certo = casa || (g.obs && g.obs <= S.data);
    const ks = Object.keys(MB.AT).map((k, i) => ({ k, n: MB.AT_NOMES[i], v: MB.attr(j, k) })).filter(a => j.p === "GOL" ? !["final", "drible", "cruz", "longe", "falta", "penalti"].includes(a.k) : !["reflexos", "maos", "umx1"].includes(a.k)).sort((a, b) => b.v - a.v);
    const rival = MB.elenco(S, S.clubeId).filter(x => x.p === j.p).sort((a, b) => MB.ovr(b) - MB.ovr(a)).slice(0, 3);
    MB.ui.modal(`<h2 style="margin-bottom:2px"><span class="pos ${j.p}">${j.p}</span> ${esc(j.n)}</h2><p class="suave" style="margin:0 0 12px">${MB.ui.escudo(dono, 18)} Base do ${esc(dono.curto)} · ${j.i} anos · pé ${{ D: "direito", E: "esquerdo", A: "ambos" }[j.pe] || "direito"}</p>
      <div class="kpis cop-k"><div title="${MB.NIVEL_DICA || ""}"><span>Nível hoje</span><b>${MB.ovr(j)}</b></div><div><span>Potencial</span><b>${htmlPot(S, g)}</b></div><div><span>Na Copinha</span><b class="peq">${g.jg} j · ${g.g} g</b></div></div>
      <p class="peq suave">${certo ? "Potencial confirmado." : g.obs ? `O observador entrega a avaliação em ${MB.fmtData(g.obs)}.` : "A parte apagada das estrelas é incerta. Observe por 3 dias, de graça, para saber o potencial exato."}</p>
      <h3>Pontos fortes</h3><div class="atrib">${ks.slice(0, 8).map(a => `<div><span>${a.n}</span><span><b class="at ${a.v >= 16 ? "a4" : a.v >= 13 ? "a3" : a.v >= 9 ? "a2" : "a1"}">${a.v}</b></span></div>`).join("")}</div>
      <p class="peq suave" style="margin-top:10px">${rival.length ? `No seu elenco, nesta posição: ${rival.map(x => `${esc(MB.apelido(x.n))} (${MB.ovr(x)})`).join(", ")}.` : "Você não tem ninguém nesta posição."} Garoto evolui jogando: dê minutos a ele.</p>
      <p>${casa ? "Já é da sua base: subir não custa nada." : `O ${esc(dono.curto)} pede <b>${MB.dinheiro(o.preco)}</b>.`} Salário de <b>${MB.dinheiro(o.sal)}</b>/mês, contrato de 3 anos.</p>
      <div class="linha-ctrl"><button class="btn" id="cop-ok">${casa ? "Subir para o profissional" : "Contratar"}</button>${certo || g.obs ? "" : '<button class="btn sec" id="cop-obs">Observar por 3 dias</button>'}</div><p id="cop-res" role="status"></p>`);
    document.getElementById("cop-ok").onclick = () => { const r = MB.assinarGaroto(S, id); if (!r.ok) { document.getElementById("cop-res").textContent = r.msg; return; } MB.app.salvarAuto(); MB.ui.fecharModal(true); MB.app.atualizarTopo(); voltar(); MB.ui.aviso(r.msg); };
    const b = document.getElementById("cop-obs"); if (b) b.onclick = () => { g.obs = MB.addDias(S.data, 3); MB.app.salvarAuto(); voltar(); MB.copinhaGaroto(id); };
  };
  let aba = "garotos", filtro = { pos: "", quem: "" };
  MB.htmlCopinha = S => {
    MB.garantirGarotos(S);
    const K = S.copinha, C = c => S.clubes[c], esc = MB.esc, eu = S.clubeId;
    const esc20 = c => (MB.ui && MB.ui.escudo ? MB.ui.escudo(C(c), 18) + " " : "");
    const hist = (S.copinhaHist || []).slice().reverse();
    const cab = `<div class="card"><h3>Copa São Paulo de Futebol Júnior${K ? ` · ${K.edicao}ª edição (${K.ano})` : ""}</h3>
      <p class="peq suave" style="margin:0">Torneio <b>sub-20</b> da base, de 2 a 25 de janeiro, com a final no aniversário da cidade de São Paulo. <b>Não conta para o time profissional</b>: serve para você achar garotos para o seu time. ${K ? `${K.clubes.length} clubes em ${K.grupos.length} grupos de 4; passam os 2 melhores; depois mata-mata em jogo único, com pênaltis no empate.` : ""}</p></div>`;
    if (!K) return cab + `<div class="card"><p class="suave">A próxima Copinha começa em 2 de janeiro.</p></div>`;
    const abas = `<div class="abas mini"><button class="${aba === "garotos" ? "ativo" : ""}" onclick="MB.copinhaAba('garotos')">Garotos para contratar</button><button class="${aba === "jogos" ? "ativo" : ""}" onclick="MB.copinhaAba('jogos')">Jogos e grupos</button></div>`;
    if (aba === "garotos") return abas + htmlGarotos(S);
    let h = abas + cab;
    if (K.campeao != null) h += `<div class="card" style="background:${C(K.campeao).cor1};color:${MB.textoSobre ? MB.textoSobre(C(K.campeao).cor1) : "#fff"}"><h2 style="margin:0">${MB.ic ? MB.ic("trofeu", 24) : "🏆"} ${esc(C(K.campeao).curto)} é campeão da Copinha ${K.ano}!</h2><div class="peq">Vice: ${esc(C(K.vice).curto)}</div></div>`;
    const placar = x => x.gm == null ? `<span class="suave">${MB.fmtData ? MB.fmtData(x.d) : x.d}</span>` : `<b>${x.gm} x ${x.gv}</b>${x.pm != null ? ` <span class="peq suave">(pên. ${x.pm}x${x.pv})</span>` : ""}`;
    for (const f of K.fases.slice().reverse()) {
      h += `<div class="card"><h3>${esc(f.nome)}</h3><table>${f.jogos.map(x => `<tr class="${x.m === eu || x.v === eu ? "meu" : ""}"><td>${x.venc === x.m ? "<b>" : ""}${esc20(x.m)}${esc(C(x.m).curto)}${x.venc === x.m ? "</b>" : ""}</td><td class="num">${placar(x)}</td><td>${x.venc === x.v ? "<b>" : ""}${esc20(x.v)}${esc(C(x.v).curto)}${x.venc === x.v ? "</b>" : ""}</td></tr>`).join("")}</table></div>`;
    }
    // grupos: o do clube do usuario primeiro
    const gs = K.grupos.slice().sort((a, b) => (b.clubes.includes(eu) ? 1 : 0) - (a.clubes.includes(eu) ? 1 : 0));
    h += `<div class="grade g2">${gs.map(g => `<div class="card"><h3>Grupo ${g.nome}</h3><table><tr><th>#</th><th>Clube</th><th class="num">P</th><th class="num">J</th><th class="num">SG</th></tr>${tabelaGrupo(g).map((x, i) => `<tr class="${x.c === eu ? "meu" : ""}"><td class="pos-cel ${i < 2 && g.jogos.some(j => j.gm != null) ? "z-acesso" : ""}">${i + 1}</td><td>${esc20(x.c)}${esc(C(x.c).curto)}</td><td class="num"><b>${x.p}</b></td><td class="num">${x.j}</td><td class="num">${x.gp - x.gc}</td></tr>`).join("")}</table></div>`).join("")}</div>`;
    if (hist.length) h += `<div class="card"><h3>Campeões no jogo</h3><table>${hist.map(x => `<tr><td>${x.ano}</td><td>${esc20(x.campeao)}<b>${esc(C(x.campeao).curto)}</b></td><td class="peq suave">${esc(x.placar)} no ${esc(C(x.vice).curto)}</td></tr>`).join("")}</table></div>`;
    return h;
  };
})();

// som de fundo do CT na tela de Treino (fica aqui porque este arquivo e carregado por ultimo: pega o T.treino ja completo)
(() => {
  const T = MB.telas;
  // atalhos para os garotos da Copinha: no Mercado e nas mensagens do coordenador da base
  if (T && T.mercado) { const m = T.mercado; T.mercado = function () { const r = m.apply(this, arguments), S = MB.app.S, t = document.querySelector("#tela h1") || document.querySelector("h1"); if (S && S.copinha && t && (!S.copinha.garotos || S.copinha.garotos.length)) t.insertAdjacentHTML("afterend", `<button class="cop-atalho" onclick="MB.abrirCopinha()"><b>Garotos da Copinha ${S.copinha.ano}</b><span>Promessas da base para o seu time, em qualquer época do ano</span></button>`); return r; }; }
  if (T) { const ex = T.acaoExtra; T.acaoExtra = (s, m) => (ex ? ex(s, m) : "") + (m.copinha && s.copinha && (s.copinha.garotos || []).length ? `<div class="msg-acoes"><button class="btn" onclick="MB.abrirCopinha()">Ver os garotos</button></div>` : ""); }
  if (!T || !T.treino) return;
  const orig = T.treino;
  T.treino = function () { const r = orig.apply(this, arguments); if (MB.audio && MB.audio.treino) MB.audio.treino(true); return r; };
})();
