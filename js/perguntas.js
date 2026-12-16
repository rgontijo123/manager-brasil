// PERGUNTAS DA COLETIVA (PROMPT_DEVS_coletiva_reacoes.md): o jornalista pergunta sobre o que aconteceu neste jogo, e as respostas falam do mesmo assunto.
// Cada pergunta nasce de um fato: {k: assunto, peso, p: [jeitos de perguntar], op: [{t: resposta, ef: efeitos, seg: replica do jornalista, prom: promessa cobrada depois do jogo}]}.
// A primeira e sempre a do resultado (ou a do momento, antes do jogo); as outras saem por peso, e assunto usado ha pouco tempo perde a vez.
// Carregado depois de coletiva.js (usa MB.situacaoClube e MB.momentoClube).
(() => {
  const sort = a => a[Math.floor(Math.random() * a.length)];
  const nomeC = (S, id) => S.clubes[id] ? S.clubes[id].curto : "?";
  const ap = j => MB.apelido(j.n);
  const ORD = ["", "primeira", "segunda", "terceira", "quarta", "quinta", "sexta", "sétima", "oitava", "nona", "décima"];
  const ordem = n => ORD[n] || n + "ª";
  const lista = L => L.length < 2 ? L[0] || "" : L.slice(0, -1).join(", ") + " e " + L[L.length - 1];
  const nota1 = n => n.toFixed(1).replace(".", ",");
  const DA = id => MB.daComp(id) === "da", pela = id => DA(id) ? "pela" : "pelo", na = id => DA(id) ? "na" : "no";
  const maiuscula = t => t[0].toUpperCase() + t.slice(1);

  // replicas: resposta forte nao passa em branco
  const SEG = {
    arbitro: () => ({ k: "seg", p: ["Você está dizendo que o juiz errou de propósito?", "Vai formalizar a reclamação na CBF ou fica só no microfone?"], op: [
      { t: "Não falo em má-fé. Falo em erro, e erro tem que ser corrigido.", ef: { imprensa: 2 } },
      { t: "Quem viu o jogo que tire a sua conclusão.", ef: { torcida: 2, imprensa: -2 } },
      { t: "O clube vai mandar o material para a CBF.", ef: { diretoria: -1, torcida: 2 } }] }),
    grupo: () => ({ k: "seg", p: ["Cobrar o grupo em público não pode rachar o vestiário?", "Você já disse isso a eles ou eles vão saber pela imprensa?"], op: [
      { t: "Falei primeiro lá dentro. Aqui só confirmo.", ef: { elenco: 2, prest: 1 } },
      { t: "Quem não aguenta cobrança não joga em time grande.", ef: { elenco: -3, torcida: 2 } },
      { t: "Você tem razão. Esse assunto é nosso.", ef: { elenco: 3, imprensa: -1 } }] }),
    promessa: () => ({ k: "seg", p: ["É uma promessa, professor? Vai virar manchete.", "E se não acontecer, você volta aqui para explicar?"], op: [
      { t: "Pode escrever. Eu assino embaixo.", ef: { torcida: 2, imprensa: -1, prest: 1 } },
      { t: "É confiança no meu time, não é promessa.", ef: { imprensa: 1, elenco: 1 } }] }),
  };

  // ---------- depois do jogo ----------
  const pos = (S, ctx) => {
    const L = [], { g, P } = ctx; let res = ctx.res;
    const add = (k, peso, p, op) => L.push({ k, peso, p, op });
    const l = g.m === S.clubeId ? 0 : 1, advId = l === 0 ? g.v : g.m, meu = nomeC(S, S.clubeId), adv = nomeC(S, advId), tm = P.t[l], J = id => S.jogadores[id];
    const gp = l === 0 ? g.gm : g.gv, gc = l === 0 ? g.gv : g.gm, placar = `${gp} a ${gc}`, placarD = `${gc} a ${gp}`, casa = l === 0 && !g.neutro, st = MB.situacaoClube(S);
    const mm = MB.confrontoDoJogo(S, g), tc = mm && mm.decidido && mm.ultimo ? MB.textoConfronto(S, mm, S.clubeId) : null;
    const pen = g.pm != null ? (l === 0 ? `${g.pm} a ${g.pv}` : `${g.pv} a ${g.pm}`) : null, comp = MB.COMP_NOMES[g.comp], dc = MB.daComp(g.comp);
    const classico = MB.classico && MB.classico(g.m, g.v);
    // a historia do placar
    const gols = (g.gols || []).slice().sort((a, b) => a.per - b.per || a.min - b.min), pl = [0, 0];
    let perdia = 0, vencia = 0; for (const x of gols) { pl[x.t]++; const d = pl[l] - pl[1 - l]; perdia = Math.max(perdia, -d); vencia = Math.max(vencia, d); }
    const ult = gols[gols.length - 1], noFim = ult && ult.per !== 1 && ult.min >= 85 && Math.abs(gp - gc) <= 1 ? ult : null, ult1 = gols.filter(x => x.per === 1);
    const int = [ult1.filter(x => x.t === l).length, ult1.filter(x => x.t !== l).length];   // placar do intervalo: meu, dele
    const mo = MB.momentoClube(S, S.clubeId, g.data), antes = MB.momentoClube(S, S.clubeId, MB.addDias(g.data, -1));
    const ev = P.ev || [], meus = t => ev.filter(e => e.tipo === t && e.t === l), deles = t => ev.filter(e => e.tipo === t && e.t !== l);

    // 1. o resultado
    let p1, o1;
    if (tc && mm.final) {
      p1 = tc.passou ? [`É campeão ${dc} ${comp}${pen ? `, nos pênaltis (${pen})` : ""}! O que passa pela sua cabeça agora?`, `Campeão ${dc} ${comp}! Em que momento você sentiu que a taça era do ${meu}?`]
        : [`Vice ${dc} ${comp}${pen ? `, nos pênaltis (${pen})` : ""}. O que você disse aos jogadores no gramado?`, `A taça ${dc} ${comp} escapou. O que faltou na final?`];
      o1 = tc.passou ? [{ t: "Essa taça é da torcida. Ela empurrou o time.", ef: { torcida: 5 } }, { t: "Essa taça é do grupo. Eles mereceram em cada treino.", ef: { elenco: 5 } }, { t: "Muita gente não acreditava. A taça está aqui.", ef: { torcida: 4, imprensa: -3, prest: 2 } }]
        : [{ t: "Cabeça erguida. Chegar até aqui não é pouco.", ef: { elenco: 4, imprensa: 1 } }, { t: "Faltou ganhar. E a culpa é minha.", ef: { diretoria: 2, torcida: 1, prest: -1 } }, { t: "Dói demais. Mas vamos voltar a uma final.", ef: { torcida: 3, diretoria: -1 } }];
    } else if (tc) {
      const det = pen ? `nos pênaltis (${pen})` : tc.detalhe;
      p1 = tc.passou ? [`O ${meu} elimina o ${adv}${det ? `, ${det},` : ""} e segue vivo ${na(g.comp)} ${comp}. Onde o confronto foi decidido?`, `Vaga garantida contra o ${adv}${det ? `, ${det}` : ""}. Foi do jeito que você planejou?`]
        : [`O ${meu} está fora ${dc} ${comp}${det ? `, ${det}` : ""}. Onde a vaga foi perdida?`, `Eliminação para o ${adv}${det ? `, ${det}` : ""}. Como você explica isso ao torcedor?`];
      o1 = tc.passou ? [{ t: "Mata-mata é cabeça fria, e nós tivemos.", ef: { elenco: 3, prest: 1 } }, { t: "Sofremos mais do que eu queria. Vou corrigir.", ef: { diretoria: 2, imprensa: 2 } }, { t: `Quem tirou o ${adv} pode tirar qualquer um.`, ef: { torcida: 4, imprensa: -2 }, seg: "promessa" }]
        : [{ t: "Eu escolhi o time e eu respondo pela eliminação.", ef: { diretoria: 2, elenco: 2, torcida: -1 } }, { t: "Em mata-mata, um detalhe manda para casa. Hoje foi a gente.", ef: { imprensa: 1 } }, { t: "Teve jogador que não entendeu o tamanho do jogo.", ef: { elenco: -5, torcida: 3 }, seg: "grupo" }];
    } else if (res === "v") {
      if (perdia) {
        p1 = [`O ${meu} saiu atrás${perdia > 1 ? ` por ${perdia} gols` : ""} e virou para ${placar}. O que mudou depois do gol do ${adv}?`, `Virada em cima do ${adv}, ${placar}. Teve bronca, teve conversa ou foi na raça?`];
        o1 = [{ t: "Ninguém se desesperou. Esse grupo tem cabeça.", ef: { elenco: 4 } }, { t: "Mexemos no posicionamento e o jogo virou.", ef: { prest: 2, imprensa: 1 } }, { t: "Valeu a virada, mas não dá para sair atrás toda vez.", ef: { diretoria: 2, elenco: -1 } }];
      } else if (noFim && noFim.t === l) {
        p1 = [`${placar}, com gol aos ${noFim.min} minutos. Você já tinha aceitado o empate?`, `${J(noFim.j) ? ap(J(noFim.j)) : "O gol"} decide aos ${noFim.min} minutos contra o ${adv}. Foi insistência ou foi sorte?`];
        o1 = [{ t: "Aqui se joga até o apito final.", ef: { elenco: 3, torcida: 2 } }, { t: "Confesso que já fazia as contas do empate.", ef: { imprensa: 3 } }, { t: "Sorte ajuda quem está dentro da área.", ef: { prest: 1, torcida: 1 } }];
      } else if (gp - gc >= 3) {
        p1 = [`${placar} no ${adv}${casa ? ", em casa" : ", fora de casa"}. Foi a melhor atuação do time com você?`, `O ${meu} atropelou o ${adv}: ${placar}. Dá para jogar sempre assim?`];
        o1 = [{ t: "Foi muito bom, mas amanhã já é passado.", ef: { diretoria: 2, imprensa: 1 } }, { t: "Hoje o torcedor viu o time que eu quero.", ef: { torcida: 4, elenco: 2 } }, { t: "Quem vier pela frente que se prepare.", ef: { torcida: 4, imprensa: -2 }, seg: "promessa" }];
      } else if (antes.semVencer >= 3) {
        p1 = [`Eram ${antes.semVencer} jogos sem vencer. O ${placar} sobre o ${adv} tira um peso das costas?`, `Enfim a vitória, depois de ${antes.semVencer} jogos. A crise acabou?`];
        o1 = [{ t: "O alívio é grande. Esse grupo sofreu calado.", ef: { elenco: 4 } }, { t: "Uma vitória não resolve nada. Faltam outras.", ef: { diretoria: 2, imprensa: 1 } }, { t: "Crise é palavra de vocês. Aqui dentro teve trabalho.", ef: { imprensa: -3, elenco: 2, torcida: 1 } }];
      } else if (mo.vit >= 3) {
        p1 = [`${placar} no ${adv} e a ${ordem(mo.vit)} vitória seguida. Até onde vai essa série?`, `São ${mo.vit} vitórias em sequência, agora contra o ${adv}. Como segurar a empolgação?`];
        o1 = [{ t: "Só penso na próxima. Foi assim que chegamos aqui.", ef: { diretoria: 2, elenco: 1 } }, { t: "Deixa a torcida sonhar. Ela merece.", ef: { torcida: 4 } }, { t: "Ninguém está jogando mais do que a gente.", ef: { torcida: 3, imprensa: -2, prest: 1 } }];
      } else if (gp - gc === 1) {
        p1 = [`Vitória apertada, ${placar} sobre o ${adv}. Faltou matar o jogo antes?`, `${placar} contra o ${adv}. Deu para respirar só no apito final?`];
        o1 = [{ t: "Faltou matar. Não se dá sopa para o azar.", ef: { diretoria: 2, elenco: -1 } }, { t: "Ganhamos. Hoje durmo em paz.", ef: { torcida: 2 } }, { t: "Sofrer também é saber jogar. Gostei da entrega.", ef: { elenco: 3 } }];
      } else {
        p1 = [`${placar} sobre o ${adv}${antes.ult && antes.ult.r === "d" ? `, depois da derrota para o ${antes.ult.adv}` : ""}. O que funcionou hoje?`, `O ${meu} fez ${placar} no ${adv}. Era esse o plano?`];
        o1 = [{ t: "O grupo cumpriu o plano à risca.", ef: { elenco: 3, prest: 1 } }, { t: "Gostei, mas ainda cedemos espaço demais.", ef: { diretoria: 2, imprensa: 1 } }, { t: "Quem duvidava do time tem a resposta.", ef: { torcida: 4, imprensa: -3 } }];
      }
    } else if (res === "e") {
      if (noFim && noFim.t !== l) {
        p1 = [`O ${adv} empatou aos ${noFim.min} minutos. Esse ${placar} tem gosto de derrota?`, `A vitória escapou aos ${noFim.min} minutos. O time recuou demais?`];
        o1 = [{ t: "Jogamos a vitória fora. Dói, sim.", ef: { torcida: 2, elenco: -1 } }, { t: "Recuamos, e a ordem de segurar foi minha.", ef: { elenco: 3, diretoria: 1, prest: -1 } }, { t: "Faltou concentração. Só acaba quando o juiz apita.", ef: { elenco: -2, diretoria: 1 } }];
      } else if (perdia) {
        p1 = [`O time buscou o empate com o ${adv}${perdia > 1 ? ` depois de estar ${perdia} gols atrás` : ""}. Foi ponto ganho ou vitória perdida?`, `Reação e ${placar} com o ${adv}. O que fica de bom?`];
        o1 = [{ t: "Fica a reação. O time não se entregou.", ef: { elenco: 3 } }, { t: "A reação foi boa. O começo foi muito ruim.", ef: { diretoria: 2, imprensa: 1 } }, { t: "Com mais cinco minutos a gente virava.", ef: { torcida: 2 } }];
      } else {
        const zero = !gp && !gc;
        p1 = zero ? [`Zero a zero com o ${adv}. O que faltou para a bola entrar?`, `Jogo sem gols contra o ${adv}. Foi mérito das defesas ou faltou coragem aos ataques?`] : [`Empate em ${placar} com o ${adv}, ${casa ? "em casa" : "fora de casa"}. Você sai satisfeito?`, `${placar} com o ${adv}. Você assinaria esse resultado antes do jogo?`];
        o1 = [{ t: casa ? "Em casa, empate é pouco. Eu queria a vitória." : "Fora de casa, empate nunca é um desastre.", ef: casa ? { torcida: 2, diretoria: 1 } : { imprensa: 1, elenco: 1 } }, { t: zero ? "Criamos pouco. O ataque vai ter trabalho extra na semana." : "Fomos bem com a bola e mal sem ela.", ef: { diretoria: 2, elenco: -1 } }, { t: "Valorizo a entrega. Ninguém tirou o pé.", ef: { elenco: 3 } }];
      }
    } else if (gc - gp >= 3) {
      p1 = [`${placarD} para o ${adv}. O que aconteceu com o time?`, `O ${meu} foi goleado pelo ${adv}: ${placarD}. Você sente vergonha do que viu?`];
      o1 = [{ t: "Peço desculpas ao torcedor. Isso não pode se repetir.", ef: { torcida: 3, diretoria: 1 } }, { t: "Eu montei mal o time. O erro foi meu.", ef: { elenco: 4, diretoria: -2, imprensa: 2 } }, { t: "Teve gente que não competiu. Não vou fingir que não vi.", ef: { elenco: -5, torcida: 3 }, seg: "grupo" }];
    } else if (vencia) {
      p1 = [`O ${meu} estava na frente e levou a virada do ${adv}. Onde o jogo fugiu da mão?`, `Virada sofrida, ${placarD} para o ${adv}. Faltou perna ou faltou cabeça?`];
      o1 = [{ t: "Faltou cabeça. Depois do empate, nos perdemos.", ef: { elenco: -2, imprensa: 2 } }, { t: "Demorei a mexer. Assumo.", ef: { elenco: 2, imprensa: 2, prest: -1 } }, { t: "Faltou perna. O calendário está cobrando.", ef: { elenco: 2, diretoria: -2 } }];
    } else if (noFim && noFim.t !== l) {
      p1 = [`Gol sofrido aos ${noFim.min} minutos, e derrota por ${placarD}. Como se levanta um time depois disso?`, `O ${adv} venceu com gol aos ${noFim.min} minutos. Foi desatenção?`];
      o1 = [{ t: "Teve desatenção, e custou caro.", ef: { elenco: -2, diretoria: 1 } }, { t: "Amanhã tem treino. É assim que se levanta.", ef: { elenco: 2, imprensa: 1 } }, { t: "Não merecíamos. O futebol às vezes é cruel.", ef: { elenco: 2, torcida: -1 } }];
    } else {
      p1 = [antes.vit >= 3 ? `Acabou a série de ${antes.vit} vitórias, com ${placarD} para o ${adv}. O time relaxou?` : `Derrota por ${placarD} para o ${adv}${mo.der >= 2 ? `, a ${ordem(mo.der)} seguida` : ""}. O que você viu de errado?`, `${placarD} para o ${adv}${casa ? ", diante da torcida" : ", fora de casa"}. Você faria algo diferente?`];
      o1 = [{ t: "Errei na escolha de hoje. Faria diferente.", ef: { elenco: 3, imprensa: 2, prest: -1 } }, { t: "Faltou vontade, e isso eu não aceito.", ef: { elenco: -4, torcida: 3 }, seg: "grupo" }, { t: `O ${adv} foi melhor. Parabéns a eles.`, ef: { imprensa: 3, torcida: -2 } }];
    }
    L.push({ k: "resultado", peso: 99, p: p1, op: o1 });
    if (tc) res = tc.passou ? "v" : "d";

    // 2. a promessa feita antes do jogo
    const pr = g.prom || {};
    if (pr.vitoria) {
      if (res === "v") add("promessa", 12, [`Antes do jogo você disse: "${pr.vitoria}" E ganhou. Vai prometer de novo?`], [{ t: "Eu conheço o meu time. Só isso.", ef: { elenco: 3, prest: 2 } }, { t: "Melhor não abusar. Hoje deu certo.", ef: { imprensa: 3 } }]);
      else add("promessa", 12, [`Antes do jogo você disse: "${pr.vitoria}" Não aconteceu. Falou demais?`], [{ t: "Falei. Aprendi a lição.", ef: { imprensa: 3, prest: -1 } }, { t: "Prefiro errar confiando do que entrar com medo.", ef: { elenco: 3, torcida: 1, imprensa: -1 } }, { t: "Vocês adoram tirar frase do contexto.", ef: { imprensa: -4, torcida: 1 } }]);
    }
    const jt = pr.titular && J(pr.titular);
    if (jt && jt.c === S.clubeId) {
      const x = tm.campo.find(y => y.id === jt.id);
      if (!x || x.entrou != null) add("promessaTit", 11, [`Você garantiu ${ap(jt)} entre os titulares, e ele ${x ? "começou no banco" : "nem entrou"}. O que houve?`], [{ t: "Mudei de ideia no último treino. Já falei com ele.", ef: { jog: { [jt.id]: -4 }, imprensa: 1 } }, { t: "Errei em prometer. Ele vai ter a vez dele.", ef: { jog: { [jt.id]: 4 }, prest: -1 } }]);
      else add("promessaTit", 8, [`Você bancou ${ap(jt)} de titular, e ele saiu com nota ${nota1(x.nota)}. ${x.nota >= 6.5 ? "Ganhou a vaga?" : "Ainda banca?"}`], [{ t: x.nota >= 6.5 ? "Ganhou. Segue no time." : "Confio nele. Segue no time.", ef: { jog: { [jt.id]: 8 } } }, { t: "Foi um jogo só. Vamos ver no próximo.", ef: { jog: { [jt.id]: -2 }, elenco: 1 } }]);
    }

    // 3. os personagens
    const porJog = {}; gols.filter(x => x.t === l && J(x.j)).forEach(x => { porJog[x.j] = (porJog[x.j] || 0) + 1; });
    const art = Object.entries(porJog).sort((a, b) => b[1] - a[1])[0], noCampo = id => tm.campo.find(x => x.id === id);
    if (art && art[1] >= 2) {
      const j = J(art[0]);
      add("artilheiro", 7, [art[1] >= 3 ? `${ap(j)} fez ${art[1]} gols. Dá para segurar um jogador assim no clube?` : `Dois gols de ${ap(j)}. Ele é o dono do ataque?`, `${ap(j)} marcou ${art[1]} vezes contra o ${adv}. O que ele tem de especial?`],
        [{ t: "É diferenciado. Pensa antes dos outros.", ef: { jog: { [j.id]: 10 }, elenco: -1 } }, { t: "Ele fez os gols, mas a bola chegou redonda.", ef: { jog: { [j.id]: 4 }, elenco: 3 } }, { t: "Pode fazer mais. Ele sabe o que eu cobro.", ef: { jog: { [j.id]: -2 }, diretoria: 1 } }]);
    }
    const doBanco = gols.find(x => { const y = x.t === l && noCampo(x.j); return y && y.entrou > 0; });
    if (doBanco) {
      const j = J(doBanco.j), y = noCampo(doBanco.j);
      add("banco", 6.5, [`${ap(j)} saiu do banco aos ${y.entrou} e fez gol aos ${doBanco.min}. Estrela do técnico?`, `${ap(j)} entrou e marcou. Isso muda a sua cabeça para a próxima escalação?`],
        [{ t: "O mérito é dele, que entrou ligado.", ef: { jog: { [j.id]: 8 }, elenco: 1 } }, { t: "A gente treina para isso. Não foi sorte.", ef: { prest: 2, imprensa: 1 } }, { t: "Quem decide joga. Ele está no páreo.", ef: { jog: { [j.id]: 10 }, elenco: -2 } }]);
    }
    const jovem = gols.map(x => x.t === l && J(x.j)).find(j => j && j.i <= 20);
    if (jovem) add("jovem", 5.5, [`${ap(jovem)}, de ${jovem.i} anos, deixou o dele. Como proteger um garoto dessa idade?`],
      [{ t: "Com carinho e cobrança. Ele tem os pés no chão.", ef: { jog: { [jovem.id]: 6 }, diretoria: 1 } }, { t: "Joga como gente grande, vai ser tratado como gente grande.", ef: { jog: { [jovem.id]: 8 }, torcida: 2 } }]);
    const perdeuPen = ev.find(e => e.origem === "penalti" && e.tipo !== "gol" && e.t === l);
    if (perdeuPen && J(perdeuPen.jog)) {
      const j = J(perdeuPen.jog);
      add("penaltiPerdido", 8, [`${ap(j)} perdeu um pênalti aos ${perdeuPen.min}. Ele continua sendo o cobrador?`, res === "v" ? `O pênalti perdido por ${ap(j)} não fez falta hoje. E num jogo decisivo?` : `O pênalti que ${ap(j)} perdeu custou o resultado?`],
        [{ t: "Só perde quem tem coragem de bater. Segue com ele.", ef: { jog: { [j.id]: 10 }, elenco: 2, torcida: -1 } }, { t: "Vamos rever a ordem dos batedores.", ef: { jog: { [j.id]: -6 }, diretoria: 1 } }, { t: "Treina todo dia. Não pode perder.", ef: { jog: { [j.id]: -10 }, torcida: 3, elenco: -1 } }]);
    }
    const pegou = ev.find(e => e.origem === "penalti" && e.tipo === "defesa" && e.t !== l), gk = tm.campo.find(x => x.pos === "GOL" && x.entrou == null);
    if (gk && J(gk.id) && (pegou || (gk.nota >= 7.4 && gc <= 1))) {
      const j = J(gk.id);
      add("goleiro", pegou ? 7.5 : 4.5, [pegou ? `${ap(j)} defendeu um pênalti aos ${pegou.min}. Foi o lance do jogo?` : `${ap(j)} segurou o ${adv} com nota ${nota1(gk.nota)}. O goleiro trabalhou mais do que devia?`],
        [{ t: "Grande goleiro decide jogo. Hoje ele ajudou demais.", ef: { jog: { [j.id]: 8 } } }, { t: "Fez a parte dele. Eu queria que ele trabalhasse menos.", ef: { jog: { [j.id]: 2 }, diretoria: 2 } }]);
    }
    const fora = meus("vermelho")[0], foraDele = deles("vermelho")[0];
    if (fora && J(fora.jog)) {
      const j = J(fora.jog), pe = fora.placar ? [fora.placar[l], fora.placar[1 - l]] : null;
      add("expulso", 8, [`${ap(j)} foi expulso aos ${fora.min}${pe ? `, com ${pe[0]} a ${pe[1]} no placar` : ""}. ${res === "v" ? "Como o time aguentou com dez?" : "O jogo acabou ali?"}`, `O vermelho de ${ap(j)}, aos ${fora.min}, foi falta de controle?`],
        [{ t: "Ele errou e sabe. Vai ser cobrado internamente.", ef: { jog: { [j.id]: -4 }, diretoria: 2 } }, { t: "Foi um lance de jogo. Estou com ele.", ef: { jog: { [j.id]: 8 }, torcida: -1 } }, { t: "Para mim, não era vermelho.", ef: { jog: { [j.id]: 5 }, torcida: 2, imprensa: -2 }, seg: "arbitro" }]);
    } else if (foraDele && foraDele.min <= 78 && res !== "v" && !tc) add("comUmAMais", 8, [`O ${adv} ficou com dez aos ${foraDele.min}, e mesmo assim o ${meu} não venceu. Por quê?`],
      [{ t: "Faltou paciência para rodar a bola.", ef: { diretoria: 1, imprensa: 1 } }, { t: "Com um a mais, tinha que ganhar. Não tem desculpa.", ef: { elenco: -2, torcida: 3 } }, { t: "Eles se fecharam bem. Acontece.", ef: { torcida: -2, imprensa: 1 } }]);
    const sofri = gols.filter(x => x.t !== l), carrasco = sofri.find(x => sofri.filter(y => y.j === x.j).length >= 2);
    if (carrasco && J(carrasco.j)) add("carrasco", 5.5, [`${ap(J(carrasco.j))} fez ${sofri.filter(y => y.j === carrasco.j).length} gols no ${meu}. Faltou alguém colado nele?`],
      [{ t: "Faltou. Eu devia ter posto marcação individual.", ef: { imprensa: 2, elenco: 1, prest: -1 } }, { t: "A marcação foi combinada e não foi cumprida.", ef: { elenco: -3, diretoria: 1 } }]);
    const pior = tm.campo.filter(x => x.entrou == null && !x.expulso && J(x.id)).sort((a, b) => a.nota - b.nota)[0];
    if (pior && pior.nota < (res === "v" ? 5.3 : 5.8) && !(perdeuPen && perdeuPen.jog === pior.id)) {
      const j = J(pior.id);
      add("pior", 5, [pior.pos === "GOL" && gc >= 2 ? `${ap(j)} levou ${gc} gols hoje. Continua como titular?` : `${ap(j)} foi mal, nota ${nota1(pior.nota)}. Ele segue no time?`, `O que você achou da atuação de ${ap(j)}? A nota foi ${nota1(pior.nota)}.`],
        [{ t: "Confio nele. Não troco jogador por um jogo.", ef: { jog: { [j.id]: 8 }, torcida: -1 } }, { t: "Foi mal, e a vaga está em disputa.", ef: { jog: { [j.id]: -7 }, elenco: 1, torcida: 1 } }, { t: "Não exponho jogador aqui.", ef: { jog: { [j.id]: 4 }, imprensa: -1 } }]);
    }
    const best = tm.campo.filter(x => J(x.id)).sort((a, b) => b.nota - a.nota)[0];
    if (best && best.nota >= 7 && best.pos !== "GOL" && !(art && art[1] >= 2 && +art[0] === best.id)) {
      const j = J(best.id), gl = porJog[j.id], as = gols.filter(x => x.a === j.id).length;
      const fez = gl && as ? "com gol e assistência" : gl ? "com gol" : as ? `com ${as > 1 ? as + " assistências" : "assistência"}` : `com nota ${nota1(best.nota)}`;
      add("melhor", 3.5, res === "d" ? [`${ap(j)} se salvou na derrota, ${fez}. Falta companhia para ele?`] : [`${ap(j)} foi o melhor do time, ${fez}. Ele vive a melhor fase da carreira?`, `${ap(j)} desequilibrou, ${fez}. O time depende dele?`],
        res === "d" ? [{ t: "Ele não joga sozinho. Todos têm que acompanhar.", ef: { jog: { [j.id]: 5 }, elenco: -2 } }, { t: "Perdemos todos juntos, ele também.", ef: { elenco: 2 } }]
          : [{ t: "Está voando. Merece o elogio.", ef: { jog: { [j.id]: 9 }, elenco: -1 } }, { t: "Ele brilha porque o time trabalha para isso.", ef: { jog: { [j.id]: 3 }, elenco: 3 } }, { t: "Ainda quero mais dele.", ef: { jog: { [j.id]: -3 }, diretoria: 1 } }]);
    }
    const les = meus("lesao")[0];
    if (les && J(les.jog)) {
      const j = J(les.jog);
      add("lesao", 6, [`${ap(j)} saiu machucado aos ${les.min}. Já se sabe a gravidade?`], [{ t: "Vamos esperar os exames. Estou preocupado, sim.", ef: { jog: { [j.id]: 6 }, imprensa: 1 } }, { t: "Ainda não. Mas quem entrar vai dar conta.", ef: { elenco: 2, jog: { [j.id]: -2 } } }]);
    }

    // 4. como foi o jogo
    const x = g.st;
    if (x) {
      const ch = [x.chutes[l], x.chutes[1 - l]], ps = x.posse[l], tr = meus("trave").length;
      if (tr >= 2 && res !== "v") add("trave", 6, [`Foram ${tr} bolas na trave. Azar ou pontaria?`], [{ t: "Trave não é azar. Falta treinar.", ef: { diretoria: 2, elenco: -1 } }, { t: "Um palmo para dentro e estávamos falando de vitória.", ef: { elenco: 2, torcida: 1 } }]);
      if (res !== "v" && ch[0] >= ch[1] + 5) add("desperdicio", 6, [`Foram ${ch[0]} finalizações contra ${ch[1]}, e o ${meu} não venceu. Falta um matador?`, gp ? `O time chutou ${ch[0]} vezes para fazer ${MB.pl(gp, "gol")}. Isso preocupa?` : `O time chutou ${ch[0]} vezes e não fez gol. Isso preocupa?`],
        [{ t: "O time cria bastante. O gol vai sair.", ef: { elenco: 3 } }, { t: "Falta gente no ataque. A diretoria sabe o que eu penso.", ef: { diretoria: -3, torcida: 2, elenco: -1 } }, { t: "É treino de finalização a semana inteira.", ef: { diretoria: 1, imprensa: 1 } }]);
      else if (res === "v" && ch[1] >= ch[0] + 5) add("sofreu", 5.5, [`O ${adv} finalizou ${ch[1]} vezes, e o ${meu}, ${ch[0]}. O placar engana?`], [{ t: "Engana um pouco. Vamos corrigir.", ef: { imprensa: 3, diretoria: 1 } }, { t: "O que vale é bola na rede.", ef: { torcida: 2, imprensa: -1 } }]);
      else if (ps >= 62 && res !== "v") add("posse", 5, [`O ${meu} teve ${ps}% de posse e não venceu. Muita bola e pouca objetividade?`], [{ t: "Posse sem chute não serve. Você tem razão.", ef: { imprensa: 3 } }, { t: "Prefiro ter a bola a correr atrás dela.", ef: { prest: 1, elenco: 1 } }]);
      else if (ps <= 38 && res === "v") add("contra", 5, [`Vitória com só ${ps}% de posse. Você montou o time para jogar sem a bola?`], [{ t: "Montei. Cada jogo pede uma coisa.", ef: { prest: 2 } }, { t: "Não era o plano, mas soubemos sofrer.", ef: { imprensa: 2, elenco: 1 } }]);
    }
    if (int[0] < int[1] && gp >= gc) add("intervalo", 6, [`O time foi para o intervalo perdendo por ${int[1]} a ${int[0]} e voltou outro. O que foi dito no vestiário?`],
      [{ t: "Coisas que não dá para repetir aqui.", ef: { torcida: 2, elenco: 1 } }, { t: "Nada de grito. Mostrei dois lances e ajustei a marcação.", ef: { prest: 2, imprensa: 1 } }, { t: "Quem falou foram os jogadores. Eu só ouvi.", ef: { elenco: 4 } }]);
    else if (int[0] > int[1] && gp <= gc) add("intervalo", 6, [`O ${meu} ganhava por ${int[0]} a ${int[1]} no intervalo. O que mudou no segundo tempo?`],
      [{ t: "Voltamos desligados. É inadmissível.", ef: { elenco: -3, torcida: 2 } }, { t: `O ${adv} mexeu bem e eu demorei a responder.`, ef: { imprensa: 2, elenco: 2, prest: -1 } }, { t: "O time cansou.", ef: { elenco: 1, diretoria: -1 } }]);
    const trocas = meus("sub").length;
    if (gp < gc && trocas <= 1 && !fora) add("trocas", 5, [`Perdendo, você fez ${trocas ? "só uma troca" : "nenhuma troca"}. Não confia no banco?`], [{ t: "Confio. Achei que o time ia reagir, e errei.", ef: { elenco: 2, imprensa: 2 } }, { t: "O banco está curto, todo mundo sabe.", ef: { elenco: -3, diretoria: -2, torcida: 1 } }]);
    if (gc === 0 && res === "v") add("semSofrer", 3.5, [`O ${adv} não fez gol. A defesa é a base do time?`, `Mais um jogo em que a defesa segurou o zero. Você prefere um 1 a 0 ou um 4 a 3?`], [{ t: "Time forte começa pela defesa.", ef: { elenco: 2, diretoria: 1 } }, { t: "Gosto de ganhar. Se for bonito, melhor.", ef: { torcida: 2, imprensa: 1 } }]);

    // 5. o lado de fora
    const qv = MB.perguntaVAR && MB.perguntaVAR(S, P);   // var.js: lance revisto contra o seu time
    if (qv) L.push({ k: "var", peso: 7.5, p: [qv.p], op: qv.op });
    else if (!fora && !foraDele && res !== "v") {
      const pc = ev.find(e => e.tipo === "gol" && e.pen && e.t !== l);
      if (pc) add("penaltiContra", 6, [`O ${adv} marcou de pênalti aos ${pc.min}. Foi mesmo pênalti?`], [{ t: "Vou ver o vídeo antes de falar.", ef: { imprensa: 2, diretoria: 1 } }, { t: "Para mim não foi nada. Pesou no jogo.", ef: { torcida: 3, imprensa: -2 }, seg: "arbitro" }, { t: "Foi. A falha foi nossa.", ef: { imprensa: 3, elenco: -1 } }]);
    }
    if (classico && !tc) add("classico", 7, res === "v" ? [`${maiuscula(classico)} vencido. Tem recado para o torcedor do ${adv}?`, `Ganhar do ${adv} vale mais do que qualquer outro jogo?`] : res === "d" ? [`Perder do ${adv} dói mais. O que você diz ao torcedor que vai trabalhar amanhã?`] : [`Clássico empatado com o ${adv}. Quem sai mais feliz?`],
      res === "v" ? [{ t: "Respeito o rival. Mas hoje a festa é nossa.", ef: { torcida: 5, imprensa: -1 } }, { t: "Sem provocação. O recado foi dado no campo.", ef: { diretoria: 1, imprensa: 2, torcida: 1 } }] : res === "d" ? [{ t: "Digo que sinto muito. O próximo é nosso.", ef: { torcida: 2 } }, { t: "É um jogo como outro. Vamos em frente.", ef: { torcida: -4, elenco: 1 } }] : [{ t: "Ninguém. Clássico é para ganhar.", ef: { torcida: 3 } }, { t: "Foi um jogo duro. O empate é justo.", ef: { imprensa: 1, torcida: -1 } }]);
    if (gp < gc && casa && (S.torcida < 45 || gc - gp >= 2 || mo.der >= 2)) add("vaia", 6, [`O time saiu vaiado${g.publico ? ` por ${g.publico.toLocaleString("pt-BR")} torcedores` : ""}. Você ouviu?`, "Teve protesto na arquibancada. O torcedor tem razão?"],
      [{ t: "O torcedor tem razão. Eu também estaria bravo.", ef: { torcida: 4, elenco: -1 } }, { t: "Que apoiem os noventa minutos. Depois podem vaiar.", ef: { torcida: -3, elenco: 3 } }, { t: "A vaia é para mim. Deixem os jogadores em paz.", ef: { elenco: 4, torcida: 1, prest: 1 } }]);
    if (gp < gc && S.confianca < 38) add("cargo", 8, [`${mo.der >= 2 ? `São ${mo.der} derrotas seguidas` : "Mais uma derrota"}, e a diretoria anda calada. Você continua no cargo?`, "Depois de hoje, você teme pelo emprego?"],
      [{ t: "Pergunte ao presidente. Amanhã cedo eu vou trabalhar.", ef: { diretoria: -1, prest: 1 } }, { t: "Se o problema for eu, saio sem criar caso.", ef: { diretoria: 2, elenco: -2, torcida: 1 } }, { t: "Não largo este grupo no meio do caminho.", ef: { elenco: 4, diretoria: 1 } }]);
    if (mm && mm.idaVolta && !mm.ultimo) {
      const d = gp - gc, v = n => n === 1 ? "um gol" : `${n} gols`;
      add("volta", 10, [d > 0 ? `O ${meu} leva ${v(d)} de vantagem para a volta. Vai jogar com o regulamento?` : !d ? `Tudo igual para a volta contra o ${adv}. O que muda no plano?` : `O ${meu} precisa tirar ${v(-d)} na volta. Você acredita?`],
        d < 0 ? [{ t: "Acredito. Quem não acredita nem precisa ir.", ef: { elenco: 3, torcida: 3 }, seg: "promessa" }, { t: "É difícil, mas mata-mata tem dois jogos.", ef: { imprensa: 2 } }] : [{ t: "Vamos para ganhar. Segurar resultado é perigoso.", ef: { elenco: 2, torcida: 2 } }, { t: "Vamos usar a cabeça. Ainda não tem nada decidido.", ef: { diretoria: 2 } }, { t: "A vaga é nossa.", ef: { torcida: 4, imprensa: -2 }, seg: "promessa" }]);
    }
    const px = MB.proximoJogoDoClube(S, S.clubeId, MB.addDias(g.data, 1));
    if (px) {
      const dias = MB.diasEntre(g.data, px.data), A2 = nomeC(S, px.m === S.clubeId ? px.v : px.m), quando = dias <= 1 ? "Amanhã" : `Daqui a ${dias} dias`;
      if (dias <= 10 && MB.classico && MB.classico(px.m, px.v)) add("proximo", 6, [`${quando} tem clássico contra o ${A2}. A cabeça já está lá?`], [{ t: "Já. Clássico a gente começa a jogar hoje.", ef: { torcida: 4 } }, { t: "Primeiro descansar. Depois a gente pensa nisso.", ef: { elenco: 2 } }]);
      else if (dias <= 3) add("cansaco", 4.5, [`${quando} já tem o ${A2}${px.comp !== g.comp ? `, ${pela(px.comp)} ${MB.COMP_NOMES[px.comp]}` : ""}. Vai poupar alguém?`], [{ t: "Vou rodar o time. Ninguém é de ferro.", ef: { elenco: 3 } }, { t: "Quem está bem joga. Descanso é nas férias.", ef: { elenco: -2, torcida: 2 } }, { t: "Esse calendário é um absurdo.", ef: { elenco: 2, imprensa: 1, diretoria: -1 } }]);
    }
    if (!tc) {
      const pc = MB.posNaComp(S, S.clubeId, g.comp);
      if (pc && (pc.pts > 0 || mo.n >= 2)) {
        const liga = pc.comp === S.clubes[S.clubeId].div, bem = liga ? st.bem : pc.pos <= 2;
        add("tabela", 4, [`Com esse resultado, o ${meu} está em ${pc.txt}. ${liga ? `A meta é "${st.obj.texto}". O time está no caminho?` : bem ? "A vaga no mata-mata está encaminhada?" : "Ainda dá para chegar ao mata-mata?"}`],
          bem ? [{ t: "Está, mas a conta só fecha na última rodada.", ef: { diretoria: 2, imprensa: 1 } }, { t: "Eu quero mais do que isso.", ef: { torcida: 4, prest: 1 }, seg: "promessa" }] : [{ t: "Hoje, não vou mentir, está difícil.", ef: { imprensa: 2, diretoria: 1 } }, { t: "Tem muito jogo. Vamos chegar.", ef: { elenco: 2, torcida: 1, diretoria: -1 } }]);
      }
    }
    if (tc && !mm.final) add("depoisDaCopa", 5, tc.passou ? ["Quem você quer na próxima fase?"] : [`Sem ${DA(g.comp) ? "a" : "o"} ${comp}, o que sobra para a temporada?`],
      tc.passou ? [{ t: "Quem vier. Não se escolhe adversário.", ef: { diretoria: 1, imprensa: 1 } }, { t: "O mais forte. Aqui ninguém se esconde.", ef: { torcida: 3, elenco: 1 } }] : [{ t: "Sobra muita coisa. A temporada não acabou hoje.", ef: { elenco: 2, imprensa: 1 } }, { t: "Agora a obrigação dobrou.", ef: { torcida: 3, elenco: -1, diretoria: 1 } }]);
    delete g.prom;
    return L;
  };

  // ---------- antes do jogo ----------
  const pre = (S, ctx) => {
    const L = [], g = ctx.g, add = (k, peso, p, op) => L.push({ k, peso, p, op }), J = id => S.jogadores[id];
    const advId = g.m === S.clubeId ? g.v : g.m, casa = g.m === S.clubeId && !g.neutro, meu = nomeC(S, S.clubeId), A = nomeC(S, advId), ta = MB.tradicao(S.clubes[advId]), te = MB.tradicao(S.clubes[S.clubeId]);
    const mo = MB.momentoClube(S, S.clubeId), ma = MB.momentoClube(S, advId), pcA = MB.posNaComp(S, advId, g.comp), pcM = MB.posNaComp(S, S.clubeId, g.comp), comp = MB.COMP_NOMES[g.comp];
    const classico = MB.classico && MB.classico(g.m, g.v), mm = MB.confrontoDoJogo(S, g), meuEl = MB.elenco(S, S.clubeId), esc = S.clubes[S.clubeId].escalacao, tit = new Set((Array.isArray(esc) ? esc : esc && esc.xi) || []);
    const ant = MB.jogosDoClube(S, S.clubeId).filter(x => x.jogado && x.comp !== "AMI" && (x.m === advId || x.v === advId)).pop();
    const enf = ant && (ant.m === S.clubeId ? { gp: ant.gm, gc: ant.gv } : { gp: ant.gv, gc: ant.gm });
    const ganhar = t => ({ t, ef: { torcida: 4, elenco: 1, imprensa: -1 }, prom: { vitoria: t }, seg: "promessa" });

    // 1. o momento do clube
    const ruim = mo.der >= 2 || mo.semVencer >= 3, bom = mo.vit >= 3 || (mo.invicto >= 5 && mo.aprov >= .6); let p1, o1;
    if (mm && mm.final && (!mm.idaVolta || mm.ultimo)) {
      p1 = [`É a final ${MB.daComp(g.comp)} ${comp}. Deu para dormir esta noite?`, `O ${meu} está a um jogo da taça ${MB.daComp(g.comp)} ${comp}. O que você vai dizer no vestiário?`];
      o1 = [{ t: "Estou tranquilo. Quem treinou bem chega leve.", ef: { elenco: 3, prest: 1 } }, { t: "Vou falar pouco. Final se joga com o coração.", ef: { elenco: 3, torcida: 2 } }, ganhar("A taça vai ser nossa.")];
    } else if (!mo.n) {
      p1 = [`É a estreia do ${meu} na temporada. Que time o torcedor vai ver contra o ${A}?`, `Primeiro jogo oficial do ano, contra o ${A}. O time está pronto ou ainda é um teste?`];
      o1 = [{ t: "Um time que corre e não tem medo.", ef: { torcida: 3 } }, { t: "Ainda faltam pernas. Peço paciência.", ef: { diretoria: 2, imprensa: 1, torcida: -1 } }, ganhar("Vamos estrear com vitória.")];
    } else if (ruim) {
      const q = mo.der >= 2 ? `${mo.der} derrotas seguidas` : `${mo.semVencer} jogos sem vencer`, perigo = S.confianca < 38;
      p1 = perigo ? [`São ${q}. Se não ganhar do ${A}, este pode ser o seu último jogo?`, `A pressão é grande depois de ${q}. A diretoria falou com você?`] : [`São ${q}, e a última foi ${mo.ultTxt}. O que mudou na semana?`.replace("e a última foi o", "e o último foi o"), `${q}. O que falta a esse time: futebol ou confiança?`];
      o1 = perigo ? [{ t: "Só controlo o meu trabalho. O resto é com a diretoria.", ef: { diretoria: 1, prest: 1 } }, { t: "Não vim aqui para pedir emprego. Vim para ganhar o jogo.", ef: { torcida: 3, diretoria: -2 } }, { t: "O grupo está comigo, e isso vai aparecer em campo.", ef: { elenco: 4 } }]
        : [{ t: "Trabalhei a confiança. Uma vitória muda tudo.", ef: { elenco: 3 } }, { t: "Mudei o que precisava. Vocês vão ver em campo.", ef: { imprensa: 1, prest: 1, torcida: 1 } }, { t: "Alguns precisam acordar. E eu já avisei.", ef: { elenco: -3, torcida: 3 }, seg: "grupo" }];
    } else if (bom) {
      p1 = [mo.vit >= 3 ? `São ${mo.vit} vitórias seguidas. O ${A} é o próximo da fila?` : `O ${meu} não perde há ${mo.invicto} jogos. Como não deixar o time se acomodar?`, `O time chega embalado para pegar o ${A}. O maior perigo agora é o salto alto?`];
      o1 = [{ t: "Quem achar que já ganhou vai para o banco.", ef: { diretoria: 2, elenco: -1 } }, { t: "O grupo tem fome. Não preciso motivar ninguém.", ef: { elenco: 4 } }, ganhar("Vem mais uma vitória por aí.")];
    } else {
      const u = mo.ult;
      p1 = u.r === "d" ? [`O time perdeu do ${u.adv} por ${u.gc} a ${u.gp}. O que aquele jogo ensinou?`, `Depois da derrota para o ${u.adv}, o time que entra é o mesmo?`] : u.r === "v" ? [`A vitória por ${u.gp} a ${u.gc} sobre o ${u.adv} mudou o ambiente?`, `O time ganhou do ${u.adv}. Em time que ganha não se mexe?`] : [`Depois do ${u.gp} a ${u.gc} com o ${u.adv}, você cobrou mais ataque ou mais defesa?`, `O empate com o ${u.adv} ficou entalado?`];
      o1 = u.r === "d" ? [{ t: "Ficou a lição: desligar custa caro.", ef: { elenco: 1, imprensa: 2 } }, { t: "Vai ter mudança. Quem foi mal sabe.", ef: { elenco: -2, torcida: 2 } }, { t: "Mantenho a confiança em todos. Um tropeço não apaga o trabalho.", ef: { elenco: 4, torcida: -1 } }]
        : u.r === "v" ? [{ t: "Vitória ajuda, mas se o jogo pedir eu mexo.", ef: { prest: 1, elenco: -1 } }, { t: "O ambiente é ótimo, e a base está mantida.", ef: { elenco: 3 } }, { t: "Uma vitória não é nada. Quero regularidade.", ef: { diretoria: 2 } }]
        : [{ t: "Cobrei gol. Empate não leva a lugar nenhum.", ef: { torcida: 3 } }, { t: "Cobrei equilíbrio. O time sabe onde errou.", ef: { diretoria: 1, imprensa: 1 } }];
    }
    L.push({ k: "momento", peso: 99, p: p1.map(maiuscula), op: o1 });

    // 2. o adversario
    const fase = ma.vit >= 3 ? `vem de ${ma.vit} vitórias seguidas` : ma.semVencer >= 3 ? `está há ${ma.semVencer} jogos sem vencer` : "";
    if (classico) add("classico", 9, [`Semana de clássico contra o ${A}. O que você pediu ao grupo?`, `Clássico com o ${A} é jogo à parte. Muda alguma coisa na preparação?`], [{ t: "Pedi coração quente e cabeça fria.", ef: { elenco: 3, torcida: 1 } }, { t: "Clássico é diferente. A semana inteira foi só isso.", ef: { torcida: 4 } }, ganhar("O clássico é nosso.")]);
    if (mm && mm.idaVolta && mm.ultimo && enf) {
      const d = enf.gp - enf.gc;
      add("volta", 10, [d > 0 ? `O ${meu} venceu a ida por ${enf.gp} a ${enf.gc}. Entra para administrar ou para matar o confronto?` : d < 0 ? `O ${meu} perdeu a ida por ${enf.gc} a ${enf.gp}. Vai para cima desde o primeiro minuto?` : `A ida foi ${enf.gp} a ${enf.gc}. Você já pensa nos pênaltis?`],
        d < 0 ? [{ t: "Vamos para cima, mas com a cabeça no lugar.", ef: { elenco: 2, torcida: 2 } }, ganhar("A gente vira esse confronto.")] : d > 0 ? [{ t: "Para ganhar de novo. Administrar é pedir para sofrer.", ef: { torcida: 3, elenco: 1 } }, { t: "Não vou jogar fora uma vantagem que custou caro.", ef: { diretoria: 2, torcida: -1 } }] : [{ t: "Treinamos pênalti, mas quero resolver antes.", ef: { diretoria: 1, imprensa: 1 } }, ganhar("Resolvemos nos noventa minutos.")]);
    } else if (enf) add("reencontro", enf.gc > enf.gp ? 6.5 : 4, [enf.gc > enf.gp ? `No último encontro, o ${A} ganhou por ${enf.gc} a ${enf.gp}. Tem gosto de revanche?` : enf.gp > enf.gc ? `No último encontro deu ${meu}, ${enf.gp} a ${enf.gc}. O ${A} vem mordido?` : `O último jogo com o ${A} foi ${enf.gp} a ${enf.gc}. O que você anotou dele?`],
      enf.gc > enf.gp ? [{ t: "Tem. Aquele jogo não saiu da minha cabeça.", ef: { torcida: 3, elenco: 1 } }, { t: "Revanche é coisa de filme. Quero a vitória.", ef: { imprensa: 2, diretoria: 1 } }] : [{ t: "Outro jogo, outra história.", ef: { imprensa: 1 } }, { t: "Sabemos onde machucar esse time.", ef: { elenco: 3, imprensa: -1 } }]);
    const dest = MB.elenco(S, advId).filter(j => !j.lesao && !j.susp).sort((a, b) => MB.ovr(b) + (b.est.g || 0) * .4 - MB.ovr(a) - (a.est.g || 0) * .4).sort((a, b) => (a.p === "GOL") - (b.p === "GOL"))[0];
    if (dest) add("craqueDeles", 5.5, [dest.p === "GOL" ? `${ap(dest)} fecha o gol do ${A}. Como vencer esse goleiro?` : dest.est.g >= 3 ? `${ap(dest)} já fez ${dest.est.g} gols na temporada. Vai ter alguém grudado nele?` : `${ap(dest)} é o nome do ${A}. Como parar esse jogador?`],
      dest.p === "GOL" ? [{ t: "Chutando muito. Goleiro bom também cansa.", ef: { elenco: 1, torcida: 1 } }, { t: "Com jogada trabalhada, não com chute de longe.", ef: { imprensa: 2 } }] : [{ t: "Marcação individual. Já tem dono.", ef: { elenco: 1, prest: 1 } }, { t: "Não paro um jogador, paro o time.", ef: { imprensa: 2 } }, { t: "Eles é que têm que se preocupar com os nossos.", ef: { elenco: 3, torcida: 1, imprensa: -1 } }]);
    if (ta.peso > te.peso + 1) add("zebra", 6, [`O ${A} tem camisa pesada${ta.fama ? `: ${ta.fama}` : ""}${fase ? `. E ${fase}` : ""}. O ${meu} é zebra?`], [{ t: "Zebra também ganha. Pergunte por aí.", ef: { torcida: 3, elenco: 2 } }, { t: "Eles são favoritos, e nós sabemos jogar assim.", ef: { imprensa: 2, elenco: 1 } }, ganhar(`Vamos derrubar o ${A}.`)]);
    else if (ta.peso + 1 < te.peso) add("favorito", 6, [`O ${meu} é favorito contra o ${A}${fase ? `, que ${fase}` : ""}. Menos que vitória é vexame?`, `O ${A} vai jogar a partida da vida. O seu time sabe disso?`], [{ t: "Passei a semana pedindo respeito ao adversário.", ef: { diretoria: 2, elenco: 1 } }, { t: "Favorito é quem corre mais.", ef: { imprensa: 2 } }, ganhar("É obrigação nossa ganhar, e vamos ganhar.")]);
    else if (fase) add("faseDeles", 5, [`O ${A} ${fase}. É ${ma.vit >= 3 ? "a pior" : "a melhor"} hora para enfrentar esse time?`], [{ t: "Não existe boa hora. Existe preparação.", ef: { diretoria: 1, imprensa: 1 } }, { t: ma.vit >= 3 ? "Toda série acaba. Por que não agora?" : "Time ferido é perigoso. Cuidado dobrado.", ef: ma.vit >= 3 ? { torcida: 3, elenco: 1 } : { elenco: 1, diretoria: 1 } }]);

    // 3. o meu time
    const livre = j => !j.lesao && !j.susp && !(j.conv && S.data >= j.conv.ini && S.data <= j.conv.fim);
    const fora = mo.lesionados.concat(mo.suspensos, mo.convocados), motivo = j => mo.suspensos.includes(j) ? "suspenso" : mo.convocados.includes(j) ? "convocado" : "machucado";
    if (fora.length) {
      const j = fora[0];
      add("desfalques", 6 + Math.min(2, fora.length * .5), fora.length === 1 ? [`${ap(j)} está fora, ${motivo(j)}. Quem joga no lugar dele?`, `Sem ${ap(j)}, ${motivo(j)}, o time perde muito?`] : [`Faltam ${lista(fora.slice(0, 3).map(x => `${ap(x)} (${motivo(x)})`))}. Dá para montar um time forte?`],
        [{ t: "Quem entrar vai agarrar a chance.", ef: { elenco: 3 } }, { t: `${ap(j)} faz falta, não vou mentir.`, ef: { jog: { [j.id]: 6 }, elenco: -1 } }, { t: "Já decidi, mas vocês só vão saber na hora do jogo.", ef: { imprensa: -1, prest: 1 } }]);
    }
    const pede = meuEl.filter(j => livre(j) && tit.size && !tit.has(j.id) && j.p !== "GOL" && (j.i <= 21 || j.moral < 50) && MB.ovr(j) >= 60).sort((a, b) => MB.ovr(b) - MB.ovr(a))[0];
    if (pede) add("pedeVaga", 5.5, [pede.i <= 21 ? `A torcida pede ${ap(pede)}, de ${pede.i} anos. Ele começa jogando?` : `${ap(pede)} anda chateado no banco. Vai ter chance contra o ${A}?`],
      [{ t: "Vai ser titular. Está merecendo.", ef: { jog: { [pede.id]: 10 }, torcida: 2 }, prom: { titular: pede.id } }, { t: "Pode entrar no decorrer do jogo.", ef: { jog: { [pede.id]: 3 } } }, { t: "Quem escala sou eu.", ef: { jog: { [pede.id]: -5 }, torcida: -2, elenco: 1 } }]);
    const seco = meuEl.find(j => tit.has(j.id) && livre(j) && j.p === "ATA" && j.est.j >= 4 && !j.est.g), quente = meuEl.filter(j => livre(j) && j.est.j >= 3 && j.est.g / j.est.j >= .6).sort((a, b) => b.est.g - a.est.g)[0];
    if (seco) add("seca", 6, [`${ap(seco)} tem ${seco.est.j} jogos e nenhum gol. Até quando ele é titular?`], [{ t: "Até o gol sair, e vai sair.", ef: { jog: { [seco.id]: 10 }, torcida: -1 } }, { t: "Atacante vive de gol. Ele sabe.", ef: { jog: { [seco.id]: -6 }, torcida: 1 } }]);
    else if (quente) add("quente", 4.5, [`${ap(quente)} tem ${quente.est.g} gols em ${quente.est.j} jogos. O plano é bola nele?`], [{ t: "Quando ele está assim, tem que aproveitar.", ef: { jog: { [quente.id]: 7 } } }, { t: "Se marcarem só ele, outro vai fazer.", ef: { elenco: 3, jog: { [quente.id]: 2 } } }]);
    const novo = S.noticias.filter(n => n.tipo === "transferencia" && n.jogador && MB.diasEntre(n.data, S.data) <= 20).map(n => J(n.jogador)).find(j => j && j.c === S.clubeId && !j.est.j && livre(j));
    if (novo) add("reforco", 6, [`${ap(novo)} chegou há pouco. Estreia contra o ${A}?`], [{ t: "Estreia, e de titular.", ef: { jog: { [novo.id]: 8 }, torcida: 3 }, prom: { titular: novo.id } }, { t: "Precisa conhecer os companheiros antes.", ef: { diretoria: -1, elenco: 1 } }]);
    if (mo.ult) { const d = MB.diasEntre(mo.ult.g.data, g.data); if (d <= 3) add("cansaco", 4.5, [`São só ${MB.pl(d, "dia")} desde o jogo com o ${mo.ult.adv}. O time aguenta o ritmo?`], [{ t: "Vou mexer em algumas peças. É preciso.", ef: { elenco: 3 } }, { t: "Cansaço é da cabeça. Vamos inteiros.", ef: { torcida: 1, elenco: -1 } }]); }

    // 4. o que vale
    if (pcM && pcM.pts > 0) {
      const mesmo = pcA && pcA.grupo === pcM.grupo, direto = mesmo && Math.abs(pcA.pos - pcM.pos) <= 2;
      add("tabela", direto ? 6 : 4, [`O ${meu} está em ${pcM.txt}${mesmo ? `, e o ${A}, em ${pcA.pos}º` : ""}. ${direto ? "É confronto direto?" : casa ? "Em casa, ganhar é obrigação?" : "Um empate fora serve?"}`],
        direto ? [{ t: "É, e assim vai ser tratado.", ef: { elenco: 2, torcida: 1 } }, { t: "Falta muito campeonato para fazer conta.", ef: { imprensa: 1, diretoria: 1 } }] : casa ? [{ t: "É. Em casa mandamos nós.", ef: { torcida: 3 } }, { t: "Obrigação é jogar bem. O resto vem.", ef: { elenco: 2, imprensa: 1 } }] : [{ t: "Não viajo para empatar.", ef: { torcida: 3, elenco: 1 } }, { t: "Dependendo do jogo, serve.", ef: { imprensa: 2, torcida: -1 } }]);
    }
    if (mm && !mm.final && !mm.idaVolta) add("jogoUnico", 8, [`É jogo único ${MB.daComp(g.comp)} ${comp}. Perdeu, acabou. Isso muda a cabeça do jogador?`], [{ t: "Muda, e eu gosto disso.", ef: { elenco: 2, prest: 1 } }, { t: "Treinamos até pênalti. Não vamos ser surpreendidos.", ef: { diretoria: 2 } }]);
    if (MB.janelaAberta(S)) add("janela", 3.5, ["A janela está aberta. Você pediu reforço?"], [{ t: "Pedi, e a diretoria sabe onde falta gente.", ef: { torcida: 2, diretoria: -2, elenco: -1 } }, { t: "Confio neste grupo. Não fico olhando vitrine.", ef: { elenco: 4, torcida: -1 } }, { t: "Antes do jogo, só falo do jogo.", ef: { diretoria: 2, imprensa: -1 } }]);
    if (g.promo && casa) add("casaCheia", 5, ["A diretoria baixou o ingresso e espera casa cheia. Aumenta a responsabilidade?"], [{ t: "Aumenta, e é assim que eu gosto.", ef: { torcida: 4 } }, { t: "A torcida joga junto. Vamos retribuir.", ef: { torcida: 3, elenco: 1 } }]);
    add("plano", 2.5, [casa ? `Em casa, contra o ${A}: pressão desde o início ou paciência?` : `Fora de casa, contra o ${A}: você joga para ganhar ou para não perder?`], casa ? [{ t: "Pressão. Quero o adversário acuado.", ef: { torcida: 2, elenco: 1 } }, { t: "Paciência. Quem se afoba leva contra-ataque.", ef: { diretoria: 1, imprensa: 1 } }] : [{ t: "Para ganhar, sempre.", ef: { torcida: 2, elenco: 1 } }, { t: "Primeiro não sofrer. Depois, machucar.", ef: { diretoria: 1, imprensa: 1 } }]);
    return L;
  };

  // ---------- escolha das perguntas ----------
  const pronta = (S, q) => {
    const art = t => (MB.artigos ? MB.artigos(t) : t).replace(/([^.])\.\.(?!\.)/g, "$1."), u = S.colFrase || (S.colFrase = {});
    const [t, i] = sort(q.p.map((t, i) => [t, i]).filter(([, i]) => q.p.length < 2 || u[q.k] !== i));
    u[q.k] = i;   // nao repete o mesmo jeito de perguntar duas vezes seguidas
    return { k: q.k, p: art(t), op: q.op.map(o => Object.assign({}, o, { t: art(o.t) })) };
  };
  MB.montarPerguntas = (S, ctx) => {
    const L = ctx.tipo === "pos" ? pos(S, ctx) : pre(S, ctx), usados = S.colUso || (S.colUso = []);
    const nota = q => q.peso * (usados.slice(-6).includes(q.k) ? .3 : usados.slice(-18).includes(q.k) ? .55 : usados.includes(q.k) ? .8 : 1) + Math.random() * 1.6;
    const [um, ...resto] = L, vai = [um].concat(resto.map(q => [nota(q), q]).sort((a, b) => b[0] - a[0]).slice(0, 3).map(x => x[1]));
    S.colUso = usados.concat(vai.slice(1).map(q => q.k)).slice(-30);
    return vai.map(q => pronta(S, q));
  };
  MB.replicaColetiva = (S, k) => SEG[k] ? pronta(S, SEG[k]()) : null;
})();
