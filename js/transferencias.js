// Mercado com contexto (PROMPT_DEVS_mercado_estrelas.md), para TODOS os jogadores:
// - preco pedido com fatores (estrela, idolo, rival, concorrente, contrato, papel, satisfacao, financas, idade)
// - "nao negociamos com rival" para estrela ou idolo, salvo multa rescisoria
// - interesse do jogador de 0 a 100: camisa (titulos, historia, fama), Libertadores, divisao, papel esperado,
//   satisfacao, rival, idolo, idade; decide se ele conversa e quanto pede
// - consequencias: torcida, traicao, vaia no classico; a IA tambem respeita
// Carregado depois de negociacao.js, satisfacao.js, extras6.js e telas.js; antes de app.js.
var MB = globalThis.MB = globalThis.MB || {};
(() => {
  const nomeJ = j => MB.apelido(j.n);
  const janelaId = S => `${S.ano}-${S.data.slice(5) <= "06-30" ? 1 : 2}`;
  const hash = t => { let h = 2166136261; for (const ch of String(t)) { h ^= ch.charCodeAt(0); h = Math.imul(h, 16777619); } return ((h >>> 0) % 10000) / 10000; };
  const DIV = { A: 1, B: 2, C: 3, D: 4, E: 5 };

  MB.ehRival = (a, b) => a != null && b != null && a !== b && (!!(MB.classico && MB.classico(a, b)) || !!(MB.rivais && MB.rivais(a).includes(b)));
  const rankNoClube = (S, j, cid) => {
    const el = MB.elenco(S, cid).filter(x => x.id !== j.id && (j.p === "GOL") === (x.p === "GOL"));
    return el.filter(x => MB.ovr(x) > MB.ovr(j)).length + 1;   // 1 = melhor do clube (goleiro entre goleiros)
  };
  const papelEm = (S, j, cid) => {
    const r = rankNoClube(S, j, cid);
    if (j.p === "GOL") return r === 1 ? "titular" : r === 2 ? "reserva" : "pouco usado";
    return r <= 11 ? "titular" : r <= 17 ? "rotação" : r <= 24 ? "reserva" : "pouco usado";
  };
  MB.ehEstrela = (S, j) => j.c != null && (MB.ovr(j) >= 85 || MB.elenco(S, j.c).slice().sort((a, b) => MB.ovr(b) - MB.ovr(a)).slice(0, 3).some(x => x.id === j.id));
  MB.ehIdolo = (S, j) => {
    if (j.c == null) return false;
    if (j.base === j.c && MB.ovr(j) >= 78) return true;
    if (j.desde != null) return S.ano - j.desde >= 3 && MB.ovr(j) >= 76;
    return j.i >= 27 && MB.ovr(j) >= 80 && rankNoClube(S, j, j.c) <= 2;   // sem historico: o craque veterano do clube
  };
  const satDe = (S, j) => j.sat != null ? j.sat : (MB.alvoSatisfacao ? MB.alvoSatisfacao(S, j).alvo : 60);
  const share = (S, j) => { const nj = MB.jogosDoClube(S, j.c).filter(g => g.jogado && g.comp !== "AMI").length; return nj >= 4 ? Math.min(1, (j.est.j || 0) / nj) : null; };
  const jogaLib = (S, cid) => MB.jogosDoClube(S, cid).some(g => g.comp === "LIB" && g.data.slice(0, 4) === String(S.ano));
  const peso = c => (MB.tradicao ? MB.tradicao(c).peso : Math.round(c.rep / 1500)) || 1;
  const folhaAnual = (S, cid) => MB.elenco(S, cid).reduce((a, x) => a + (x.sal || 0), 0) * 12;

  // ---------------- preco pedido ----------------
  MB.fatoresPreco = (S, j, comp = S.clubeId) => {
    const c = S.clubes[j.c], F = [];
    if (!c || j.c === comp) return { mult: 1, fatores: F };
    const est = MB.ehEstrela(S, j), ido = MB.ehIdolo(S, j), rival = MB.ehRival(j.c, comp);
    if (est) F.push({ txt: "estrela do clube", f: 1.25 });
    if (ido) F.push({ txt: `ídolo no ${c.curto}`, f: 1.3 });
    if (rival) F.push({ txt: "vender para um rival", f: 1.4 });
    else {
      const mc = S.clubes[comp];
      if (mc && mc.div === c.div && ["A", "B"].includes(c.div)) {
        try { const t = MB.tabela(S, c.div), a = t.findIndex(x => x.c === c.id), b = t.findIndex(x => x.c === comp); if (t[0] && t[0].j >= 5 && a >= 0 && a < 6 && b >= 0 && b < 6) F.push({ txt: "concorrente direto na tabela", f: 1.15 }); } catch (e) { }
      }
    }
    const anos = MB.anosRestantes ? MB.anosRestantes(S, j) : 2;
    if (anos <= 0) F.push({ txt: S.data.slice(5) >= "07-01" ? "contrato acaba em menos de 6 meses" : "contrato acaba nesta temporada", f: S.data.slice(5) >= "07-01" ? 0.5 : 0.7 });
    const papel = MB.papelNoElenco ? MB.papelNoElenco(S, j) : papelEm(S, j, j.c);
    if (papel === "reserva" || papel === "pouco usado") F.push({ txt: `é ${papel} no clube`, f: 0.85 });
    const sat = satDe(S, j);
    if (sat < 42) F.push({ txt: sat < 26 ? "quer sair do clube" : "está insatisfeito", f: 0.8 });
    if (j.aVenda) F.push({ txt: "está na lista de venda", f: 0.85 });
    if (c.caixa < 0) F.push({ txt: `o ${c.curto} precisa de dinheiro`, f: 0.85 });
    else if (c.caixa > 2 * folhaAnual(S, c.id)) F.push({ txt: `o ${c.curto} está rico e não precisa vender`, f: 1.1 });
    if (j.i >= 32) F.push({ txt: `${j.i} anos`, f: 0.8 });
    return { mult: F.reduce((a, x) => a * x.f, 1), fatores: F, est, ido, rival };
  };
  const precoOrig = MB.precoPedido;
  MB.precoPedido = (S, j, comp = S.clubeId) => {
    const base = precoOrig(S, j);
    if (!j || j.c == null || j.c === comp) return base;
    return Math.round(base * MB.fatoresPreco(S, j, comp).mult / 1e4) * 1e4;
  };
  // multa rescisoria: paga, o clube e obrigado a liberar (o jogador ainda decide)
  MB.multaRescisoria = (S, j) => {
    const titular = MB.papelNoElenco ? MB.papelNoElenco(S, j) === "titular" : rankNoClube(S, j, j.c) <= 11;
    const k = MB.ehEstrela(S, j) || MB.ehIdolo(S, j) ? 2.5 : titular ? 2 : 1.5;
    const v = j.valor * k;
    return v >= 1e6 ? Math.round(v / 1e5) * 1e5 : Math.round(v / 1e4) * 1e4;
  };
  // "nao negociamos com rival": estrela ou idolo; vale a janela inteira (sorteio fixo por janela)
  MB.recusaRival = (S, j, comp = S.clubeId) => {
    if (!MB.ehRival(j.c, comp) || !(MB.ehEstrela(S, j) || MB.ehIdolo(S, j))) return false;
    return hash(`${j.id}-${comp}-${janelaId(S)}`) < (satDe(S, j) < 42 ? 0.4 : 0.7);
  };

  // ---------------- interesse do jogador ----------------
  MB.interesseJogador = (S, j, comp = S.clubeId) => {
    const de = S.clubes[j.c], para = S.clubes[comp], M = [];
    const add = (d, txt) => { if (d) M.push({ d: Math.round(d), txt }); };
    if (!para) return { v: 50, motivos: M, nivel: "médio" };
    if (de) {
      // camisa: titulos, historia, fama e tamanho (o que o jogador enxerga)
      const dp = MB.clamp((peso(para) - peso(de)) * 4 + (para.rep - de.rep) / 400, -22, 22);
      add(dp, dp > 0 ? `o ${para.curto} tem camisa mais pesada que o ${de.curto}` : `o ${de.curto} é maior que o ${para.curto}`);
      const lp = jogaLib(S, comp), ld = jogaLib(S, de.id);
      if (lp && !ld) add(10, `o ${para.curto} joga a Libertadores`); else if (ld && !lp) add(-10, `ele joga a Libertadores no ${de.curto}`);
      if (DIV[para.div] && DIV[de.div] && DIV[para.div] > DIV[de.div]) add(-25 * (DIV[para.div] - DIV[de.div]), `cairia para a ${para.div === "E" ? "divisão estadual" : "Série " + para.div}`);
      else if (DIV[para.div] && DIV[de.div] && DIV[para.div] < DIV[de.div]) add(8 * (DIV[de.div] - DIV[para.div]), `subiria para a Série ${para.div}`);
    } else add(0, "");
    const pa = papelEm(S, j, comp);
    add({ titular: 10, "rotação": -5, reserva: -20, "pouco usado": -30 }[pa], pa === "titular" ? `seria titular no ${para.curto}` : `seria ${pa} no ${para.curto}`);
    if (de) {
      const sat = satDe(S, j), sh = share(S, j);
      if (sat < 26) add(30, `quer sair do ${de.curto}`); else if (sat < 42) add(20, `está insatisfeito no ${de.curto}`); else if (sat >= 76) add(-10, `está feliz no ${de.curto}`);
      if (sh != null && sh < 0.35 && sat >= 42) add(10, "joga pouco");
      if (MB.ehRival(de.id, comp)) { add(-25, `o ${para.curto} é rival do ${de.curto}`); if (MB.ehIdolo(S, j)) add(-25, `é ídolo no ${de.curto}: seria traição`); }
      if (j.i <= 23 && ["reserva", "pouco usado"].includes(MB.papelNoElenco ? MB.papelNoElenco(S, j) : "")) add(10, "jovem sem espaço");
    }
    if (j.i >= 31) add(6, "quer um último grande contrato");
    const n = S.negs && S.negs[j.id];
    if (n && n.recusouJog === janelaId(S)) add(-10, "já recusou o seu clube nesta janela");
    const v = MB.clamp(Math.round(50 + M.reduce((a, x) => a + x.d, 0)), 0, 100);
    M.sort((a, b) => Math.abs(b.d) - Math.abs(a.d));
    return { v, motivos: M.filter(x => x.txt && x.d), nivel: v >= 75 ? "alto" : v >= 45 ? "médio" : v >= 20 ? "baixo" : "nenhum" };
  };

  // ---------------- negociacao com o clube ----------------
  const negCompraOrig = MB.negCompra;
  MB.negCompra = (S, jid, oferta) => {
    const j = S.jogadores[jid], meu = S.clubes[S.clubeId], dono = j && S.clubes[j.c];
    if (!j || !dono || j.c === S.clubeId || j.emp || !MB.janelaAberta(S)) return negCompraOrig(S, jid, oferta);
    const n0 = MB.negDe(S, jid);
    if (n0 && n0.clubeOk) return negCompraOrig(S, jid, oferta);
    const I = MB.interesseJogador(S, j);
    if (I.v < 20) return { estado: "bloqueado", msg: `O empresário de ${nomeJ(j)} avisa: ele não tem interesse em jogar no ${meu.curto} (${I.motivos.filter(x => x.d < 0).slice(0, 2).map(x => x.txt).join("; ")}). Isso pode mudar se ele ficar insatisfeito ou encostado no ${dono.curto}.` };
    const multa = MB.multaRescisoria(S, j), valor = +oferta.valor || 0;
    if (valor >= multa && meu.caixa >= multa) {   // paga so a multa, mesmo que tenha oferecido mais
      // multa rescisoria: o clube nao pode recusar
      S.negs = S.negs || {};
      const n = S.negs[jid] = Object.assign(n0 || { janela: janelaId(S), clube: dono.id, rodada: 0, melhor: 0, contra: null, rodJog: 0 }, { clubeOk: { valor: multa, parcelas: 1, revenda: 0 }, bloqueadoAte: null, multa: true });
      return { estado: "jogador", msg: `Você depositou a multa rescisória de ${MB.dinheiro(multa)}. O ${dono.curto} é obrigado a liberar ${nomeJ(j)}. Agora é convencer o jogador.`, neg: n };
    }
    if (MB.recusaRival(S, j)) return { estado: "bloqueado", msg: `"Não negociamos com rival." O ${dono.curto} não vende ${nomeJ(j)} para o ${meu.curto} nesta janela. A única saída é pagar a multa rescisória: ${MB.dinheiro(multa)}.` };
    return negCompraOrig(S, jid, oferta);
  };

  // ---------------- negociacao com o jogador ----------------
  const negJogOrig = MB.negJogador;
  MB.negJogador = (S, jid, prop) => {
    const j = S.jogadores[jid], n = MB.negDe(S, jid);
    if (j && n && n.clubeOk && !n.interesse) {
      const I = MB.interesseJogador(S, j);
      n.interesse = I.v;
      if (I.v < 20) {
        n.recusouJog = janelaId(S); n.clubeOk = null; n.bloqueadoAte = MB.addDias(S.data, 21);
        return { estado: "encerrado", msg: `${nomeJ(j)} recusou conversar: ${I.motivos.filter(x => x.d < 0).slice(0, 2).map(x => x.txt).join("; ")}. O acordo com o clube caiu.` };
      }
      // quanto ele pede: pouco interesse = salario bem maior; muito interesse = aceita menos
      if (!n.salMin) {
        const meu = S.clubes[S.clubeId], dono = S.clubes[n.clube], anos = Math.max(1, Math.min(5, +prop.anos || 3));
        const atrativo = meu.rep / Math.max(1, dono.rep), base = MB.pedidaSalarial ? MB.pedidaSalarial(S, j, anos, S.clubeId) : j.sal * 1.1;
        const k = I.v < 45 ? 1.3 + (45 - I.v) / 25 * 0.3 : I.v >= 75 ? 0.92 : 1;
        n.salMin = Math.max(j.sal * (atrativo >= 1 ? 1.05 : 1.2 / Math.max(0.5, atrativo)), base) * (0.95 + MB.rnd() * 0.1) * k;
      }
    }
    const donoAntes = j && j.c, r = negJogOrig(S, jid, prop);
    if (r && r.estado === "encerrado" && n) n.recusouJog = janelaId(S);
    if (r && r.estado === "ok" && j) depoisDaCompra(S, j, donoAntes);
    return r;
  };

  // ---------------- consequencias ----------------
  function depoisDaCompra(S, j, de) {
    const meu = S.clubes[S.clubeId], dono = S.clubes[de];
    if (!dono || !MB.ehRival(de, S.clubeId)) return;
    const grande = MB.ovr(j) >= 78 || MB.ehIdolo(S, j);
    j.exRival = de;
    if (MB.aplicarEfeito) MB.aplicarEfeito(S, { torcida: grande ? 4 : 1 });
    if (grande && MB.noticia) {
      MB.noticia(S, "transferencia", `Torcida do ${dono.curto} protesta: "${nomeJ(j)} é traidor"`, `A ida de ${j.n} para o ${meu.curto}, rival histórico, revoltou a torcida do ${dono.curto}. Faixas foram estendidas na porta do clube, e a organizada promete receber o jogador com vaias no próximo clássico. No ${meu.curto}, a contratação virou festa nas redes.`, { jogador: j.id, clube: S.clubeId });
    }
  }
  // vaia no classico contra o ex-clube: moral -5 antes do jogo
  const novaOrig = MB.novaPartida;
  if (novaOrig) MB.novaPartida = function (S, g) {
    try {
      if (g && (g.m === S.clubeId || g.v === S.clubeId) && !g.vaiaVista) {
        const adv = g.m === S.clubeId ? g.v : g.m;
        for (const j of MB.elenco(S, S.clubeId)) if (j.exRival === adv) { j.moral = MB.clamp((Number.isFinite(j.moral) ? j.moral : 65) - 5, 10, 100); g.vaiaVista = true; }
      }
    } catch (e) { }
    return novaOrig.apply(this, arguments);
  };
  // vender um jogador seu para um rival: torcida e diretoria reclamam
  const venderOrig = MB.venderJogador;
  if (venderOrig) MB.venderJogador = (S, msgId, aceitar) => {
    const m = S.caixaEntrada.find(x => x.id === msgId), a = m && m.acao ? Object.assign({}, m.acao) : null;
    const j = a && S.jogadores[a.jogador], grande = j && (MB.ehEstrela(S, j) || MB.ehIdolo(S, j));
    const r = venderOrig(S, msgId, aceitar);
    if (aceitar && j && j.c === a.clube && MB.ehRival(S.clubeId, a.clube)) {
      MB.aplicarEfeito && MB.aplicarEfeito(S, grande ? { torcida: -6, diretoria: -3 } : { torcida: -2 });
      if (grande && MB.noticia) MB.noticia(S, "transferencia", `Torcida revoltada: ${nomeJ(j)} vai para o rival`, `A venda de ${j.n} para o ${S.clubes[a.clube].curto} caiu mal. Organizadas protestaram, e conselheiros cobram explicações da diretoria do ${S.clubes[S.clubeId].curto}.`, { jogador: j.id, clube: S.clubeId });
      j.exRival = S.clubeId;
    }
    return r;
  };
  // ano de chegada ao clube (idolo de verdade com o tempo)
  const mudarOrig = MB.mudarClube;
  if (mudarOrig) MB.mudarClube = function (S, j, novo) { const r = mudarOrig.apply(this, arguments); if (j && novo != null) j.desde = S.ano; return r; };
  // IA: o clube da IA tambem nao vende estrela ou idolo para rival
  MB.bloqueioIA = (S, j, comp) => MB.ehRival(j.c, comp) && (MB.ehEstrela(S, j) || MB.ehIdolo(S, j)) && satDe(S, j) >= 42;

  // ---------------- interface: situacao do jogador na negociacao ----------------
  const T = MB.telas;
  if (T && T.htmlNegCompra) {
    const htmlOrig = T.htmlNegCompra;
    T.htmlSituacao = (s, j) => {
      const F = MB.fatoresPreco(s, j), I = MB.interesseJogador(s, j), sat = satDe(s, j), papel = MB.papelNoElenco ? MB.papelNoElenco(s, j) : "";
      const cls = { alto: "s-otimo", "médio": "s-ok", baixo: "s-ruim", nenhum: "s-pessimo" }[I.nivel];
      return `<div class="neg-situ">
        <div class="neg-situ-l"><span><b>Situação:</b> ${MB.esc(papel)}, ${MB.esc(MB.satTexto ? MB.satTexto(sat) : "")}, contrato até ${MB.contratoAte ? MB.contratoAte(s, j) : "?"}</span>
          <span><b>Multa rescisória:</b> ${MB.dinheiro(MB.multaRescisoria(s, j))}</span>
          <span><b>Preço pedido:</b> ${MB.dinheiro(MB.precoPedido(s, j))}${F.fatores.length ? ` <small class="suave">(${F.fatores.map(f => `${MB.esc(f.txt)} ${f.f > 1 ? "+" : "−"}${Math.round(Math.abs(f.f - 1) * 100)}%`).join(" · ")})</small>` : ""}</span></div>
        <div class="neg-situ-i"><b>Interesse em vir:</b> <span class="sat ${cls}">${I.nivel}</span>
          <ul>${I.motivos.slice(0, 4).map(m => `<li class="${m.d > 0 ? "txt-sobe" : "txt-desce"}">${m.d > 0 ? "▲" : "▼"} ${MB.esc(m.txt)}</li>`).join("")}</ul></div></div>`;
    };
    T.htmlNegCompra = (s, j, c, ultima) => {
      const h = htmlOrig(s, j, c, ultima);
      if (ultima && ultima.estado === "ok") return h;
      return T.htmlSituacao(s, j) + h;
    };
  }
})();
