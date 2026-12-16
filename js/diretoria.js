// Diretoria e economia (rodada 3, itens 4 a 7 e rodada 2, item 9):
// - torcida (tamanho fixo do clube) e reputacao que varia devagar com divisao, campanha e titulos;
// - receita mensal independente da folha (TV por divisao, patrocinio, socio-torcedor) e custeio;
// - balanco da temporada com consequencias (bonus, ultimato, demissao).
(() => {
  const r50 = v => Math.round(v / 50) * 50;
  // tamanho de torcida na escala de rep (1000..7000). Clubes fora da lista usam a rep inicial.
  const TORCIDA = {
    "Flamengo": 6500, "Corinthians": 6400, "São Paulo": 6100, "Palmeiras": 6100, "Vasco": 5700, "Grêmio": 5600, "Internacional": 5600,
    "Cruzeiro": 5600, "Atlético Mineiro": 5600, "Santos": 5400, "Fluminense": 5100, "Botafogo": 5100, "Bahia": 5100, "Sport Recife": 4700,
    "Fortaleza": 4700, "Ceará": 4600, "Athletico Paranaense": 4600, "Coritiba": 4300, "Vitória": 4300, "Remo": 4300, "Paysandu": 4300,
    "Santa Cruz (PE)": 4100, "Goiás": 3900, "Náutico": 3800, "Guarani": 3700, "Ponte Preta": 3600, "América (MG)": 3500, "Avaí": 3300,
    "Figueirense": 3300, "Chapecoense": 3300, "Juventude": 3300, "CRB": 3300, "CSA": 3300, "ABC": 3300, "Atlético Goianiense": 3300,
    "Criciúma": 3200, "Bragantino": 3100, "Cuiabá": 2900, "Vila Nova": 3200, "Operário (PR)": 2700, "Londrina": 2800, "Mirassol": 2400,
    "Novorizontino": 2100, "Botafogo (SP)": 2700, "Ituano": 2300, "Brusque": 2000, "Amazonas": 2300, "Volta Redonda": 2200,
    "Ferroviária": 2300, "Athletic Club (MG)": 1700, "Portuguesa": 3300, "Sampaio Corrêa": 3000, "Paraná": 3400, "América (RN)": 3000,
  };
  MB.TORCIDA = TORCIDA;
  MB.torcidaDe = c => c.torcida || TORCIDA[c.curto] || c.rep;

  // mundo novo: grava a torcida e puxa a rep inicial na direcao dela (Bragantino nao e do tamanho do Corinthians)
  const criarOrig = MB.criarMundo;
  MB.criarMundo = (...args) => {
    const S = criarOrig(...args);
    for (const c of Object.values(S.clubes)) {
      if (TORCIDA[c.curto] && c.pais === "Brasil") c.rep = r50((c.rep + TORCIDA[c.curto]) / 2);
      c.torcida = MB.torcidaDe(c);
    }
    MB.fatorEco(S);
    for (const c of Object.values(S.clubes)) c.caixa = Math.round(c.caixa * (c.fEco || 1) / 1e5) * 1e5;
    S.eco = 2;
    S.caixaIni = S.clubes[S.clubeId].caixa;
    return S;
  };
  const garantir = S => { for (const c of Object.values(S.clubes)) if (!c.torcida) c.torcida = MB.torcidaDe(c); };

  // ---------------- escala da economia (rodada 6, item 10) ----------------
  // fEco = quanto a folha do clube cresceu com a escala nova; receitas, custeio e caixa acompanham, para manter o equilibrio da rodada 3
  MB.fatorEco = S => {
    for (const c of Object.values(S.clubes)) {
      const el = MB.elenco(S, c.id);
      const nova = MB.sum(el.map(j => j.sal)), antiga = MB.sum(el.map(j => j.sal / MB.ECO_S(MB.ovr(j))));
      c.fEco = antiga > 0 ? Math.round(nova / antiga * 100) / 100 : 1.3;
    }
  };
  // save antigo (escala velha): converte salarios, valores, precos pedidos, propostas pendentes e caixa
  MB.migrarEco = S => {
    if (S.eco === 2) return false;
    for (const j of Object.values(S.jogadores)) {
      if (j.sal) j.sal = Math.round(j.sal * MB.ECO_S(MB.ovr(j)) / 1000) * 1000;
      if (j.aVenda && j.aVenda.preco) j.aVenda.preco = Math.round(j.aVenda.preco * MB.ECO_V(MB.ovr(j)) / 1e5) * 1e5;
      j.valor = MB.valorMercado(j);
    }
    for (const m of S.caixaEntrada || []) if (m.acao && m.acao.valor && m.acao.jogador && S.jogadores[m.acao.jogador]) m.acao.valor = Math.round(m.acao.valor * MB.ECO_V(MB.ovr(S.jogadores[m.acao.jogador])) / 1e5) * 1e5;
    MB.fatorEco(S);
    for (const c of Object.values(S.clubes)) c.caixa = Math.round(c.caixa * (c.fEco || 1) / 1e5) * 1e5;
    if (S.caixaIni) S.caixaIni = Math.round(S.caixaIni * (S.clubes[S.clubeId].fEco || 1));
    S.eco = 2;
    return true;
  };

  // ---------------- receita mensal ----------------
  const DIVF = { A: 1, B: 0.55, C: 0.32, D: 0.16, EXT: 0.7, E: 0.12 };
  MB.receitaMensal = (S, c) => {
    const x = MB.clamp((c.rep - 3000) / 3500, 0, 1), tor = MB.torcidaDe(c);
    const tv = { A: 1.1e6 + 2.4e6 * Math.pow(x, 1.5), B: 0.5e6 + 0.25e6 * x, C: 0.3e6, D: 0.05e6, EXT: 0.3e6 + 1.2e6 * Math.pow(x, 1.5), E: 0.02e6 }[c.div] || 0.02e6;
    const patrocinio = Math.pow(c.rep / 1000, 2) * 55e3 * (DIVF[c.div] || 0.12);
    // socio-torcedor: depende da torcida e do momento (posicao na liga)
    let momento = 1;
    if (["A", "B", "C"].includes(c.div) && MB.tabela) {
      const t = MB.tabela(S, c.div), p = t.findIndex(y => y.c === c.id);
      if (p >= 0 && t[0] && t[0].j >= 3) momento = 1.15 - 0.3 * p / Math.max(1, t.length - 1);
    }
    const socio = Math.pow(tor / 1000, 2) * 22e3 * momento * (c.div === "EXT" ? 0.6 : 1);
    const custeio = 60e3 + Math.pow(c.rep / 1000, 2) * 18e3 * ((DIVF[c.div] || 0.12) + 0.3);
    const f = c.fEco || 1;
    return { tv: Math.round(tv * f), patrocinio: Math.round(patrocinio * f), socio: Math.round(socio * f), custeio: Math.round(custeio * f) };
  };

  MB.financasMes = S => {
    MB.evoluirMes(S);
    garantir(S);
    const folhas = MB.folhas ? MB.folhas(S) : {};
    for (const c of Object.values(S.clubes)) {
      if ((c.div === "D" || c.div === "E") && c.id !== S.clubeId) continue;
      const folha = folhas[c.id] != null ? folhas[c.id] : MB.sum(MB.elenco(S, c.id).map(j => j.sal));
      if (c.div === "EXT") { c.caixa += Math.round(folha * (0.02 + (MB.rnd() - 0.5) * 0.1)); continue; }   // estrangeiros: economia neutra
      const r = MB.receitaMensal(S, c);
      const receita = r.tv + r.patrocinio + r.socio;
      c.caixa += Math.round(receita - folha - r.custeio);
      // clube da IA no vermelho entra em contencao: renegocia salarios e vende
      if (c.id !== S.clubeId) {
        c.contencao = c.caixa < 0;
        if (c.contencao) for (const j of MB.elenco(S, c.id)) if (!j.emp && j.sal > 50e3 * (c.fEco || 1)) j.sal = Math.round(j.sal * 0.985 / 1000) * 1000;
      }
      if (c.id === S.clubeId) {
        c.ultMes = { folha, receita: Math.round(receita + (c.rendaMes || 0)), tv: r.tv, patrocinio: r.patrocinio, socio: r.socio, bilheteria: c.rendaMes || 0, custeio: r.custeio };
        c.rendaMes = 0;
        if (c.caixa < 0 && !S.avisoCaixa) {
          S.avisoCaixa = S.data;
          MB.mensagem(S, "Diretoria", "Caixa no vermelho", `O caixa do ${c.curto} está negativo (${MB.dinheiro(c.caixa)}). A diretoria pede contenção: reduza a folha (venda, empréstimo ou rescisão) antes de pensar em reforços.`);
        }
        if (c.caixa >= 0) S.avisoCaixa = null;
      }
    }
  };

  // ---------------- confianca contra a expectativa ----------------
  // pontos esperados no jogo pela forca relativa e mando
  MB.pontosEsperados = (S, g) => {
    const lado = g.m === S.clubeId ? 0 : 1, adv = lado === 0 ? g.v : g.m;
    const dif = MB.forcaTime(S, S.clubeId) - MB.forcaTime(S, adv);
    const mando = g.neutro ? 0 : lado === 0 ? 0.3 : -0.3;
    return MB.clamp(1.35 + dif * 0.11 + mando, 0.35, 2.5);
  };
  MB.ajustarConfianca = (S, g, res) => {
    const peso = { A: 1, B: 1, C: 1, CDB: 1.2, LIB: 1.4, SULA: 1.1 }[g.comp] || 0.8;
    const pts = res === "v" ? 3 : res === "e" ? 1 : 0;
    let d = peso * (pts - MB.pontosEsperados(S, g)) * 1.9;
    // tendencia: posicao na liga comparada a meta
    const obj = S.temporada && S.temporada.objetivo, c = S.clubes[S.clubeId];
    if (obj && ["A", "B", "C"].includes(g.comp) && g.comp === c.div) {
      const t = MB.tabela(S, c.div), pos = t.findIndex(x => x.c === S.clubeId) + 1;
      if (t[0] && t[0].j >= 5) {
        const alvo = MB.clamp(60 + (obj.pos - pos) * 3.5, 12, 92);
        d += (alvo - S.confianca) * 0.07;
      }
    }
    S.confianca = MB.clamp(S.confianca + d, 0, 100);
    return d;
  };

  // ---------------- balanco da temporada ----------------
  MB.balancoTemporada = S => {
    if (S.balanco && S.balanco.ano === S.ano) return S.balanco;
    const cl = MB.classificacao(S), c = S.clubes[S.clubeId], div = c.div, obj = S.temporada.objetivo;
    const t = MB.tabela(S, div), pos = t.findIndex(x => x.c === S.clubeId) + 1, lin = t[pos - 1] || { v: 0, e: 0, d: 0, pts: 0 };
    const caiu = [cl.caemB, cl.caemC, cl.caemD].some(a => (a || []).includes(S.clubeId));
    const subiu = [cl.sobemA, cl.sobemB].some(a => (a || []).includes(S.clubeId));
    const titulos = [];
    const camp = { A: cl.campeoes.A, B: cl.campeoes.B, C: cl.campeoes.C, CDB: S.comps.CDB && S.comps.CDB.campeao, LIB: S.comps.LIB && S.comps.LIB.campeao, SULA: S.comps.SULA && S.comps.SULA.campeao };
    for (const id of MB.EST_IDS || []) if (S.comps[id]) camp[id] = S.comps[id].campeao;
    for (const k in camp) if (camp[k] === S.clubeId) titulos.push(MB.COMP_NOMES[k]);
    const cumpriu = div === obj.div && pos <= obj.pos;
    const superou = cumpriu && (pos <= obj.pos - 4 || titulos.some(x => !/Paulista|Carioca|Mineiro|Gaúcho|Alagoano|estadual/i.test(x)) || (subiu && pos <= 2));
    let conf = S.confianca, consequencia, demitido = false, ultimato = false, bonus = 0;
    if (caiu) {
      const risco = conf < 40 ? 1 : conf < 55 ? 0.55 : 0.25;
      if (MB.chance(risco)) { demitido = true; consequencia = `O rebaixamento custou o seu cargo. A diretoria decidiu não seguir com o trabalho.`; }
      else { ultimato = true; conf = Math.min(conf, 35); consequencia = `Mesmo com o rebaixamento, a diretoria mantém você, mas sob ultimato: a meta de ${S.ano + 1} tem de ser cumprida, e uma campanha ruim no primeiro turno encerra o trabalho.`; }
    } else if (superou) {
      conf = Math.max(conf + 15, 68);
      bonus = Math.round(Math.pow(c.rep / 1000, 2) * 0.35e6 * (c.fEco || 1) / 1e5) * 1e5;
      consequencia = `A diretoria está muito satisfeita e libera ${MB.dinheiro(bonus)} extras para reforços.`;
    } else if (cumpriu) {
      conf = Math.max(conf + 8, 56);
      consequencia = `Meta cumprida. A diretoria renova a confiança no trabalho.`;
    } else {
      conf = conf - 12;
      if (conf < 25) { demitido = true; consequencia = `A meta não foi cumprida e a diretoria decidiu encerrar o trabalho.`; }
      else { ultimato = true; conf = Math.min(conf, 40); consequencia = `A meta não foi cumprida. Você segue, mas sob ultimato para ${S.ano + 1}.`; }
    }
    conf = MB.clamp(conf, 0, 100);
    // destaques do elenco
    const el = MB.elenco(S, S.clubeId);
    const art = el.slice().sort((a, b) => b.est.g - a.est.g)[0];
    const mel = el.filter(j => j.est.j >= 10).sort((a, b) => b.est.notas / b.est.j - a.est.notas / a.est.j)[0];
    const caixaIni = S.caixaIni != null ? S.caixaIni : c.caixa;
    const texto = [
      `Campanha: ${pos}º no ${MB.COMP_NOMES[div] || "Brasileirão Série " + div}, ${MB.pl(lin.pts, "ponto")} (${lin.v}V ${lin.e}E ${lin.d}D)${caiu ? ", rebaixado" : subiu ? ", com acesso" : ""}.`,
      `Meta: ${obj.texto}: ${superou ? "superada" : cumpriu ? "cumprida" : "não cumprida"}.`,
      titulos.length ? `Títulos: ${titulos.join(", ")}.` : "",
      `Finanças: o caixa foi de ${MB.dinheiro(caixaIni)} para ${MB.dinheiro(c.caixa)} (${c.caixa - caixaIni >= 0 ? "lucro" : "prejuízo"} de ${MB.dinheiro(Math.abs(c.caixa - caixaIni))}).`,
      art && art.est.g ? `Artilheiro: ${art.n} (${MB.pl(art.est.g, "gol")}).` : "",
      mel ? `Melhor nota média: ${mel.n} (${(mel.est.notas / mel.est.j).toFixed(2)}).` : "",
      consequencia,
    ].filter(Boolean).join(" ");
    S.balanco = { ano: S.ano, pos, div, cumpriu, superou, caiu, subiu, titulos, demitido, ultimato, bonus, conf, texto, consequencia, aplicado: false };
    return S.balanco;
  };
  // aplica uma vez (mensagem, confianca, bonus)
  MB.aplicarBalanco = S => {
    const b = MB.balancoTemporada(S);
    if (b.aplicado) return b;
    b.aplicado = true;
    S.confianca = b.conf;
    if (b.bonus) S.clubes[S.clubeId].caixa += b.bonus;
    S.ultimato = b.ultimato ? { ano: S.ano + 1 } : null;
    MB.mensagem(S, "Diretoria", `Balanço da temporada ${S.ano}`, b.texto);
    if (b.caiu || b.demitido || b.superou) MB.noticia(S, "temporada", b.demitido ? `${S.clubes[S.clubeId].curto} demite ${S.tecnico.nome}` : b.caiu ? `Diretoria do ${S.clubes[S.clubeId].curto} mantém ${S.tecnico.nome} sob ultimato` : `${S.tecnico.nome} supera a meta e ganha reforço no orçamento`, b.consequencia);
    return b;
  };

  // ---------------- reputacao ----------------
  MB.atualizarReputacao = S => {
    garantir(S);
    const bonusTit = {};
    const add = (id, v) => { if (id != null) bonusTit[id] = (bonusTit[id] || 0) + v; };
    add(S.comps.LIB && S.comps.LIB.campeao, 500); add(S.comps.CDB && S.comps.CDB.campeao, 300); add(S.comps.SULA && S.comps.SULA.campeao, 200);
    const mudou = [];
    for (const div of ["A", "B", "C"]) {
      const t = MB.tabela(S, div);
      t.forEach((x, i) => {
        const c = S.clubes[x.c], pos = i + 1, n = t.length;
        let alvo = div === "A" ? 4600 + (n - pos) * 100 : div === "B" ? 3400 + (n - pos) * 50 : 2600 + (n - pos) * 30;
        if (pos === 1) alvo += div === "A" ? 400 : 150;
        alvo = alvo * 0.6 + c.torcida * 0.4;
        const piso = c.torcida * 0.78, teto = Math.max(c.torcida * 1.3, c.torcida + 1800);
        const antes = c.rep;
        c.rep = r50(MB.clamp(c.rep + (alvo - c.rep) * 0.2 + (bonusTit[c.id] || 0), Math.max(1000, piso), Math.min(7000, teto)));
        if (Math.abs(c.rep - antes) >= 250) mudou.push([c, antes]);
      });
    }
    for (const [c, antes] of mudou.filter(([c]) => c.div === "A" || c.id === S.clubeId).slice(0, 4))
      MB.noticia(S, "temporada", c.rep > antes ? `${c.curto} cresce de patamar` : `${c.curto} perde prestígio`, c.rep > antes ? `A boa fase e a vitrine aumentam o tamanho do ${c.curto} no mercado: mais patrocínio, mais sócios e mais poder para contratar.` : `A temporada ruim pesa: o ${c.curto} perde força no mercado e com os patrocinadores.`);
  };

  // virada: balanco e reputacao antes de mudar as divisoes
  const novaOrig = MB.novaTemporada;
  MB.novaTemporada = S => {
    MB.aplicarBalanco(S);
    MB.atualizarReputacao(S);
    novaOrig(S);
    S.caixaIni = S.clubes[S.clubeId].caixa;
    const obj = S.temporada.objetivo;
    MB.mensagem(S, "Diretoria", `Planejamento ${S.ano}`, `Meta para ${S.ano}: ${obj.texto}.${S.ultimato ? " Lembre-se: você está sob ultimato." : ""} Caixa disponível: ${MB.dinheiro(S.clubes[S.clubeId].caixa)}. A janela de transferências fica aberta até o começo de março.`);
  };
})();
