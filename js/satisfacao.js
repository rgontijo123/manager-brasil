// Satisfacao dos jogadores do usuario: tempo de jogo x papel esperado, idade e moral.
// Reacao do jogador quando o clube recusa ou aceita uma proposta, motivo da recusa
// e conversas com quem esta insatisfeito (pede minutos, venda ou emprestimo).
(() => {
  const nomeJ = j => MB.apelido ? MB.apelido(j.n) : j.n;
  const curto = (S, id) => (S.clubes[id] ? S.clubes[id].curto : "?");

  // papel no elenco pelo ranking de forca no clube
  MB.papelNoElenco = (S, j) => {
    const el = MB.elenco(S, j.c).filter(x => !x.lesao || x.id === j.id).sort((a, b) => MB.ovr(b) - MB.ovr(a));
    const r = el.findIndex(x => x.id === j.id) + 1;
    if (j.p === "GOL") {                               // goleiro: so 1 joga
      const gols = el.filter(x => x.p === "GOL"), rg = gols.findIndex(x => x.id === j.id) + 1;
      return rg === 1 ? "titular" : rg === 2 ? "reserva" : "pouco usado";
    }
    return r <= 11 ? "titular" : r <= 17 ? "rotação" : r <= 24 ? "reserva" : "pouco usado";
  };
  const ESPERA = { titular: 0.72, "rotação": 0.42, reserva: 0.2, "pouco usado": 0.08 };

  // quanto ele joga (fracao dos jogos do clube na temporada)
  const jogados = (S, cid) => MB.jogosDoClube(S, cid).filter(g => g.jogado).length;
  MB.alvoSatisfacao = (S, j) => {
    const nj = jogados(S, j.c);
    const papel = MB.papelNoElenco(S, j);
    let esp = ESPERA[papel];
    if (j.i <= 20) esp *= 0.45; else if (j.i <= 22) esp *= 0.7;  // jovem sabe que a vez dele demora
    if (j.i >= 34) esp *= 0.8;
    const share = nj >= 4 ? Math.min(1, j.est.j / nj) : esp;
    let alvo = 64 + MB.clamp((share - esp) * 90, -42, 22) + ((j.moral == null ? 65 : j.moral) - 65) * 0.3;
    if (j.promessa) alvo += 6;                                     // esperando a promessa
    return { alvo: MB.clamp(alvo, 5, 98), papel, share, esp };
  };
  MB.satTexto = v => v >= 76 ? "muito satisfeito" : v >= 58 ? "satisfeito" : v >= 42 ? "incomodado" : v >= 26 ? "insatisfeito" : "quer sair";
  MB.satClasse = v => v >= 76 ? "s-otimo" : v >= 58 ? "s-bom" : v >= 42 ? "s-ok" : v >= 26 ? "s-ruim" : "s-pessimo";
  MB.satMotivo = (S, j) => {
    const a = MB.alvoSatisfacao(S, j);
    if (a.share < a.esp - 0.15) return `joga menos do que espera (papel: ${a.papel})`;
    if (a.share > a.esp + 0.15) return j.i <= 22 ? "feliz com as oportunidades" : "joga bastante";
    if (j.moral < 45) return "moral baixa";
    return `papel no elenco: ${a.papel}`;
  };
  const ajustar = (j, d) => { j.sat = MB.clamp((j.sat == null ? 65 : j.sat) + d, 0, 100); };
  MB.ajustarSat = ajustar;

  // atualiza toda semana; manda conversa de quem esta insatisfeito
  MB.atualizarSatisfacao = S => {
    for (const j of MB.elenco(S, S.clubeId)) {
      if (j.emp && j.emp.dono !== S.clubeId) {                     // emprestado a nos: satisfacao menos relevante
        if (j.sat == null) j.sat = 65;
      }
      const { alvo } = MB.alvoSatisfacao(S, j);
      if (j.sat == null) j.sat = Math.round((65 + alvo) / 2);
      j.sat = MB.clamp(j.sat + (alvo - j.sat) * 0.22, 0, 100);
      // promessa de minutos vencida
      if (j.promessa && S.data >= j.promessa.ate) {
        const feitos = j.est.j - j.promessa.base;
        if (feitos >= j.promessa.jogos) {
          ajustar(j, 10);
          MB.mensagem(S, nomeJ(j), "Promessa cumprida", `${j.n} agradece: "O professor cumpriu o que disse. Estou feliz e quero retribuir em campo."`);
        } else {
          ajustar(j, -25); j.moral = MB.clamp(j.moral - 15, 10, 100);
          MB.noticia(S, "elenco", `${j.n} reclama de promessa não cumprida no ${curto(S, S.clubeId)}`, `"Me disseram que eu teria chances, e joguei ${feitos} ${feitos === 1 ? "jogo" : "jogos"}. Vou conversar com meu empresário", disse ${nomeJ(j)}.`, { jogador: j.id, clube: S.clubeId });
        }
        delete j.promessa;
      }
      // insatisfeito pede conversa (no maximo a cada 60 dias)
      if (j.sat < 30 && !j.promessa && !(j.emp) && (!j.convAte || S.data >= j.convAte) && MB.ovr(j) >= 55
        && !S.caixaEntrada.some(m => m.acao && m.acao.tipo === "conversa" && m.acao.jogador === j.id)) {
        j.convAte = MB.addDias(S.data, 60);
        const motivo = MB.satMotivo(S, j);
        const fala = j.i <= 21 ? `"Sei que sou jovem, mas preciso jogar para evoluir. Se não tiver espaço, prefiro ser emprestado."`
          : j.i >= 31 ? `"Estou na reta final da carreira e não quero passar o ano no banco."`
          : `"Eu me sinto pronto e não estou tendo oportunidade. Queria entender o meu papel."`;
        MB.mensagem(S, nomeJ(j), `${j.n} pede uma conversa`, `${j.n} está insatisfeito. Motivo: ${motivo}. ${fala} O que você responde?`, { tipo: "conversa", jogador: j.id });
      }
    }
  };

  // resposta do tecnico na conversa
  MB.responderConversa = (S, msgId, op) => {
    const m = S.caixaEntrada.find(x => x.id === msgId);
    if (!m || !m.acao || m.acao.tipo !== "conversa") return { msg: "Conversa encerrada." };
    const j = S.jogadores[m.acao.jogador];
    m.lida = true; m.acao = null;
    if (!j || j.c !== S.clubeId) return { msg: "O jogador não está mais no elenco." };
    let msg;
    if (op === "minutos") {
      j.promessa = { ate: MB.addDias(S.data, 35), base: j.est.j, jogos: 3 };
      ajustar(j, 18); j.moral = MB.clamp(j.moral + 6, 10, 100);
      msg = `Você prometeu mais minutos a ${nomeJ(j)}: ele espera jogar pelo menos 3 vezes nas próximas 5 semanas.`;
    } else if (op === "venda") {
      MB.listarVenda(S, j.id, 0);
      ajustar(j, 14);
      msg = `${nomeJ(j)} foi colocado na lista de transferências e agradece a franqueza.`;
      MB.noticia(S, "transferencia", `${j.n} está à venda no ${curto(S, S.clubeId)}`, `Insatisfeito com o pouco espaço, ${nomeJ(j)} pediu para sair e o clube aceitou ouvir propostas.`, { jogador: j.id, clube: S.clubeId });
    } else if (op === "emprestimo") {
      const r = MB.emprestarSaida(S, j.id, "fim");
      if (r.ok) { msg = r.msg; ajustar(j, 20); }
      else { j.querEmp = true; ajustar(j, 8); msg = `${r.msg} ${nomeJ(j)} aceita esperar e você pode emprestá-lo pela ficha do jogador quando houver chance.`; }
    } else {                                  // pedir paciencia
      const aceita = j.i <= 21 ? 0.7 : j.sat > 22 ? 0.45 : 0.2;
      if (MB.chance(aceita)) { ajustar(j, 5); msg = `${nomeJ(j)} ouviu e disse que vai seguir trabalhando, mas quer uma chance em breve.`; }
      else {
        ajustar(j, -10); j.moral = MB.clamp(j.moral - 10, 10, 100);
        msg = `${nomeJ(j)} não gostou da resposta.`;
        MB.noticia(S, "elenco", `${j.n} vive situação delicada no ${curto(S, S.clubeId)}`, `Pessoas próximas a ${nomeJ(j)} contam que ele está irritado com a falta de espaço e pode forçar a saída na próxima janela.`, { jogador: j.id, clube: S.clubeId });
      }
    }
    m.texto += ` (${msg})`;
    return { msg };
  };

  // quanto o jogador quer ir para o clube comprador (>0 quer ir, <0 quer ficar)
  MB.vontadeDeSair = (S, j, compradorId) => {
    const meu = S.clubes[j.c], comp = S.clubes[compradorId];
    if (!meu || !comp) return 0;
    const sat = j.sat == null ? 65 : j.sat;
    let v = (comp.rep - meu.rep) / 1000 * 14 + (55 - sat) * 0.7;
    if (comp.div === "EXT" && comp.rep >= meu.rep - 500) v += 6;       // salario em dolar/euro
    if (j.i >= 29 && comp.rep > meu.rep) v += 5;                        // ultimo contrato grande
    const papel = MB.papelNoElenco(S, j);
    if (j.i <= 22 && papel !== "titular") v += 6;                        // jovem quer jogar
    if (papel === "titular" && sat >= 70) v -= 8;                       // feliz e titular
    return v;
  };

  MB.MOTIVOS_RECUSA = {
    titular: "Ele é peça importante do time",
    valor: "O valor está abaixo do que ele vale",
    projeto: "Ele faz parte do projeto do clube",
    momento: "Não vendemos no meio da temporada",
  };

  // recusa com motivo, e a reacao do jogador
  MB.recusarProposta = (S, msgId, motivo = "valor") => {
    const m = S.caixaEntrada.find(x => x.id === msgId);
    if (!m || !m.acao || m.acao.tipo !== "venda") return { msg: "Proposta não encontrada." };
    const a = Object.assign({}, m.acao), j = S.jogadores[a.jogador];
    MB.venderJogador(S, msgId, false);
    if (!j || j.c !== S.clubeId) return { msg: "Proposta recusada." };
    const comp = curto(S, a.clube), meu = curto(S, S.clubeId), papel = MB.papelNoElenco(S, j);
    m.texto = m.texto.replace(" (Proposta recusada.)", ` (Proposta recusada: ${MB.MOTIVOS_RECUSA[motivo] ? MB.MOTIVOS_RECUSA[motivo].toLowerCase() : "sem motivo"}.)`);
    let v = MB.vontadeDeSair(S, j, a.clube);
    if (motivo === "titular") v += papel === "titular" ? -8 : 10;        // dizer que e importante e nao escalar irrita
    if (motivo === "projeto") v -= j.i <= 23 ? 7 : 2;
    if (motivo === "valor") v += 2;                                       // sabe que esta a venda pelo preco certo
    if (motivo === "momento") v -= 1;
    let reac, titulo, texto;
    if (v > 14) {
      reac = "chateado"; ajustar(j, -Math.min(30, 8 + v * 0.5)); j.moral = MB.clamp(j.moral - 8, 10, 100);
      titulo = MB.pick([`${j.n} fica chateado com veto à ida para o ${comp}`, `Bastidores: ${j.n} queria o ${comp} e não gostou da recusa`]);
      texto = `O ${meu} recusou a proposta do ${comp} (${MB.MOTIVOS_RECUSA[motivo].toLowerCase()}). Pessoas próximas a ${nomeJ(j)} dizem que ele via a transferência como ${S.clubes[a.clube] && S.clubes[a.clube].rep > S.clubes[S.clubeId].rep ? "um salto na carreira" : "a chance de jogar mais"} e está decepcionado.`;
    } else if (v < -4) {
      reac = "feliz"; ajustar(j, motivo === "titular" || motivo === "projeto" ? 8 : 4); j.moral = MB.clamp(j.moral + 4, 10, 100);
      titulo = MB.pick([`${j.n} comemora permanência no ${meu}`, `"Estou feliz aqui", diz ${nomeJ(j)} após recusa do ${meu}`]);
      texto = `Depois de o ${meu} recusar a oferta do ${comp}, ${nomeJ(j)} mandou recado: "${motivo === "titular" || motivo === "projeto" ? "Fico feliz em saber que o clube conta comigo." : "Meu foco é aqui, quero ganhar títulos com essa camisa."}"`;
    } else {
      reac = "neutro"; ajustar(j, -2);
      titulo = `${j.n} segue no ${meu} após recusa ao ${comp}`;
      texto = `O ${meu} disse não ao ${comp} (${MB.MOTIVOS_RECUSA[motivo].toLowerCase()}). ${nomeJ(j)} preferiu não comentar e segue treinando normalmente.`;
    }
    if (MB.ovr(j) >= 62 || reac !== "neutro") MB.noticia(S, "transferencia", titulo, texto, { jogador: j.id, clube: S.clubeId });
    const txt = { chateado: `${nomeJ(j)} ficou chateado com a recusa (satisfação: ${MB.satTexto(j.sat)}).`, feliz: `${nomeJ(j)} gostou de ficar.`, neutro: `${nomeJ(j)} aceitou bem a decisão.` }[reac];
    return { msg: `Proposta do ${comp} recusada. ${txt}`, reac };
  };

  // reacao a venda aceita
  const vendaAnt = MB.venderJogador;
  MB.venderJogador = (S, msgId, aceitar) => {
    const m = S.caixaEntrada.find(x => x.id === msgId);
    const a = m && m.acao ? Object.assign({}, m.acao) : null;
    const j = a ? S.jogadores[a.jogador] : null;
    const antes = aceitar && j && j.c === S.clubeId ? { v: MB.vontadeDeSair(S, j, a.clube), papel: MB.papelNoElenco(S, j), sat: j.sat == null ? 65 : j.sat, top: MB.elenco(S, S.clubeId).sort((x, y) => MB.ovr(y) - MB.ovr(x)).slice(0, 5).some(x => x.id === j.id) } : null;
    vendaAnt(S, msgId, aceitar);
    if (!antes || j.c !== a.clube) return;
    const meu = curto(S, S.clubeId), comp = curto(S, a.clube);
    let titulo, texto;
    if (antes.v > 10) {
      titulo = MB.pick([`${j.n} comemora acerto com o ${comp}`, `"Realizo um sonho", diz ${nomeJ(j)} ao assinar com o ${comp}`]);
      texto = `${nomeJ(j)} agradeceu ao ${meu}: "Sou grato por tudo, mas era o momento de dar esse passo." A venda rendeu ${MB.dinheiro(a.valor)}.`;
    } else if (j.i <= 22 && antes.papel !== "titular") {
      titulo = `${j.n} vê no ${comp} a chance de jogar`;
      texto = `Com pouco espaço no ${meu}, ${nomeJ(j)} aposta na mudança: "Quero minutos para crescer. Saio de portas abertas." Valor: ${MB.dinheiro(a.valor)}.`;
    } else if (antes.v < -4 && antes.sat >= 60) {
      titulo = MB.pick([`${j.n} deixa o ${meu} chateado: "Não queria sair"`, `Triste, ${nomeJ(j)} se despede do ${meu}`]);
      texto = `Titular e identificado com a torcida, ${nomeJ(j)} não escondeu a decepção com a venda ao ${comp} por ${MB.dinheiro(a.valor)}: "A decisão não foi minha."`;
      if (antes.top) {                                    // o vestiario sente
        for (const x of MB.elenco(S, S.clubeId)) { x.moral = MB.clamp(x.moral - 3, 10, 100); ajustar(x, -2); }
        texto += ` A saída abalou o elenco.`;
      }
    } else {
      titulo = `${j.n} se despede do ${meu}`;
      texto = `${nomeJ(j)} acertou com o ${comp} (${MB.dinheiro(a.valor)}) e deixou uma mensagem à torcida: "Obrigado pelo carinho."`;
    }
    MB.noticia(S, "transferencia", titulo, texto, { jogador: j.id, clube: S.clubeId });
  };

  // colocar na lista mexe com quem esta feliz e e titular
  const listarAnt = MB.listarVenda;
  MB.listarVenda = (S, id, preco) => {
    const j = S.jogadores[id], ja = j && j.aVenda;
    const r = listarAnt(S, id, preco);
    if (!r.ok || !j || preco === null || ja) return r;
    const papel = MB.papelNoElenco(S, j);
    if ((j.sat == null ? 65 : j.sat) >= 60 && papel === "titular" && j.i > 21) {
      ajustar(j, -15); j.moral = MB.clamp(j.moral - 8, 10, 100);
      MB.noticia(S, "transferencia", `${j.n} se sente desprestigiado no ${curto(S, S.clubeId)}`, `Titular, ${nomeJ(j)} soube que foi colocado à venda e ficou surpreso: "Ninguém conversou comigo."`, { jogador: j.id, clube: S.clubeId });
      r.msg += ` ${nomeJ(j)} não gostou (satisfação caiu).`;
    } else if ((j.sat || 65) < 45) { ajustar(j, 10); r.msg += ` ${nomeJ(j)} ficou aliviado.`; }
    return r;
  };

  // semanal
  const fimAnt = MB.fimDoDia;
  MB.fimDoDia = S => {
    fimAnt(S);
    if (!S.ultSat || S.data >= MB.addDias(S.ultSat, 7)) { S.ultSat = S.data; MB.atualizarSatisfacao(S); }
  };
})();
