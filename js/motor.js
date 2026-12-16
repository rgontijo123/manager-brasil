// Motor de partidas: simula minuto a minuto e gera lances (texto + narracao)
var MB = globalThis.MB = globalThis.MB || {};

const PESO_FINAL = { ATA: 6, PD: 3.4, PE: 3.4, MEI: 3, MC: 1.4, VOL: .7, LD: .6, LE: .6, ZAG: .45, GOL: 0 };
const PESO_PASSE = { MEI: 5, MC: 4, VOL: 2.5, PD: 3, PE: 3, LD: 2.2, LE: 2.2, ATA: 1.5, ZAG: 1, GOL: .2 };
const PESO_DEF = { ZAG: 5, VOL: 4, LD: 3, LE: 3, MC: 2, MEI: 1, PD: .8, PE: .8, ATA: .5, GOL: 0 };
const PESO_CABECA = { ZAG: 3, ATA: 5, VOL: 1.5, MC: 1, MEI: .8, PD: 1, PE: 1, LD: .7, LE: .7, GOL: 0 };
// jogada corrida (15/12): zagueiro quase nao esta la na frente; ele sobe e na bola parada
const PESO_FINAL_J = Object.assign({}, PESO_FINAL, { ZAG: .1, LD: .45, LE: .45 }), PESO_CABECA_J = Object.assign({}, PESO_CABECA, { ZAG: .15, VOL: .7 }), PESO_PASSE_J = Object.assign({}, PESO_PASSE, { ZAG: .25 });

// ---------------------------------------------------------------------------
// Bordoes e frases (narracao com emocao)
// ---------------------------------------------------------------------------
MB.BORDOES = {
  gol: ["Pode correr pro abraço!", "Balançou a rede!", "Tá lá dentro! Tá lá dentro!", "Explode a torcida!",
    "Bola na rede e festa na arquibancada!", "Ripa na chulipa e pimba na gorduchinha!", "Olha o que ele fez!",
    "É gol, é gol, é gol!", "Chutou, é gol!", "Lá onde a coruja dorme!", "Não deu nem pro cheiro!", "Que beleza!",
    "Balançou o capim no fundo do gol!"],
  // Silvio Luiz (entram de vez em quando, nunca sempre)
  quase: ["Pelas barbas do profeta!", "Pelo amor dos meus filhinhos!"],
  olho: ["Olho no lance!"], pagode: ["Vai mandar lá no meio do pagode!"], bambu: ["Olha o bambu!"],
  soVoce: ["O que só você viu!"], caixao: ["Agora é fechar o caixão e beijar a viúva!"],
  golaco: ["Que golaço! É de placa!", "Uma pintura!", "Olha o que ele fez! Que golaço!", "Lá na gaveta! Que golaço!"],
  abre: ["Abre o placar!", "Saiu o primeiro!"], empata: ["Empata o jogo!", "Tudo igual de novo!", "Deixa tudo igual!"],
  vira: ["Virou! Virou o jogo!", "É a virada!"], amplia: ["Amplia!", "Mais um!", "Aumenta a vantagem!"],
  desconta: ["Desconta!", "Diminui! O jogo tá vivo!"], fim: ["No finalzinho!", "No apagar das luzes!"],
  // so em momento tenso: fim de jogo apertado, gol que classifica ou leva aos penaltis
  tenso: ["Haja coração!", "Haja coração, amigo!"],
  defesa: ["Que defesa!", "Espalmou!", "Fechou o gol!", "Pegou! Pegou!", "Defendeu com segurança!", "Milagre!"],
  fora: ["Uh! Por pouco!", "Passou raspando!", "Isolou!", "Errou feio, errou rude!", "Tirou tinta do poste!", "Pra fora!"],
  trave: ["Na trave! Uuuh!", "Carimbou a trave!", "Na trave! Que azar!", "Bola no travessão!"],
  inicio: ["Bem, amigos, bola rolando!", "Rola a bola!", "Começa o jogo!", "Apita o árbitro, tá valendo!"],
  intervalo: ["Fim do primeiro tempo.", "Vamos para o intervalo."],
  final: ["Acabou! Fim de papo!", "Apita o árbitro! Fim de jogo!", "Termina a partida!"],
  vermelho: ["Rua! Cartão vermelho!", "Expulso! Vai mais cedo pro chuveiro!"],
  penalti: ["Pênalti! É pênalti!", "Marcou! É pênalti!"],
};
MB.CFG = { chance: 0.055, expRel: 1.1, gol: 0.64, expOvr: 0.7, casa: 1.09, meia: 0.11 };
const _recentes = [];
// bordao sem repetir os ultimos usados
const B = k => {
  const lista = MB.BORDOES[k];
  const livres = lista.filter(x => !_recentes.includes(x));
  const b = MB.pick(livres.length ? livres : lista);
  _recentes.push(b); if (_recentes.length > 8) _recentes.shift();
  return b;
};

// frases do lance a lance (texto, estilo ge)
const T = {
  passe: ["{a} toca para {b}.", "{a} inverte o jogo e acha {b}.", "{a} tabela com {b}.", "{a} sai jogando com {b}.",
    "{a} lança {b} em profundidade.", "{a} recebe, gira e toca para {b}.", "Troca de passes do {t}: {a} para {b}."],
  meio: ["Jogo truncado no meio-campo.", "O {t} roda a bola e procura espaço.", "{a} tenta a jogada individual, mas perde.",
    "{a} carrega pelo meio e é desarmado por {d}.", "{d} chega firme e recupera a bola.", "O {t} pressiona a saída de bola.",
    "{a} arrisca o lançamento longo, mas a bola sai.", "Bola na lateral, reposição para o {t}."],
  falta: ["Falta de {d} em {a}.", "{d} chega atrasado e derruba {a}. Falta.", "{a} sofre falta de {d} no meio-campo."],
  impedimento: ["{a} estava impedido. Bandeira levantada.", "Impedimento de {a}."],
  escanteio: ["Escanteio para o {t}.", "{d} desvia e cede o escanteio."],
  amarelo: ["Cartão amarelo para {d}.", "{d} recebe o amarelo pela falta em {a}."],
  vermelho: ["Cartão vermelho para {d}!", "{d} é expulso!"],
  lesao: ["{a} sente a coxa e pede atendimento.", "{a} cai no gramado sentindo dores."],
};
const fmt = (s, v) => s.replace(/\{(\w)\}/g, (m, k) => v[k] != null ? v[k] : "");

// ---------------------------------------------------------------------------
// Preparacao
// ---------------------------------------------------------------------------
// instrucoes taticas (alem da formacao)
// fase2 item 8 (09/12): agrupadas em com bola / transicao / sem bola (como o FM26), com a instrucao nova "transicao"
MB.INSTRUCOES = {
  passe: { grupo: "Com a bola", nome: "Passe", op: { curto: "Toque curto", misto: "Misto", direto: "Bola longa" } },
  ritmo: { grupo: "Com a bola", nome: "Ritmo", op: { lento: "Cadenciado", normal: "Normal", rapido: "Acelerado" } },
  largura: { grupo: "Com a bola", nome: "Amplitude", op: { fechado: "Pelo meio", normal: "Normal", aberto: "Pelas pontas" } },
  contra: { grupo: "Transição", nome: "Ao recuperar a bola", op: { nao: "Reorganiza", sim: "Contra-ataque" } },
  transicao: { grupo: "Transição", nome: "Ao perder a bola", op: { recompor: "Recompõe", normal: "Normal", contrapressao: "Contrapressão" } },
  pressao: { grupo: "Sem a bola", nome: "Marcação", op: { baixa: "Recuada", media: "Normal", alta: "Pressão alta" } },
  linha: { grupo: "Sem a bola", nome: "Linha defensiva", op: { baixa: "Baixa", media: "Média", alta: "Adiantada" } },
  catimba: { grupo: "Sem a bola", nome: "Catimba (fazer cera)", op: { nao: "Não", sim: "Quando estiver ganhando" } },
};
// cabecalho de grupo para as telas de tatica (aparece quando o grupo muda)
MB.grupoInstr = (arr, i) => { const g = arr[i][1].grupo; return g && (i === 0 || arr[i - 1][1].grupo !== g) ? `<div class="instr-grupo">${g}</div>` : ""; };
// ordens individuais: quais opcoes valem para cada posicao
MB.ORDENS = {
  apoio: { nome: "Apoio ao ataque", pos: ["LD", "LE", "VOL", "MC", "MEI"], op: { fica: "Fica só marcando", normal: "Normal", apoia: "Apoia o ataque" } },
  ponta: { nome: "Jogada", pos: ["PD", "PE"], op: { linha: "Linha de fundo e cruzamento", normal: "Normal", dentro: "Corta para dentro e chuta" } },
  recompor: { nome: "Recomposição", pos: ["PD", "PE", "MEI", "ATA"], op: { nao: "Fica na frente", sim: "Volta para marcar" } },
  area: { nome: "Posicionamento", pos: ["ATA"], op: { area: "Fixo na área", normal: "Normal", sai: "Sai da área para armar" } },
  // 15/12 (pedido do Ricardo, da transmissao 3D): o que se grita da beira do campo
  lado: { nome: "Lado que ele fecha", pos: ["ZAG", "VOL", "MC"], op: { dir: "Fecha mais o lado direito", normal: "Normal", esq: "Fecha mais o lado esquerdo" } },
  bola: { nome: "Com a bola no pé", pos: ["GOL", "ZAG", "LD", "LE", "VOL", "MC", "MEI", "PD", "PE", "ATA"], op: { curto: "Toca curto", normal: "Normal", chutao: "Não brinca atrás: dá chutão" } },
};
const LADO_ADV = { dir: ["PE", "LE"], esq: ["PD", "LD"] };   // quem ataca por aquele lado (o lado e o do time que defende)
// setor fechado por ordem: o adversario daquele lado aparece menos, o do outro lado um pouco mais
const fechaLado = (P, tm, x) => { let f = 1; for (const y of P.t[1 - tm.lado].campo) { const l = !y.saiu && y.ord && y.ord.lado; if (!l || !LADO_ADV[l]) continue; if (LADO_ADV[l].includes(x.pos)) f *= 0.9 - Math.max(0, A_(P, y, "marc") - 11) * 0.008; else if (LADO_ADV[l === "dir" ? "esq" : "dir"].includes(x.pos)) f *= 1.09; } return Math.max(0.65, Math.min(1.3, f)); };
const A_ = (P, x, k) => MB.attr(P.S.jogadores[x.id], k);
function ordensValidas(o, pos) {
  const r = {};
  for (const [k, v] of Object.entries(o || {})) if (k === "marcar" ? pos !== "GOL" : (MB.ORDENS[k] && MB.ORDENS[k].pos.includes(pos))) r[k] = v;
  return r;
}
MB.ordensValidas = ordensValidas;
// quanto um marcador anula o alvo: < 1 bom para o marcador; > 1 o alvo leva vantagem
function fatorMarcacao(P, alvo) {
  for (const tm of P.t) for (const m of tm.campo) {
    if (m.saiu || !m.ord || m.ord.marcar !== alvo.id) continue;
    const mk = (A_(P, m, "marc") + A_(P, m, "veloc") + A_(P, m, "desarme") + A_(P, m, "posic")) / 4;
    const at = (A_(P, alvo, "drible") + A_(P, alvo, "veloc") + A_(P, alvo, "semBola") + A_(P, alvo, "tecnica")) / 4;
    return { f: MB.clamp(0.62 + (at - mk) * 0.055, 0.35, 1.25), marcador: m };
  }
  return null;
}
// quanto uma ordem combina com o jogador: devolve { v (-1 a 1), txt }
MB.avaliarOrdem = (j, chave, valor, alvo) => {
  const a = k => MB.attr(j, k), m = (...ks) => MB.avg(ks.map(a));
  let v = 0, bom = "", ruim = "";
  if (chave === "apoio" && valor === "fica") { v = (m("marc", "desarme", "posic") - 11) / 5; bom = "Bom marcador: vai segurar o setor."; ruim = "Não tem marcação para isso."; }
  else if (chave === "apoio" && valor === "apoia") { v = (m("veloc", "folego", "cruz", "passe") - 11) / 5; bom = "Tem fôlego e qualidade para chegar na frente."; ruim = "Vai deixar buraco atrás sem acrescentar no ataque."; }
  else if (chave === "ponta" && valor === "linha") { v = (m("veloc", "cruz") - 11) / 5; bom = "Rápido e cruza bem: ótimo pela linha de fundo."; ruim = "Cruzamento fraco para jogar aberto."; }
  else if (chave === "ponta" && valor === "dentro") { v = (m("drible", "longe", "final") - 11) / 5; bom = "Drible e chute: perigoso cortando para dentro."; ruim = "Finaliza mal; vai perder a bola no meio."; }
  else if (chave === "recompor" && valor === "sim") { v = (m("folego", "desarme", "semBola") - 10) / 5; bom = "Tem fôlego para ir e voltar."; ruim = "Vai cansar rápido e ajudar pouco atrás."; }
  else if (chave === "area" && valor === "area") { v = (m("final", "cabec", "forca") - 11) / 5; bom = "Centroavante de área: finaliza e cabeceia bem."; ruim = "Não é de área: vai ficar isolado."; }
  else if (chave === "area" && valor === "sai") { v = (m("passe", "visao", "tecnica") - 11) / 5; bom = "Sabe armar o jogo saindo da área."; ruim = "Não tem passe para armar: o time perde presença na área."; }
  else if (chave === "lado") { v = (m("marc", "posic") - 11) / 5; bom = "Lê bem o jogo: aquele lado fica mais protegido. O outro abre um pouco."; ruim = "Marca mal: ajuda pouco ali e ainda abre o outro lado."; }
  else if (chave === "bola" && valor === "curto") { v = (m("passe", "tecnica") - 11) / 5; bom = "Bom passe: a bola sai limpa."; ruim = "Erra passe curto: risco de perder a bola ali."; }
  else if (chave === "bola" && valor === "chutao") { v = (12 - m("passe", "tecnica")) / 5; bom = "Sem risco atrás. O time fica um pouco menos com a bola."; ruim = "Ele sabe sair jogando: com chutão o time perde a bola à toa."; }
  else if (chave === "marcar" && alvo) {
    const mk = m("marc", "veloc", "desarme", "posic");
    const at = MB.avg(["drible", "veloc", "semBola", "tecnica"].map(k => MB.attr(alvo, k)));
    v = (mk - at) / 4; bom = `Leva vantagem sobre ${MB.apelido(alvo.n)}.`; ruim = `${MB.apelido(alvo.n)} é mais rápido e habilidoso: risco de levar a pior.`;
  } else return { v: 0, txt: "" };
  v = MB.clamp(v, -1, 1);
  return { v, txt: v >= 0.15 ? bom : v <= -0.15 ? ruim : "Encaixe razoável." };
};
// comportamento natural de cada jogador (a IA usa isso; na tela vira a "caracteristica" do adversario)
MB.ordensNaturais = (j, pos) => {
  const a = k => MB.attr(j, k), m = (...ks) => MB.avg(ks.map(a));
  const o = {};
  if (pos === "LD" || pos === "LE") {
    if (m("veloc", "cruz", "folego") >= 13) o.apoio = "apoia";
    else if (m("marc", "desarme") >= 13 && m("veloc", "cruz") < 11) o.apoio = "fica";
  } else if (pos === "VOL") {
    if (m("marc", "desarme") >= 13 && a("passe") < 12) o.apoio = "fica";
  } else if (pos === "MC" || pos === "MEI") {
    if (m("final", "longe", "semBola") >= 13) o.apoio = "apoia";
  } else if (pos === "PD" || pos === "PE") {
    if (m("drible", "final", "longe") >= 13.5) o.ponta = "dentro";
    else if (m("cruz", "veloc") >= 13.5) o.ponta = "linha";
    if (m("folego", "desarme") >= 13) o.recompor = "sim";
  } else if (pos === "ATA") {
    if (m("final", "cabec", "forca") >= 14) o.area = "area";
    else if (m("passe", "visao", "tecnica") >= 13.5) o.area = "sai";
  }
  return o;
};
const TEND = { apoio: { apoia: "sobe muito ao ataque", fica: "fica mais atrás" }, ponta: { dentro: "corta para dentro e chuta", linha: "vai à linha de fundo e cruza" },
  recompor: { sim: "volta para marcar" }, area: { area: "centroavante de área", sai: "sai da área para armar" } };
MB.tendencia = (j, pos, ord) => Object.entries(ord || MB.ordensNaturais(j, pos)).map(([k, v]) => TEND[k] && TEND[k][v]).filter(Boolean).join(", ");
MB.taticaPadrao = t => Object.assign({ form: "4-3-3", estilo: "eq", pressao: "media", linha: "media", passe: "misto", ritmo: "normal",
  largura: "normal", contra: "nao", transicao: "normal", catimba: "nao" }, t || {});

function diaDoJogador(S, id, pos) {
  const j = S.jogadores[id];
  if (!j) return 0;
  const reg = MB.attr(j, "consist");
  const sorte = (MB.rnd() + MB.rnd() + MB.rnd() - 1.5) * (0.95 - reg * 0.025);
  const enc = MB.encaixe ? MB.encaixe(j, pos) : 1;
  const mor = Number.isFinite(j.moral) ? j.moral : 65, cond = Number.isFinite(j.cond) ? j.cond : 100;
  const d = sorte + (mor - 65) / 90 + (cond - 85) / 100 - (enc < 0.9 ? (0.9 - enc) * 2 : 0);
  return Number.isFinite(d) ? d : 0;
}
MB.diaDoJogador = diaDoJogador;
// tira a marcacao individual de quem nao joga no clube advId (advId null = tira todas)
MB.limparMarcacoes = (S, clubeId, advId) => {
  const c = S.clubes[clubeId]; if (!c || !c.ordens) return;
  for (const [id, o] of Object.entries(c.ordens)) {
    if (!o || !o.marcar) continue;
    const alvo = S.jogadores[o.marcar];
    if (advId == null || !alvo || alvo.c !== advId || alvo.p === "GOL") { delete o.marcar; if (!Object.keys(o).length) delete c.ordens[id]; }
  }
};
function montarTime(S, clubeId, lado, mand) {
  const c = S.clubes[clubeId];
  const temEsc = c.escalacao && c.escalacao.length === 11;
  let xi = temEsc && c.escalacao.every(id => S.jogadores[id] && S.jogadores[id].c === clubeId && MB.disponivel(S.jogadores[id]))
    ? c.escalacao.slice()
    : temEsc && c.humano ? MB.autoEscalar(S, clubeId, { base: c.escalacao })      // so a vaga de quem nao pode jogar muda
    : MB.autoEscalar(S, clubeId, { rodizio: true });
  const form = MB.formPos(c.tatica);
  const ordens = c.ordens || {};
  const campo = xi.map((id, i) => ({ id, slot: i, pos: form[i], nota: 6.0, cartao: 0, saiu: false, dia: diaDoJogador(S, id, form[i]), ord: c.humano || id == null || !S.jogadores[id] ? ordensValidas(ordens[id], form[i]) : MB.ordensNaturais(S.jogadores[id], form[i]) })).filter(x => x.id != null);
  const reservas = MB.reservas(S, clubeId, xi).slice(0, MB.BANCO_MAX || 12);
  const ins = MB.taticaPadrao(c.tatica);
  if (!c.humano) {   // a IA varia um pouco
    ins.pressao = MB.weighted([[2, "media"], [1, "alta"], [1, "baixa"]]);
    ins.passe = MB.weighted([[2, "misto"], [1, "curto"], [1, "direto"]]);
    ins.contra = S.clubes[clubeId].rep < 3500 && MB.chance(.5) ? "sim" : "nao";
    ins.catimba = MB.chance(.4) ? "sim" : "nao";
    ins.transicao = MB.weighted([[3, "normal"], [1, "recompor"], [1, "contrapressao"]]);
  }
  return { id: clubeId, lado, mand, nome: c.curto, campo, reservas, relacionados: reservas.slice(), subs: 0, paradas: 0, estilo: c.tatica.estilo, humano: !!c.humano,
    gols: 0, r: null, cmds: [], ins, form: (c.tatica && c.tatica.custom ? "personalizada" : (c.tatica && c.tatica.form) || "4-3-3"),
    coord: MB.formCoord(c.tatica).map(a => a.slice()) };
}

MB.novaPartida = (S, jogo, opts = {}) => {
  const P = { S, jogo, texto: opts.texto !== false, min: 0, periodo: 1, acr: [MB.rint(1, 4), MB.rint(3, 7)],
    placar: [0, 0], ev: [], fim: false,
    st: { posse: [0, 0], chutes: [0, 0], alvo: [0, 0], esc: [0, 0], faltas: [0, 0], am: [0, 0], vm: [0, 0], imp: [0, 0] },
    gols: [], ultimoContexto: 0 };
  // marcacao individual so vale contra quem esta no adversario de hoje (ordem de jogo antigo e descartada)
  MB.limparMarcacoes(S, jogo.m, jogo.v); MB.limparMarcacoes(S, jogo.v, jogo.m);
  P.t = [montarTime(S, jogo.m, 0, !jogo.neutro), montarTime(S, jogo.v, 1, false)];
  MB.recalcular(P);
  // publico do jogo
  const casaC = S.clubes[jogo.m];
  const fatorP = { A: 1, B: .55, C: .3, CDB: 1.1, LIB: 1.4, SULA: .9 }[jogo.comp] || 1;
  P.publico = jogo.neutro ? Math.round(40000 + MB.rnd() * 30000) : Math.round(Math.min(casaC.cap, casaC.cap * (0.35 + casaC.rep / 15000 + MB.rnd() * 0.2)) * Math.min(1, fatorP + 0.2));
  // diretoria promoveu o jogo (ingresso barato + redes sociais): casa cheia
  if (!jogo.neutro && MB.fatorIngresso) P.publico = Math.min(casaC.cap || P.publico, Math.round(P.publico * MB.fatorIngresso(casaC).publico));   // fase1: preco do ingresso e conforto
  if (jogo.promo && !jogo.neutro && casaC.cap) P.publico = Math.max(P.publico, Math.round(casaC.cap * (jogo.promo.nivel >= 2 ? 0.96 + MB.rnd() * 0.04 : 0.86 + MB.rnd() * 0.1)));
  if (P.texto) {
    const est = S.clubes[jogo.m].estadio;
    lance(P, { tipo: "inicio", t: 0, imp: 2, txt: `Começa o jogo${est && !jogo.neutro ? " no " + est : ""}!`,
      narr: [jogo.promo && !jogo.neutro ? { s: "bordao", t: MB.pick([`Casa cheia! A torcida lotou o ${est || "estádio"}!`, `Que festa! O ${est || "estádio"} está lotado!`, `Ingresso esgotado e a torcida fazendo a festa no ${est || "estádio"}!`]) } : null,
        { s: "normal", t: `${B("inicio")} ${P.t[0].nome} e ${P.t[1].nome}${jogo.fase ? ", " + faseFalada(jogo) : ""}.` }].filter(Boolean) });
  }
  return P;
};

function faseFalada(j) {
  const nome = MB.COMP_NOMES[j.comp] || "";
  return j.rodada ? `pela ${j.rodada}ª rodada do ${nome}` : `${MB.daComp ? (MB.daComp(j.comp) === "do" ? "pelo" : "pela") : "pela"} ${nome}`;
}

// forca de cada setor (recalculado a cada 5 minutos ou mudanca)
// avisa no console (uma vez por partida e tipo) quando aparece um NaN, com o contexto, para achar a origem
function avisoNaN(P, onde, x, extra) {
  P._nan = P._nan || {};
  if (P._nan[onde]) return;
  P._nan[onde] = true;
  const j = x && P.S.jogadores[x.id];
  try { console.warn("[Manager Brasil] NaN em " + onde + " aos " + P.min + "'", JSON.stringify({ jogador: j ? { id: j.id, n: j.n, moral: j.moral, cond: j.cond } : null, x: x ? { pos: x.pos, dia: x.dia, nota: x.nota, ord: x.ord } : null, extra, ultimos: (P.ev || []).slice(-5).map(e => e.tipo) })); } catch (e) { }
}
MB.recalcular = P => {
  for (const tm of P.t) {
    const em = tm.campo.filter(x => !x.saiu);
    const J = id => P.S.jogadores[id];
    const f = x => MB.forcaEm(J(x.id), x.pos);
    const set = (pred, peso) => {
      const xs = em.filter(x => pred(x.pos));
      return xs.length ? MB.sum(xs.map(f)) * peso / Math.max(1, xs.length) * Math.min(1, xs.length / 3) : 30;
    };
    const gol = em.find(x => x.pos === "GOL");
    const gk = gol ? f(gol) * (0.8 + 0.2 * MB.attr(J(gol.id), "reflexos") / 20) : 30;
    const def = set(p => ["ZAG", "LD", "LE", "VOL"].includes(p), 1);
    const mid = set(p => ["VOL", "MC", "MEI", "PD", "PE"].includes(p), 1);
    const att = set(p => ["ATA", "PD", "PE", "MEI"].includes(p), 1);
    const n = em.length;
    const falta = n < 11 ? Math.pow(0.9, 11 - n) : 1;
    const est = { def: [1.08, 0.97, 1.0], eq: [1, 1, 1], of: [0.93, 1.07, 1.0] }[tm.estilo] || [1, 1, 1];
    const casa = tm.mand ? (MB.CFG.casa || 1.07) + (P.jogo.promo ? 0.012 * P.jogo.promo.nivel : 0) : 1;
    const I = tm.ins || MB.taticaPadrao();
    const mods = { def: 1, mid: 1, att: 1 };
    if (I.pressao === "alta") { mods.mid *= 1.04; mods.def *= 0.98; } else if (I.pressao === "baixa") { mods.mid *= 0.97; mods.def *= 1.03; }
    if (I.linha === "alta") { mods.mid *= 1.02; mods.def *= 0.96; } else if (I.linha === "baixa") { mods.def *= 1.04; mods.att *= 0.97; }
    if (I.passe === "curto") mods.mid *= 1.05; else if (I.passe === "direto") { mods.mid *= 0.95; mods.att *= 1.03; }
    if (I.ritmo === "rapido") mods.att *= 1.03; else if (I.ritmo === "lento") { mods.att *= 0.97; mods.mid *= 1.02; }
    if (I.largura === "aberto") mods.att *= 1.02; else if (I.largura === "fechado") mods.mid *= 1.02;
    // ordens individuais: rendem conforme as caracteristicas do jogador
    for (const x of em) {
      const o = x.ord || {}, a = k => A_(P, x, k);
      if (o.apoio === "fica") { mods.def *= 1 + ((a("marc") + a("desarme") + a("posic")) / 3 - 11) / 220; mods.att *= 1 - ((a("veloc") + a("cruz") + a("drible")) / 3) / 900; }
      if (o.apoio === "apoia") { mods.att *= 1 + ((a("veloc") + a("cruz") + a("passe") + a("drible")) / 4 - 11) / 200; mods.def *= 1 - (20 - (a("folego") + a("veloc")) / 2) / 600 - 0.01; }
      if (o.ponta === "linha") mods.att *= 1 + ((a("cruz") + a("veloc")) / 2 - 11) / 260;
      if (o.ponta === "dentro") mods.att *= 1 + ((a("drible") + a("longe") + a("final")) / 3 - 11) / 260;
      if (o.recompor === "sim") { mods.def *= 1 + ((a("desarme") + a("folego")) / 2 - 10) / 400 + 0.008; mods.att *= 0.985; }
      if (o.area === "area") mods.att *= 1 + ((a("final") + a("cabec") + a("forca")) / 3 - 11) / 260;
      if (o.area === "sai") { mods.mid *= 1 + ((a("passe") + a("visao") + a("tecnica")) / 3 - 11) / 200; mods.att *= 0.98; }
      if (o.marcar) mods.mid *= 0.985;
      if (o.lado === "dir" || o.lado === "esq") mods.def *= 1 + ((a("marc") + a("posic")) / 2 - 11) / 500;
      if (o.bola === "curto") { const p = (a("passe") + a("tecnica")) / 2 - 11; mods.mid *= 1 + p / 350; if (p < 0) mods.def *= 1 + p / 500; }
      if (o.bola === "chutao") { mods.def *= 1.006; mods.mid *= 1 - Math.max(0.004, ((a("passe") + a("tecnica")) / 2 - 8) / 700); }
    }
    // bom encaixe tatico: jogadores rapidos rendem mais no contra-ataque e na bola longa
    tm.r = { gk, def: def * est[0] * falta * casa * mods.def, mid: mid * falta * casa * mods.mid, att: att * est[1] * falta * casa * mods.att };
    for (const k in tm.r) if (!Number.isFinite(tm.r[k])) {   // guarda: um valor NaN aqui estragava a posse e as notas dos dois times
      avisoNaN(P, "forca." + k, null, { time: tm.nome, gk, def, mid, att, est, falta, casa, mods, ruins: em.filter(x => !Number.isFinite(f(x))).map(x => ({ id: x.id, pos: x.pos, cond: J(x.id).cond, moral: J(x.id).moral })) });
      tm.r[k] = 60;
    }
  }
};

// ---------------------------------------------------------------------------
// Simulacao
// ---------------------------------------------------------------------------
MB.lanceVAR = (P, e) => lance(P, e);   // var.js
MB.bordao = k => B(k);
function lance(P, e) {
  if (MB.artigos) { e.txt = MB.artigos(e.txt); if (e.narr) for (const s of e.narr) s.t = MB.artigos(s.t); }   // "a Portuguesa"
  e.min = e.min != null ? e.min : P.min;
  e.per = e.per || P.periodo;
  e.placar = P.placar.slice();
  e.seq = P.ev.length;
  P.ev.push(e);
  return e;
}

function escolher(P, tm, pesos, excluir) {
  const em = tm.campo.filter(x => !x.saiu && x.id !== excluir);
  const cab = pesos === PESO_CABECA || pesos === PESO_CABECA_J, fin = pesos === PESO_FINAL || pesos === PESO_FINAL_J || cab, pas = pesos === PESO_PASSE || pesos === PESO_PASSE_J, dfs = pesos === PESO_DEF;
  return MB.weighted(em.map(x => {
    let w = (pesos[x.pos] ?? .5) * (0.5 + MB.ovr(P.S.jogadores[x.id]) / 100);
    const o = x.ord || {};
    if (fin) {
      if (o.area === "area") w *= cab ? 1.8 : 1.5; else if (o.area === "sai") w *= 0.6;
      if (o.apoio === "apoia") w *= 1.5; else if (o.apoio === "fica") w *= 0.35;
      if (o.ponta === "dentro") w *= 1.35; else if (o.ponta === "linha") w *= 0.8;
      const fm = fatorMarcacao(P, x); if (fm) w *= fm.f;
      w *= fechaLado(P, tm, x);
    } else if (pas) {
      if (o.area === "sai") w *= 1.5;
      if (o.ponta === "linha") w *= 1.3;
      if (o.apoio === "apoia") w *= 1.2;
      const fm = fatorMarcacao(P, x); if (fm) w *= (fm.f + 1) / 2;
      w *= fechaLado(P, tm, x);
    } else if (dfs) {
      if (o.marcar) w *= 1.4;
      if (o.apoio === "fica") w *= 1.3;
      if (o.recompor === "sim") w *= 1.4;
    }
    return [w, x];
  }));
}

const nomeJ = (P, x) => MB.apelido(P.S.jogadores[x.id].n);

// nota ao vivo: o "dia" do jogador, a diferenca tecnica e o cansaco puxam a nota aos poucos
function notaViva(P) {
  for (const tm of P.t) {
    const adv = P.t[1 - tm.lado];
    const nivelAdv = MB.avg(adv.campo.filter(y => !y.saiu).map(y => MB.ovr(P.S.jogadores[y.id])));
    const dominio = (P.st.posse[tm.lado] / Math.max(1, P.st.posse[0] + P.st.posse[1]) - 0.5) * 0.06;
    for (const x of tm.campo) {
      if (x.saiu) continue;
      const j = P.S.jogadores[x.id];
      if (x.entrou != null && P.min - x.entrou < 3) continue;
      const v = 0.027 + (x.dia || 0) * 0.026 + (MB.ovr(j) - nivelAdv) / 1300 + dominio * 0.7 + (MB.rnd() - 0.5) * 0.07 - (j.cond < 55 ? 0.025 : 0);
      if (!Number.isFinite(x.nota)) { avisoNaN(P, "nota", x); x.nota = 6.0; }
      if (Number.isFinite(v)) x.nota = MB.clamp(x.nota + v, 3, 10); else avisoNaN(P, "notaViva", x, { dia: x.dia, nivelAdv, dominio });
    }
  }
}
MB.simularMinuto = P => {
  if (P.fim) return;
  P.min++;
  if (P.min % 3 === 0) notaViva(P);
  const fimTempo = P.periodo === 1 ? 45 + P.acr[0] : 90 + P.acr[1];
  aplicarComandos(P);
  if (P.min % 5 === 0) MB.recalcular(P);
  cansar(P);
  substituicoesIA(P);
  formacaoIA(P);

  const [A, Bt] = P.t;
  const mA = A.r.mid, mB = Bt.r.mid;
  const pA0 = Math.pow(mA, 3) / (Math.pow(mA, 3) + Math.pow(mB, 3));
  const pA = MB.clamp(0.5 + (pA0 - 0.5) * 0.75, 0.3, 0.7);
  if (Number.isFinite(pA)) { P.st.posse[0] += pA; P.st.posse[1] += 1 - pA; } else { avisoNaN(P, "posse", null, { rA: A.r, rB: Bt.r }); P.st.posse[0] += 0.5; P.st.posse[1] += 0.5; }

  let pDois = 0.35;
  for (const tm of P.t) if (tm.ins.ritmo === "rapido") pDois += 0.08; else if (tm.ins.ritmo === "lento") pDois -= 0.06;
  // catimba: time que esta ganhando no fim do jogo segura a bola e faz cera
  const ganh = P.placar[0] > P.placar[1] ? P.t[0] : P.placar[1] > P.placar[0] ? P.t[1] : null;
  const cera = ganh && ganh.ins.catimba === "sim" && P.periodo === 2 && P.min >= 70;
  if (cera) {
    pDois -= 0.2;
    if (P.texto && MB.chance(0.12)) {
      const j = escolher(P, ganh, PESO_DEF);
      lance(P, { tipo: "catimba", t: ganh.lado, imp: 1, txt: MB.pick([`${nomeJ(P, j)} demora para cobrar o lateral. A torcida reclama da cera do ${ganh.nome}.`,
        `${nomeJ(P, j)} cai no gramado e pede atendimento. É a catimba do ${ganh.nome}!`, `O goleiro do ${ganh.nome} enrola na reposição. O árbitro adverte.`]) });
      if (MB.chance(0.25)) cartao(P, ganh.lado, j, j, 1);
    }
  }
  const nLances = MB.chance(MB.clamp(pDois, 0.1, 0.6)) ? 2 : 1;
  for (let k = 0; k < nLances; k++) {
    const at = MB.chance(pA) ? 0 : 1;
    jogada(P, at);
  }
  // contexto da narracao a cada ~12 minutos e acontecimentos no campo/arquibancada
  if (P.texto && P.min - P.ultimoContexto >= 12 && MB.chance(0.25)) contexto(P);
  if (P.texto && MB.chance(0.045)) ambiente(P);

  if (P.min === 45 && P.periodo === 1 && P.texto) lance(P, { tipo: "acrescimo", t: 0, imp: 1, txt: `Mais ${P.acr[0]} minutos de acréscimo.` });
  if (P.min === 90 && P.texto) lance(P, { tipo: "acrescimo", t: 0, imp: 1, txt: `Mais ${P.acr[1]} minutos de acréscimo.`,
    narr: Math.abs(P.placar[0] - P.placar[1]) <= 1 ? [{ s: "rapido", t: `Mais ${P.acr[1]} minutos de acréscimo!` }] : null });
  if (P.min >= fimTempo) {
    if (P.periodo === 1) {
      P.periodo = 2; P.min = 45;
      if (P.texto) lance(P, { tipo: "intervalo", t: 0, imp: 2, min: 45 + P.acr[0], per: 1, txt: "Fim do primeiro tempo.",
        narr: [{ s: "calmo", t: `${B("intervalo")} ${placarFalado(P)}.` }] });
      for (const tm of P.t) for (const x of tm.campo) if (!x.saiu) { const j = P.S.jogadores[x.id]; j.cond = Math.min(100, j.cond + 3); }
      intervaloIA(P);
      MB.recalcular(P);
    } else {
      P.fim = true;
      const pub = `${P.publico.toLocaleString("pt-BR")} torcedores${P.jogo.neutro ? "" : " no " + (P.S.clubes[P.jogo.m].estadio || "estádio")}`;
      if (P.texto) lance(P, { tipo: "fim", t: 0, imp: 3, txt: `Fim de jogo! Público pagante: ${pub}.`,
        narr: [{ s: "bordao", t: B("final") }, { s: "normal", t: `${placarFalado(P)}. O público pagante: ${pub}.` }] });
    }
  }
};

// montagem do lance em crescendo: comeco acelerado e o desfecho (o chute) com a tensao la em cima
function crescendo(monta) {
  const i = monta.lastIndexOf("...");
  if (i < 12 || monta.length - i < 6) return [{ s: "tensao", t: monta }];
  return [{ s: "rapido", t: monta.slice(0, i + 3) }, { s: "tensao", t: monta.slice(i + 3).trim() }];
}
function placarFalado(P) {
  const [a, b] = P.placar, [x, y] = P.t.map(t => t.nome);
  if (a === b) return a === 0 ? `${x} e ${y} empatam sem gols` : `${x} ${a}, ${y} ${b}. Tudo igual`;
  return `${x} ${a}, ${y} ${b}`;
}

function contexto(P) {
  P.ultimoContexto = P.min;
  const [a, b] = P.placar, pos = P.st.posse[0] / (P.st.posse[0] + P.st.posse[1]);
  const dom = pos > 0.56 ? P.t[0] : pos < 0.44 ? P.t[1] : null;
  let t;
  if (dom) t = MB.pick([`O ${dom.nome} tem mais a bola e empurra o adversário.`, `O ${dom.nome} domina a posse neste momento.`]);
  else t = MB.pick(["Jogo equilibrado, muito disputado no meio-campo.", "Partida brigada, ninguém se impõe."]);
  if (a !== b) { const ld = a > b ? P.t[0] : P.t[1], ps = a > b ? P.t[1] : P.t[0]; t += ` O ${ps.nome} precisa reagir.`; }
  lance(P, { tipo: "contexto", t: 0, imp: 1, txt: t });
}

// coisas que acontecem no estadio
function ambiente(P) {
  const casa = P.t[0], fora = P.t[1], est = P.S.clubes[P.jogo.m].estadio || "estádio";
  const dif = P.placar[0] - P.placar[1];
  const ops = [
    [3, () => ({ imp: 1, txt: `A torcida do ${casa.nome} canta alto: "Vamos, ${casa.nome}! Vamos, ${casa.nome}!"` })],
    [2, () => ({ imp: 1, txt: `Bandeirão gigante sobe na arquibancada do ${est}.` })],
    [1, () => ({ imp: 2, txt: `Sinalizador aceso na arquibancada. O árbitro pede atenção ao delegado da partida.`,
      narr: [{ s: "rapido", t: "Olha lá, sinalizador na arquibancada! O árbitro conversa com o delegado." }] })],
    [1, () => ({ imp: 2, txt: `Um torcedor invade o gramado e é retirado pelos seguranças. Jogo parado por alguns instantes.`,
      narr: [{ s: "rapido", t: "Invasão de campo! Um torcedor entrou no gramado... os seguranças já levam o rapaz. Segue o jogo." }] })],
    [1.5, () => ({ imp: 1, txt: MB.pick(["Começa a cair uma chuva forte. O gramado fica pesado.", "O vento atrapalha as bolas longas.", "Calor forte: o árbitro autoriza parada técnica para hidratação."]) })],
    [2, () => { const t = MB.pick(P.t), j = MB.pick(t.campo.filter(x => !x.saiu)); return { imp: 1, txt: `${nomeJ(P, j)} recebe atendimento médico, mas volta ao jogo.` }; }],
    [2, () => { const t = MB.pick(P.t); return { imp: 1, txt: `O técnico do ${t.nome} reclama muito com o quarto árbitro.` }; }],
    [1, () => ({ imp: 1, txt: "Bola de praia no gramado! O gandula entra para retirar." })],
  ];
  if (dif >= 2) ops.push([4, () => ({ imp: 2, txt: `A torcida do ${casa.nome} grita "olé" a cada toque!`, narr: [{ s: "bordao", t: `Olé! Olé! A torcida do ${casa.nome} faz a festa no ${est}!` }] })]);
  if (dif <= -1) ops.push([4, () => { const r = P.S.jogadores[casa.reservas[0]]; return { imp: 2, txt: `Torcida do ${casa.nome} vaia e pede ${r ? "a entrada de " + MB.apelido(r.n) : "mudanças"}.`,
    narr: [{ s: "lamento", t: `A torcida não perdoa: vaias no ${est}!${r ? " E pedem a entrada de " + MB.apelido(r.n) + "." : ""}` }] }; }]);
  if (dif === 0 && P.periodo === 2 && P.min > 75) ops.push([3, () => ({ imp: 1, txt: `Clima de tensão no ${est}. A torcida empurra o ${casa.nome}.` })]);
  const e = MB.weighted(ops)();
  lance(P, Object.assign({ tipo: "ambiente", t: 0 }, e));
}

function jogada(P, at) {
  const atk = P.t[at], def = P.t[1 - at];
  const rel = atk.r.att / def.r.def;
  let pChance = MB.CFG.chance * Math.pow(rel, MB.CFG.expRel);
  const posse = P.st.posse[at] / Math.max(1, P.st.posse[0] + P.st.posse[1]);
  if (atk.ins.contra === "sim" && posse < 0.46) pChance *= 1.15;
  if (def.ins.linha === "alta") pChance *= 1.07;
  if (def.ins.linha === "baixa") pChance *= 0.95;
  if (atk.ins.passe === "direto") pChance *= 1.07; else if (atk.ins.passe === "curto") pChance *= 0.95;
  if (MB.modTatico) { const mt = MB.modTatico(P, at); if (Number.isFinite(mt)) pChance *= mt; }   // fase2: confronto entre as taticas (fase2.js)
  const pFalta = 0.235 * (def.ins.pressao === "alta" ? 1.25 : def.ins.pressao === "baixa" ? 0.82 : 1);
  const pMeia = MB.CFG.meia * Math.pow(rel, 0.6) * (atk.estilo === "of" ? 1.12 : atk.estilo === "def" ? 0.9 : 1);
  if (MB.chance(pMeia)) return meiaChance(P, at);
  const r = MB.rnd();
  if (r < pChance) return chance(P, at, "jogada");
  if (r < pChance + pFalta) return falta(P, at);
  if (r < pChance + pFalta + 0.075 * (atk.ins.largura === "aberto" ? 1.3 : 1)) return escanteio(P, at);
  if (r < pChance + pFalta + 0.095 + (def.ins.linha === "alta" ? 0.015 : 0)) return impedimento(P, at);
  if (P.texto && MB.chance(0.45)) {
    const a = escolher(P, atk, PESO_PASSE), b = escolher(P, atk, PESO_FINAL, a.id), d = escolher(P, def, PESO_DEF);
    const lista = MB.chance(0.6) ? T.passe : T.meio;
    lance(P, { tipo: "passe", t: at, imp: 0, txt: fmt(MB.pick(lista), { a: nomeJ(P, a), b: nomeJ(P, b), d: nomeJ(P, d), t: atk.nome }) });
  }
}

// meia-chance: chute de baixa qualidade (de longe, travado, para fora). Conta como finalizacao, raramente vira gol.
function meiaChance(P, at) {
  const atk = P.t[at], def = P.t[1 - at];
  const fin = escolher(P, atk, PESO_FINAL_J), gk = goleiro(P, 1 - at);
  const jf = P.S.jogadores[fin.id];
  const longe = MB.chance(0.6);
  const habil = MB.attr(jf, longe ? "longe" : "final");
  P.st.chutes[at]++;
  fin.chu = (fin.chu || 0) + 1;
  const pGol = 0.018 + habil * 0.0012;
  const rr = MB.rnd();
  const res = rr < pGol ? "gol" : rr < pGol + 0.17 + habil * 0.002 ? "defesa" : MB.chance(0.42) ? "bloqueio" : "fora";
  if (res === "gol" || res === "defesa") P.st.alvo[at]++;
  if (res === "defesa") gk.nota += 0.05;
  if (MB.aoChute) MB.aoChute(P, at, { id: fin.id, xg: pGol, res, longe, cab: false, origem: "meia" });   // gestao.js: mapa de chutes e xG
  const nf = nomeJ(P, fin), ng = nomeJ(P, gk);
  if (res === "gol") {
    const monta = longe ? `${nf} ajeitou de fora da área... ninguém chegou... bateu!` : `Sobrou para ${nf} na entrada da área... meio sem jeito... bateu!`;
    return gol(P, at, fin, null, { longe, origem: "jogada", monta, narr: P.texto ? crescendo(monta) : null, q: 0.05 });
  }
  if (!P.texto || MB.chance(0.45)) return;
  const txt = res === "defesa" ? MB.pick([`${nf} arrisca de longe. Fácil para ${ng}.`, `Chute fraco de ${nf}, ${ng} encaixa.`])
    : res === "bloqueio" ? MB.pick([`${nf} tenta o chute, mas a zaga do ${def.nome} trava.`, `${nf} bate da entrada da área e a bola explode na defesa.`])
    : longe ? MB.pick([`${nf} arrisca de fora da área... por cima do gol.`, `${nf} solta a bomba de longe... pra fora.`, `${nf} bate lá da intermediária e a bola sai.`])
    : MB.pick([`${nf} invade a área e bate por cima do gol.`, `${nf} finaliza sem ângulo, pela linha de fundo.`, `${nf} bate cruzado e a bola passa longe.`]);
  lance(P, { tipo: res === "fora" ? "fora" : res, t: at, imp: 0, txt, longe: longe && res === "fora" });   // longe: a torcida da casa faz "uhhh" e aplaude (partida.js)
}

function falta(P, at) {
  const atk = P.t[at], def = P.t[1 - at];
  const a = escolher(P, atk, PESO_FINAL), d = escolher(P, def, PESO_DEF);
  P.st.faltas[1 - at]++;
  const jd = P.S.jogadores[d.id];
  const agr = MB.attr(jd, "agres") + (d.ord && d.ord.marcar === a.id ? 4 : 0);
  if (P.texto && MB.chance(0.5)) lance(P, { tipo: "falta", t: 1 - at, imp: 0, txt: fmt(MB.pick(T.falta), { a: nomeJ(P, a), d: nomeJ(P, d) }) });
  const pAm = 0.13 + agr * 0.004 + (P.periodo === 2 ? 0.025 : 0);
  if (MB.chance(0.0012)) return cartao(P, 1 - at, d, a, 2);
  if (MB.chance(d.cartao === 1 ? pAm * 0.3 : pAm)) cartao(P, 1 - at, d, a, 1);
  // falta perigosa / penalti
  const zona = MB.rnd();
  if (zona < 0.0095) return penalti(P, at, a);
  if (zona < 0.045) return MB.varRevisa && MB.varRevisa(P, "faltaArea", { at, sofreu: a }) ? penalti(P, at, a, true)
    : chance(P, at, MB.faltaEnsaiada && MB.faltaEnsaiada(P, at) === "cruzado" ? "cruzamento" : "falta");   // fase2: falta levantada na area
}

function cartao(P, ti, x, vitima, tipo) {
  const j = P.S.jogadores[x.id];
  if (tipo === 1 && x.cartao === 1) tipo = 3; // segundo amarelo
  // VAR (var.js): vermelho direto revisto vira amarelo (ou so falta, se ja tinha amarelo); amarelo em falta dura pode virar vermelho
  if (tipo === 2 && !x._varVerm && MB.varRevisa && MB.varRevisa(P, "vermelho", { ti, x })) { if (x.cartao === 1) return; tipo = 1; }
  else if (tipo === 1 && x.cartao !== 1 && MB.varRevisa && MB.varRevisa(P, "amarelo", { ti, x })) { x._varVerm = true; tipo = 2; }
  if (tipo !== 1) { x.tinhaAmarelo = x.cartao === 1; x.vermelho = tipo === 3 ? "2am" : "direto"; } // disciplina.js: julgamento so no vermelho direto
  if (tipo === 1) {
    x.cartao = 1; P.st.am[ti]++; x.nota -= 0.3;
    if (P.texto) lance(P, { tipo: "amarelo", t: ti, imp: 1, jog: x.id, txt: fmt(MB.pick(T.amarelo), { d: nomeJ(P, x), a: nomeJ(P, vitima) }) });
    return;
  }
  x.cartao = 2; x.saiu = true; x.expulso = true; P.st.vm[ti]++; x.nota -= 1.5;
  MB.recalcular(P);
  if (P.texto) {
    const txt = tipo === 3 ? `Segundo amarelo para ${nomeJ(P, x)}! Expulso!` : fmt(MB.pick(T.vermelho), { d: nomeJ(P, x) });
    lance(P, { tipo: "vermelho", t: ti, imp: 2, jog: x.id, txt,
      narr: [{ s: "bordao", t: `${B("vermelho")} ${nomeJ(P, x)} está fora do jogo! O ${P.t[ti].nome} fica com dez.` }] });
  }
}

function escanteio(P, at) {
  P.st.esc[at]++;
  const def = P.t[1 - at];
  if (P.texto) lance(P, { tipo: "escanteio", t: at, imp: 0, cob: MB.cobrador ? (MB.cobrador(P, P.t[at], "esc") || {}).id : null, txt: fmt(MB.pick(T.escanteio), { t: P.t[at].nome, d: nomeJ(P, escolher(P, def, PESO_DEF)) }) });
  if (MB.chance(0.17 * (MB.modBolaParada ? MB.modBolaParada(P, at) : 1) * (MB.modEnsaiada ? MB.modEnsaiada(P, at) : 1))) chance(P, at, "escanteio");
}

function impedimento(P, at) {
  // VAR (var.js): numa chance clara, a bandeira subiu errado e o gol vale
  if (MB.varRevisa && MB.varRevisa(P, "impedimento", { at })) {
    const atk = P.t[at], fin = escolher(P, atk, PESO_FINAL), ass = escolher(P, atk, PESO_PASSE, fin.id);
    P.st.chutes[at]++; P.st.alvo[at]++; fin.chu = (fin.chu || 0) + 1;
    if (MB.aoChute) MB.aoChute(P, at, { id: fin.id, xg: 0.4, res: "gol", longe: false, cab: false, origem: "jogada" });   // gestao.js
    const nf = nomeJ(P, fin), na = nomeJ(P, ass);
    const monta = `${na} enfiou para ${nf}... bandeira levantada, mas ele seguiu e marcou! O VAR revisa a posição... estava em condição! Gol validado!`;
    const narr = P.texto ? [{ s: "rapido", t: `${na} enfia... ${nf} sai na cara... a bandeira subiu, mas ele bateu... entrou!` }, { s: "tensao", t: "O VAR está checando o impedimento..." }, { s: "bordao", t: "Estava em condição! Gol validado!" }] : null;
    return gol(P, at, fin, ass, { origem: "jogada", monta, narr, q: 0.4, var: true });
  }
  if (!P.texto) return;
  lance(P, { tipo: "impedimento", t: at, imp: 0, txt: fmt(MB.pick(T.impedimento), { a: nomeJ(P, escolher(P, P.t[at], PESO_FINAL)) }) });
}

function goleiro(P, ti) {
  const tm = P.t[ti];
  return tm.campo.find(x => !x.saiu && x.pos === "GOL") || tm.campo.find(x => !x.saiu);
}

// uma chance de gol: monta o lance (texto + narracao de tensao) e decide o desfecho
function chance(P, at, origem) {
  const atk = P.t[at], def = P.t[1 - at];
  const pCab = atk.ins.largura === "aberto" ? 0.32 : atk.ins.largura === "fechado" ? 0.14 : 0.22;
  const cabeca = origem === "escanteio" || origem === "cruzamento" || (origem === "jogada" && MB.chance(pCab));
  // bola parada: primeiro o batedor oficial; quem finaliza sai dos outros (antes o batedor podia ser sorteado para cabecear e outro batia)
  const parada = origem === "escanteio" || origem === "cruzamento", corrida = origem === "jogada";
  const bate = parada && MB.cobrador ? MB.cobrador(P, atk, origem === "escanteio" ? "esc" : "falta") : null;
  const fin = (origem === "falta" && MB.cobrador && MB.cobrador(P, atk, "falta")) || escolher(P, atk, cabeca ? (corrida ? PESO_CABECA_J : PESO_CABECA) : corrida ? PESO_FINAL_J : PESO_FINAL, bate ? bate.id : undefined);
  const ass = origem === "falta" ? null : bate || escolher(P, atk, corrida ? PESO_PASSE_J : PESO_PASSE, fin.id);
  const gk = goleiro(P, 1 - at);
  const jf = P.S.jogadores[fin.id], jg = P.S.jogadores[gk.id];
  const longe = origem === "jogada" && !cabeca && MB.chance(0.22);

  // qualidade da chance
  let q = MB.rnd() * 0.45 + 0.08;
  if (longe) q *= 0.45;
  if (origem === "falta") q = 0.12 + MB.rnd() * 0.1;
  if (atk.ins.passe === "curto") q += 0.03; else if (atk.ins.passe === "direto") q -= 0.03;
  q *= 1 + MB.clamp(fin.dia || 0, -1.5, 1.5) * 0.06;
  const marc = fatorMarcacao(P, fin);
  if (marc) q *= marc.f;
  // marcar quem prepara a jogada (lateral que cruza, meia que enfia) tambem reduz o perigo
  const marcA = ass ? fatorMarcacao(P, ass) : null;
  if (marcA) q *= (marcA.f + 1) / 2;
  if (MB.modChance) q *= MB.modChance(P, at, origem);   // comando.js: treino da semana e analista de desempenho
  const habil = cabeca ? MB.attr(jf, "cabec") : longe ? MB.attr(jf, "longe") : origem === "falta" ? MB.attr(jf, "falta") : MB.attr(jf, "final");
  const ovrF = MB.forcaEm(jf, fin.pos), ovrG = MB.forcaEm(jg, "GOL");
  const pGol = MB.clamp(q * Math.pow(ovrF / ovrG, MB.CFG.expOvr) * (0.6 + habil / 25) * MB.CFG.gol, 0.02, 0.8);
  const pAlvo = MB.clamp(0.33 + habil * 0.011, 0.25, 0.6);

  P.st.chutes[at]++;
  fin.chu = (fin.chu || 0) + 1;
  const rr = MB.rnd();
  let res;
  if (rr < pGol) res = "gol";
  else if (MB.chance(0.045)) res = "trave";
  else if (MB.chance(pAlvo)) res = "defesa";
  else res = MB.chance(0.25) ? "bloqueio" : "fora";
  if (res === "gol" || res === "defesa") P.st.alvo[at]++;
  if (res === "defesa") gk.nota += 0.15 + q * 0.5;
  if (MB.aoChute) MB.aoChute(P, at, { id: fin.id, xg: pGol, res, longe, cab: cabeca, origem });   // gestao.js: mapa de chutes e xG

  const grande = q > 0.27 || res === "gol" || res === "trave" || origem === "falta";
  const nf = nomeJ(P, fin), na = ass ? nomeJ(P, ass) : "", ng = nomeJ(P, gk);
  // VAR: de vez em quando o gol e anulado por impedimento
  const anulado = res === "gol" && (MB.varGolAnulado ? MB.varGolAnulado(P, at, origem, fin) : origem === "jogada" && MB.chance(0.045) && "impedimento");
  if (!P.texto) { if (res === "gol" && !anulado) gol(P, at, fin, ass, { longe, cabeca, origem, q }); return; }

  // texto do lance (montagem)
  // montagem do lance no estilo de radio: frases curtas, crescendo ate o chute
  const T = atk.nome, ladoC = MB.pick(["direita", "esquerda", "meia-direita", "meia-esquerda"]);
  let monta;
  if (origem === "falta") monta = MB.pick([`Falta perigosa para o ${T}... ${nf} na bola... barreira armada... ${ng} ajeita o posicionamento... bateu!`,
    `${nf} vai pra cobrança... olha a falta... correu... bateu!`]);
  else if (origem === "cruzamento") monta = MB.pick([`Falta para o ${T}... ${na} vai levantar na área... todo mundo lá dentro... cobrou! Subiu ${nf}!`,
    `Jogada ensaiada na falta... ${na} levantou na segunda trave... ${nf} de cabeça!`]);
  else if (origem === "escanteio") monta = MB.chance(0.25) ? `Escanteio pro ${T}... ${na} na bola... ${B("pagode")} Subiu ${nf}!` : MB.pick([`Escanteio pro ${T}... ${na} na cobrança... bola na área... subiu ${nf}!`,
    `${na} levantou o escanteio... confusão na área... ${nf} de cabeça!`]);
  else if (cabeca) monta = MB.chance(0.25) ? `${na} pela ${ladoC}... ${B("pagode")} Subiu ${nf}... cabeceou!` : MB.pick([`${na} vai cruzar pela ${ladoC}... levantou na área... subiu ${nf}... cabeceou!`,
    `Lá vai o ${T}! ${na} chegou na linha de fundo... cruzou! ${nf} testou!`]);
  else if (longe) monta = MB.chance(0.3) ? `${nf} ajeitou de fora da área... ${B("bambu")} Bateu!` : MB.pick([`${nf} ajeitou de fora da área... vai arriscar... soltou a bomba!`,
    `${na} rolou pro ${nf}... ele levanta a cabeça... de longe... bateu!`]);
  else monta = MB.pick([`Lá vai o ${T}! ${na} carrega pela ${ladoC}... tocou pro ${nf}... dominou... bateu!`,
    `${na} levanta a cabeça... enfiou pro ${nf}! Ficou na cara do ${ng}... chutou!`,
    `Puxa o contra-ataque o ${T}! ${na} lançou... ${nf} vai sozinho... vai, vai... bateu!`,
    `${nf} recebe na entrada da área... gingou, passou pelo marcador... bateu!`,
    `Tabela do ${T}! ${na} com ${nf}... invadiu a área... chutou!`]);

  if (grande && MB.chance(0.1) && !monta.includes("bambu")) monta = `${B("olho")} ${monta}`;
  const narr = grande ? crescendo(monta) : null;
  if (res === "gol" && !anulado) {
    const e = gol(P, at, fin, ass, { longe, cabeca, origem, monta, narr, q });
    return e;
  }
  let txt, fala, est = "lamento";
  if (anulado) {
    const mot = anulado === true ? "impedimento" : anulado;
    const porque = mot === "impedimento" ? `${nf} estava impedido` : mot === "falta no goleiro" ? "houve falta no goleiro" : mot === "mão na bola" ? "a bola bateu na mão antes do gol" : mot === "empurrão na área" ? "houve empurrão na disputa" : mot;
    txt = `${monta} A bola entra, mas o VAR anula: ${porque}.`;
    fala = mot !== "impedimento" ? `Gol! Mas espera... o VAR chama o árbitro... foi ao monitor... ${porque}! Gol anulado!`
      : MB.chance(0.4) ? `Gol! Mas espera... o VAR chama... ${B("soVoce")} Impedimento de ${nf}! Gol anulado!` : `Gol! Mas espera... o VAR chama. Impedimento de ${nf}! Gol anulado! Segue o jogo.`;
    est = "rapido";
  } else if (res === "defesa") {
    txt = `${monta} ${ng} defende!`;
    fala = q > 0.3 && MB.chance(0.3) ? `${B("quase")} ${B("defesa")} ${ng} salva o ${def.nome}!` : `${B("defesa")} ${ng} salva o ${def.nome}!`;
  } else if (res === "trave") {
    txt = `${monta} Na trave!`;
    fala = MB.chance(0.35) ? `${B("quase")} Na trave! ${nf} quase marca para o ${atk.nome}!` : `${B("trave")} ${nf} quase marca para o ${atk.nome}!`;
  } else if (res === "bloqueio" && marc && marc.f < 1) {
    txt = `${monta} ${nomeJ(P, marc.marcador)} chega junto e trava! A marcação individual funciona.`;
    fala = `Travou ${nomeJ(P, marc.marcador)}! Não desgruda do ${nf}!`;
    marc.marcador.nota += 0.3;
  } else if (res === "bloqueio" && marcA && marcA.f < 1) {
    txt = `${monta} Mas o lance já nasceu torto: ${nomeJ(P, marcA.marcador)} não deu espaço para ${na}. A zaga afasta.`;
    fala = `${nomeJ(P, marcA.marcador)} em cima do ${na} o tempo todo! Não deixa jogar!`;
    marcA.marcador.nota += 0.25;
  } else if (res === "bloqueio") {
    txt = `${monta} A zaga bloqueia o chute.`;
    fala = `Travado! A defesa do ${def.nome} afasta o perigo!`;
  } else {
    txt = `${monta} Pra fora.`;
    fala = q > 0.27 && MB.chance(0.3) ? `${B("quase")} Passou raspando!` : `${B("fora")}`;
  }
  const uh = at === 0 && !P.jogo.neutro && ["trave", "fora", "defesa"].includes(res);
  if (["trave", "defesa"].includes(res) || (res === "fora" && q > 0.27)) est = "bordao";
  const e = lance(P, { tipo: anulado ? "var" : res, t: at, imp: anulado ? 3 : grande ? 2 : 1, jog: fin.id, txt, q, origem, cabeca, longe, ass: ass ? ass.id : null,   // origem/cabeca/longe/ass: lance animado (lance2d.js) varTit: anulado ? "VAR: gol anulado" : undefined, varCurto: anulado ? "Gol anulado" : undefined,
    narr: grande ? narr.concat([Object.assign({ s: est, t: fala }, uh ? { som: "uh" } : {})]) : null });
  return e;
}

// quem falhou no gol sofrido
const SETOR = { ATA: ["ZAG"], PD: ["LE", "ZAG"], PE: ["LD", "ZAG"], MEI: ["VOL", "MC", "ZAG"], MC: ["VOL", "MC"], VOL: ["MC", "VOL"], LD: ["PE", "LE"], LE: ["PD", "LD"], ZAG: ["ZAG", "ATA"] };
function culpadoDoGol(P, def, fin, info) {
  const r = [];
  if (info.pen) return r;
  const em = def.campo.filter(y => !y.saiu);
  const gk = em.find(y => y.pos === "GOL");
  // marcador individual escalado para ele leva a culpa
  let marcador = em.find(y => y.ord && y.ord.marcar === fin.id);
  if (!marcador) {
    const setor = SETOR[fin.pos] || ["ZAG"];
    const cand = em.filter(y => setor.includes(y.pos));
    // quem marca pior tem mais chance de ter falhado
    if (cand.length) marcador = MB.weighted(cand.map(y => [1 + (20 - MB.attr(P.S.jogadores[y.id], "marc")) / 6, y]));
  }
  const q = info.q == null ? 0.3 : info.q;
  // chance clara (q alto): o marcador falhou mais; chute dificil e indefensavel: ninguem tem tanta culpa
  if (marcador && !(info.longe && q < 0.25) && info.origem !== "falta") r.push({ x: marcador, peso: q > 0.3 ? 0.45 : 0.25, tipo: "marcacao" });
  if (gk && q < 0.13 && !info.cabeca && MB.chance(0.7)) r.push({ x: gk, peso: 0.6, tipo: "frango" });
  return r;
}
// o gol contado depois de anunciado: no passado, como um replay ("Iago cruzou e Luciano subiu para cabecear.")
function replayDoGol(P, fin, ass, info) {
  const nf = nomeJ(P, fin), na = ass ? nomeJ(P, ass) : null;
  if (info.pen) return MB.pick([`${nf} cobrou o pênalti e não deu chance ao goleiro.`, `${nf} foi para a cobrança do pênalti e converteu.`]);
  if (info.var) return `${na} enfiou, ${nf} saiu na cara do gol e marcou. A bandeira subiu, mas o VAR mostrou que ele estava em condição.`;
  if (info.origem === "falta") return MB.pick([`${nf} cobrou a falta direto para o gol.`, `Na cobrança de falta, ${nf} mandou por cima da barreira.`]);
  if (info.origem === "escanteio") return na ? MB.pick([`${na} cobrou o escanteio e ${nf} subiu para cabecear.`, `No escanteio de ${na}, ${nf} apareceu na área para completar.`]) : `No escanteio, ${nf} apareceu na área para completar.`;
  if (info.cabeca) return na ? MB.pick([`${na} cruzou e ${nf} subiu para cabecear.`, `Cruzamento de ${na} e cabeçada de ${nf}.`]) : `${nf} completou de cabeça.`;
  if (info.longe) return na ? `${na} rolou e ${nf} bateu de fora da área.` : MB.pick([`${nf} arriscou de fora da área.`, `${nf} ajeitou e bateu de longe.`]);
  return na ? MB.pick([`${na} deu o passe e ${nf} finalizou.`, `${na} achou ${nf} livre, e ele não perdoou.`, `Boa troca de passes: ${na} serviu ${nf}, que bateu para o gol.`])
    : MB.pick([`A bola sobrou para ${nf}, que bateu para o gol.`, `${nf} aproveitou a sobra e finalizou.`]);
}
function gol(P, at, fin, ass, info = {}) {
  const atk = P.t[at], def = P.t[1 - at];
  const antes = P.placar.slice();
  P.placar[at]++;
  atk.gols++;
  fin.nota += 0.95;
  if (ass) ass.nota += 0.55;
  for (const x of atk.campo) if (!x.saiu && x !== fin && x !== ass) x.nota += 0.05;
  for (const x of def.campo) if (!x.saiu) x.nota -= ["GOL", "ZAG", "LD", "LE"].includes(x.pos) ? 0.17 : x.pos === "VOL" ? 0.1 : 0.04;
  // so perde nota quem teve culpa: o marcador do autor do gol e, se foi frango, o goleiro
  const culpa = culpadoDoGol(P, def, fin, info);
  for (const c of culpa) c.x.nota -= c.peso;
  info.culpa = culpa;
  P.gols.push({ min: P.min, per: P.periodo, t: at, j: fin.id, a: ass ? ass.id : null, pen: !!info.pen });
  if (!P.texto) return null;
  const nf = nomeJ(P, fin), na = ass ? nomeJ(P, ass) : null;
  const [a, b] = P.placar;
  // frango decidido antes da narracao: gol com falha do goleiro nao e golaco
  const frango = (info.culpa || []).find(c => c.tipo === "frango");
  // bordao conforme o momento
  let extra;
  if (!frango && (info.longe || info.origem === "falta")) extra = B("golaco");
  else if (antes[0] === 0 && antes[1] === 0) extra = B("abre");
  else if (P.placar[at] === P.placar[1 - at]) extra = B("empata");
  else if (antes[at] === antes[1 - at] && P.placar[at] > P.placar[1 - at] && P.gols.some(g => g.t !== at)) extra = B("vira");
  else if (P.placar[at] > P.placar[1 - at]) extra = B("amplia");
  else extra = B("desconta");
  const tarde = P.periodo === 2 && P.min >= 85;
  const definido = P.periodo === 2 && P.min >= 75 && P.placar[at] - P.placar[1 - at] >= 2 && MB.chance(0.5);
  // gol do mandante = festa; gol do visitante = silencio e vaia no estadio
  const casa = at === 0 && !P.jogo.neutro;
  const visit = at === 1 && !P.jogo.neutro;
  const est = P.S.clubes[P.jogo.m].estadio;
  const T = atk.nome;
  const grito = MB.pick([`Tá lá! Gol do ${T}! Marcou ${nf}!`, `É gol do ${T}! É dele, ${nf}!`, `Gol do ${T}! ${nf}!`,
    `Ele! ${nf}! Gol do ${T}!`, `Lá dentro! Gol do ${T}, ${nf}!`]);
  // como foi o gol (sem repetir o nome)
  const como = frango ? (info.longe ? MB.pick(["Arriscou de longe e a bola passou pelo goleiro!", "Chute de longe, sem muita força... e entrou!"])
      : info.origem === "falta" ? MB.pick(["A cobrança não era das melhores... e entrou!", "Bola na direção do goleiro... e passou!"])
      : MB.pick(["Chute fraco... e a bola passou por baixo do goleiro!", "Bola defensável, mas o goleiro deixou passar!", "O goleiro tinha a bola... e soltou!"]))
    : info.pen ? MB.pick(["Bateu firme e deslocou o goleiro!", "Com categoria, no canto!", "Bateu forte, no alto, sem chance!"])
    : info.origem === "falta" ? MB.pick(["Por cima da barreira, no cantinho!", "Na gaveta! O goleiro só olhou!", "Cobrança perfeita, no ângulo!"])
    : info.cabeca ? MB.pick(["Subiu mais que todo mundo e testou firme!", "Testada certeira, no canto!", "Cabeçada indefensável!"])
    : info.longe ? MB.pick(["Que bomba! O goleiro só olhou!", "Encheu o pé lá de fora, no ângulo!", "Um foguete! Sem chance pro goleiro!"])
    : MB.pick(["Bateu cruzado, sem chance!", "Tirou do goleiro com categoria!", "Bateu firme, no canto!", "Na saída do goleiro, com tranquilidade!", "Bola rasteira, no cantinho!"]);
  const doJogo = P.gols.filter(x => x.j === fin.id).length;
  const marca = doJogo === 3 ? "Três gols dele no jogo! É hat-trick!" : doJogo === 2 ? MB.pick(["É o segundo dele no jogo!", "Dois dele hoje!"]) : "";
  const festa = casa ? MB.pick(["Corre pra galera! Explode a arquibancada!", "Vai comemorar com a torcida! É festa!", "O estádio vem abaixo!", ""])
    : MB.pick([`Cala o ${est || "estádio"}!`, "Silêncio na arquibancada! A torcida da casa vaia!", "Balde de água fria na torcida da casa!",
      `O ${T} faz o gol fora de casa e a torcida protesta!`]);
  // "Haja coração" so em momento tenso, no 2o tempo: gol decisivo no mata-mata depois dos 60', ou a partir dos 80' com o jogo empatado ou por um gol
  const impG = MB.golImportante ? MB.golImportante(P.S, P.jogo, antes, P.placar.slice(), at, P.min, P.periodo) : null;
  const tenso = P.periodo === 2 && ((impG && ["classifica", "penaltis", "titulo"].includes(impG.tipo) && P.min >= 60) || (P.min >= 80 && Math.abs(P.placar[0] - P.placar[1]) <= 1));
  const fecho = definido ? B("caixao") : tenso && MB.chance(0.6) ? B("tenso") : tarde ? B("fim") : "";
  const narr = (info.narr || crescendo(info.monta || `${nf} bateu!`)).concat([
    { s: "festa", t: grito, som: visit ? "vaia" : "explosao" },
    { s: "festa", t: `${como} ${frango ? MB.pick(["Balançou a rede!", "Tá lá dentro!", "É gol!"]) : B("gol")} ${extra}` },
    { s: "bordao", t: [marca, festa, fecho].filter(Boolean).join(" ") },
    { s: "normal", t: `${na ? "Passe de " + na + ". " : ""}${placarFalado(P)}.` },
  ].filter(x => x.t));
  const falhou = (info.culpa || []).find(c => c.tipo === "marcacao" && c.peso > 0.3);
  // no frango o chute nao foi uma bomba: a montagem do lance (feita antes do resultado) fica neutra
  if (frango) for (const s of narr) if (s.t) s.t = s.t.replace(/soltou a bomba!/g, "bateu!").replace(/Que bomba!/g, "Bateu!");
  const falha = frango ? ` Falha de ${nomeJ(P, frango.x)}, que aceitou.` : falhou && MB.chance(0.6) ? ` ${nomeJ(P, falhou.x)} deu espaço demais na marcação.` : "";
  if (frango) narr.splice(narr.length - 1, 0, { s: "lamento", t: MB.pick([`Que frango! ${nomeJ(P, frango.x)} aceitou!`, `Falhou ${nomeJ(P, frango.x)}! Era defensável!`]) });
  // rodada7: gol importante (classificacao, titulo, rodada, classico) e merito do tecnico (troca, ordem ou posicao que deu certo)
  let extraTxt = "";
  const imp = impG;
  if (imp) { const f = MB.fraseGolImportante(imp, T, nf); narr.splice(narr.length - 1, 0, { s: "bordao", t: f }); extraTxt += ` ${f}`; }
  const cred = creditoTecnico(P, atk, fin, ass);
  if (cred) { narr.splice(narr.length - 1, 0, { s: "normal", t: cred }); extraTxt += ` ${cred}`; }
  const replay = replayDoGol(P, fin, ass, info);
  const txt = `${replay}${falha}${extraTxt}`;
  return lance(P, { tipo: "gol", replay, importante: imp ? imp.tipo : null, credito: !!cred, t: at, imp: 3, jog: fin.id, origem: info.origem, cabeca: !!info.cabeca, longe: !!info.longe, ass: ass ? ass.id : null, txt, narr, pen: !!info.pen, visitante: visit });
}

// ---- rodada7: merito do tecnico. Nem sempre: so as vezes, e no maximo 2 por time no jogo ----
function creditoTecnico(P, tm, fin, ass) {
  tm.creditos = tm.creditos || 0;
  if (tm.creditos >= 2) return null;
  const de = x => !x ? null : x.entrou != null && x.entrou > 0 ? { tipo: "sub", min: x.entrou } : x.mexida && P.min >= x.mexida.min ? x.mexida : null;
  let quem = fin, m = de(fin), papel = "gol";
  if (!m && ass) { quem = ass; m = de(ass); papel = "ass"; }
  if (!m) return null;
  if (!MB.chance((tm.humano ? 0.5 : 0.25) * (papel === "ass" ? 0.7 : 1))) return null;
  tm.creditos++;
  const n = nomeJ(P, quem), T = tm.nome, quando = m.min <= 46 ? "no intervalo" : `aos ${m.min} minutos`;
  const pos = (MB.POS_NOMES[quem.pos] || quem.pos).toLowerCase();
  const F = {
    sub: { gol: [`Mérito do técnico! Ele colocou ${n} ${quando} e foi justamente ele quem resolveu.`, `Dedo do treinador! ${n} saiu do banco para decidir. Mexida certeira do técnico do ${T}.`,
      `Substituição que deu certo! Ponto para o técnico do ${T}: ${n} entrou e já deixou a marca.`],
      ass: [`E repare: o passe foi de ${n}, que o técnico do ${T} colocou em campo ${quando}. Mexida que funcionou!`, `Quem deu o passe? ${n}, que saiu do banco. O técnico do ${T} acertou na troca.`] },
    ordem: { gol: [`A conversa na beira do campo funcionou! O técnico do ${T} passou a instrução e ${n} cumpriu à risca.`, `Ordem do treinador, execução de ${n}. Mérito do técnico do ${T}!`],
      ass: [`A instrução do técnico para ${n} deu resultado: saiu dele o passe para o gol. Mérito do treinador.`] },
    pos: { gol: [`O técnico mudou ${n} de posição, agora de ${pos}, e deu certo! Ele arrumou o time.`, `Mexida tática que funcionou: ${n}, jogando de ${pos}, decide. Mérito do técnico do ${T}.`],
      ass: [`${n}, que o técnico deslocou para ${pos}, dá o passe para o gol. A mudança funcionou.`] },
  };
  return MB.pick(F[m.tipo][papel]);
}

// ---- rodada7: o gol muda a classificacao, vale taca, pesa na tabela ou e de classico? ----
// usado no jogo narrado e no plantao dos outros jogos; antes/depois = placar [mandante, visitante] deste jogo
MB.golImportante = (S, g, antes, depois, at, min, per) => {
  const res = p => Math.sign(p[at] - p[1 - at]);
  const fase = g.fase || "";
  if (g.unico || g.volta) {
    const a0 = antes.slice(), a1 = depois.slice();
    if (g.volta) {
      const ida = Object.values(S.jogos).find(x => x.comp === g.comp && x.m === g.v && x.v === g.m && x.jogado && x.fase.replace(" (ida)", "") === fase.replace(" (volta)", ""));
      if (ida) { a0[0] += ida.gv; a0[1] += ida.gm; a1[0] += ida.gv; a1[1] += ida.gm; }
    }
    const r0 = res(a0), r1 = res(a1);
    const final = /^Final/.test(fase);
    if (r1 === 1 && r0 !== 1) return { tipo: final ? "titulo" : "classifica" };
    if (r1 === 0 && r0 === -1) return { tipo: "penaltis" };
    return null;
  }
  if (res(antes) === res(depois)) return null;
  const cl = at === 0 ? g.m : g.v;
  if (MB.classico && MB.classico(g.m, g.v) && per === 2 && min >= 70) return { tipo: "classico", nome: MB.classico(g.m, g.v) };
  // pontos corridos: so na segunda metade do campeonato, gol do 2o tempo que muda o resultado de quem briga em cima ou embaixo
  const comp = S.comps && S.comps[g.comp];
  if (!g.rodada || !comp || !comp.rodadas || comp.rodadas.length < 10 || per !== 2 || min < 60 || !MB.tabela) return null;
  if (g.rodada < comp.rodadas.length * 0.5) return null;
  const tab = MB.tabela(S, g.comp), i = tab.findIndex(x => x.c === cl);
  if (i < 0) return null;
  if (i < 4) return { tipo: "rodada", ctx: i === 0 ? "que segue na ponta" : "na briga lá em cima" };
  if (i >= tab.length - 4) return { tipo: "rodada", ctx: "na luta contra o rebaixamento" };
  return null;
};
MB.fraseGolImportante = (imp, T, nome) => {
  const quem = nome ? ` É gol de ${nome}!` : "";
  if (imp.tipo === "titulo") return MB.pick([`Gol que vale taça! Importante demais, principalmente para o torcedor do ${T}!${quem}`, `Esse gol põe a mão na taça! Gol importante, principalmente para o torcedor do ${T}!${quem}`]);
  if (imp.tipo === "classifica") return MB.pick([`Gol importante! Do jeito que está, o ${T} está classificado! Importante para a rodada e principalmente para o torcedor do ${T}.${quem}`,
    `É o gol da classificação! Gol importante, principalmente para o torcedor do ${T}.${quem}`]);
  if (imp.tipo === "penaltis") return `Gol importante! Empata o confronto, e do jeito que está a vaga vai para os pênaltis. Principalmente para o torcedor do ${T}!${quem}`;
  if (imp.tipo === "classico") return `Gol importante no ${imp.nome || "clássico"}, principalmente para o torcedor do ${T}!${quem}`;
  return `Gol importante para a rodada e principalmente para o torcedor do ${T}, ${imp.ctx}.${quem}`;
};

function penalti(P, at, sofreu, peloVAR) {
  const atk = P.t[at];
  if (!peloVAR && MB.varRevisa && MB.varRevisa(P, "penalti", { at, sofreu })) return;   // var.js: penalti cancelado
  const cob = (MB.cobrador && MB.cobrador(P, atk, "pen")) || atk.campo.filter(x => !x.saiu).sort((x, y) => MB.attr(P.S.jogadores[y.id], "penalti") - MB.attr(P.S.jogadores[x.id], "penalti"))[0];   // comando.js: cobrador escolhido pelo tecnico
  const gk = goleiro(P, 1 - at);
  const jc = P.S.jogadores[cob.id];
  const pg = MB.clamp(0.62 + MB.attr(jc, "penalti") * 0.012 - MB.attr(P.S.jogadores[gk.id], "reflexos") * 0.004, 0.55, 0.88);
  P.st.chutes[at]++;
  const nc = nomeJ(P, cob), ng = nomeJ(P, gk);
  const monta = `Pênalti para o ${atk.nome}! ${nc} vai para a cobrança... correu... bateu!`;
  const narr = P.texto ? [{ s: "bordao", t: `${B("penalti")} Derrubaram ${nomeJ(P, sofreu)} na área!` }, { s: "rapido", t: `${nc} na bola... ${ng} no gol...` }, { s: "tensao", t: "Correu... bateu!" }] : null;
  const golPen = MB.chance(pg);
  if (MB.aoChute) MB.aoChute(P, at, { id: cob.id, xg: 0.76, res: golPen ? "gol" : "perdido", longe: false, cab: false, origem: "penalti" });   // gestao.js
  if (golPen) { P.st.alvo[at]++; return gol(P, at, cob, null, { pen: true, monta, narr, origem: "penalti" }); }
  if (!P.texto) return;
  const def = MB.chance(0.65);
  if (def) gk.nota += 0.8;
  lance(P, { tipo: def ? "defesa" : "fora", t: at, imp: 3, jog: cob.id, origem: "penalti", txt: `${monta} ${def ? ng + " defende o pênalti!" : "Pra fora! Perdeu o pênalti!"}`,
    narr: narr.concat([{ s: "bordao", t: def ? `Defendeu! Defendeu ${ng}! ${B("defesa")}` : `Pra fora! Perdeu! ${nc} desperdiça o pênalti!` }]) });
}

// ---------------------------------------------------------------------------
// Fisico, lesoes e substituicoes
// ---------------------------------------------------------------------------
function cansar(P) {
  for (const tm of P.t) for (const x of tm.campo) {
    if (x.saiu) continue;
    const j = P.S.jogadores[x.id];
    const f = MB.attr(j, "folego");
    const I = tm.ins;
    const ritmo = (tm.estilo === "of" ? 1.1 : 1) * (I.pressao === "alta" ? 1.25 : I.pressao === "baixa" ? 0.9 : 1) * (I.ritmo === "rapido" ? 1.1 : I.ritmo === "lento" ? 0.92 : 1)
      * (I.transicao === "contrapressao" ? 1.1 : I.transicao === "recompor" ? 0.97 : 1)   // fase2: contrapressao cansa mais
      * (MB.modCansaco ? MB.modCansaco(P, tm) || 1 : 1);   // pretemporada.js: foco do treino de janeiro
    const o = x.ord || {};
    const extra = (o.apoio === "apoia" ? 1.12 : o.apoio === "fica" ? 0.95 : 1) * (o.marcar ? 1.08 : 1) * (o.recompor === "sim" ? 1.08 : 1);
    const gasto = (0.3 - (Number.isFinite(f) ? f : 10) * 0.0065) * ritmo * extra;
    j.cond = Math.max(20, (Number.isFinite(j.cond) ? j.cond : 95) - (Number.isFinite(gasto) ? gasto : 0.25));
    const risco = 0.00018 * (1 + Math.max(0, (j.fad || 0) - 10) / 10) * (j.cond < 60 ? 1.6 : 1);
    if (MB.chance(risco * (MB.modLesao ? MB.modLesao(P.S, tm.id) : 1))) lesao(P, tm, x);
  }
}

function lesao(P, tm, x) {
  const j = P.S.jogadores[x.id];
  j.lesao = MB.weighted([[5, MB.rint(2, 7)], [3, MB.rint(8, 21)], [1, MB.rint(22, 60)]]);
  x.lesionado = true;
  if (P.texto) lance(P, { tipo: "lesao", t: tm.lado, imp: 1, jog: x.id, txt: fmt(MB.pick(T.lesao), { a: nomeJ(P, x) }) + " Não tem condições de continuar." });
  if (tm.humano && !P.auto) { x.precisaSair = true; return; }
  substituir(P, tm, x, null);
}

function substituir(P, tm, sai, entraId) {
  if (tm.subs >= 5 || sai.saiu) return false;
  let entra = entraId;
  if (entra == null) {
    const cand = tm.reservas.map(id => P.S.jogadores[id]).filter(Boolean);
    let best = null, bv = -1;
    for (const j of cand) { const v = MB.forcaEm(j, sai.pos); if (v > bv) { bv = v; best = j; } }
    if (!best) return false;
    entra = best.id;
  }
  tm.reservas = tm.reservas.filter(id => id !== entra);
  sai.saiu = true; sai.saiuMin = P.min;
  const ordC = (P.S.clubes[tm.id].ordens || {})[entra];
  tm.campo.push({ id: entra, slot: sai.slot, pos: sai.pos, nota: 6.0, cartao: 0, saiu: false, entrou: P.min, dia: diaDoJogador(P.S, entra, sai.pos), ord: tm.humano ? ordensValidas(ordC, sai.pos) : MB.ordensNaturais(P.S.jogadores[entra], sai.pos) });
  tm.subs++;
  MB.recalcular(P);
  if (P.texto) lance(P, { tipo: "sub", t: tm.lado, imp: 1, notaSai: sai.nota, txt: `Substituição no ${tm.nome}: sai ${nomeJ(P, sai)}, entra ${MB.apelido(P.S.jogadores[entra].n)}.` });
  return true;
}

function substituicoesIA(P) {
  for (const tm of P.t) {
    if (tm.humano && !P.auto) continue;
    if (P.periodo !== 2 || tm.subs >= 5 || !tm.reservas.length) continue;
    // janelas: intervalo (as vezes), ~60', ~70', ~80'
    tm.planoSubs = tm.planoSubs || { 46: MB.chance(0.3) ? 1 : 0, [MB.rint(56, 64)]: MB.weighted([[2, 1], [3, 2]]), [MB.rint(66, 74)]: MB.weighted([[3, 1], [1, 2]]), [MB.rint(77, 85)]: MB.weighted([[2, 0], [3, 1]]) };
    const n = tm.planoSubs[P.min];
    if (!n) continue;
    const em = tm.campo.filter(x => !x.saiu && x.pos !== "GOL");
    // sai quem esta pior: cansado, nota baixa ou pendurado com amarelo
    const peso = x => P.S.jogadores[x.id].cond * 0.6 + x.nota * 6 - (x.cartao === 1 ? 12 : 0) + (x.entrou != null ? 100 : 0);
    em.sort((a, b) => peso(a) - peso(b));
    for (let k = 0; k < n && k < em.length && tm.subs < 5; k++) substituir(P, tm, em[k], null);
  }
}

// ---- formacao durante o jogo ----
const penEnc = (S, id, pos) => { const j = S.jogadores[id], e = j && MB.encaixe ? MB.encaixe(j, pos) : 1; return e < 0.9 ? (0.9 - e) * 2 : 0; };
// poe o jogador numa vaga nova: posicao, ordens e o "dia" (so o encaixe na posicao muda; a sorte do dia continua a mesma)
function porNaVaga(P, tm, x, slot, pos) {
  const S = P.S, j = S.jogadores[x.id];
  if (pos !== x.pos && P.min > 0) x.mexida = { tipo: "pos", min: P.min };   // rodada7: credito ao tecnico se der certo
  x.dia = (x.dia || 0) + penEnc(S, x.id, x.pos) - penEnc(S, x.id, pos);
  x.slot = slot; x.pos = pos;
  x.ord = tm.humano ? ordensValidas(x.ord, pos) : MB.ordensNaturais(j, pos);
}
// distribui os jogadores em campo nas vagas da formacao nova (mapa opcional: {id: vaga})
const posDaFormacao = (tm, form) => MB.FORMACOES[form] || (form === tm.form ? (() => {
  const a = new Array(11).fill(null); for (const x of tm.campo) if (a[x.slot] == null || !x.saiu) a[x.slot] = x.pos; return a; })() : null);
MB.vagasFormacao = (P, tm, form, mapa) => {
  const pos = posDaFormacao(tm, form), S = P.S;
  if (!pos) return {};
  const em = tm.campo.filter(x => !x.saiu);
  const res = {};
  const livres = new Set(pos.map((p, i) => i));
  if (mapa) for (const x of em) if (mapa[x.id] != null && livres.has(+mapa[x.id])) { res[x.id] = +mapa[x.id]; livres.delete(+mapa[x.id]); }
  // goleiro fica no gol
  const gk = em.find(x => x.pos === "GOL" && res[x.id] == null);
  if (gk) { res[gk.id] = 0; livres.delete(0); }
  const pares = [];
  for (const x of em) if (res[x.id] == null) for (const i of livres) if (pos[i] !== "GOL")
    pares.push([MB.forcaEm(S.jogadores[x.id], pos[i]) + (pos[i] === x.pos ? 6 : 0), x.id, i]);
  pares.sort((a, b) => b[0] - a[0]);
  for (const [, id, i] of pares) if (res[id] == null && livres.has(i)) { res[id] = i; livres.delete(i); }
  return res;
};
MB.mudarFormacao = (P, tm, form, mapa) => {
  const pos = posDaFormacao(tm, form);
  if (!pos) return false;
  const vagas = MB.vagasFormacao(P, tm, form, mapa);
  for (const x of tm.campo) if (!x.saiu && vagas[x.id] != null) porNaVaga(P, tm, x, vagas[x.id], pos[vagas[x.id]]);
  const ant = tm.form;
  tm.form = form; if (MB.COORD[form]) tm.coord = MB.COORD[form].map(a => a.slice());
  MB.recalcular(P);
  if (P.texto) lance(P, ant !== form ? { tipo: "tatica", t: tm.lado, imp: 1, txt: `O técnico do ${tm.nome} muda o desenho: sai o ${ant}, agora é ${form}.` }
    : { tipo: "tatica", t: tm.lado, imp: 0, txt: `O técnico do ${tm.nome} mexe no posicionamento: jogadores trocam de função em campo.` });
  return true;
};
MB.trocarPosicoes = (P, tm, a, b) => {
  const xa = tm.campo.find(x => x.id === a && !x.saiu), xb = tm.campo.find(x => x.id === b && !x.saiu);
  if (!xa || !xb || xa === xb) return false;
  const [sa, pa, sb, pb] = [xa.slot, xa.pos, xb.slot, xb.pos];
  porNaVaga(P, tm, xa, sb, pb); porNaVaga(P, tm, xb, sa, pa);
  MB.recalcular(P);
  if (P.texto) lance(P, { tipo: "tatica", t: tm.lado, imp: 0, txt: `${nomeJ(P, xa)} e ${nomeJ(P, xb)} trocam de posição no ${tm.nome}: ${nomeJ(P, xa)} vai para ${MB.POS_NOMES[pb].toLowerCase()} e ${nomeJ(P, xb)} para ${MB.POS_NOMES[pa].toLowerCase()}.` });
  return true;
};
// a IA tambem mexe no desenho: perdendo no fim, com um a menos ou segurando um placar magro
function formacaoIA(P) {
  if (P.periodo !== 2) return;
  for (const tm of P.t) {
    if (tm.humano && !P.auto) continue;
    const dif = P.placar[tm.lado] - P.placar[1 - tm.lado], em = tm.campo.filter(x => !x.saiu).length;
    tm.iaForm = tm.iaForm || {};
    if (em <= 10 && !tm.iaForm.exp && MB.chance(0.15)) {        // expulsao: tira um atacante e fecha o meio
      tm.iaForm.exp = true; MB.mudarFormacao(P, tm, dif >= 0 ? "4-4-2" : "4-2-3-1"); continue;
    }
    if (P.min >= 68 && P.min <= 85 && !tm.iaForm.atq && dif < 0 && MB.chance(0.06)) {
      tm.iaForm.atq = true; MB.mudarFormacao(P, tm, MB.pick(tm.form === "4-4-2" ? ["4-1-2-1-2", "3-5-2"] : ["4-4-2", "4-1-2-1-2", "3-5-2"]));
    } else if (P.min >= 78 && !tm.iaForm.def && dif === 1 && MB.chance(0.04)) {
      tm.iaForm.def = true; MB.mudarFormacao(P, tm, "5-3-2");
    }
  }
}

function intervaloIA(P) {
  for (const tm of P.t) {
    if (tm.humano && !P.auto) continue;
    const dif = P.placar[tm.lado] - P.placar[1 - tm.lado];
    tm.estilo = dif < 0 ? "of" : dif > 1 ? "def" : tm.estilo;
  }
}

// comandos do tecnico (aplicados no minuto seguinte simulado)
function aplicarComandos(P) {
  for (const tm of P.t) {
    let parou = false;   // trocas aplicadas juntas = 1 parada (as do intervalo nao contam)
    while (tm.cmds.length) {
      const c = tm.cmds.shift();
      if (c.tipo === "sub") {
        const sai = tm.campo.find(x => x.id === c.sai && !x.saiu);
        if (sai && substituir(P, tm, sai, c.entra) && !c.intervalo && !parou) { parou = true; tm.paradas = (tm.paradas || 0) + 1; }
      } else if (c.tipo === "ordem") {
        const x = tm.campo.find(y => y.id === c.id && !y.saiu);
        if (x) {
          x.ord = Object.assign({}, c.ord); MB.recalcular(P);
          x.mexida = { tipo: "ordem", min: P.min };
          if (P.texto) {
            const alvo = c.ord.marcar ? P.t[1 - tm.lado].campo.find(y => y.id === c.ord.marcar) : null;
            const partes = Object.entries(c.ord).filter(([k]) => MB.ORDENS[k]).map(([k, v]) => MB.ORDENS[k].op[v].toLowerCase());
            if (alvo) partes.push("marcar " + nomeJ(P, alvo) + " de perto");
            lance(P, { tipo: "tatica", t: tm.lado, imp: 0, txt: `O técnico do ${tm.nome} chama ${nomeJ(P, x)} na beira do campo: ${partes.join(", ") || "jogar livre"}.` });
          }
        }
      } else if (c.tipo === "ins") {
        Object.assign(tm.ins, c.ins); MB.recalcular(P);
        if (P.texto) lance(P, { tipo: "tatica", t: tm.lado, imp: 0, txt: `O técnico do ${tm.nome} muda a postura: ${Object.entries(c.ins).map(([k, v]) => MB.INSTRUCOES[k] ? MB.INSTRUCOES[k].op[v].toLowerCase() : "").filter(Boolean).join(", ")}.` });
      } else if (c.tipo === "form") {
        MB.mudarFormacao(P, tm, c.form, c.mapa);
      } else if (c.tipo === "troca") {
        MB.trocarPosicoes(P, tm, c.a, c.b);
      } else if (c.tipo === "estilo") {
        tm.estilo = c.estilo; MB.recalcular(P);
        if (P.texto) lance(P, { tipo: "tatica", t: tm.lado, imp: 0, txt: `O técnico do ${tm.nome} pede um time mais ${{ of: "ofensivo", def: "defensivo", eq: "equilibrado" }[c.estilo]}.` });
      }
    }
  }
}

// ---------------------------------------------------------------------------
// Penaltis (mata-mata empatado)
// ---------------------------------------------------------------------------
MB.disputaPenaltis = P => {
  const gols = [0, 0], seq = [];
  const cobr = P.t.map(tm => tm.campo.filter(x => !x.saiu).sort((a, b) => MB.attr(P.S.jogadores[b.id], "penalti") - MB.attr(P.S.jogadores[a.id], "penalti")));
  const bat = [0, 0];
  fora: for (let r = 0; r < 30; r++) {
    for (let t = 0; t < 2; t++) {
      const x = cobr[t][r % cobr[t].length];
      const ok = MB.chance(0.74 + MB.attr(P.S.jogadores[x.id], "penalti") * 0.006);
      if (ok) gols[t]++;
      bat[t]++;
      seq.push({ t, ok, nome: nomeJ(P, x) });
      if (r < 5 && (gols[0] > gols[1] + (5 - bat[1]) || gols[1] > gols[0] + (5 - bat[0]))) break fora;
    }
    if (r >= 4 && gols[0] !== gols[1]) break;
  }
  P.pen = gols; P.penSeq = seq;
  if (P.texto) {
    const venc = gols[0] > gols[1] ? P.t[0] : P.t[1];
    lance(P, { tipo: "penaltis", t: venc.lado, imp: 3, txt: `Nos pênaltis, ${venc.nome} vence por ${Math.max(...gols)} a ${Math.min(...gols)}.`,
      narr: [{ s: "bordao", t: `Acabou! O ${venc.nome} vence nos pênaltis! ${Math.max(...gols)} a ${Math.min(...gols)}! ${B("gol")}` }] });
  }
  return gols;
};

// ---------------------------------------------------------------------------
// Simulacao rapida e fechamento
// ---------------------------------------------------------------------------
MB.simularTudo = P => { while (!P.fim) MB.simularMinuto(P); return P; };

MB.precisaPenaltis = (S, P) => {
  const g = P.jogo;
  if (!(g.unico || g.volta)) return false;
  let a = P.placar[0], b = P.placar[1];
  if (g.volta) {
    const ida = Object.values(S.jogos).find(x => x.comp === g.comp && x.m === g.v && x.v === g.m && x.jogado && x.fase.replace(" (ida)", "") === g.fase.replace(" (volta)", ""));
    if (ida) { a += ida.gv; b += ida.gm; }
  }
  return a === b;
};

MB.finalizarPartida = (S, P) => {
  const g = P.jogo;
  if (MB.precisaPenaltis(S, P) && !P.pen) MB.disputaPenaltis(P);
  g.gm = P.placar[0]; g.gv = P.placar[1]; g.jogado = true;
  // jogo acabou: a marcacao individual era para este adversario; o proximo jogo comeca sem ela
  for (const tm of P.t) if (tm.humano) MB.limparMarcacoes(S, tm.id, null);
  if (P.pen) { g.pm = P.pen[0]; g.pv = P.pen[1]; }
  g.gols = P.gols.map(x => ({ min: x.min, per: x.per, t: x.t, j: x.j, n: S.jogadores[x.j] ? MB.apelido(S.jogadores[x.j].n) : "", pen: x.pen }));
  const posse = P.st.posse[0] / Math.max(1, P.st.posse[0] + P.st.posse[1]);
  g.st = { posse: [Math.round(posse * 100), 100 - Math.round(posse * 100)], chutes: P.st.chutes, alvo: P.st.alvo, esc: P.st.esc, am: P.st.am, vm: P.st.vm };
  const ehLiga = ["A", "B", "C"].includes(g.comp);
  for (const tm of P.t) {
    const dif = P.placar[tm.lado] - P.placar[1 - tm.lado];
    const melhor = { nota: 0 };
    for (const x of tm.campo) {
      const j = S.jogadores[x.id];
      if (!j) continue;
      let n = x.nota + MB.clamp(dif, -3, 3) * 0.12 + (MB.rnd() - 0.5) * 0.3;
      // atacante vive de finalizar: quem jogou o jogo todo sem chutar perde nota; zaga sem sofrer gol ganha
      const jogouMuito = x.entrou == null && !(x.saiu && (x.saiuMin || 60) < 60);
      if (jogouMuito && ["ATA", "PD", "PE"].includes(x.pos) && !P.gols.some(g => g.j === x.id)) n += (!x.chu ? (x.pos === "ATA" ? -0.65 : -0.45) : Math.min(x.chu, 3) * 0.04 - 0.08) - (P.placar[tm.lado] === 0 ? 0.15 : 0);
      if (jogouMuito && ["GOL", "ZAG", "LD", "LE"].includes(x.pos) && P.placar[1 - tm.lado] === 0) n += 0.15;
      if (n > 7.6) n = 7.6 + (n - 7.6) * 0.62;          // nota alta fica rara; 10 so em jogo historico
      if (!Number.isFinite(n)) { avisoNaN(P, "notaFinal", x); n = Number.isFinite(x.nota) ? x.nota : 6.0; }
      x.nota = MB.clamp(n, 3, 10);
      const mins = x.entrou != null ? Math.max(5, 93 - x.entrou) : x.saiu ? (x.saiuMin || 60) : 93;
      j.fad = MB.clamp((j.fad || 0) + 9 * mins / 93, 0, 45);
      j.est.j++; j.est.notas += x.nota;
      j.ult = (j.ult || []).concat([+x.nota.toFixed(1)]).slice(-6);
      if (x.cartao === 1) j.est.am++;
      if (x.expulso) j.est.vm++;
      if (MB.cartoesDoJogo) MB.cartoesDoJogo(S, g, P, x, j);   // suspensoes por competicao e julgamento (disciplina.js)
      j.moral = MB.clamp((Number.isFinite(j.moral) ? j.moral : 65) + dif * 3 + (x.nota - 6.5) * 3, 10, 100);
      if (x.nota > melhor.nota) Object.assign(melhor, { nota: x.nota, id: x.id });
    }
    for (const id of MB.elenco(S, tm.id).map(j => j.id)) {
      if (!tm.campo.some(x => x.id === id)) { const j = S.jogadores[id]; j.moral = MB.clamp((Number.isFinite(j.moral) ? j.moral : 65) + dif * 1.5 - 0.5, 10, 100); }
    }
    tm.melhor = melhor.id;
  }
  for (const x of P.gols) { const j = S.jogadores[x.j]; if (j) j.est.g++; if (x.a != null && S.jogadores[x.a]) S.jogadores[x.a].est.a++; }
  // renda
  const casa = S.clubes[g.m];
  if (!g.neutro && casa) {
    const fator = { A: 1, B: .55, C: .3, CDB: 1.1, LIB: 1.4, SULA: .9 }[g.comp] || 1;
    const publico = P.publico;
    g.publico = publico;
    g.renda = Math.round(publico * (12 + casa.rep / 400) * fator * (g.promo ? g.promo.preco : 1) * Math.min(2.5, casa.fEco || 1) * (MB.fatorIngresso ? MB.fatorIngresso(casa).renda : 1));
    casa.caixa += g.renda;
    casa.rendaMes = (casa.rendaMes || 0) + g.renda;
  }
  g.melhor = P.t.map(t => t.melhor);
  return g;
};
