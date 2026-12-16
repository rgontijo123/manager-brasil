"use strict";
// Historico de carreira dos jogadores.
//  - real: vem do staff_history.dat do banco do CM (campo "h" do db.json: [ano, clube, emprestimo, jogos, gols]).
//    Fica so no db.json (nao vai para o save) e e consultado pelo id.
//  - na carreira: cada temporada encerrada vira j.th = [[ano, clubeId, emprestimo, jogos, gols], ...];
//    garotos da base ganham j.base = clubeId.
(() => {
  let idx = null;
  const histReal = id => {
    if (!idx) {
      idx = {};
      const db = MB.app && MB.app.db;
      if (db) for (const j of db.jogadores) if (j.h) idx[j.id] = j.h;
    }
    return idx[id] || null;
  };
  MB.histReal = histReal;

  // fecha a temporada: grava o que cada jogador fez (chamar antes de zerar j.est)
  MB.registrarTemporadas = (S, ano) => {
    for (const id in S.jogadores) {
      const j = S.jogadores[id];
      if (j.c == null || j.aposentado) continue;
      const e = j.est || {};
      (j.th = j.th || []).push([ano, j.c, j.emp ? 1 : 0, e.j || 0, e.g || 0]);
    }
  };

  const nomeClube = (S, id) => (S.clubes[id] ? S.clubes[id].curto : "?");

  // linhas agrupadas por passagem: { clube, de, ate, emp, jogos, gols, atual }
  MB.carreira = (S, j) => {
    const anos = [];
    const real = histReal(j.id) || [];
    for (const [a, c, e, jg, g] of real) anos.push({ a, clube: c, emp: !!e, jogos: jg, gols: g });
    for (const [a, cid, e, jg, g] of j.th || []) anos.push({ a, clube: nomeClube(S, cid), emp: !!e, jogos: jg, gols: g });
    if (j.c != null) anos.push({ a: S.ano, clube: nomeClube(S, j.c), emp: !!j.emp, jogos: j.est ? j.est.j : 0, gols: j.est ? j.est.g : 0, atual: true });
    // agrupa anos seguidos no mesmo clube (o banco as vezes repete a temporada em duas linhas)
    const pass = [];
    for (const x of anos) {
      const u = pass[pass.length - 1];
      if (u && u.clube === x.clube && u.emp === x.emp && x.a - u.ate <= 1) {
        u.ate = Math.max(u.ate, x.a); u.jogos += x.jogos; u.gols += x.gols; u.atual = u.atual || x.atual;
      } else pass.push({ clube: x.clube, de: x.a, ate: x.a, emp: x.emp, jogos: x.jogos, gols: x.gols, atual: !!x.atual });
    }
    // origem
    let origem = null;
    const idadeEm = a => j.i - (S.ano - a);
    if (j.base != null) origem = { tipo: "base", clube: nomeClube(S, j.base) };
    else if (real.length) {
      const pri = real[0], clubeAtual = j.c != null ? nomeClube(S, j.c) : null;
      const jovem = idadeEm(pri[0]) <= 20;
      origem = { tipo: jovem ? (pri[1] === clubeAtual ? "cria" : "revelado") : "primeiro", clube: pri[1], ano: pri[0], idade: idadeEm(pri[0]) };
    } else if (j.gerado) origem = { tipo: "desconhecida" };
    return { passagens: pass, origem, temReal: real.length > 0 };
  };

  MB.htmlCarreira = (S, j) => {
    const { passagens, origem, temReal } = MB.carreira(S, j);
    if (!passagens.length) return "";
    const esc = MB.esc;
    let frase = "";
    if (origem) {
      if (origem.tipo === "cria") frase = `<b>Cria da casa:</b> revelado pelo próprio ${esc(origem.clube)}, onde estreou no profissional em ${origem.ano}, aos ${origem.idade} anos.`;
      else if (origem.tipo === "base") frase = `<b>Cria da casa:</b> subiu da base do ${esc(origem.clube)}.`;
      else if (origem.tipo === "revelado") frase = `<b>Revelado pelo ${esc(origem.clube)}</b>: estreou no profissional em ${origem.ano}, aos ${origem.idade} anos.`;
      else if (origem.tipo === "primeiro") frase = `Primeiro clube registrado: <b>${esc(origem.clube)}</b> (${origem.ano}, aos ${origem.idade} anos).`;
    }
    const linhas = passagens.slice().reverse().map(p => `<tr${p.atual ? ' class="car-atual"' : ""}>
      <td class="num">${p.de === p.ate ? p.de : `${p.de}–${p.ate}`}</td>
      <td>${esc(p.clube)}${p.emp ? ' <span class="car-tag">empréstimo</span>' : ""}${p.atual ? ' <span class="car-tag atual">atual</span>' : ""}</td>
      <td class="num">${p.jogos}</td><td class="num">${p.gols}</td></tr>`).join("");
    return `<div class="linha-sep"></div><h3>Carreira <span class="suave" style="text-transform:none;letter-spacing:0;font-weight:400">· clubes por temporada${temReal ? " · dados do banco até 2025" : ""}</span></h3>
      ${frase ? `<p class="peq" style="margin:4px 0 8px">${frase}</p>` : ""}
      <table class="tabela car-tab"><thead><tr><th>Temporada</th><th>Clube</th><th class="num">Jogos</th><th class="num">Gols</th></tr></thead><tbody>${linhas}</tbody></table>`;
  };
})();
