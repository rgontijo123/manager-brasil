// Imprensa: manchetes no estilo dos portais esportivos brasileiros
var MB = globalThis.MB = globalThis.MB || {};

// "na 1ª fase", "nas oitavas de final", "na semifinal", "nas quartas"
MB.naFase = nome => { const f = String(nome || "").toLowerCase().replace(/ \((ida|volta)\)$/, ""); return (/^(oitavas|quartas|semifinais|finais)/.test(f) ? "nas " : "na ") + f; };
const VERBOS_V = ["vence o", "bate o", "derrota o", "supera o", "passa pelo"];
const VERBOS_GOLEADA = ["goleia", "atropela", "massacra", "passeia sobre"];

function nomeC(S, id) { return S.clubes[id] ? S.clubes[id].curto : "?"; }

function resumoPlacar(S, g) {
  return `${nomeC(S, g.m)} ${g.gm} x ${g.gv} ${nomeC(S, g.v)}${g.pm != null ? ` (${g.pm} x ${g.pv} nos pênaltis)` : ""}`;
}

function autores(S, g, lado) {
  const gs = (g.gols || []).filter(x => x.t === lado);
  if (!gs.length) return "";
  const cont = {};
  for (const x of gs) cont[x.n] = (cont[x.n] || 0) + 1;
  const partes = Object.entries(cont).map(([n, k]) => k > 1 ? `${n} (${k})` : n);
  return partes.length > 1 ? partes.slice(0, -1).join(", ") + " e " + partes[partes.length - 1] : partes[0];
}

// ---------- contexto da competicao de um jogo ----------
// confronto de mata-mata ao qual o jogo pertence (decide o confronto se todos os jogos ja foram disputados)
MB.confrontoDoJogo = (S, g) => {
  const comp = S.comps[g.comp];
  if (!comp || !comp.fases) return null;
  for (let i = 0; i < comp.fases.length; i++) {
    const f = comp.fases[i], cf = f.confrontos.find(c => c.jogos.includes(g.id));
    if (cf) {
      if (cf.vencedor == null) MB.decidirConfronto(S, cf);
      return { cf, fase: f, final: /^final/i.test(f.nome), decidido: cf.vencedor != null, idaVolta: cf.jogos.length > 1, ultimo: cf.jogos[cf.jogos.length - 1] === g.id };
    }
  }
  return null;
};
// posicao do clube numa competicao de pontos (liga ou 1a fase do estadual; no Paulistao, o grupo)
MB.posNaComp = (S, c, compId) => {
  const comp = S.comps[compId];
  if (!comp) return null;
  if (!["A", "B", "C"].includes(compId) && !(MB.ehEstadual && MB.ehEstadual(compId))) return null;
  let t = MB.tabela(S, compId);
  let grupo = null;
  if (comp.grupos) { const gr = comp.grupos.find(x => x.clubes.includes(c)); if (gr) { grupo = gr.nome; t = t.filter(x => gr.clubes.includes(x.c)); } }
  const i = t.findIndex(x => x.c === c);
  if (i < 0) return null;
  const nome = MB.COMP_CURTO[compId] || MB.COMP_NOMES[compId];
  return { pos: i + 1, pts: t[i].pts, grupo, comp: compId, nome, txt: `${i + 1}º ${grupo ? "no grupo " + grupo + " " + MB.daComp(compId) + " " + nome : MB.naComp(compId)}, com ${MB.pl(t[i].pts, "ponto")}` };
};
// frase da posicao; lider com 0 pontos (no Paulistao o grupo nao se enfrenta e todos podem perder) ganha explicacao
MB.posFrase = (N, pc) => pc.pos === 1 && pc.pts === 0
  ? `Mesmo sem pontuar, o ${N} lidera ${pc.grupo ? "o grupo " + pc.grupo + " " + MB.daComp(pc.comp) + " " + pc.nome : MB.daComp(pc.comp) + " " + pc.nome}: os rivais ${pc.grupo ? "do grupo" : "diretos"} também tropeçaram, e o saldo desempata.`
  : `O ${N} está em ${pc.txt}.`;
// texto do resultado de mata-mata para o clube "eu"
MB.textoConfronto = (S, info, eu) => {
  const { cf, fase } = info, adv = cf.a === eu ? cf.b : cf.a, comp = MB.COMP_NOMES[S.jogos[cf.jogos[0]].comp];
  const agr = cf.agregado ? (cf.a === eu ? cf.agregado : cf.agregado.slice().reverse()) : null;
  const ult = S.jogos[cf.jogos[cf.jogos.length - 1]];
  const pen = ult.pm != null ? (ult.m === eu ? [ult.pm, ult.pv] : [ult.pv, ult.pm]) : null;
  const detalhe = `${info.idaVolta && agr ? `agregado ${agr[0]} a ${agr[1]}` : ""}${pen ? `${info.idaVolta && agr ? ", " : ""}${pen[0]} a ${pen[1]} nos pênaltis` : ""}`;
  const passou = cf.vencedor === eu;
  return { passou, adv, detalhe, comp, faseNome: fase.nome.replace(/ \((ida|volta)\)/, "") };
};

MB.imprensaMeuJogo = (S, g, P, res) => {
  const eu = S.clubeId, lado = g.m === eu ? 0 : 1;
  const adv = lado === 0 ? g.v : g.m;
  const gp = lado === 0 ? g.gm : g.gv, gc = lado === 0 ? g.gv : g.gm;
  const N = nomeC(S, eu), A = nomeC(S, adv);
  const dif = gp - gc;
  const quem = autores(S, g, lado);
  let titulo, linha;
  const mm = MB.confrontoDoJogo(S, g);
  const tc = mm && mm.decidido && mm.ultimo ? MB.textoConfronto(S, mm, eu) : null;
  if (tc) {
    const daComp = `${MB.daComp(g.comp)} ${MB.COMP_NOMES[g.comp]}`;
    if (mm.final) titulo = tc.passou ? `${N} é campeão ${daComp}!` : `${N} perde a final para o ${A} e fica com o vice ${daComp}`;
    else titulo = tc.passou ? `${N} ${g.pm != null ? "vence nos pênaltis" : dif > 0 ? "vence" : dif === 0 ? "segura o empate" : "perde, mas"} e avança ${MB.daComp(g.comp) === "da" ? "na" : "no"} ${MB.COMP_NOMES[g.comp]}`
      : `${N} ${g.pm != null ? "perde nos pênaltis" : dif < 0 ? "perde para o " + A : dif === 0 ? "empata com o " + A : "vence, mas não basta,"} e está eliminado ${daComp}`;
  } else if (g.pm != null) {
    titulo = res === "v" ? `${N} vence o ${A} nos pênaltis e avança` : `${N} perde para o ${A} nos pênaltis e se despede`;
  } else if (dif >= 3) titulo = `${N} ${MB.pick(VERBOS_GOLEADA)} o ${A}${quem ? " com gols de " + quem : ""}`;
  else if (dif > 0) titulo = quem ? `Com gol${(g.gols || []).filter(x => x.t === lado).length > 1 ? "s" : ""} de ${quem}, ${N} ${MB.pick(VERBOS_V)} ${A}` : `${N} ${MB.pick(VERBOS_V)} ${A}`;
  else if (dif === 0) titulo = gp === 0 ? `${N} e ${A} ficam no 0 a 0` : `${N} e ${A} empatam em ${gp} a ${gc}`;
  else if (dif <= -3) titulo = `${N} é goleado pelo ${A} e torcida protesta`;
  else titulo = `${N} perde para o ${A}${lado === 0 ? " em casa" : " fora de casa"}`;
  const est = g.st;
  linha = `${resumoPlacar(S, g)} · ${g.fase}, ${MB.COMP_NOMES[g.comp]}. Posse de bola ${est.posse[lado]}%, ${est.chutes[lado]} finalizações (${est.alvo[lado]} no alvo).`;
  if (g.publico) linha += ` Público: ${g.publico.toLocaleString("pt-BR")}${g.promo ? " (casa cheia, com ingressos promocionais)" : ""}.`;
  const mj = g.melhor && g.melhor[lado] != null ? S.jogadores[g.melhor[lado]] : null;
  if (mj) linha += ` Destaque: ${mj.n}.`;
  if (tc) {
    linha += ` ${tc.passou ? `O ${N} se classifica${mm.final ? " e levanta a taça" : ""}` : `O ${N} está fora ${MB.daComp(g.comp)} ${MB.COMP_NOMES[g.comp]}, eliminado ${mm.final ? "na final" : MB.naFase(tc.faseNome)}`}${tc.detalhe ? ` (${tc.detalhe})` : ""}.`;
  } else if (mm && mm.idaVolta && !mm.ultimo) {
    const volta = S.jogos[mm.cf.jogos[1]];
    linha += ` A decisão da vaga fica para a volta, ${MB.fmtData(volta.data)}, ${volta.m === eu ? "em casa" : "fora de casa"}.`;
  } else {
    const pc = MB.posNaComp(S, eu, g.comp);
    if (pc) linha += ` ${MB.posFrase(N, pc)}`;
  }
  MB.noticia(S, "meu-jogo", titulo, linha, { jogo: g.id, clube: eu, elimina: tc && !tc.passou ? g.comp : null });
  if (S.confianca < 25 && res === "d") MB.noticia(S, "pressao", `Pressão aumenta sobre ${S.tecnico.nome} no ${N}`, `Após mais um tropeço, parte da torcida pede mudanças. A diretoria se reúne nesta semana.`);
  else if (S.confianca < 15) MB.mensagem(S, "Diretoria", "Situação delicada", "Os resultados precisam melhorar imediatamente. Seu cargo está em risco.");
};

MB.imprensaDia = (S, jogados) => {
  if (!jogados.length) return;
  // goleadas e zebras
  for (const g of jogados) {
    const d = Math.abs(g.gm - g.gv);
    if (!["A", "LIB", "CDB"].includes(g.comp)) continue;
    const venc = g.gm > g.gv ? g.m : g.v, perd = g.gm > g.gv ? g.v : g.m;
    if (d >= 4) MB.noticia(S, "rodada", `${nomeC(S, venc)} ${MB.pick(VERBOS_GOLEADA)} o ${nomeC(S, perd)}`, `${resumoPlacar(S, g)}, ${g.fase} ${MB.daComp(g.comp)} ${MB.COMP_NOMES[g.comp]}.`);
    else if (d >= 1 && S.clubes[perd].rep - S.clubes[venc].rep > 1800) MB.noticia(S, "rodada", `Zebra! ${nomeC(S, venc)} surpreende o ${nomeC(S, perd)}`, `${resumoPlacar(S, g)}, ${g.fase}.`);
  }
  // fim de rodada do Brasileirao: lider e artilheiro
  const ligaA = jogados.filter(g => g.comp === "A");
  if (ligaA.length) {
    const r = ligaA[0].rodada;
    const rod = S.comps.A.rodadas[r - 1].map(id => S.jogos[id]);
    if (rod.every(g => g.jogado)) {
      const t = MB.tabela(S, "A");
      const art = MB.artilheiros(S, "A")[0];
      let txt = `${nomeC(S, t[0].c)} lidera com ${MB.pl(t[0].pts, "ponto")}, ${t[0].pts - t[1].pts} à frente do ${nomeC(S, t[1].c)}.`;
      if (art) txt += ` Artilheiro: ${art.nome} (${nomeC(S, art.c)}), com ${MB.pl(art.n, "gol")}.`;
      const z4 = t.slice(16).map(x => nomeC(S, x.c)).join(", ");
      txt += ` No Z-4: ${z4}.`;
      MB.noticia(S, "tabela", `Brasileirão: veja como ficou a tabela após a ${r}ª rodada`, txt);
      if (r >= 30) {
        const lider = t[0], seg = t[1];
        const restam = 38 - r;
        if (lider.pts - seg.pts > restam * 3) MB.noticia(S, "titulo", `${nomeC(S, lider.c)} é campeão brasileiro de ${S.ano}!`, `Com ${restam} rodada${restam === 1 ? "" : "s"} de antecedência, o ${nomeC(S, lider.c)} garante o título.`);
      }
    }
  }
};

MB.imprensaCopas = (S, novas) => {
  // rodada8 item 11: sorteio de copa nacional/continental, do estadual do usuario ou de competicao que ele joga sai sozinho;
  // os outros (estaduais de outros estados, regionais) saem agrupados numa noticia so por dia
  const destaque = id => { const comp = S.comps[id] || {};
    return ["CDB", "LIB", "SULA", "A", "B", "C"].includes(id) || (comp.clubes || []).includes(S.clubeId) || (MB.estadualDoClube && MB.estadualDoClube(S, S.clubeId) === id); };
  const grupoFases = [], grupoCamp = [];
  for (const [id, fase] of novas || []) {
    const comp = S.comps[id];
    if (fase === "campeao") {
      if (!destaque(id) && !["SP", "RJ", "MG", "RS"].includes(id)) { grupoCamp.push(`${nomeC(S, comp.campeao)} (${MB.COMP_NOMES[id]})`); continue; }
      MB.noticia(S, "titulo", `${nomeC(S, comp.campeao)} é campeão ${MB.daComp(id)} ${MB.COMP_NOMES[id]} ${S.ano}!`, `O ${nomeC(S, comp.campeao)} supera o ${nomeC(S, comp.vice)} na decisão e levanta a taça.`);
      continue;
    }
    if (fase === "grupos") {   // pre-Libertadores acabou: sorteio dos grupos da Libertadores e da Sul-Americana
      for (const k of ["LIB", "SULA"]) {
        const cp = S.comps[k]; if (!cp || !cp.grupos.length) continue;
        const g = cp.grupos.find(x => x.clubes.includes(S.clubeId));
        MB.noticia(S, "sorteio", `${MB.COMP_NOMES[k]}: sorteados os grupos`, (g ? `O ${nomeC(S, S.clubeId)} cai no Grupo ${g.nome}, com ${g.clubes.filter(c => c !== S.clubeId).map(c => nomeC(S, c)).join(", ")}. ` : "") +
          `Os brasileiros: ${cp.grupos.map(x => x.clubes.filter(c => S.clubes[c] && S.clubes[c].pais === "Brasil").map(c => `${nomeC(S, c)} (${x.nome})`)).flat().join(", ")}.`);
      }
      continue;
    }
    const naPre = /^Pré-Libertadores/.test(fase) && comp.pre;
    const fasesDe = naPre ? comp.pre.fases : comp.fases;
    const f = fasesDe[fasesDe.length - 1];
    const meu = f.confrontos.find(cf => cf.a === S.clubeId || cf.b === S.clubeId);
    if (!destaque(id)) { grupoFases.push(`${MB.COMP_NOMES[id]} (${fase.toLowerCase()}): ${f.confrontos.map(cf => `${nomeC(S, cf.a)} x ${nomeC(S, cf.b)}`).join(", ")}`); continue; }
    const sorteio = f.confrontos.map(cf => `${nomeC(S, cf.a)} x ${nomeC(S, cf.b)}`).slice(0, 8).join("; ");
    MB.noticia(S, "sorteio", `${MB.COMP_NOMES[id]}: definidos os confrontos ${MB.daFase(fase)}`,
      (meu ? `O ${nomeC(S, S.clubeId)} enfrenta o ${nomeC(S, meu.a === S.clubeId ? meu.b : meu.a)}. ` : "") + `Jogos: ${sorteio}${f.confrontos.length > 8 ? "…" : "."}`);
    // eliminacao do usuario na fase anterior
    const ant = fasesDe[fasesDe.length - 2];
    if (ant) {
      const cf = ant.confrontos.find(c => c.a === S.clubeId || c.b === S.clubeId);
      if (cf && cf.vencedor !== S.clubeId) MB.noticia(S, "eliminacao", `${nomeC(S, S.clubeId)} está eliminado ${MB.daComp(id)} ${MB.COMP_NOMES[id]}`, `Agregado: ${cf.agregado ? cf.agregado.join(" x ") : ""}.`);
    }
  }
  if (grupoFases.length) MB.noticia(S, "sorteio", grupoFases.length === 1 ? `Definidos os confrontos: ${grupoFases[0].split(" (")[0]}` : `Estaduais e regionais: ${grupoFases.length} chaves definidas`, grupoFases.join(". ") + ".");
  if (grupoCamp.length) MB.noticia(S, "titulo", grupoCamp.length === 1 ? `${grupoCamp[0].replace(/ \((.*)\)$/, " é campeão: $1")}` : "Campeões pelo Brasil", `Conquistaram o título: ${grupoCamp.join(", ")}.`);
};

// ---------- "camisa pesada": tradicao dos clubes grandes no pre-jogo ----------
MB.CAMISA = {
  9442: { peso: 10, fama: "tricampeão mundial e tricampeão da Libertadores", apel: "Tricolor do Morumbi" },
  8542: { peso: 10, fama: "maior campeão brasileiro e multicampeão da Libertadores", apel: "Verdão" },
  4058: { peso: 10, fama: "tetracampeão da Libertadores, campeão do mundo e a maior torcida do Brasil", apel: "Mengão" },
  2727: { peso: 9, fama: "bicampeão mundial, com a Fiel empurrando", apel: "Timão" },
  5473: { peso: 9, fama: "bicampeão mundial, tricampeão da Libertadores, a camisa de Pelé", apel: "Peixe" },
  4586: { peso: 9, fama: "campeão do mundo e tricampeão da Libertadores", apel: "Imortal Tricolor" },
  5396: { peso: 8, fama: "campeão do mundo e bicampeão da Libertadores", apel: "Colorado" },
  2833: { peso: 8, fama: "bicampeão da Libertadores e o maior vencedor da Copa do Brasil", apel: "Raposa" },
  1016: { peso: 8, fama: "campeão da Libertadores e do Brasileirão, com a massa atrás", apel: "Galo" },
  1663: { peso: 8, fama: "campeão da Libertadores e gigante da Colina", apel: "Gigante da Colina" },
  1783: { peso: 7, fama: "campeão da Libertadores, a camisa de Garrincha", apel: "Glorioso" },
  4092: { peso: 7, fama: "campeão da Libertadores", apel: "Tricolor das Laranjeiras" },
  1693: { peso: 10, fama: "hexacampeão da Libertadores, o terror dos brasileiros na Bombonera", apel: "Boca" },
  9589: { peso: 9, fama: "tetracampeão da Libertadores", apel: "River" },
  8670: { peso: 8, fama: "pentacampeão da Libertadores, a mística do Centenário", apel: "Peñarol" },
  7716: { peso: 7, fama: "tricampeão da Libertadores", apel: "Nacional" },
  1227: { peso: 6, fama: "bicampeão brasileiro, o Esquadrão de Aço", apel: "Esquadrão" },
  1021: { peso: 6, fama: "campeão brasileiro e bicampeão da Sul-Americana", apel: "Furacão" },
  8505: { peso: 5, fama: "campeão brasileiro e da Copa do Brasil", apel: "Leão da Ilha" },
  2733: { peso: 5, fama: "campeão brasileiro de 1985", apel: "Coxa" },
  4647: { peso: 5, fama: "campeão brasileiro de 1978", apel: "Bugre" },
  4132: { peso: 5, fama: "finalista da Sul-Americana, com o Castelão lotado", apel: "Leão do Pici" },
  2318: { peso: 4, fama: "dono de uma torcida que lota o Castelão", apel: "Vozão" },
  2552: { peso: 4, fama: "tradicional clube baiano, com o Barradão sempre cheio", apel: "Leão da Barra" },
  4465: { peso: 4, fama: "a força do futebol goiano", apel: "Esmeraldino" },
  8642: { peso: 4, fama: "o time do Norte que já venceu o Boca na Bombonera", apel: "Papão da Curuzu" },
  9475: { peso: 4, fama: "dono de uma das maiores torcidas do Norte", apel: "Leão Azul" },
  5731: { peso: 4, fama: "dono de uma das torcidas mais apaixonadas do país", apel: "Cobra Coral" },
  5689: { peso: 4, fama: "campeão da Copa do Brasil", apel: "Papo" },
  2802: { peso: 4, fama: "campeão da Copa do Brasil", apel: "Tigre" },
  2412: { peso: 4, fama: "campeão da Sul-Americana, símbolo de superação", apel: "Chape" },
  1818: { peso: 4, fama: "o projeto ambicioso do interior paulista", apel: "Massa Bruta" },
  9002: { peso: 4, fama: "a tradicional Lusa do Canindé", apel: "Lusa" },
  8948: { peso: 3, fama: "a tradicional Macaca de Campinas", apel: "Macaca" },
  7792: { peso: 3, fama: "o tradicional Timbu dos Aflitos", apel: "Timbu" },
  660: { peso: 3, fama: "o Coelho mineiro", apel: "Coelho" },
  8214: { peso: 7, fama: "tricampeão da Libertadores", apel: "Decano" },
  9259: { peso: 7, fama: "campeão da Libertadores e do mundo", apel: "Racing" },
  1018: { peso: 7, fama: "bicampeão da Libertadores", apel: "Verdolaga" },
  8913: { peso: 6, fama: "campeão da Libertadores e do mundo", apel: "Fortín" },
  10056: { peso: 6, fama: "campeão da Libertadores", apel: "Ciclón" },
  2660: { peso: 6, fama: "campeão da Libertadores", apel: "Cacique" },
  6268: { peso: 6, fama: "campeão da Libertadores, com a altitude de Quito a favor", apel: "LDU" },
  1723: { peso: 5, fama: "acostumado a castigar brasileiros nos 3.600 metros de La Paz", apel: "Bolívar" },
  2367: { peso: 5, fama: "gigante paraguaio", apel: "Ciclón" },
  1341: { peso: 5, fama: "o maior clube do Equador", apel: "Barcelona" },
  3683: { peso: 7, fama: "tetracampeão da Libertadores", apel: "Pincha" },
};
const PERFIS = ["@zueiroFC", "@tiozao_da_arquibancada", "@resenhaFut", "@pitaqueiro10", "@corneta_oficial", "@vidadetorcedor"];
// "de" + "o ex-jogador" = "do ex-jogador" (e "da", "no", "na", "pelo", "pela")
MB.contrai = (prep, t) => {
  const m = /^(o|a|os|as) (.*)$/.exec(t || "");
  if (!m) return `${prep} ${t}`;
  const tab = { de: { o: "do", a: "da", os: "dos", as: "das" }, em: { o: "no", a: "na", os: "nos", as: "nas" }, por: { o: "pelo", a: "pela", os: "pelos", as: "pelas" } };
  return tab[prep] ? `${tab[prep][m[1]]} ${m[2]}` : `${prep} ${t}`;
};
const COMENTARISTAS = ["o comentarista Paulo Vinícius", "o ex-jogador Marcão", "a colunista Renata Siqueira", "o jornalista Carlos Peçanha", "o ex-zagueiro Juninho Paraíba"];

// tradicao de qualquer clube: lista acima ou, se nao estiver nela, pela reputacao
MB.tradicao = c => MB.CAMISA[c.id] || { peso: Math.max(1, Math.min(4, Math.round(c.rep / 1500))), fama: null, apel: c.curto, generico: true };

// noticias de pre-jogo para o jogo do usuario (eu = clube do usuario) ou para outros jogos grandes do dia (eu = mandante)
MB.imprensaPreJogo = (S, g, outro) => {
  const manch = (S, ms) => MB.manchete ? MB.manchete(S, ms) : ms[0][1];
  if (g.preJogoNoticia) return false;
  g.preJogoNoticia = true;
  const eu = outro ? g.m : S.clubeId, adv = g.m === eu ? g.v : g.m;
  const E = S.clubes[eu], A = S.clubes[adv], te = MB.tradicao(E), ta = MB.tradicao(A);
  const copa = ["CDB", "LIB", "SULA"].includes(g.comp);
  const dif = ta.peso - te.peso;
  const nE = E.curto, nA = A.curto, comp = MB.COMP_NOMES[g.comp], pelo = (/^(Copa|Liberta|Sul|Conmebol)/.test(comp) ? "pela " : "pelo ") + comp;
  const N = (t, x) => MB.noticia(S, "prejogo", t, x, { clube: eu, adv, jogo: g.id });
  const fama = (c, t) => t.fama ? `${c.curto}, ${t.fama}` : `${c.curto}`;
  // jogo de outros clubes: so vira noticia se for duelo de tradicao ou gigante x pequeno em copa
  if (outro) {
    const cl = MB.classico ? MB.classico(E.id, A.id) : null;
    if (cl) { N(manch(S, [["cl1", `${cl === "clássico" ? "Clássico" : cl}: ${nE} x ${nA} mexe com a cidade`], ["cl2", `${nE} e ${nA} fazem ${cl === "clássico" ? "o clássico" : "o " + cl} ${pelo}`], ["cl3", `Semana de ${cl === "clássico" ? "clássico" : cl}: ${nE} recebe o ${nA}`]]),
      `Rivalidade antiga em campo: o ${fama(E, te)}, recebe o ${fama(A, ta)}. "${MB.pick(["Clássico não tem favorito", "Aqui a tabela não conta", "Clássico se ganha, não se joga"])}", resume ${MB.pick(COMENTARISTAS)}.`); return true; }
    if (te.peso >= 7 && ta.peso >= 7) { N(manch(S, [["jg1", `${nE} x ${nA}: jogo grande ${pelo}`], ["jg2", `${nE} x ${nA}: duelo de campeões`], ["jg3", `${nE} e ${nA} fazem o jogo da rodada`]]), `O ${fama(E, te)}, recebe o ${fama(A, ta)}. "${MB.pick(["Jogo grande não tem favorito", "Aqui pesa a história", "Quem errar menos leva"])}", resume ${MB.pick(COMENTARISTAS)}.`); return true; }
    if (copa && Math.abs(dif) >= 4) {
      const [G, tg, P] = dif > 0 ? [A, ta, E] : [E, te, A];
      N(`${P.curto} sonha com a zebra contra o ${G.curto}`, `A cidade para por causa do jogo contra o ${fama(G, tg)}. Nas redes, ${MB.pick(PERFIS)} debochou: "${MB.pick([`${P.curto}? Nem sabia que existia`, `vai ser treino de luxo para o ${tg.apel}`, "já pode marcar a classificação"])}". No ${P.curto}, a resposta veio rápida: "${MB.pick(["Camisa não entra em campo sozinha", "Futebol não se ganha na véspera", "Vamos ver no apito final"])}".`);
      return true;
    }
    return false;
  }
  if (Math.abs(dif) < 2 && !(te.peso >= 7 && ta.peso >= 7) && !(MB.classico && MB.classico(E.id, A.id))) return false;
  if (!copa && MB.rnd() > 0.7) return false;
  const clU = MB.classico ? MB.classico(E.id, A.id) : null;
  if (clU) {
    N(manch(S, [["mc1", `${clU === "clássico" ? "Clássico" : clU}: ${nE} x ${nA} ${pelo}`], ["mc2", `Semana de ${clU === "clássico" ? "clássico" : clU}: ${nE} encara o ${nA}`], ["mc3", `${nE} e ${nA}: rivalidade em jogo ${pelo}`]]),
      `De um lado, o ${fama(E, te)}. Do outro, o rival ${fama(A, ta)}. Em clássico, ninguém aceita perder: "${MB.pick(["tabela não entra em campo", "clássico se ganha", "quem errar menos leva"])}", resume ${MB.pick(COMENTARISTAS)}.`);
    return true;
  }
  if (te.peso >= 7 && ta.peso >= 7) {
    N(manch(S, [["dg1", `${nE} x ${nA}: duelo de camisas pesadas`], ["dg2", `${nE} x ${nA}: jogo grande ${pelo}`], ["dg3", `${nE} e ${nA} medem forças ${pelo}`]]), `De um lado, o ${fama(E, te)}. Do outro, o ${fama(A, ta)}. ${pelo.replace(/^p/, "P")}, ninguém aceita perder: "jogo desse tamanho se decide no detalhe", resume ${MB.pick(COMENTARISTAS)}.`);
    return true;
  }
  if (dif > 0) {
    // adversario com mais tradicao
    N(MB.pick([`Torcida do ${nE} vê com tensão o duelo com o ${nA}`, `"A camisa do ${nA} pesa", admite torcida do ${nE}`, `${nE} encara o peso da camisa do ${nA}`]),
      `O ${fama(A, ta)}, é o próximo adversário ${pelo}. Nas redes, torcedores do ${nE} não escondem o receio. "${MB.pick(["Contra esse time o juiz já entra devendo", `Camisa entra em campo sim, quem diz que não nunca enfrentou o ${ta.apel}`, "Pra mim o empate já está de bom tamanho", "Vou assistir de olho fechado"])}", escreveu um torcedor.`);
    if (MB.rnd() < 0.8) N(MB.pick([`"${nA} é pedreira para o ${nE}", diz comentarista`, `Comentarista vê ${nA} favorito: "é outro patamar"`]),
      `Para ${MB.pick(COMENTARISTAS)}, o ${nE} vai precisar de uma atuação perfeita: "O ${ta.apel} sabe jogar esse tipo de partida. É tradição, é elenco, é história. Se der bobeira, o ${nE} leva uma sacolada."`);
    if (dif >= 4 || MB.rnd() < 0.5) N(`Torcedor do ${nA} provoca: "${MB.pick([`Quem é ${nE}? Vou ter que pesquisar no Google`, `${nE}? Dá pra ganhar com o time sub-20`, `Contra o ${nE} é treino de luxo`, "Já pode marcar os três pontos na tabela"])}"`,
      `A publicação de ${MB.pick(PERFIS)} viralizou e irritou a torcida do ${nE}, que promete resposta dentro de campo. No elenco, o discurso é de respeito, mas a provocação foi colada no vestiário.`);
  } else {
    // eu tenho mais tradicao
    N(MB.pick([`${nA} sonha com a zebra contra o ${nE}`, `Torcida do ${nA} vive a semana do jogo do ano`]),
      `Enfrentar o ${fama(E, te)}, mexe com a cidade. ${dif <= -4 ? `Os ingressos do ${nA} esgotaram em horas, e o técnico avisa: "Em casa, contra quem for, a gente briga".` : `No ${nA}, a ordem é perder o medo da camisa.`}`);
    if (MB.rnd() < 0.7) N(`Comentarista menospreza o ${nA}: "${MB.pick([`o ${nE} ganha andando`, `é jogo para o ${te.apel} poupar titulares`, "não tem como dar zebra", `o placar só depende de quantos o ${nE} quiser fazer`])}"`,
      `A declaração ${MB.contrai("de", MB.pick(COMENTARISTAS))} repercutiu mal no ${nA}. "${MB.pick(["Futebol não se ganha na véspera", "Camisa não entra em campo sozinha", "Gostei. Vou colar no vestiário"])}", respondeu um dirigente. Do lado do ${nE}, a cobrança é para não cair na armadilha.`);
  }
  return true;
};
