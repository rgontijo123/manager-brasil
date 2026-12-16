// Contratos (duracao, renegociacao), emprestimos e jogadores livres
var MB = globalThis.MB = globalThis.MB || {};

(() => {
  const mil = v => Math.round(v / 1000) * 1000;

  // fim do contrato (31/dez do ano devolvido); quem nao tem ganha um, fixo pelo id
  MB.contratoAte = (S, j) => {
    if (!j.contrato) j.contrato = S.ano + (j.i >= 32 ? (j.id % 3 === 0 ? 0 : 1) : j.id % 6 === 0 ? 0 : 1 + (j.id % 4));
    return j.contrato;
  };
  MB.anosRestantes = (S, j) => MB.contratoAte(S, j) - S.ano;   // 0 = acaba no fim desta temporada

  // quanto o jogador aceita ganhar (salario minimo mensal) para assinar por "anos" temporadas
  MB.pedidaSalarial = (S, j, anos, clubeId = S.clubeId) => {
    const c = S.clubes[clubeId];
    let ref = MB.salario(j);                                        // salario de mercado pela qualidade
    ref *= 1 + (60 - (j.moral || 60)) / 220;                        // insatisfeito pede mais
    const jogos = j.c === clubeId ? MB.jogosDoClube(S, clubeId).filter(g => g.jogado).length : 0;
    if (j.c === clubeId && j.est && jogos >= 6 && j.est.j < jogos * 0.35) ref *= 0.93;   // joga pouco: aceita menos para ficar
    if (j.i >= 31) ref *= 1 - Math.min(0.2, 0.05 * Math.max(0, anos - 1));               // veterano troca salario por anos
    else if (j.i <= 24 && anos >= 4) ref *= 1.06;                                        // jovem nao quer se prender barato
    if (j.c === clubeId && MB.anosRestantes(S, j) <= 0 && j.i < 31) ref *= 1.08;         // contrato no fim: tem a faca e o queijo
    if (j.c !== clubeId && c) ref *= Math.max(0.85, Math.min(1.35, (S.clubes[j.c] ? S.clubes[j.c].rep : c.rep) / c.rep)); // clube menor paga mais
    // ninguem aceita perder mais de 25% de uma vez
    const piso = j.c === clubeId ? j.sal * 0.75 : 0;
    return mil(Math.max(ref, piso, 3000));
  };

  // renegociar contrato de jogador meu (subir ou baixar salario, mudar a duracao)
  MB.renegociar = (S, id, sal, anos) => {
    const j = S.jogadores[id];
    if (!j || j.c !== S.clubeId) return { ok: false, msg: "Ele não é do seu elenco." };
    if (j.emp) return { ok: false, msg: "Jogador emprestado: o contrato é com o clube dono." };
    if (j.negBloq && j.negBloq > S.data) return { ok: false, msg: `${MB.apelido(j.n)} não quer conversar sobre contrato até ${MB.fmtData(j.negBloq)}.` };
    anos = MB.clamp(Math.round(anos), 1, 5);
    sal = mil(sal);
    const pede = MB.pedidaSalarial(S, j, anos);
    const nome = MB.apelido(j.n);
    if (sal < pede) {
      j.negTent = (j.negTent || 0) + 1;
      j.moral = MB.clamp(j.moral - (sal < j.sal ? 4 : 1), 10, 100);
      if (j.negTent >= 3) { j.negBloq = MB.addDias(S.data, 30); j.negTent = 0; return { ok: false, msg: `${nome} se irritou com as propostas e encerrou a conversa. Só volta a negociar daqui a 30 dias.` }; }
      const quanto = sal < j.sal ? `Ele não aceita reduzir para ${MB.dinheiro(sal)}.` : `${MB.dinheiro(sal)} é pouco.`;
      return { ok: false, msg: `${quanto} O empresário fala em ${MB.dinheiro(pede)}/mês por ${anos} ${anos > 1 ? "anos" : "ano"}.`, pede };
    }
    const antes = j.sal;
    j.sal = sal; j.contrato = S.ano + anos; j.negTent = 0;
    const dif = (sal - antes) / Math.max(1, antes);
    j.moral = MB.clamp(j.moral + (dif >= 0 ? Math.min(12, 3 + dif * 40) : Math.max(-10, dif * 30)), 10, 100);
    const txt = dif < -0.02 ? `${nome} aceitou reduzir o salário de ${MB.dinheiro(antes)} para ${MB.dinheiro(sal)} e renovou até dezembro de ${j.contrato}.`
      : dif > 0.02 ? `${nome} renovou até dezembro de ${j.contrato} com aumento: ${MB.dinheiro(sal)}/mês.` : `${nome} renovou até dezembro de ${j.contrato}, mantendo o salário.`;
    if (MB.ovr(j) >= 66) MB.noticia(S, "transferencia", `${nome} renova com o ${S.clubes[S.clubeId].curto} até ${j.contrato}`, txt, { jogador: j.id, clube: S.clubeId });
    return { ok: true, msg: txt };
  };

  // ---------------- emprestimos ----------------
  // ate: "meio" (30 de junho) ou "fim" (fim da temporada); pct: parte do salario paga por mim (0.25 a 1); taxa: valor pago ao dono
  MB.pedirEmprestimo = (S, id, ate, pct, taxa = 0) => {
    const j = S.jogadores[id], meu = S.clubes[S.clubeId], dono = j && S.clubes[j.c];
    if (!j || !dono) return { ok: false, msg: "Jogador sem clube: contrate direto, sem custo de transferência." };
    if (!MB.janelaAberta(S)) return { ok: false, msg: "A janela de transferências está fechada." };
    if (j.emp) return { ok: false, msg: `${MB.apelido(j.n)} já está emprestado.` };
    if (taxa > meu.caixa) return { ok: false, msg: "Não há dinheiro em caixa para essa taxa." };
    const meusEmp = Object.values(S.jogadores).filter(x => x.emp && x.c === S.clubeId).length;
    if (meusEmp >= 5) return { ok: false, msg: "Limite de 5 jogadores emprestados no elenco." };
    if (MB.elenco(S, S.clubeId).length >= 40) return { ok: false, msg: "Elenco cheio (máximo 40). Libere espaço: coloque jogadores à venda, empreste ou rescinda no perfil deles." };
    const fim = ate === "meio" ? `${S.ano}-06-30` : (S.temporada.fim || `${S.ano}-12-15`);
    if (fim <= MB.addDias(S.data, 20)) return { ok: false, msg: "Prazo curto demais: escolha o empréstimo até o fim da temporada." };
    const ordem = MB.elenco(S, dono.id).sort((a, b) => MB.ovr(b) - MB.ovr(a)).map(x => x.id);
    const rank = ordem.indexOf(j.id);
    const nome = MB.apelido(j.n);
    if (rank >= 0 && rank < 11 && j.i > 21) return { ok: false, msg: `O ${dono.curto} não empresta ${nome}: é titular do time.` };
    // quanto do salario o dono quer que eu pague
    let precisa = rank < 16 ? 0.85 : j.i <= 21 ? 0.4 : 0.55;
    precisa -= Math.min(0.35, taxa / Math.max(1, j.valor * 0.15) * 0.35);     // taxa de emprestimo amolece o dono
    if (pct < precisa - 0.001) return { ok: false, msg: `O ${dono.curto} topa conversar, mas quer que você pague pelo menos ${Math.round(MB.clamp(precisa, 0.25, 1) * 100)}% do salário (${MB.dinheiro(j.sal)}/mês)${taxa ? "" : " ou uma taxa de empréstimo"}.` };
    // o jogador precisa querer: time muito menor so convence quem nao joga
    if (meu.rep < dono.rep * 0.55 && rank < 16 && MB.ovr(j) >= 70) return { ok: false, msg: `${nome} não quer descer de patamar agora.` };
    meu.caixa -= taxa; dono.caixa += taxa;
    j.emp = { dono: dono.id, ate: fim, pct: MB.clamp(pct, 0.25, 1) };
    MB.mudarClube(S, j, S.clubeId);
    j.moral = MB.clamp(j.moral + 8, 10, 100);
    (S.emprestimos = S.emprestimos || []).push(j.id);
    MB.noticia(S, "transferencia", `${meu.curto} acerta o empréstimo de ${j.n}`,
      `${j.n} chega por empréstimo do ${dono.curto} até ${MB.fmtData(fim)}. O ${meu.curto} paga ${Math.round(j.emp.pct * 100)}% do salário${taxa ? " e uma taxa de " + MB.dinheiro(taxa) : ""}.`, { jogador: j.id, clube: S.clubeId });
    return { ok: true, msg: `Fechado! ${nome} chega por empréstimo até ${MB.fmtData(fim)}.` };
  };

  // devolve quem terminou o emprestimo (todo dia; "todos" na virada da temporada)
  MB.devolverEmprestimos = (S, todos) => {
    if (!S.emprestimos || !S.emprestimos.length) return;
    S.emprestimos = S.emprestimos.filter(id => {
      const j = S.jogadores[id];
      if (!j || !j.emp) return false;
      if (!todos && j.emp.ate > S.data) return true;
      const dono = S.clubes[j.emp.dono], meu = j.c === S.clubeId;
      delete j.emp;
      if (dono) MB.mudarClube(S, j, dono.id);
      if (dono && dono.id === S.clubeId) MB.mensagem(S, "Departamento de futebol", `${j.n} volta de empréstimo`, `${j.n} terminou o empréstimo e voltou ao elenco. Ele já pode ser escalado.`);
      else if (meu) MB.mensagem(S, "Departamento de futebol", `Fim do empréstimo de ${j.n}`, `${j.n} voltou para o ${dono ? dono.curto : "clube de origem"}. Se quiser ficar com ele, faça uma proposta de compra.`);
      return false;
    });
  };

  // ---------------- jogadores livres ----------------
  MB.contratarLivre = (S, id, sal, anos) => {
    const j = S.jogadores[id];
    if (!j || j.c != null || j.aposentado) return { ok: false, msg: "Esse jogador não está livre." };
    if (MB.elenco(S, S.clubeId).length >= 40) return { ok: false, msg: "Elenco cheio (máximo 40). Libere espaço: coloque jogadores à venda, empreste ou rescinda no perfil deles." };
    anos = MB.clamp(Math.round(anos), 1, 5);
    const pede = mil(MB.salario(j) * (j.i >= 31 ? 1 - Math.min(0.2, 0.05 * (anos - 1)) : 1) * 0.95);
    if (sal < pede) return { ok: false, msg: `${MB.apelido(j.n)} quer pelo menos ${MB.dinheiro(pede)}/mês.`, pede };
    MB.mudarClube(S, j, S.clubeId);
    j.sal = mil(sal); j.contrato = S.ano + anos; j.moral = 80; delete j.livreDesde;
    MB.noticia(S, "transferencia", `${S.clubes[S.clubeId].curto} contrata ${j.n}, que estava livre`, `${j.n} assina até dezembro de ${j.contrato}, sem custo de transferência.`, { jogador: j.id, clube: S.clubeId });
    return { ok: true, msg: `${j.n} assinou até dezembro de ${j.contrato}!` };
  };

  // folha de cada clube (emprestado: cada clube paga a sua parte)
  MB.folhas = S => {
    const f = {};
    for (const id in S.jogadores) {
      const j = S.jogadores[id];
      if (j.c == null) continue;
      if (j.emp) { f[j.c] = (f[j.c] || 0) + j.sal * j.emp.pct; f[j.emp.dono] = (f[j.emp.dono] || 0) + j.sal * (1 - j.emp.pct); }
      else f[j.c] = (f[j.c] || 0) + j.sal;
    }
    return f;
  };

  // aviso de contratos terminando (outubro) e virada de temporada
  MB.avisoContratos = S => {
    const fim = MB.elenco(S, S.clubeId).filter(j => !j.emp && MB.anosRestantes(S, j) <= 0).sort((a, b) => MB.ovr(b) - MB.ovr(a));
    if (fim.length) MB.mensagem(S, "Departamento de futebol", `${fim.length} ${fim.length > 1 ? "contratos terminam" : "contrato termina"} em dezembro`,
      `Sem renovação, saem de graça no fim da temporada: ${fim.map(j => `${j.n} (${j.p}, ${MB.ovr(j)})`).join(", ")}. Abra o perfil do jogador para renegociar.${MB.resumoElencoFicando ? " " + MB.resumoElencoFicando(S) : ""}`);
  };
  // quantos ficam para o ano que vem e quais posicoes ficam descobertas
  MB.MINIMO_POS = { GOL: 2, ZAG: 3, LD: 1, LE: 1, VOL: 2, MC: 2, MEI: 1, PD: 1, PE: 1, ATA: 2 };
  MB.elencoFicando = S => MB.elenco(S, S.clubeId).filter(j => !(j.emp && j.emp.dono !== S.clubeId) && MB.anosRestantes(S, j) > 0);
  MB.posicoesDescobertas = (S, lista) => {
    const cnt = {}; for (const j of lista) { cnt[j.p] = (cnt[j.p] || 0) + 1; }
    return Object.entries(MB.MINIMO_POS).filter(([p, n]) => (cnt[p] || 0) < n).map(([p, n]) => `${MB.POS_NOMES[p].toLowerCase()} (${cnt[p] || 0} de ${n})`);
  };
  MB.resumoElencoFicando = S => {
    const fica = MB.elencoFicando(S), desc = MB.posicoesDescobertas(S, fica);
    return `Se ninguém renovar, o elenco de ${S.ano + 1} começa com ${fica.length} jogadores${fica.length < 22 ? " (abaixo do mínimo recomendado de 22)" : ""}.${desc.length ? ` Posições descobertas: ${desc.join(", ")}.` : ""}`;
  };
  MB.contratosNovaTemporada = (S, anoNovo) => {
    MB.devolverEmprestimos(S, true);
    const sairam = [];
    for (const id in S.jogadores) {
      const j = S.jogadores[id];
      if (j.aposentado) continue;
      if (j.c == null) {                     // livre ha uma temporada inteira: encerra a carreira
        if (j.livreDesde && j.livreDesde < anoNovo - 1) j.aposentado = true;
        continue;
      }
      if (MB.contratoAte(S, j) >= anoNovo) continue;
      if (j.c === S.clubeId) { sairam.push(j); MB.mudarClube(S, j, null); j.livreDesde = anoNovo - 1; }
      else j.contrato = anoNovo + MB.rint(0, 2);   // a IA renova
    }
    if (sairam.length) MB.noticia(S, "transferencia", `${sairam.length > 1 ? sairam.length + " jogadores deixam" : sairam[0].n + " deixa"} o ${S.clubes[S.clubeId].curto} ao fim do contrato`,
      `Sem renovação, ${sairam.map(j => j.n).join(", ")} ${sairam.length > 1 ? "saem" : "sai"} de graça e ${sairam.length > 1 ? "ficam livres" : "fica livre"} no mercado.`, { clube: S.clubeId });
  };
  // a IA contrata jogadores livres de vez em quando
  MB.livresIA = S => {
    if (!MB.chance(0.15)) return;
    const livres = Object.values(S.jogadores).filter(j => j.c == null && !j.aposentado && j.i < 35);
    if (!livres.length) return;
    const j = MB.pick(livres), nivel = MB.ovr(j);
    const cl = MB.pick(Object.values(S.clubes).filter(c => c.id !== S.clubeId && c.div !== "EXT" && MB.elenco(S, c.id).length < 30
      && MB.avg(MB.elenco(S, c.id).map(MB.ovr).sort((a, b) => b - a).slice(0, 18)) <= nivel + 2));
    if (!cl) return;
    MB.mudarClube(S, j, cl.id);
    j.sal = MB.salario(j); j.contrato = S.ano + MB.rint(1, 2); delete j.livreDesde;
  };
})();
