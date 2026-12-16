// Negociacao em rodadas (compra e venda), negociacao com o jogador, parcelas e % de revenda.
// Estado fica em S.negs[jogadorId] (compra) e em m.acao (venda, na caixa de entrada); tudo vai no save.
var MB = globalThis.MB = globalThis.MB || {};
(() => {
  const RODADAS = 3;
  const PARC = { 1: 1, 2: 0.97, 3: 0.94 };                        // quanto vale, para quem vende, receber parcelado
  const janelaId = S => `${S.ano}-${S.data.slice(5) <= "06-30" ? 1 : 2}`;
  const arred = v => v >= 1e6 ? Math.round(v / 1e5) * 1e5 : Math.round(v / 1e4) * 1e4;
  const nomeJ = j => MB.apelido(j.n);

  // valor efetivo de uma oferta para o clube vendedor
  const efetivo = o => o.valor * (PARC[o.parcelas] || 1) * (1 + (o.revenda || 0) * 0.005);

  MB.negDe = (S, jid) => {
    const n = S.negs && S.negs[jid];
    if (n && n.janela !== janelaId(S)) { delete S.negs[jid]; return null; }
    return n || null;
  };

  // ---------------- COMPRA: conversa com o clube ----------------
  MB.negCompra = (S, jid, oferta) => {
    const j = S.jogadores[jid], meu = S.clubes[S.clubeId], dono = j && S.clubes[j.c];
    if (!j || !dono) return { estado: "erro", msg: "Jogador não encontrado." };
    if (!MB.janelaAberta(S)) return { estado: "erro", msg: "A janela de transferências está fechada." };
    if (j.c === S.clubeId) return { estado: "erro", msg: "Ele já é seu jogador." };
    if (j.emp) return { estado: "erro", msg: `${nomeJ(j)} está emprestado ao ${dono.curto}; o dono é o ${S.clubes[j.emp.dono].curto}.` };
    if (MB.elenco(S, S.clubeId).length >= 40) return { estado: "erro", msg: "Elenco cheio (máximo 40). Libere espaço: no perfil de um jogador seu dá para colocá-lo à venda, emprestar ou rescindir." };
    const o = { valor: Math.max(0, +oferta.valor || 0), parcelas: [1, 2, 3].includes(+oferta.parcelas) ? +oferta.parcelas : 1, revenda: [0, 10, 20].includes(+oferta.revenda) ? +oferta.revenda : 0 };
    const entrada = o.valor / o.parcelas;
    if (entrada > meu.caixa) return { estado: "erro", msg: `Não há caixa para a ${o.parcelas > 1 ? "entrada" : "proposta"} (${MB.dinheiro(entrada)}).` };
    S.negs = S.negs || {};
    let n = MB.negDe(S, jid);
    if (n && n.bloqueadoAte && S.data < n.bloqueadoAte)
      return { estado: "bloqueado", msg: `O ${dono.curto} não quer mais conversa sobre ${nomeJ(j)} por enquanto. Tente de novo a partir de ${MB.fmtData(n.bloqueadoAte)}.` };
    if (n && n.clubeOk) return { estado: "jogador", msg: `Já há acordo com o ${dono.curto}. Falta acertar com o jogador.`, neg: n };
    if (!n || n.bloqueadoAte) {
      const pedido = MB.precoPedido(S, j);
      // o minimo real fica escondido: entre 88% e 100% do pedido (mais duro se ele e titular e o clube esta rico)
      n = S.negs[jid] = { janela: janelaId(S), clube: dono.id, rodada: 0, abertura: arred(pedido * 1.12),
        minimo: arred(pedido * (0.88 + MB.rnd() * 0.12)), melhor: 0, contra: null, clubeOk: null, rodJog: 0 };
    }
    const ef = efetivo(o);
    // oferta ofensiva: clube se irrita e fecha a porta por 2 semanas
    if (ef < j.valor * 0.6) {
      n.bloqueadoAte = MB.addDias(S.data, 14);
      return { estado: "irritado", msg: `O ${dono.curto} considerou a oferta um desrespeito e encerrou a conversa. Só volta a ouvir propostas por ${nomeJ(j)} em 14 dias.` };
    }
    // repetir (ou piorar) a mesma oferta gasta paciencia
    if (n.rodada > 0 && ef <= n.melhor * 1.005) {
      n.rodada++;
      if (n.rodada > RODADAS) return desiste(S, n, j, dono);
      return { estado: "contra", msg: `"Vocês mandaram a mesma proposta." O ${dono.curto} mantém a contraproposta de ${MB.dinheiro(n.contra)}. Restam ${RODADAS - n.rodada + 1} rodada(s) de conversa.`, neg: n };
    }
    n.melhor = Math.max(n.melhor, ef);
    if (ef >= n.minimo || (n.contra && o.valor >= n.contra && o.parcelas === 1)) {
      n.clubeOk = o;
      return { estado: "jogador", msg: `Acordo com o ${dono.curto}: ${MB.dinheiro(o.valor)}${o.parcelas > 1 ? ` em ${o.parcelas} parcelas` : " à vista"}${o.revenda ? `, com ${o.revenda}% de uma futura venda` : ""}. Agora é acertar o contrato com ${nomeJ(j)}.`, neg: n };
    }
    n.rodada++;
    if (n.rodada > RODADAS) return desiste(S, n, j, dono);
    // contraproposta: o clube cede um pouco a cada rodada, nunca abaixo do minimo escondido
    const ant = n.contra || n.abertura;
    n.contra = arred(Math.max(n.minimo * (1 + 0.04 * (RODADAS - n.rodada)), ant - (ant - ef) * 0.3));
    if (n.contra <= o.valor) n.contra = arred(o.valor * 1.05);
    const dist = ef / n.minimo;
    const pista = dist < 0.8 ? "As partes ainda estão longe." : dist < 0.93 ? "A conversa avançou, mas ainda falta." : "Estão perto de um acordo.";
    return { estado: "contra", msg: `O ${dono.curto} recusou ${MB.dinheiro(o.valor)} e fez uma contraproposta: ${MB.dinheiro(n.contra)} à vista. ${pista} ${RODADAS - n.rodada + 1 > 1 ? `Restam ${RODADAS - n.rodada + 1} rodadas de conversa.` : "É a última rodada: depois disso eles encerram."}`, neg: n };
  };
  function desiste(S, n, j, dono) {
    n.bloqueadoAte = MB.addDias(S.data, 21); n.contra = null; n.rodada = 0;
    return { estado: "encerrado", msg: `Sem acordo. O ${dono.curto} encerrou a negociação por ${nomeJ(j)} e só volta a conversar em 3 semanas.` };
  }

  // ---------------- COMPRA: conversa com o jogador ----------------
  MB.negJogador = (S, jid, prop) => {
    const j = S.jogadores[jid], meu = S.clubes[S.clubeId];
    const n = MB.negDe(S, jid);
    if (!n || !n.clubeOk) return { estado: "erro", msg: "Primeiro feche o acordo com o clube." };
    if (j.c !== n.clube) { delete S.negs[jid]; return { estado: "erro", msg: `${nomeJ(j)} já não é mais do clube com quem você negociou.` }; }
    if (!MB.janelaAberta(S)) return { estado: "erro", msg: "A janela fechou antes do acerto com o jogador." };
    const anos = Math.max(1, Math.min(5, +prop.anos || 3)), sal = Math.max(0, +prop.salario || 0), luvas = Math.max(0, +prop.luvas || 0);
    const dono = S.clubes[n.clube];
    if (!n.salMin) {
      const atrativo = meu.rep / Math.max(1, dono.rep);
      const base = MB.pedidaSalarial ? MB.pedidaSalarial(S, j, anos, S.clubeId) : j.sal * 1.1;
      n.salMin = Math.max(j.sal * (atrativo >= 1 ? 1.05 : 1.2 / Math.max(0.5, atrativo)), base) * (0.95 + MB.rnd() * 0.1);
    }
    // luvas compensam parte do salario (diluidas no contrato); veterano valoriza mais anos de contrato
    const efSal = sal + luvas / (anos * 12) * 0.85 + (j.i >= 30 ? (anos - 2) * 0.03 * n.salMin : 0);
    const entrada = n.clubeOk.valor / n.clubeOk.parcelas + luvas;
    if (entrada > meu.caixa) return { estado: "erro", msg: `Não há caixa para a entrada da transferência mais as luvas (${MB.dinheiro(entrada)}).` };
    if (efSal >= n.salMin) return fecharCompra(S, j, n, { sal, anos, luvas });
    n.rodJog++;
    if (n.rodJog > RODADAS) {
      delete S.negs[jid];
      return { estado: "encerrado", msg: `${nomeJ(j)} recusou a última proposta e decidiu ficar no ${dono.curto}. O acordo entre os clubes caiu.` };
    }
    const pede = Math.ceil(n.salMin * (1.08 - 0.03 * n.rodJog) / 1000) * 1000;
    return { estado: "contraJog", pede, msg: `O empresário de ${nomeJ(j)} recusou. Ele pede ${MB.dinheiro(pede)}/mês${luvas ? "" : " (ou luvas para compensar)"} por ${anos} ${anos > 1 ? "anos" : "ano"}. ${RODADAS - n.rodJog + 1 > 1 ? `Restam ${RODADAS - n.rodJog + 1} conversas.` : "Última chance."}`, neg: n };
  };
  function fecharCompra(S, j, n, c) {
    const meu = S.clubes[S.clubeId], dono = S.clubes[n.clube], o = n.clubeOk;
    const parc = o.valor / o.parcelas;
    meu.caixa -= parc + c.luvas; dono.caixa += parc;
    S.parcelas = S.parcelas || [];
    for (let k = 1; k < o.parcelas; k++) S.parcelas.push({ de: S.clubeId, para: dono.id, valor: parc, data: MB.addDias(S.data, 180 * k), jogador: j.id });
    MB.mudarClube(S, j, S.clubeId);
    j.sal = Math.round(c.sal / 1000) * 1000; j.moral = 85; j.contrato = S.ano + c.anos;
    if (o.revenda) j.revenda = { clube: dono.id, pct: o.revenda };
    delete S.negs[j.id];
    MB.noticia(S, "transferencia", `${meu.curto} acerta a contratação de ${j.n}`,
      `O ${meu.curto} fechou com o ${dono.curto} por ${MB.dinheiro(o.valor)}${o.parcelas > 1 ? ` em ${o.parcelas} parcelas` : ""}${o.revenda ? ` (o ${dono.curto} fica com ${o.revenda}% de uma futura venda)` : ""}. ${j.n} (${MB.POS_NOMES[j.p].toLowerCase()}, ${j.i} anos) assinou até ${j.contrato}.`, { jogador: j.id, clube: S.clubeId });
    return { estado: "ok", msg: `Negócio fechado! ${j.n} é reforço do ${meu.curto}.` };
  }

  // parcelas a pagar/receber vencem no dia
  const fimDoDiaOrig = MB.fimDoDia;
  MB.fimDoDia = S => {
    fimDoDiaOrig(S);
    if (!S.parcelas || !S.parcelas.length) return;
    const resto = [];
    for (const p of S.parcelas) {
      if (p.data > S.data) { resto.push(p); continue; }
      if (S.clubes[p.de]) S.clubes[p.de].caixa -= p.valor;
      if (S.clubes[p.para]) S.clubes[p.para].caixa += p.valor;
      if (p.de === S.clubeId) MB.mensagem(S, "Financeiro", "Parcela de transferência paga", `Foi paga a parcela de ${MB.dinheiro(p.valor)} ao ${S.clubes[p.para].curto}${S.jogadores[p.jogador] ? ` pela compra de ${S.jogadores[p.jogador].n}` : ""}.`);
    }
    S.parcelas = resto;
  };

  // ---------------- VENDA: proposta que chega na caixa de entrada ----------------
  // o comprador tem um teto escondido; ele sobe a oferta em rodadas ou desiste
  const tetoComprador = (S, a) => {
    if (a.teto == null) {
      const j = S.jogadores[a.jogador], c = S.clubes[a.clube];
      const vontade = 1.05 + MB.rnd() * 0.4;
      a.teto = arred(Math.min(c ? c.caixa * 0.8 : Infinity, Math.max(a.valor * 1.03, j.valor * vontade)));
      a.rod = 0;
    }
    return a.teto;
  };
  MB.contraVenda = (S, msgId, pedido) => {
    const m = S.caixaEntrada.find(x => x.id === msgId);
    if (!m || !m.acao || m.acao.tipo !== "venda") return { estado: "erro", msg: "Proposta não encontrada." };
    const a = m.acao, j = S.jogadores[a.jogador], c = S.clubes[a.clube];
    if (!j || j.c !== S.clubeId) { m.acao = null; m.lida = true; return { estado: "erro", msg: "O jogador não está mais no elenco." }; }
    pedido = arred(+pedido || 0);
    if (pedido <= a.valor) return { estado: "erro", msg: `A contraproposta precisa ser maior que a oferta atual (${MB.dinheiro(a.valor)}). Para vender por esse valor, clique em Aceitar.` };
    const teto = tetoComprador(S, a);
    a.rod++;
    if (pedido <= teto) {
      a.valor = pedido;
      m.texto += ` Você pediu ${MB.dinheiro(pedido)} e o ${c.curto} aceitou.`;
      MB.venderJogador(S, msgId, true);
      return { estado: "ok", msg: `O ${c.curto} aceitou pagar ${MB.dinheiro(pedido)} por ${nomeJ(j)}. Venda concluída.` };
    }
    if (pedido > teto * 1.6 || a.rod > RODADAS) {
      m.texto += ` Você pediu ${MB.dinheiro(pedido)}; o ${c.curto} desistiu do negócio.`;
      m.acao = null; m.lida = true;
      return { estado: "encerrado", msg: `O ${c.curto} achou o pedido alto demais e desistiu de ${nomeJ(j)}.` };
    }
    const nova = arred(Math.min(teto, a.valor + (pedido - a.valor) * (0.35 + MB.rnd() * 0.25)));
    const subiu = nova > a.valor;
    a.valor = Math.max(a.valor, nova);
    m.texto += ` Você pediu ${MB.dinheiro(pedido)}; ${subiu ? `o ${c.curto} subiu a oferta para ${MB.dinheiro(a.valor)}` : `o ${c.curto} manteve ${MB.dinheiro(a.valor)}`}.`;
    if (subiu && MB.ovr(j) >= 70) MB.noticia(S, "transferencia", `${c.curto} sobe a oferta por ${j.n}`, `O ${c.curto} melhorou a proposta ao ${S.clubes[S.clubeId].curto}: agora são ${MB.dinheiro(a.valor)} por ${j.n}.`, { jogador: j.id });
    return { estado: "contra", msg: `${subiu ? `O ${c.curto} subiu para ${MB.dinheiro(a.valor)}` : `O ${c.curto} não subiu: segue em ${MB.dinheiro(a.valor)}`}. ${a.rod >= RODADAS ? "Eles avisam que é a oferta final." : `Restam ${RODADAS - a.rod} contraproposta(s).`}` };
  };

  // % de revenda: quando o usuario vende um jogador com clausula, o clube antigo recebe a parte dele
  const venderOrig = MB.venderJogador;
  MB.venderJogador = (S, msgId, aceitar) => {
    const m = S.caixaEntrada.find(x => x.id === msgId);
    const a = m && m.acao ? Object.assign({}, m.acao) : null;
    venderOrig(S, msgId, aceitar);
    if (!a || !aceitar) return;
    const j = S.jogadores[a.jogador];
    if (j && j.c === a.clube && j.revenda && S.clubes[j.revenda.clube]) {
      const parte = Math.round(a.valor * j.revenda.pct / 100);
      S.clubes[S.clubeId].caixa -= parte; S.clubes[j.revenda.clube].caixa += parte;
      MB.mensagem(S, "Financeiro", `Repasse ao ${S.clubes[j.revenda.clube].curto}`, `Pela cláusula de ${j.revenda.pct}% de revenda, ${MB.dinheiro(parte)} da venda de ${j.n} foram repassados ao ${S.clubes[j.revenda.clube].curto}.`);
      delete j.revenda;
    }
  };


  // ---------------- SAIDAS: lista de venda, emprestimo para outro clube e rescisao ----------------
  MB.listarVenda = (S, id, preco) => {
    const j = S.jogadores[id];
    if (!j || j.c !== S.clubeId || j.emp) return { ok: false, msg: "Só dá para negociar jogadores do seu elenco (e que não estejam emprestados a você)." };
    if (preco === null) { delete j.aVenda; return { ok: true, msg: `${nomeJ(j)} saiu da lista de transferências.` }; }
    j.aVenda = { preco: preco > 0 ? arred(preco) : null, desde: S.data };
    return { ok: true, msg: `${nomeJ(j)} está na lista de transferências${j.aVenda.preco ? ` por ${MB.dinheiro(j.aVenda.preco)}` : ""}. ${MB.janelaAberta(S) ? "As propostas chegam na caixa de entrada." : "As propostas chegam quando a janela abrir."}` };
  };
  // clubes interessados em jogador da lista (chamado todo dia de janela aberta)
  const mercadoOrig = MB.mercadoIA;
  MB.mercadoIA = S => {
    mercadoOrig(S);
    // no maximo 3 propostas pendentes, e nunca duas pelo mesmo jogador
    const pend = S.caixaEntrada.filter(m => m.acao && m.acao.tipo === "venda" && !m.lida);
    if (pend.length >= 3) return;
    const lista = MB.elenco(S, S.clubeId).filter(j => j.aVenda && !j.emp && !pend.some(m => m.acao.jogador === j.id));
    if (!lista.length || !MB.chance(Math.min(0.5, 0.14 * lista.length))) return;
    const j = MB.pick(lista), meu = S.clubes[S.clubeId];
    const nivel = MB.ovr(j);
    const cands = Object.values(S.clubes).filter(c => c.id !== S.clubeId && c.div !== "D" && c.div !== "E" && c.caixa > j.valor * 0.7 && MB.elenco(S, c.id).length < 38
      && Math.abs(MB.avg(MB.elenco(S, c.id).map(MB.ovr).sort((a, b) => b - a).slice(0, 14)) - nivel) < 9);
    const comprador = MB.pick(cands);
    if (!comprador) return;
    const base = j.aVenda.preco ? Math.min(j.aVenda.preco, j.valor * 1.3) : j.valor;
    const valor = arred(Math.max(2e4, base * (0.7 + MB.rnd() * 0.3)));
    MB.mensagem(S, MB.nomeComPais(comprador), `Proposta por ${j.n}`, `O ${MB.nomeComPais(comprador)} soube que ${j.n} está à venda e oferece ${MB.dinheiro(valor)}.`, { tipo: "venda", jogador: j.id, clube: comprador.id, valor });
  };
  // emprestimo para outro clube: o jogo procura um clube onde ele jogue
  MB.emprestarSaida = (S, id, ate) => {
    const j = S.jogadores[id], meu = S.clubes[S.clubeId];
    if (!j || j.c !== S.clubeId || j.emp) return { ok: false, msg: "Jogador não disponível para empréstimo." };
    if (!MB.janelaAberta(S)) return { ok: false, msg: "A janela de transferências está fechada." };
    const fim = ate === "meio" ? `${S.ano}-06-30` : (S.temporada.fim || `${S.ano}-12-15`);
    if (fim <= MB.addDias(S.data, 20)) return { ok: false, msg: "Prazo curto demais: escolha até o fim da temporada." };
    const nivel = MB.ovr(j);
    const destinos = Object.values(S.clubes).filter(c => c.id !== S.clubeId && ["A", "B", "C"].includes(c.div) && MB.elenco(S, c.id).length < 36 && c.rep <= meu.rep * 1.05)
      .map(c => { const el = MB.elenco(S, c.id).filter(x => x.p === j.p || (x.alt || []).includes(j.p)).map(MB.ovr).sort((a, b) => b - a);
        const titular = el.length < 2 || nivel >= el[Math.min(1, el.length - 1)] - 1;
        return { c, titular, nota: (titular ? 100 : 0) + c.rep / 100 }; })
      .filter(x => x.titular).sort((a, b) => b.nota - a.nota);
    if (!destinos.length) return { ok: false, msg: `Nenhum clube se interessou em ${nomeJ(j)} por empréstimo agora. Tente a lista de transferências.` };
    const dest = MB.pick(destinos.slice(0, 4)).c;
    const pct = MB.clamp(0.5 + (nivel - 60) * 0.02, 0.4, 1);         // quanto do salario o outro clube paga
    j.emp = { dono: S.clubeId, ate: fim, pct };
    MB.mudarClube(S, j, dest.id);
    (S.emprestimos = S.emprestimos || []).push(j.id);
    delete j.aVenda;
    MB.noticia(S, "transferencia", `${j.n} é emprestado ao ${dest.curto}`, `O ${meu.curto} emprestou ${j.n} ao ${dest.curto} até ${MB.fmtData(fim)}. O ${dest.curto} paga ${Math.round(pct * 100)}% do salário.`, { jogador: j.id, clube: S.clubeId });
    return { ok: true, msg: `${nomeJ(j)} foi emprestado ao ${dest.curto} até ${MB.fmtData(fim)}. Eles pagam ${Math.round(pct * 100)}% do salário.` };
  };
  // rescisao: paga metade do que falta do contrato e o jogador fica livre
  MB.custoRescisao = (S, j) => {
    const meses = Math.max(1, (MB.contratoAte(S, j) - S.ano) * 12 + (12 - (+S.data.slice(5, 7)) + 1));
    return arred(j.sal * meses * 0.5);
  };
  MB.rescindir = (S, id) => {
    const j = S.jogadores[id], meu = S.clubes[S.clubeId];
    if (!j || j.c !== S.clubeId || j.emp) return { ok: false, msg: "Jogador não disponível." };
    const custo = MB.custoRescisao(S, j);
    if (custo > meu.caixa) return { ok: false, msg: `Não há caixa para a rescisão (${MB.dinheiro(custo)}).` };
    meu.caixa -= custo;
    MB.mudarClube(S, j, null);
    delete j.aVenda; j.livreDesde = S.data;
    MB.noticia(S, "transferencia", `${meu.curto} rescinde com ${j.n}`, `O ${meu.curto} e ${j.n} encerraram o contrato. A rescisão custou ${MB.dinheiro(custo)}. O jogador está livre no mercado.`, { jogador: j.id, clube: S.clubeId });
    MB.completarElenco(S, S.clubeId);
    return { ok: true, msg: `Contrato rescindido. ${nomeJ(j)} está livre. Custo: ${MB.dinheiro(custo)}.` };
  };

  // a proposta antiga (atalho de um clique) passa pelo fluxo novo, sem revelar o preco
  MB.proposta = (S, jogadorId, valor, salario, anos = 3) => {
    const r = MB.negCompra(S, jogadorId, { valor, parcelas: 1, revenda: 0 });
    if (r.estado !== "jogador") return { ok: false, msg: r.msg };
    const r2 = MB.negJogador(S, jogadorId, { salario, anos, luvas: 0 });
    return { ok: r2.estado === "ok", msg: r2.msg };
  };
})();
