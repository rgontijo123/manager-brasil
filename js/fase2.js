// FASE 2 da concorrencia (PROMPT_DEVS_concorrencia.md): profundidade de Football Manager.
// Itens deste arquivo (data-f9): 8) tatica com bola / transicao / sem bola, com confronto entre as taticas
//                                10) bola parada: jogadas ensaiadas de escanteio e de falta
// O motor (motor.js) chama MB.modTatico, MB.modEnsaiada e MB.faltaEnsaiada; sem este arquivo ele joga como antes.
(() => {
  const T = MB.telas;
  const em = tm => tm.campo.filter(x => !x.saiu);
  const A = (P, x, k) => { const v = MB.attr(P.S.jogadores[x.id], k); return Number.isFinite(v) ? v : 10; };
  const media = (P, xs, ks) => xs.length ? MB.avg(xs.map(x => MB.avg(ks.map(k => A(P, x, k))))) : 10;
  const top3 = (P, xs, ks) => { const v = xs.map(x => MB.avg(ks.map(k => A(P, x, k)))).sort((a, b) => b - a).slice(0, 3); return v.length ? MB.avg(v) : 10; };

  // ---------------------------------------------------------------------
  // 8) confronto tatico: multiplica a chance criada pelo time que ataca (motor.js, jogada)
  // ---------------------------------------------------------------------
  // cache por partida e minuto (as escalacoes so mudam com substituicao)
  MB.modTatico = (P, at) => {
    const atk = P.t[at], def = P.t[1 - at], a = atk.ins || {}, d = def.ins || {};
    let m = 1;
    // toque curto contra pressao alta: time tecnico sai jogando e acha espaco; time fraco de pe perde a bola
    if (a.passe === "curto" && d.pressao === "alta") {
      const meio = em(atk).filter(x => ["VOL", "MC", "MEI", "ZAG"].includes(x.pos));
      const tec = media(P, meio, ["passe", "tecnica", "decis"]);
      m *= tec >= 13 ? 1.06 : tec <= 10.5 ? 0.92 : 1;
    }
    // bola longa contra linha adiantada: bola nas costas (o motor ja da +7% pela linha alta; aqui o encaixe)
    if (a.passe === "direto" && d.linha === "alta") m *= 1 + MB.clamp((media(P, em(atk).filter(x => ["ATA", "PD", "PE"].includes(x.pos)), ["veloc", "semBola"]) - 11) / 60, -0.03, 0.08);
    // contra retranca (linha baixa): cadenciar nao fura; abrir pelas pontas e cruzar ajuda; bola longa nao acha espaco
    if (d.linha === "baixa") {
      if (a.ritmo === "lento") m *= 0.94;
      if (a.largura === "aberto") m *= 1.04;
      if (a.passe === "direto") m *= 0.95;
    }
    // transicao: contrapressao de quem defende anula boa parte do contra-ataque; recompor fecha espacos
    if (a.contra === "sim" && d.transicao === "contrapressao") m *= 0.9;
    if (d.transicao === "recompor") m *= 0.97;
    // quem ataca recompondo sempre chega com menos gente na frente
    if (a.transicao === "recompor") m *= 0.98;
    // contrapressao recupera a bola mais perto do gol: um pouco mais de chance para quem a usa
    if (a.transicao === "contrapressao") m *= 1.03;
    return m;
  };

  // ---------------------------------------------------------------------
  // 10) bola parada: jogadas ensaiadas (so o time do usuario escolhe; a IA cobra no padrao)
  // ---------------------------------------------------------------------
  MB.ENSAIADAS = {
    esc: { nome: "Escanteio", op: { area: "Na área (padrão)", primeiro: "1º pau, desvio", segundo: "2º pau, cabeçada", curto: "Cobrança curta" },
      dica: { area: "bola na marca do pênalti, para quem chegar", primeiro: "rende com cabeceadores espertos (cabeceio e antecipação)", segundo: "rende com zagueiros altos e fortes (cabeceio e força)", curto: "tira a bola dos zagueiros deles; rende com meias técnicos" } },
    falta: { nome: "Falta perto da área", op: { direto: "Chute direto", cruzado: "Levantar na área" },
      dica: { direto: "depende do cobrador de falta", cruzado: "vira cabeçada; rende com bons cabeceadores" } },
  };
  const ens = (P, at) => { const tm = P.t[at]; return tm.humano ? (P.S.clubes[tm.id].ensaiadas || {}) : {}; };
  MB.modEnsaiada = (P, at) => {
    const tipo = ens(P, at).esc || "area";
    if (tipo === "area") return 1;
    const atk = em(P.t[at]).filter(x => x.pos !== "GOL"), def = em(P.t[1 - at]).filter(x => x.pos !== "GOL");
    const zagDef = top3(P, def, ["cabec", "marc"]);
    let m = 1;
    if (tipo === "primeiro") m = 1 + (top3(P, atk, ["cabec", "antec"]) - zagDef) / 35;
    else if (tipo === "segundo") m = 1 + (top3(P, atk, ["cabec", "forca"]) - zagDef) / 30;
    else if (tipo === "curto") m = 0.8 + (media(P, atk.filter(x => ["MC", "MEI", "PD", "PE"].includes(x.pos)), ["tecnica", "passe", "cruz"]) - 10) / 25;
    return MB.clamp(m, 0.7, 1.35);
  };
  MB.faltaEnsaiada = (P, at) => ens(P, at).falta || "direto";

  // ---------------------------------------------------------------------
  // tela de tatica: card das jogadas ensaiadas e explicacao dos confrontos
  // ---------------------------------------------------------------------
  if (!T) return;
  const tatOrig = T.tatica;
  T.tatica = function () {
    const r = tatOrig.apply(this, arguments);
    try {
      const S = MB.app.S, c = S.clubes[S.clubeId], e = c.ensaiadas || {};
      const instr = document.querySelector(".instr");
      const card = instr && instr.closest(".card");
      if (card && !document.getElementById("ensaiadas")) {
        card.insertAdjacentHTML("beforeend", `<div id="ensaiadas"><div class="instr-grupo">Bola parada</div>
          ${Object.entries(MB.ENSAIADAS).map(([k, d]) => { const at = e[k] || Object.keys(d.op)[0]; return `<div class="instr-lin"><span>${d.nome}</span><div class="seg">${Object.entries(d.op).map(([v, n]) => `<button data-ens="${k}" data-v="${v}" class="${at === v ? "ativo" : ""}" title="${MB.esc(d.dica[v])}">${n}</button>`).join("")}</div></div>
            <p class="peq suave ens-dica" id="ens-dica-${k}" style="margin:2px 0 8px">${MB.esc(d.dica[at])}</p>`; }).join("")}
          <p class="peq suave" style="margin-top:6px">Os confrontos contam: toque curto contra pressão alta só funciona com meio-campo técnico; contra retranca, jogar pelas pontas rende mais que cadenciar; contrapressão desarma o contra-ataque do adversário, mas cansa.</p></div>`);
        document.querySelectorAll("[data-ens]").forEach(b => b.onclick = () => {
          c.ensaiadas = Object.assign({}, c.ensaiadas, { [b.dataset.ens]: b.dataset.v });
          document.querySelectorAll(`[data-ens="${b.dataset.ens}"]`).forEach(x => x.classList.toggle("ativo", x === b));
          const d = document.getElementById("ens-dica-" + b.dataset.ens); if (d) d.textContent = MB.ENSAIADAS[b.dataset.ens].dica[b.dataset.v];
          MB.app.salvarAuto();
        });
      }
    } catch (err) { console.warn("ensaiadas", err); }
    return r;
  };
})();
