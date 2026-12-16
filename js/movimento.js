// MOVIMENTO PELA FICHA E PELAS ORDENS (15/12, pedido do Ricardo): onde cada jogador fica e com que rapidez anda sai dos atributos
// (velocidade, folego, posicionamento, movimentacao sem bola, marcacao), das instrucoes do time e das ordens individuais do tecnico.
// So mexe no desenho (campinho 2D, lance animado e 3D): o resultado do jogo continua saindo do motor.js, que ja usa os mesmos numeros.
(() => {
  const V = MB.mov = {};
  const at = (S, x, k) => S.jogadores[x.id] ? MB.attr(S.jogadores[x.id], k) : 11;
  // rapidez: quem tem 20 de velocidade corre quase o dobro de quem tem 5; cansado, perde ate 20%
  V.rapidez = (S, x) => { const j = S.jogadores[x.id], c = j && Number.isFinite(j.cond) ? j.cond : 100, v = x.pos === "GOL" ? 11 : at(S, x, "veloc"); return (0.62 + v * 0.036) * (0.8 + 0.2 * MB.clamp((c - 40) / 55, 0, 1)); };
  V.reacao = (S, x) => 1.3 - at(S, x, "posic") * 0.027;   // bem posicionado le o lance antes
  // instrucoes do time sobre os blocos: linha de zaga, distancia entre as linhas e largura
  V.time = (ins, estilo) => { const i = ins || {}; return {
    linha: ({ alta: 6, baixa: -6 }[i.linha] || 0) + ({ alta: 3, baixa: -3 }[i.pressao] || 0), vaoD: { alta: 0.84, baixa: 0.92 }[i.pressao] || 1,
    largA: { aberto: 1.14, fechado: 0.8 }[i.largura] || 1, sobeA: ({ of: -4, def: 5 }[estilo] || 0) + (i.ritmo === "rapido" ? -2 : i.ritmo === "lento" ? 2 : 0),
    caca: { alta: 1, baixa: 0.35 }[i.pressao] || 0.7, sobra: i.contra === "sim" ? 8 : 0, recompoe: { recompor: 1, contrapressao: -0.5 }[i.transicao] || 0 }; };
  // distancia ao gol de quem defende (d) e lado (y), ja com ficha e ordens. fundo: 0 zagueiro, 1 atacante
  V.lugar = (S, x, p, o) => {
    const ord = x.ord || {}, lado = x.pos === "LD" || x.pos === "LE" || x.pos === "PD" || x.pos === "PE", beira = p.y > 32 ? 61 : 3;
    let { d, y } = p;
    if (o.ataca) {
      if (ord.apoio === "apoia") d -= 9 + (at(S, x, "folego") - 10) * 0.6; else if (ord.apoio === "fica") d += 9;
      if (ord.ponta === "linha") y += (beira - y) * 0.75; else if (ord.ponta === "dentro") { y += (32 - y) * (o.dBola < 45 ? 0.5 : 0.15); }
      if (ord.area === "area") { d = Math.min(d, o.linha + 1); y += (32 - y) * 0.5; } else if (ord.area === "sai") d += 10;
      if (o.fundo > 0.6 && ord.area !== "sai") { const m = at(S, x, "semBola"); d += MB.clamp((13 - m) * 0.45, -0.5, 4); if (!lado) y += (m - 11) * 0.35 * (p.y > 32 ? 1 : -1); }   // quem se mexe bem fica no limite da linha; quem nao, chega atrasado
      y = 32 + (y - 32) * o.t.largA;
    } else {
      if (ord.lado === "dir" || ord.lado === "esq") y += ((ord.lado === "dir") === (o.l === 0) ? 1 : -1) * 8;   // direita de quem ataca para a direita da tela e embaixo
      if (ord.recompor === "sim") d -= 12; else if (ord.recompor === "nao" && o.fundo > 0.5) d += 8;
      if (o.fundo > 0.6) d -= o.t.recompoe * 5 - o.t.sobra;
      if (o.fundo < 0.35) d -= MB.clamp((12 - at(S, x, "posic")) * 0.35, -0.6, 2.6);   // zagueiro mal posicionado afunda a linha
      if (o.fundo >= 0.35 && o.fundo <= 0.8) d -= (at(S, x, "folego") - 11) * 0.25;
    }
    return { d, y };
  };
  // marcacao individual: cola no alvo, entre ele e o gol; bom marcador fica mais perto. Goleiro nunca e alvo.
  V.marcar = (S, x, alvo, p, q, gD) => { if (alvo.pos === "GOL") return; const f = MB.clamp(0.5 + at(S, x, "marc") * 0.023, 0.5, 0.95), longe = 1.2 + (20 - at(S, x, "marc")) * 0.12; p[0] += (q[0] + (gD === 100 ? 1 : -1) * longe - p[0]) * f; p[1] += (q[1] - p[1]) * f; };
  // ordem de chegada no lance animado: menor = mais perto do gol
  V.pesoLance = (S, x, ataca) => { const o = x.ord || {}; return ataca ? (o.area === "area" ? -14 : o.area === "sai" ? 8 : 0) + (o.apoio === "apoia" ? -10 : o.apoio === "fica" ? 25 : 0) - (at(S, x, "semBola") - 10) * 0.6 : (o.recompor === "sim" ? -12 : o.recompor === "nao" ? 25 : 0) - (at(S, x, "posic") + at(S, x, "marc") - 20) * 0.3; };
})();
