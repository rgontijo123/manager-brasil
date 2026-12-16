// VAR na partida (PROMPT_DEVS_var.md): revisa vermelho direto, amarelo em falta dura, penalti marcado,
// falta na area nao marcada, gol de bola parada e gol anulado pelo bandeirinha.
// O motor (motor.js) chama MB.varRevisa / MB.varGolAnulado nos pontos certos, antes de aplicar o efeito:
// um vermelho revertido nunca tira o jogador de campo, entao a disciplina continua certa sem remendo.
// Carregado depois de motor.js e coletiva.js.
var MB = globalThis.MB = globalThis.MB || {};

(() => {
  // probabilidades: calibrar aqui, sem mexer na logica
  const CFG = MB.VAR_CFG = {
    vermelhoReverte: 0.18,      // vermelho direto revisto vira amarelo
    amareloVira: 1 / 200,       // amarelo em falta dura que o VAR transforma em vermelho
    penaltiCancela: 0.12,       // penalti marcado e cancelado
    faltaViraPenalti: 0.025,    // falta perigosa perto da area: o VAR ve que foi dentro
    golBolaParada: 0.03,        // gol de escanteio ou falta anulado (falta no goleiro, mao, impedimento)
    golJogada: 0.045,           // gol de jogada anulado por impedimento (ja existia)
    impedimentoRevisa: 0.03,    // lance de impedimento que seria chance clara e vai para revisao
    impedimentoValida: 0.35,    // desses, o VAR valida o gol
  };
  // competicoes com VAR em todos os jogos; nas outras, so no mata-mata
  MB.VAR_COMPS = ["A", "B", "CDB", "LIB", "SULA", "NE", "PAU", "CAR", "MIN", "GAU"];

  MB.varAtivo = P => {
    const g = P && P.jogo;
    if (!g || g.comp === "AMI") return false;
    if (MB.VAR_COMPS.includes(g.comp)) return true;
    return !!g.fase && !/rodada|grupo/i.test(g.fase);
  };

  const nomeJ = (P, x) => x ? MB.apelido(P.S.jogadores[x.id].n) : "";
  const B = k => (MB.bordao ? MB.bordao(k) : "");
  const registrar = (P, r) => {
    P.var = P.var || [];
    P.var.push(Object.assign({ min: P.min, per: P.periodo }, r));
    // cada revisao leva 1 a 3 minutos, que vao para os acrescimos do tempo em curso
    if (P.acr) P.acr[P.periodo === 1 ? 0 : 1] += MB.rint(1, 2);
  };
  const narrVAR = (P, decisao) => [
    { s: "tensao", t: MB.pick(["O árbitro para o jogo... vai ao monitor!", "Espera... o VAR está chamando o árbitro!", "Revisão do VAR! O árbitro vai olhar o lance no monitor..."]) },
    { s: "bordao", t: decisao }];
  const lanceVAR = (P, t, jog, txt, decisao, tit, curto) => {
    if (!P.texto || !MB.lanceVAR) return;
    MB.lanceVAR(P, { tipo: "var", t, imp: 3, jog, txt, varTit: tit, varCurto: curto, narr: narrVAR(P, decisao) });
  };

  // devolve true quando a decisao muda (o motor entao nao aplica o lance original)
  MB.varRevisa = (P, tipo, ctx) => {
    if (!MB.varAtivo(P)) return false;
    if (tipo === "vermelho") {          // ctx: {ti, x}  vermelho direto
      if (!MB.chance(CFG.vermelhoReverte)) { registrar(P, { tipo, t: ctx.ti, muda: false, jog: ctx.x.id }); return false; }
      registrar(P, { tipo, t: ctx.ti, muda: true, jog: ctx.x.id, motivo: "vermelho revisto" });
      const n = nomeJ(P, ctx.x);
      lanceVAR(P, ctx.ti, ctx.x.id, `O árbitro mostra o vermelho para ${n}, mas o VAR chama. Depois de rever no monitor, ele volta atrás: ${ctx.x.cartao === 1 ? "fica só a falta" : "é só amarelo"}. ${n} continua em campo.`,
        `Voltou atrás! Não é vermelho! ${n} continua no jogo!`, "VAR: vermelho revisto", "Vermelho revisto");
      return true;
    }
    if (tipo === "amarelo") {           // ctx: {ti, x}  amarelo que pode virar vermelho
      if (!MB.chance(CFG.amareloVira)) return false;
      registrar(P, { tipo, t: ctx.ti, muda: true, jog: ctx.x.id, motivo: "amarelo virou vermelho" });
      const n = nomeJ(P, ctx.x);
      lanceVAR(P, ctx.ti, ctx.x.id, `Amarelo para ${n}... mas o VAR pede revisão da entrada. O árbitro vai ao monitor e troca o cartão: vermelho direto!`,
        `Vai ao monitor... e troca o cartão! É vermelho para ${n}!`, "VAR: amarelo vira vermelho", "Vermelho pelo VAR");
      return true;
    }
    if (tipo === "penalti") {           // ctx: {at, sofreu}  penalti marcado
      if (!MB.chance(CFG.penaltiCancela)) { registrar(P, { tipo, t: ctx.at, muda: false, jog: ctx.sofreu && ctx.sofreu.id }); return false; }
      registrar(P, { tipo, t: ctx.at, muda: true, jog: ctx.sofreu && ctx.sofreu.id, motivo: "pênalti cancelado" });
      const n = nomeJ(P, ctx.sofreu), atk = P.t[ctx.at].nome;
      lanceVAR(P, ctx.at, ctx.sofreu && ctx.sofreu.id, `Pênalti marcado para o ${atk} em ${n}... mas o VAR chama. Na revisão, o contato foi fora da área ou não houve falta. Pênalti cancelado!`,
        `Cancelou! O VAR tirou o pênalti do ${atk}!`, "VAR: pênalti cancelado", "Pênalti cancelado");
      return true;
    }
    if (tipo === "faltaArea") {         // ctx: {at, sofreu}  falta perigosa que pode ter sido dentro da area
      if (!MB.chance(CFG.faltaViraPenalti)) return false;
      registrar(P, { tipo, t: ctx.at, muda: true, jog: ctx.sofreu && ctx.sofreu.id, motivo: "pênalti marcado pelo VAR" });
      const n = nomeJ(P, ctx.sofreu), atk = P.t[ctx.at].nome;
      lanceVAR(P, ctx.at, ctx.sofreu && ctx.sofreu.id, `Falta em ${n} na entrada da área... o VAR chama o árbitro: o contato foi dentro! Pênalti para o ${atk}!`,
        `O VAR chama... é pênalti! Pênalti para o ${atk}!`, "VAR: é pênalti", "Pênalti pelo VAR");
      return true;
    }
    if (tipo === "impedimento") {       // ctx: {at}  bandeira levantada numa chance clara
      if (!MB.chance(CFG.impedimentoRevisa)) return false;
      const ok = MB.chance(CFG.impedimentoValida);
      registrar(P, { tipo, t: ctx.at, muda: ok, motivo: ok ? "gol validado" : "impedimento confirmado" });
      return ok;
    }
    return false;
  };

  // gol: devolve o motivo da anulacao (texto) ou false
  MB.varGolAnulado = (P, at, origem, fin) => {
    if (!MB.varAtivo(P)) return origem === "jogada" && MB.chance(CFG.golJogada) ? "impedimento" : false;   // sem VAR: o bandeirinha ainda pega
    let motivo = false;
    if (origem === "jogada" && MB.chance(CFG.golJogada)) motivo = "impedimento";
    else if ((origem === "escanteio" || origem === "falta") && MB.chance(CFG.golBolaParada))
      motivo = MB.pick(origem === "escanteio" ? ["falta no goleiro", "mão na bola", "impedimento", "empurrão na área"] : ["impedimento", "mão na bola", "falta no goleiro"]);
    registrar(P, { tipo: "gol", t: at, muda: !!motivo, jog: fin && fin.id, motivo: motivo ? "gol anulado: " + motivo : "gol confirmado" });
    return motivo;
  };

  // ---- depois do jogo: guarda as revisoes que envolveram o time do jogador ----
  const favor = (S, P, r) => {
    const meuLado = P.t.findIndex(t => t.id === S.clubeId);
    if (meuLado < 0 || !r.muda) return 0;
    const meu = r.t === meuLado;
    // a favor de quem: revisoes que ajudam o time "t" (penalti marcado, gol validado, vermelho revisto) ou o adversario
    const ajudaT = ["faltaArea", "impedimento"].includes(r.tipo) || r.tipo === "vermelho";
    return (ajudaT ? meu : !meu) ? 1 : -1;
  };
  MB.varResumo = (S, g) => {
    const L = (g && g.var) || [];
    const a = L.filter(r => r.lado > 0).length, c = L.filter(r => r.lado < 0).length;
    return { n: L.length, a, c, txt: L.length ? `VAR: ${L.length} ${L.length === 1 ? "revisão mudou" : "revisões mudaram"} o lance (${a} a favor, ${c} contra)` : "" };
  };
  const finOrig = MB.finalizarPartida;
  if (finOrig) MB.finalizarPartida = function (S, P) {
    const r = finOrig.apply(this, arguments);
    try {
      if (P && P.var && P.jogo && P.t.some(t => t.id === S.clubeId)) {
        P.jogo.var = P.var.filter(v => v.muda).map(v => ({ min: v.min, tipo: v.tipo, motivo: v.motivo, jog: v.jog, clube: P.t[v.t].id, lado: favor(S, P, v) }));
        if (!P.jogo.var.length) delete P.jogo.var;
      }
    } catch (e) { console.warn("var.js", e); }
    return r;
  };

  // ---- coletiva: pergunta sobre o VAR quando houve lance contra ----
  MB.perguntaVAR = (S, P) => {
    const meuLado = P.t.findIndex(t => t.id === S.clubeId);
    const contra = (P.var || []).filter(v => v.muda && favor(S, P, v) < 0);
    if (!contra.length) return null;
    const v = contra[contra.length - 1], j = v.jog && S.jogadores[v.jog];
    const desc = { gol: "o gol anulado", vermelho: "o vermelho revisto", amarelo: "o amarelo que virou vermelho", penalti: "o pênalti cancelado", faltaArea: "o pênalti marcado pelo VAR", impedimento: "o gol validado pelo VAR" }[v.tipo] || "o lance revisto";
    return { p: `O VAR mudou ${desc} aos ${v.min}'${j ? ` (lance com ${MB.apelido(j.n)})` : ""}. Como você viu a revisão?`, op: [
      { t: "O VAR está aí para corrigir. Vou rever o lance com calma.", ef: { imprensa: 2, diretoria: 1 } },
      { t: "Erraram de novo contra nós. Vou pedir o áudio à CBF.", ef: { torcida: 4, imprensa: -2, multaVar: 1 } },
      { t: "Pelo jeito o VAR só enxerga um lado do campo.", ef: { torcida: 3, imprensa: -3, multaVar: 1 } }] };
  };
  // fala critica sobre a arbitragem: 10% de chance de multa do STJD
  const efOrig = MB.aplicarEfeito;
  if (efOrig) MB.aplicarEfeito = function (S, ef) {
    const r = efOrig.apply(this, arguments);
    if (ef && ef.multaVar && MB.chance(0.1)) {
      const c = S.clubes[S.clubeId], valor = Math.round((20000 + MB.rnd() * 60000) / 1000) * 1000;
      c.caixa -= valor;
      if (MB.mensagem) MB.mensagem(S, "Departamento jurídico", "STJD multa o clube pela crítica à arbitragem", `O STJD aplicou multa de ${MB.dinheiro ? MB.dinheiro(valor) : valor} ao clube pelas declarações do técnico sobre o VAR na coletiva (art. 258 do CBJD). O valor já saiu do caixa.`);
    }
    return r;
  };
})();
