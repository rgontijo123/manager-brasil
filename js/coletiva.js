// Imprensa interativa: materia completa, responder noticias, entrevistas de jogadores e coletiva de imprensa
var MB = globalThis.MB = globalThis.MB || {};

(() => {
  MB.ui = MB.ui || {};
  const nomeC = (S, id) => S.clubes[id] ? S.clubes[id].curto : "?";
  // gerador fixo por noticia (a materia nao muda cada vez que abre)
  const sem = n => { let x = ((n || 1) * 2654435761 + 977) >>> 0; return () => { x ^= x << 13; x >>>= 0; x ^= x >> 17; x ^= x << 5; x >>>= 0; return x / 4294967296; }; };
  const pk = (r, a) => a[Math.floor(r() * a.length)];

  // ---------- estado de imagem do tecnico ----------
  MB.imagem = S => {
    S.torcida = S.torcida == null ? 60 : S.torcida;
    S.relImprensa = S.relImprensa == null ? 55 : S.relImprensa;
    S.tecnico.prest = S.tecnico.prest == null ? 50 : S.tecnico.prest;
    return S;
  };
  // forma recente do meu time: 0 (so derrotas) a 1 (so vitorias)
  MB.formaRecente = (S, c = S.clubeId) => {
    const js = MB.jogosDoClube(S, c).filter(g => g.jogado).slice(-5);
    if (!js.length) return 0.5;
    let p = 0;
    for (const g of js) { const eu = g.m === c ? 0 : 1; const gp = eu ? g.gv : g.gm, gc = eu ? g.gm : g.gv; p += gp > gc ? 3 : gp === gc ? 1 : 0; }
    return p / (js.length * 3);
  };
  // situacao do clube na competicao "da vez" (estadual enquanto durar; depois a divisao)
  const situacao = (S, compId) => {
    const c = S.clubes[S.clubeId], obj = S.temporada.objetivo;
    const comp = compId || (MB.compEmFoco ? MB.compEmFoco(S) : c.div);
    const pc = MB.posNaComp(S, S.clubeId, comp) || MB.posNaComp(S, S.clubeId, c.div);
    const t = MB.tabela(S, c.div), posDiv = t.findIndex(x => x.c === S.clubeId) + 1;
    const ehDiv = pc && pc.comp === c.div;
    return { pos: pc ? pc.pos : posDiv, pc, ehDiv, obj, bem: c.div === obj.div ? posDiv <= obj.pos + 2 : true, forma: MB.formaRecente(S),
      txtPos: pc ? pc.txt : `${posDiv}º na Série ${c.div}` };
  };
  // o momento real do clube: ultimos jogos em todas as competicoes, sequencia, ultimo resultado, desfalques
  const momento = (S, c, antesDe) => {
    const js = MB.jogosDoClube(S, c).filter(g => g.jogado && g.comp !== "AMI" && (!antesDe || g.data <= antesDe));
    const res = g => { const eu = g.m === c ? 0 : 1, gp = eu ? g.gv : g.gm, gc = eu ? g.gm : g.gv; return gp > gc ? "v" : gp < gc ? "d" : (g.pm != null ? ((eu ? g.pv > g.pm : g.pm > g.pv) ? "v" : "d") : "e"); };
    const R = js.map(res), ult = js[js.length - 1];
    const conta = f => { let n = 0; for (let i = R.length - 1; i >= 0 && f(R[i]); i--) n++; return n; };
    const ultimos = R.slice(-5);
    const m = { n: js.length, R, ultimos, seq: ultimos.map(x => x.toUpperCase()).join("-"),
      vit: conta(x => x === "v"), der: conta(x => x === "d"), invicto: conta(x => x !== "d"), semVencer: conta(x => x !== "v"),
      aprov: ultimos.length ? ultimos.reduce((a, x) => a + (x === "v" ? 3 : x === "e" ? 1 : 0), 0) / (ultimos.length * 3) : 0.5 };
    if (ult) {
      const eu = ult.m === c ? 0 : 1, gp = eu ? ult.gv : ult.gm, gc = eu ? ult.gm : ult.gv;
      m.ult = { g: ult, adv: nomeC(S, eu ? ult.m : ult.v), gp, gc, r: R[R.length - 1], casa: !eu };
      m.ultTxt = m.ult.r === "v" ? `a vitória por ${gp} a ${gc} sobre o ${m.ult.adv}` : m.ult.r === "d" ? `a derrota por ${gc} a ${gp} para o ${m.ult.adv}` : `o empate em ${gp} a ${gc} com o ${m.ult.adv}`;
      m.ultDe = (m.ult.r === "e" ? "do " : "da ") + m.ultTxt.replace(/^(a|o) /, "");   // "vem da derrota...", "vem do empate..." 
    }
    const el = MB.elenco(S, c), top = el.slice().sort((a, b) => MB.ovr(b) - MB.ovr(a)).slice(0, 14);
    m.lesionados = top.filter(j => j.lesao > 0);
    m.suspensos = top.filter(j => j.susp > 0);
    m.convocados = top.filter(j => j.conv && S.data >= j.conv.ini && S.data <= j.conv.fim);
    return m;
  };
  MB.momentoClube = momento; MB.situacaoClube = situacao;
  const lista = (S, js) => js.slice(0, 3).map(j => MB.apelido(j.n)).join(js.length === 2 ? " e " : ", ");

  // aplica efeitos e devolve texto de repercussao
  MB.aplicarEfeito = (S, ef) => {
    MB.imagem(S);
    if (ef.torcida) S.torcida = MB.clamp(S.torcida + ef.torcida, 0, 100);
    if (ef.diretoria) S.confianca = MB.clamp(S.confianca + ef.diretoria, 0, 100);
    if (ef.imprensa) S.relImprensa = MB.clamp(S.relImprensa + ef.imprensa, 0, 100);
    if (ef.prest) S.tecnico.prest = MB.clamp(S.tecnico.prest + ef.prest, 0, 100);
    if (ef.elenco) for (const j of MB.elenco(S, S.clubeId)) j.moral = MB.clamp(j.moral + ef.elenco, 10, 100);
    if (ef.jog) for (const [id, v] of Object.entries(ef.jog)) { const j = S.jogadores[id]; if (j) j.moral = MB.clamp(j.moral + v, 10, 100); }
  };
  const descEfeito = ef => {
    const p = [];
    const s = (v, nome) => { if (v) p.push(`<span class="${v > 0 ? "txt-sobe" : "txt-desce"}">${v > 0 ? "▲" : "▼"} ${nome}</span>`); };
    s(ef.torcida, "torcida"); s(ef.diretoria, "diretoria"); s(ef.elenco, "elenco"); s(ef.imprensa, "imprensa"); s(ef.prest, "prestígio");
    if (ef.jog) for (const [id, v] of Object.entries(ef.jog)) s(v, "moral de " + MB.apelido(MB.app.S.jogadores[id].n));
    return p.join(" · ");
  };

  // ---------- links para jogadores citados ----------
  // troca nomes de jogadores (dos clubes citados no texto) por links para o perfil
  MB.ui.linkar = (S, txt, extraIds = []) => {
    let html = MB.esc(txt || "");
    if (!S) return html;
    const clubes = Object.values(S.clubes).filter(c => c.div !== "D" && txt && txt.includes(c.curto)).map(c => c.id);
    if (!clubes.includes(S.clubeId)) clubes.push(S.clubeId);
    const nomes = [];
    for (const cid of clubes) for (const j of MB.elenco(S, cid)) { nomes.push([j.n, j.id]); const ap = MB.apelido(j.n); if (ap !== j.n && ap.length > 4) nomes.push([ap, j.id]); }
    for (const id of extraIds) { const j = S.jogadores[id]; if (j) nomes.push([j.n, j.id]); }
    nomes.sort((a, b) => b[0].length - a[0].length);
    const mapa = new Map();
    for (const [n, id] of nomes) { const e = MB.esc(n); if (e.length > 2 && !mapa.has(e)) mapa.set(e, id); }
    if (!mapa.size) return html;
    const re = new RegExp([...mapa.keys()].map(x => x.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")).join("|"), "g");
    return html.replace(re, m => `<a class="lk-jog" onclick="event.stopPropagation();MB.telas.jogador(${mapa.get(m)})">${m}</a>`);
  };

  // ---------- materia completa ----------
  const envolveMeu = (S, n) => n.clube === S.clubeId || n.adv === S.clubeId || (n.jogador && S.jogadores[n.jogador] && S.jogadores[n.jogador].c === S.clubeId)
    || (n.titulo + " " + n.texto).includes(S.clubes[S.clubeId].curto);
  MB.envolveMeu = envolveMeu;
  const formaTxt = (S, c) => momento(S, c).seq;   // ultimos 5 jogos em todas as competicoes (antes so olhava a tabela da Serie)
  const posTxt = (S, c, comp) => { const pc = (comp && MB.posNaComp(S, c, comp)) || MB.posNaComp(S, c, S.clubes[c].div); return pc ? pc.txt : ""; };

  MB.materia = (S, n) => {
    const r = sem(n.id || n.titulo.length * 31 + n.data.length);
    const P = [];
    P.push(n.texto);
    if (n.tipo === "meu-jogo" && n.jogo && S.jogos[n.jogo]) {
      const g = S.jogos[n.jogo], A = nomeC(S, g.m), B = nomeC(S, g.v);
      const gols = (g.gols || []).slice().sort((a, b) => a.per - b.per || a.min - b.min);
      if (gols.length) {
        const pl = [0, 0];
        const frases = gols.map((x, i) => { pl[x.t]++; const time = x.t === 0 ? A : B; const quando = x.per === 1 ? `aos ${x.min} minutos do primeiro tempo` : `aos ${x.min} minutos`;
          return i === 0 ? `${x.n} abriu o placar para o ${time} ${quando}${x.pen ? ", de pênalti" : ""}` : `${x.n} ${pl[x.t] > pl[1 - x.t] && pl[x.t] - 1 === pl[1 - x.t] && pl[1 - x.t] > 0 ? "virou" : pl[x.t] === pl[1 - x.t] ? "empatou" : "marcou"} ${quando} (${pl[0]} a ${pl[1]})`; });
        P.push(frases.join(". ") + ".");
      } else P.push(pk(r, ["Num jogo de poucas chances claras, as defesas levaram a melhor.", "Faltou pontaria: o placar não saiu do zero."]));
      if (g.st) P.push(`Nas estatísticas, o ${A} teve ${g.st.posse[0]}% de posse e ${g.st.chutes[0]} finalizações (${g.st.alvo[0]} no alvo), contra ${g.st.chutes[1]} (${g.st.alvo[1]}) do ${B}. ${g.st.am[0] + g.st.am[1]} cartões amarelos${g.st.vm[0] + g.st.vm[1] ? " e " + (g.st.vm[0] + g.st.vm[1]) + " expulsão(ões)" : ""}.`);
      if (n.citacao) P.push(`Na entrevista coletiva, ${S.tecnico.nome} falou: "${n.citacao}"`);
      else P.push(pk(r, [`Na saída de campo, o clima no vestiário do ${nomeC(S, S.clubeId)} era de ${n.titulo.match(/perde|goleado|derrota|eliminado/) ? "cobrança" : "alívio"}.`, `A torcida reagiu ao apito final com ${n.titulo.match(/perde|goleado/) ? "vaias e protestos" : "aplausos"}.`]));
      const prox = MB.proximoJogoDoClube(S, S.clubeId, S.data);
      if (prox) P.push(`Próximo compromisso: ${nomeC(S, prox.m)} x ${nomeC(S, prox.v)}, ${MB.fmtDataLonga(prox.data)}, ${MB.daComp(prox.comp) === "da" ? "pela" : "pelo"} ${MB.COMP_NOMES[prox.comp]}.`);
    } else if (n.tipo === "prejogo" && n.clube) {
      const a = n.clube, b = n.adv;
      if (b != null) {
        const cj = n.jogo && S.jogos[n.jogo] ? S.jogos[n.jogo].comp : null;
        P.push(`Momento: o ${nomeC(S, a)} ${posTxt(S, a, cj) ? "está em " + posTxt(S, a, cj) : momento(S, a).n ? "vem de " + momento(S, a).ultTxt : "faz a estreia na temporada"}${formaTxt(S, a) ? " (últimos jogos: " + formaTxt(S, a) + ")" : ""}. O ${nomeC(S, b)} ${posTxt(S, b, cj) ? "está em " + posTxt(S, b, cj) : momento(S, b).n ? "vem de " + momento(S, b).ultTxt : "faz a estreia na temporada"}${formaTxt(S, b) ? " (" + formaTxt(S, b) + ")" : ""}.`);
        const tb = MB.tradicao(S.clubes[b]), ta = MB.tradicao(S.clubes[a]);
        if (tb.fama) P.push(`História pesa: o ${nomeC(S, b)} é ${tb.fama}. ${ta.fama ? "Do outro lado, o " + nomeC(S, a) + " também tem currículo: " + ta.fama + "." : "Para o " + nomeC(S, a) + ", é a chance de escrever um capítulo novo."}`);
        const dest = MB.elenco(S, b).sort((x, y) => MB.ovr(y) - MB.ovr(x))[0];
        if (dest) P.push(`O principal nome do adversário é ${dest.n}, ${MB.POS_NOMES[dest.p].toLowerCase()} de ${dest.i} anos${dest.est.g ? ", com " + MB.pl(dest.est.g, "gol") + " na temporada" : ""}.`);
      }
    } else if (n.tipo === "transferencia" || n.jogador) {
      const j = n.jogador ? S.jogadores[n.jogador] : null;
      if (j) P.push(`${j.n} é ${MB.POS_NOMES[j.p].toLowerCase()}, tem ${j.i} anos e ${j.est.j ? `soma ${MB.pl(j.est.j, "jogo")}, ${MB.pl(j.est.g, "gol")} e nota média ${(j.est.notas / j.est.j).toFixed(1)} na temporada` : "ainda não entrou em campo nesta temporada"}. Valor de mercado estimado: ${MB.dinheiro(j.valor)}.`);
      P.push(pk(r, ["Nos bastidores, empresários dizem que o mercado brasileiro segue aquecido.", "Segundo pessoas próximas ao negócio, as conversas avançaram rápido.", "A diretoria trata o assunto com cautela e evita falar em valores."]));
    } else if (["tabela", "rodada", "titulo"].includes(n.tipo)) {
      const t = MB.tabela(S, "A");
      P.push("Topo da tabela: " + t.slice(0, 6).map((x, i) => `${i + 1}º ${nomeC(S, x.c)} (${x.pts})`).join(", ") + ".");
      P.push("Zona de rebaixamento: " + t.slice(16).map(x => `${nomeC(S, x.c)} (${x.pts})`).join(", ") + ".");
    } else if (n.tipo === "pressao") {
      const st = situacao(S);
      P.push(`O ${nomeC(S, S.clubeId)} está em ${st.txtPos}, e a meta da diretoria é "${st.obj.texto}". Nos últimos jogos, o aproveitamento é de ${Math.round(st.forma * 100)}%.`);
      P.push(pk(r, ["Conselheiros já falam abertamente em mudança no comando.", "Nas redes sociais, a hashtag pedindo a saída do técnico chegou aos assuntos mais comentados.", "Pessoas ligadas à diretoria garantem que o trabalho segue, por enquanto."]));
    } else if (n.tipo === "entrevista") {
      if (n.fala) P.push(`"${n.fala}"`);
    }
    if (n.resposta) P.push(`Resposta do técnico: "${n.resposta.fala}" — ${n.resposta.eco}`);
    P.push(pk(r, ["Acompanhe a cobertura completa no Arquibancada.", "Siga o Arquibancada para mais notícias do seu time.", "Mais informações a qualquer momento no Arquibancada."]));
    return P;
  };

  // ---------- responder noticia ----------
  const negativa = n => /perde|goleado|pressão|provoca|menospreza|pedreira|tensão|protesta|eliminado|critic|desabafa|insatisfeito|vaia|cobra|zebra|patamar|sacolada|frango/i.test(n.titulo + " " + n.texto);
  MB.podeResponder = (S, n) => !n.respondida && envolveMeu(S, n) && ["meu-jogo", "prejogo", "pressao", "entrevista", "eliminacao", "rodada"].includes(n.tipo) && MB.diasEntre(n.data, S.data) <= 7;
  MB.diasEntre = (a, b) => Math.round((MB.s2d(b) - MB.s2d(a)) / 86400000);
  MB.opcoesResposta = (S, n) => {
    const neg = negativa(n);
    if (n.tipo === "entrevista" && n.crise) return [
      { k: "apoiar", nome: "Apoiar o jogador em público", fala: `O ${MB.apelido(S.jogadores[n.jogador].n)} é importante e vai ter as oportunidades dele. Conversamos internamente.` },
      { k: "cobrar", nome: "Cobrar: lugar se conquista no treino", fala: "Aqui ninguém tem lugar cativo. Quem quiser jogar, que mostre no treino." },
      { k: "ignorar", nome: "Não comentar", fala: "Assunto interno a gente resolve internamente." }];
    return neg ? [
      { k: "rebater", nome: "Rebater com firmeza", fala: pk(Math.random, ["Quem fala de fora não vive o dia a dia do clube. Confio no meu trabalho e no meu grupo.", "Crítica eu respeito, mas os números do nosso trabalho falam por si.", "Ninguém ganha jogo na véspera. A resposta vai ser dentro de campo."]) },
      { k: "assumir", nome: "Assumir a responsabilidade", fala: pk(Math.random, ["A responsabilidade é minha. Vamos corrigir e melhorar.", "Não estamos bem e eu sou o primeiro a reconhecer. Vamos trabalhar."]) },
      { k: "ironizar", nome: "Ironizar / provocar", fala: pk(Math.random, ["Tem muito técnico de sofá por aí. Que bom que eles não escalam o time.", "Gostei. Vou colar no vestiário.", "Daqui a pouco a gente conversa de novo, depois do jogo."]) },
      { k: "minimizar", nome: "Minimizar e focar no trabalho", fala: "Isso faz parte. Nosso foco é no próximo jogo." }] : [
      { k: "elogiar", nome: "Agradecer e elogiar o grupo", fala: pk(Math.random, ["O mérito é dos jogadores. Grupo trabalhador e unido.", "Fico feliz pelo grupo. Mas ainda não ganhamos nada."]) },
      { k: "ironizar", nome: "Provocar quem duvidou", fala: pk(Math.random, ["Cadê quem dizia que a gente não ia longe?", "Teve gente que já tinha enterrado a gente. Estamos vivos."]) },
      { k: "minimizar", nome: "Manter os pés no chão", fala: "Ainda não ganhamos nada. Pé no chão e trabalho." }];
  };
  MB.responder = (S, n, k) => {
    MB.imagem(S);
    const st = situacao(S), f = st.forma, neg = negativa(n);
    let ef = {}, eco;
    if (n.crise) {
      const jid = n.jogador;
      if (k === "apoiar") { ef = { jog: { [jid]: 18 }, elenco: -1, diretoria: -1 }; eco = "O jogador agradeceu o apoio. Parte do elenco viu como privilégio."; }
      else if (k === "cobrar") { ef = f >= 0.5 ? { jog: { [jid]: -12 }, elenco: 3, diretoria: 2, prest: 1 } : { jog: { [jid]: -15 }, elenco: 1, torcida: -2 }; eco = f >= 0.5 ? "O grupo fechou com o técnico. A diretoria aprovou a postura." : "A cobrança caiu mal num momento ruim, mas o vestiário entendeu o recado."; }
      else { ef = { jog: { [jid]: -4 }, imprensa: -2 }; eco = "O silêncio aumentou a especulação na imprensa."; }
    } else if (neg) {
      if (k === "rebater") { const ok = f >= 0.55 || st.bem; ef = ok ? { torcida: 4, elenco: 3, prest: 2, imprensa: -2 } : { torcida: -4, diretoria: -3, imprensa: -4, prest: -2 }; eco = ok ? "A torcida comprou o discurso: o time vem bem e o técnico ganhou força." : "A resposta soou como desculpa. Torcedores e conselheiros criticaram nas redes."; }
      else if (k === "assumir") { ef = { diretoria: 3, imprensa: 3, elenco: 1, torcida: f < 0.4 ? 1 : 0, prest: 1 }; eco = "A postura humilde foi bem recebida pela diretoria e pela imprensa."; }
      else if (k === "ironizar") { const ok = Math.random() < 0.25 + f * 0.6; ef = ok ? { torcida: 6, elenco: 4, imprensa: -5, prest: 2 } : { torcida: -6, diretoria: -4, imprensa: -6, prest: -3 }; eco = ok ? "A provocação viralizou e a torcida adorou. A imprensa não gostou nada." : "A ironia pegou mal. Virou meme contra o técnico."; }
      else { ef = { imprensa: 1, diretoria: 1 }; eco = "Resposta protocolar, sem grande repercussão."; }
    } else {
      if (k === "elogiar") { ef = { elenco: 4, torcida: 2, imprensa: 2 }; eco = "O elenco gostou do reconhecimento público."; }
      else if (k === "ironizar") { const ok = f >= 0.6; ef = ok ? { torcida: 5, elenco: 2, imprensa: -3, prest: 1 } : { torcida: -2, imprensa: -4, prest: -1 }; eco = ok ? "A torcida vibrou com a provocação." : "Soberba antes da hora, criticaram os comentaristas."; }
      else { ef = { diretoria: 2, imprensa: 2 }; eco = "Discurso equilibrado, elogiado nos bastidores."; }
    }
    const op = MB.opcoesResposta(S, n).find(o => o.k === k);
    MB.aplicarEfeito(S, ef);
    n.respondida = true;
    n.resposta = { fala: op ? op.fala : "", eco };
    const clube = nomeC(S, S.clubeId);
    MB.noticia(S, "repercussao", `${S.tecnico.nome} responde: "${(op ? op.fala : "").split(".")[0]}"`, `O técnico do ${clube} comentou "${n.titulo}". ${eco}`, { clube: S.clubeId, ref: n.id });
    return { ef, eco };
  };

  // ---------- entrevistas de jogadores ----------
  MB.entrevistasJogadores = (S, g, P, res) => {
    const lado = g.m === S.clubeId ? 0 : 1, tm = P.t[lado], meu = nomeC(S, S.clubeId);
    const adv = nomeC(S, lado === 0 ? g.v : g.m);
    // o destaque do jogo fala
    const best = tm.campo.slice().sort((a, b) => b.nota - a.nota)[0];
    if (best && best.nota >= 7.4 && Math.random() < 0.4) {
      const j = S.jogadores[best.id], gols = (g.gols || []).filter(x => x.j === j.id).length;
      const fala = res === "v" ? pk(Math.random, [`Feliz pelo ${gols ? "gol" : "resultado"}, mas o mérito é de todo mundo. O professor pediu intensidade e a gente fez.`, `Trabalhamos muito a semana toda para isso. Dedico ${gols ? "o gol" : "a vitória"} à minha família.`, "O grupo está fechado com o professor. É seguir assim."])
        : res === "e" ? pk(Math.random, ["Fizemos um bom jogo, mas faltou o detalhe. Vamos buscar a vitória no próximo.", "Empate fora não é ruim, mas a gente queria mais."]) : pk(Math.random, ["Não adianta jogar bem e perder. Temos que melhorar.", "Momento difícil, mas o grupo vai dar a volta por cima."]);
      MB.noticia(S, "entrevista", `${MB.apelido(j.n)}, destaque contra o ${adv}: "${fala.split(".")[0]}"`, `Melhor em campo com nota ${best.nota.toFixed(1).replace(".", ",")}, ${j.n} falou após o jogo.`, { clube: S.clubeId, jogador: j.id, fala });
    }
    // reservas insatisfeitos dao entrevista de vez em quando
    if (Math.random() < 0.2) {
      const jog = new Set(tm.campo.map(x => x.id));
      const ins = MB.elenco(S, S.clubeId).filter(j => !jog.has(j.id) && MB.ovr(j) >= 66 && j.moral < 50 && !j.lesao && j.est.j <= Math.max(2, S.tecnico.jogos * 0.25))
        .sort((a, b) => MB.ovr(b) - MB.ovr(a))[0];
      if (ins && !S.noticias.some(n => n.jogador === ins.id && n.crise && MB.diasEntre(n.data, S.data) < 60)) {
        const fala = pk(Math.random, ["Quero jogar. Ninguém vem para um clube grande para ficar no banco.", "Estou treinando forte, mas não tenho recebido oportunidades. Vou conversar com meu empresário.", "Respeito a decisão do professor, mas acho que mereço mais chances."]);
        MB.noticia(S, "entrevista", `Insatisfeito, ${MB.apelido(ins.n)} desabafa no ${meu}: "${fala.split(".")[0]}"`, `Com poucos minutos na temporada, ${ins.n} demonstrou incômodo com a reserva.`, { clube: S.clubeId, jogador: ins.id, fala, crise: true });
      }
    }
  };

  // ---------- coletiva de imprensa ----------
  const VEICULOS = [["TV Bola", "#e53945"], ["Rádio Gol", "#ffb703"], ["Arquibancada", "#c4161c"], ["Canal da Torcida", "#2a9d8f"], ["Portal Lance a Lance", "#3d8bff"], ["Rádio Geral", "#8b6cff"]];
  const JORNALISTAS = ["Ana Paula Viana", "Marcos Pereira", "Juliana Couto", "Ricardo Montes", "Felipe Nogueira", "Camila Torres", "Diego Rangel"];
  // clima da sala: festa, tensao ou normal (cor da luz e a cara do tecnico)
  const clima = (S, ctx) => {
    if (ctx.tipo !== "pos") return S.confianca < 38 ? { n: "Sala tensa", c: "#ff8a3d", pose: "tenso" } : { n: "Véspera de jogo", c: "#7fb2ff", pose: "tenso" };
    const g = ctx.g, eu = g.m === S.clubeId ? 0 : 1, gp = eu ? g.gv : g.gm, gc = eu ? g.gm : g.gv, mm = MB.confrontoDoJogo(S, g), d = mm && mm.decidido && mm.ultimo ? (mm.cf.vencedor === S.clubeId ? 1 : -1) : gp - gc;
    return d > 0 ? { n: "Clima de festa", c: "#37d67a", pose: "tenso" } : d < 0 ? { n: gc - gp >= 3 || S.confianca < 38 ? "Sala muito tensa" : "Clima pesado", c: "#ff5a52", pose: "cabisbaixo" } : { n: "Sala dividida", c: "#ffcf4a", pose: "tenso" };
  };
  const cenaColetiva = (S, pergunta, veic, cl) => {
    const c = S.clubes[S.clubeId];
    const ret = MB.videos && MB.videos.retrato ? MB.videos.retrato(S, cl.pose) : null;   // o mesmo tecnico da beira do campo
    const mics = VEICULOS.slice(0, 5).map(([n, cor], i) => `<g transform="translate(${92 + i * 46} ${118 + (i % 2) * 6})"><rect x="-3" y="10" width="6" height="34" fill="#333"/><rect x="-12" y="-6" width="24" height="18" rx="3" fill="${cor}"/><text x="0" y="6" font-size="6" text-anchor="middle" fill="#fff" font-weight="800">${n.split(" ").map(x => x[0]).join("").slice(0, 3)}</text><ellipse cx="0" cy="-12" rx="8" ry="10" fill="#222"/><ellipse cx="0" cy="-14" rx="6" ry="7" fill="#3b3b3b"/></g>`).join("");
    return `<div class="coletiva-cena">
      <svg viewBox="0 0 400 190" class="coletiva-svg" preserveAspectRatio="xMidYMin slice">
        <defs><pattern id="bk" width="70" height="40" patternUnits="userSpaceOnUse"><rect width="70" height="40" fill="${c.cor1}"/><text x="35" y="24" text-anchor="middle" font-size="9" font-weight="800" fill="${MB.textoSobre(c.cor1)}" opacity=".35">${MB.esc(c.curto.toUpperCase().slice(0, 12))}</text></pattern></defs>
        <rect width="400" height="190" fill="url(#bk)"/><rect width="400" height="190" fill="#000" opacity=".25"/>
        ${ret ? `<image href="${ret}" x="${200 - 82}" y="10" width="164" height="198"/>` : `<foreignObject x="140" y="18" width="120" height="120"><div xmlns="http://www.w3.org/1999/xhtml">${MB.avatarTecnico(S, c, 120)}</div></foreignObject>`}
        <rect x="40" y="128" width="320" height="62" fill="#141a24"/><rect x="40" y="128" width="320" height="6" fill="${c.cor1}"/>
        ${mics}
        <rect x="150" y="150" width="100" height="22" rx="4" fill="#0a0f17" opacity=".9"/><text x="200" y="165" text-anchor="middle" font-size="10" font-weight="800" fill="#fff">${MB.esc(S.tecnico.nome.toUpperCase().slice(0, 20))}</text>
      </svg>
      <span class="coletiva-clima" style="--c:${cl.c}">${cl.n}</span><div class="coletiva-pergunta"><div class="peq suave">${MB.esc(veic)}</div><div class="perg">${MB.esc(pergunta)}</div></div></div>`;
  };
  // as perguntas ficam em perguntas.js (MB.montarPerguntas): cada uma nasce de um fato do jogo ou do momento do clube

  // abre a coletiva; aoTerminar e chamado ao fechar
  MB._perguntasColetiva = (S, ctx) => MB.montarPerguntas(S, ctx);   // testes
  MB.coletiva = (ctx, aoTerminar) => {
    const S = MB.app.S;
    MB.imagem(S);
    const Q = MB.montarPerguntas(S, ctx), giro = S.colN = (S.colN || 0) + 1;   // giro: nao sao sempre os mesmos jornalistas na mesma ordem
    const respostas = [];
    let i = 0, replicou = false;
    const passo = () => {
      if (i >= Q.length) return fim();
      const q = Q[i], [vn] = q.veic || VEICULOS[(i * 5 + giro) % VEICULOS.length], jor = q.jor || JORNALISTAS[(i * 3 + giro * 2) % JORNALISTAS.length];
      MB.ui.modal(`<h2>Coletiva de imprensa ${ctx.tipo === "pos" ? "pós-jogo" : "pré-jogo"} <span class="suave peq">pergunta ${i + 1} de ${Q.length}</span></h2>
        ${cenaColetiva(S, q.p, `${jor} · ${vn}`, clima(S, ctx))}
        <div class="coletiva-ops">${q.op.map((o, k) => `<button class="btn sec" data-op="${k}">“${MB.esc(o.t)}”</button>`).join("")}</div>
        <div style="margin-top:10px"><button class="btn sec peq" id="cl-sair">Encerrar a coletiva</button></div>`, () => fim(true));
      document.querySelectorAll("[data-op]").forEach(b => b.onclick = () => {
        const o = q.op[+b.dataset.op];
        MB.aplicarEfeito(S, o.ef);
        respostas.push({ p: q.p, t: o.t, ef: o.ef });
        if (o.prom && ctx.tipo === "pre" && ctx.g) ctx.g.prom = Object.assign(ctx.g.prom || {}, o.prom);   // a imprensa cobra depois do jogo
        const rep = o.seg && !replicou && MB.replicaColetiva(S, o.seg);   // resposta forte: o mesmo jornalista insiste (uma vez por coletiva)
        if (rep) { replicou = true; Q.splice(i + 1, 0, Object.assign(rep, { veic: [vn], jor })); }
        i++; MB.ui.fecharModal(true); passo();
      });
      document.getElementById("cl-sair").onclick = () => { MB.ui.fecharModal(true); fim(true); };
    };
    let terminou = false;
    const fim = (cedo) => {
      if (terminou) return; terminou = true;
      if (cedo && respostas.length < Q.length) MB.aplicarEfeito(S, { imprensa: -3 });
      if (respostas.length) {
        // a resposta mais forte vira manchete
        const forte = respostas.slice().sort((a, b) => Object.values(b.ef).reduce((s, v) => s + (typeof v === "number" ? Math.abs(v) : 5), 0) - Object.values(a.ef).reduce((s, v) => s + (typeof v === "number" ? Math.abs(v) : 5), 0))[0];
        const meu = nomeC(S, S.clubeId);
        MB.noticia(S, "coletiva", `${S.tecnico.nome}: "${forte.t.replace(/\.$/, "")}"`, `Na coletiva ${ctx.tipo === "pos" ? "depois do jogo" : "antes do jogo"}, o técnico do ${meu} respondeu: ${respostas.map(r => `"${r.t}"`).join(" ")}`, { clube: S.clubeId });
        if (ctx.tipo === "pos" && ctx.g) { const n = S.noticias.find(x => x.jogo === ctx.g.id && x.tipo === "meu-jogo"); if (n) n.citacao = forte.t; }
        const tot = {};
        for (const r of respostas) for (const [k, v] of Object.entries(r.ef)) if (typeof v === "number") tot[k] = (tot[k] || 0) + v;
        MB.ui.modal(`<h2>Fim da coletiva</h2><p>Repercussão: ${descEfeito(tot) || "neutra"}.</p><p class="peq suave">Suas respostas viram notícia no Arquibancada e mexem com torcida, elenco, diretoria e imprensa.</p><button class="btn" id="cl-ok">Continuar</button>`, () => aoTerminar && aoTerminar());
        document.getElementById("cl-ok").onclick = () => MB.ui.fecharModal();
      } else aoTerminar && aoTerminar();
      MB.app.salvarAuto();
    };
    passo();
  };

  // ---------- leitor de noticia ----------
  MB.lerNoticia = id => {
    const S = MB.app.S, n = S.noticias.find(x => x.id === id);
    if (!n) return;
    const corpo = MB.materia(S, n);
    const pode = MB.podeResponder(S, n);
    MB.ui.modal(`<div class="materia"><div class="portal-topo" style="border-radius:10px">ARQUIBANCADA</div>
      <div class="noticia" style="border:0"><div class="chapeu">${MB.esc(MB.telas.chapeu(n))} · ${MB.fmtData(n.data)}</div><h2 style="font-size:26px;margin:6px 0 10px">${MB.ui.linkar(S, n.titulo, n.jogador ? [n.jogador] : [])}</h2>
      ${corpo.map(p => `<p class="paragrafo">${MB.ui.linkar(S, p, n.jogador ? [n.jogador] : [])}</p>`).join("")}</div>
      ${pode ? `<div class="linha-sep"></div><h3>Responder à imprensa</h3><div class="coletiva-ops">${MB.opcoesResposta(S, n).map(o => `<button class="btn sec" data-resp="${o.k}"><b>${MB.esc(o.nome)}</b><br><span class="peq suave">“${MB.esc(o.fala)}”</span></button>`).join("")}</div>` : n.resposta ? `<div class="linha-sep"></div><p class="peq suave">Você já respondeu: “${MB.esc(n.resposta.fala)}”. ${MB.esc(n.resposta.eco)}</p>` : ""}
      <div id="resp-res"></div></div>`);
    document.querySelectorAll("[data-resp]").forEach(b => b.onclick = () => {
      const r = MB.responder(S, n, b.dataset.resp);
      document.querySelectorAll("[data-resp]").forEach(x => x.disabled = true);
      document.getElementById("resp-res").innerHTML = `<div class="dica ${Object.values(r.ef).some(v => typeof v === "number" && v < 0) && !Object.values(r.ef).some(v => typeof v === "number" && v > 2) ? "ruim" : "boa"}" style="margin-top:10px">${MB.esc(r.eco)}<br>${descEfeito(r.ef)}</div>`;
      MB.app.salvarAuto(); MB.app.atualizarTopo();
    });
  };
  // ---------------- diretoria promove jogo grande: ingresso barato + redes sociais = casa cheia ----------------
  MB.jogoGrande = (S, g) => {
    const adv = S.clubes[g.m === S.clubeId ? g.v : g.m], ta = MB.tradicao(adv);
    const fase = (g.fase || "").replace(/ \((ida|volta)\)/, ""), copa = ["CDB", "LIB", "SULA"].includes(g.comp) || (MB.ehEstadual && MB.ehEstadual(g.comp));
    const mata = copa && /^(Oitavas|Quartas|Semifinal|Final)/.test(fase);
    const decisao = /^(Semifinal|Final)/.test(fase);
    let topo = false;
    if (g.comp === "A") {
      try { const t = MB.tabela(S, "A"), pa = t.findIndex(x => x.c === g.m), pb = t.findIndex(x => x.c === g.v); topo = t[0] && t[0].j >= 8 && pa >= 0 && pb >= 0 && pa < 4 && pb < 4; } catch (e) { }
    }
    const tc = MB.tradicao(S.clubes[g.m === S.clubeId ? g.m : g.v]);
    const jogoDoAno = ta.peso - tc.peso >= 4;            // time pequeno recebendo um gigante
    const classico = ta.peso >= 7 && MB.rnd() < (ta.peso >= 9 ? 0.5 : 0.3);
    if (!(mata || topo || jogoDoAno || classico || (g.comp === "LIB" && ta.peso >= 5 && MB.rnd() < 0.5))) return null;
    const nivel = ta.peso >= 9 || decisao || topo ? 2 : 1;
    const motivo = decisao ? `${/^Final/.test(fase) ? "a final" : "a semifinal"} ${MB.daComp(g.comp)} ${MB.COMP_NOMES[g.comp]}`
      : mata ? `o mata-mata ${MB.daComp(g.comp)} ${MB.COMP_NOMES[g.comp]}`
      : topo ? "o confronto direto lá em cima da tabela" : ta.peso >= 7 ? `o jogo contra o ${ta.apel || adv.curto}` : "a noite de Libertadores";
    return { nivel, motivo };
  };
  MB.promoverJogo = (S, g) => {
    if (g.promoVista || g.neutro || g.jogado) return;
    g.promoVista = true;
    const gr = MB.jogoGrande(S, g);
    if (!gr) return;
    const casa = S.clubes[g.m], fora = S.clubes[g.v], est = casa.estadio || "estádio";
    const ap = MB.tradicao(casa).apel, tag = "#" + (ap && !/\s/.test(ap) ? ap : casa.curto).replace(/[^A-Za-zÀ-ú0-9]/g, "") + "NoEstadio";
    const preco = gr.nivel >= 2 ? 0.6 : 0.8, desc = Math.round((1 - preco) * 100);
    g.promo = { nivel: gr.nivel, preco };
    if (g.m === S.clubeId) {
      MB.noticia(S, "promocao", MB.pick([`Diretoria do ${casa.curto} baixa ingressos e convoca: "Vamos lotar o ${est}"`, `${casa.curto} faz promoção e quer casa cheia contra o ${fora.curto}`, `Ingressos ${desc}% mais baratos: ${casa.curto} chama a torcida para ${gr.motivo}`]),
        `Para ${gr.motivo}, a diretoria do ${casa.curto} reduziu os ingressos em ${desc}% e lançou nas redes a campanha ${tag}. ${gr.nivel >= 2 ? "Sócios-torcedores terão prioridade e telões serão montados no entorno do estádio. " : ""}A expectativa é de casa cheia. "${MB.pick(["A torcida é o nosso 12º jogador", "Queremos o estádio pulsando do primeiro ao último minuto", "Nesse jogo, cada torcedor conta"])}", disse o presidente.`, { clube: S.clubeId, adv: g.v });
      MB.mensagem(S, "Diretoria", `Promoção para o jogo contra o ${fora.curto}`, `Técnico, para ${gr.motivo} baixamos os ingressos em ${desc}% e lançamos a campanha ${tag} nas redes sociais. A ideia é lotar o ${est} e fazer a torcida empurrar o time. A renda por ingresso cai, mas o público compensa. Agora é com vocês em campo.`);
      MB.aplicarEfeito(S, { torcida: 2 });
    } else {
      MB.noticia(S, "promocao", MB.pick([`Torcida do ${casa.curto} promete caldeirão contra o ${fora.curto}`, `${casa.curto} baixa ingressos e quer pressão total contra o ${fora.curto}`]),
        `O ${casa.curto} reduziu os ingressos em ${desc}% para ${gr.motivo.replace(/^o jogo contra o .*/, "o duelo")} e convocou a torcida com a campanha ${tag}. O ${fora.curto} deve encontrar o ${est} lotado e muita pressão nas arquibancadas.`, { clube: S.clubeId, adv: g.m });
    }
  };
  // depois do jogo promovido: casa cheia cobra ou abraca
  MB.posPromocao = (S, g, res) => {
    if (!g.promo || g.m !== S.clubeId) return;
    const est = S.clubes[g.m].estadio || "estádio";
    if (res === "v") { MB.aplicarEfeito(S, { torcida: 3, diretoria: 1 }); MB.noticia(S, "promocao", `Casa cheia e festa no ${est}`, `Com ingressos promocionais, ${(g.publico || 0).toLocaleString("pt-BR")} torcedores lotaram o ${est} e saíram cantando. A diretoria comemora a aposta.`, { clube: S.clubeId }); }
    else if (res === "d") { MB.aplicarEfeito(S, { torcida: -2 }); MB.noticia(S, "promocao", `Estádio lotado vai embora frustrado`, `A diretoria fez promoção, ${(g.publico || 0).toLocaleString("pt-BR")} torcedores atenderam ao chamado, mas o time não correspondeu. Vaias no apito final no ${est}.`, { clube: S.clubeId }); }
  };
})();
