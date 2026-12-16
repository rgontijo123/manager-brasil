// Mundo do jogo: clubes, jogadores, forca, escalacao
var MB = globalThis.MB = globalThis.MB || {};

// indices do vetor de atributos (ver exportar_dados.py)
MB.AT = { final: 0, passe: 1, drible: 2, cabec: 3, desarme: 4, marc: 5, posic: 6, veloc: 7, folego: 8, forca: 9,
  tecnica: 10, visao: 11, decis: 12, antec: 13, reflexos: 14, maos: 15, umx1: 16, longe: 17, cruz: 18, falta: 19,
  penalti: 20, agres: 21, consist: 22, decisivo: 23, lider: 24, semBola: 25 };
MB.AT_NOMES = ["Finalização", "Passe", "Drible", "Cabeceio", "Desarme", "Marcação", "Posicionamento", "Velocidade",
  "Fôlego", "Força", "Técnica", "Visão", "Decisão", "Antecipação", "Reflexos", "Mãos", "1 contra 1", "Chute de longe",
  "Cruzamento", "Falta", "Pênalti", "Agressividade", "Regularidade", "Jogos grandes", "Liderança", "Sem a bola"];

MB.POS_NOMES = { GOL: "Goleiro", ZAG: "Zagueiro", LD: "Lateral-direito", LE: "Lateral-esquerdo", VOL: "Volante",
  MC: "Meio-campista", MEI: "Meia", PD: "Ponta-direita", PE: "Ponta-esquerda", ATA: "Atacante" };
MB.POS_ORDEM = ["GOL", "LD", "ZAG", "LE", "VOL", "MC", "MEI", "PD", "PE", "ATA"];

MB.FORMACOES = {
  "4-3-3": ["GOL", "LD", "ZAG", "ZAG", "LE", "VOL", "MC", "MC", "PD", "ATA", "PE"],
  "4-4-2": ["GOL", "LD", "ZAG", "ZAG", "LE", "VOL", "MC", "PD", "PE", "ATA", "ATA"],
  "4-2-3-1": ["GOL", "LD", "ZAG", "ZAG", "LE", "VOL", "VOL", "PD", "MEI", "PE", "ATA"],
  "4-1-2-1-2": ["GOL", "LD", "ZAG", "ZAG", "LE", "VOL", "MC", "MC", "MEI", "ATA", "ATA"],
  "3-5-2": ["GOL", "ZAG", "ZAG", "ZAG", "LD", "VOL", "MC", "MEI", "LE", "ATA", "ATA"],
  "5-3-2": ["GOL", "LD", "ZAG", "ZAG", "ZAG", "LE", "VOL", "MC", "MC", "ATA", "ATA"],
};
// coordenadas (x 0-100 da esquerda p/ direita, y 0-100 do proprio gol p/ o ataque) para o campinho
MB.COORD = {
  "4-3-3": [[50, 6], [85, 28], [62, 22], [38, 22], [15, 28], [50, 42], [68, 55], [32, 55], [82, 78], [50, 86], [18, 78]],
  "4-4-2": [[50, 6], [85, 28], [62, 22], [38, 22], [15, 28], [38, 50], [62, 50], [86, 58], [14, 58], [62, 84], [38, 84]],
  "4-2-3-1": [[50, 6], [85, 28], [62, 22], [38, 22], [15, 28], [62, 44], [38, 44], [82, 68], [50, 66], [18, 68], [50, 87]],
  "4-1-2-1-2": [[50, 6], [85, 28], [62, 22], [38, 22], [15, 28], [50, 40], [70, 54], [30, 54], [50, 68], [62, 86], [38, 86]],
  "3-5-2": [[50, 6], [70, 22], [50, 20], [30, 22], [88, 52], [50, 42], [66, 56], [34, 60], [12, 52], [62, 85], [38, 85]],
  "5-3-2": [[50, 6], [88, 34], [68, 22], [50, 20], [32, 22], [12, 34], [50, 46], [70, 56], [30, 56], [62, 84], [38, 84]],
};
MB.ESTILOS = { def: "Defensivo", eq: "Equilibrado", of: "Ofensivo" };
// formacao do clube: a padrao ou a personalizada (jogadores arrastados no campinho)
MB.formPos = t => (t && t.custom && t.custom.pos && t.custom.pos.length === 11) ? t.custom.pos : MB.FORMACOES[(t && t.form) || "4-3-3"] || MB.FORMACOES["4-3-3"];
MB.formCoord = t => (t && t.custom && t.custom.coord && t.custom.coord.length === 11) ? t.custom.coord : MB.COORD[(t && t.form) || "4-3-3"] || MB.COORD["4-3-3"];
// funcao pela posicao no campo (x 0-100 esquerda->direita, sendo a direita o lado do LD; y 0-100 do proprio gol ao ataque)
MB.posPorCoord = (x, y) => {
  const lado = (dir, esq, meio) => x > 74 ? dir : x < 26 ? esq : meio;
  if (y < 34) return lado("LD", "LE", "ZAG");
  if (y < 50) return x > 80 ? "LD" : x < 20 ? "LE" : "VOL";
  if (y < 66) return lado("PD", "PE", "MC");
  if (y < 78) return x > 70 ? "PD" : x < 30 ? "PE" : "MEI";
  return x > 78 ? "PD" : x < 22 ? "PE" : "ATA";
};
// numeros de camisa: os titulares de cada posicao ficam com os numeros classicos
const NUM_POS = { GOL: [1, 12, 23], LD: [2, 13, 22], ZAG: [3, 4, 14, 15, 24], LE: [6, 16, 26], VOL: [5, 15, 25], MC: [8, 18, 17], MEI: [10, 20, 30], PD: [7, 17, 27], PE: [11, 21, 31], ATA: [9, 19, 29] };
MB.numeros = (S, clubeId) => {
  const el = MB.elenco(S, clubeId).sort((a, b) => MB.ovr(b) - MB.ovr(a));
  const usados = new Set();
  const falta = [];
  for (const j of el) { if (j.num && !usados.has(j.num)) usados.add(j.num); else falta.push(j); }
  for (const j of falta) {
    let n = (NUM_POS[j.p] || []).find(v => !usados.has(v));
    if (!n) { n = 12; while (usados.has(n)) n++; }
    j.num = n; usados.add(n);
  }
};

const COMPAT = {
  GOL: {}, ZAG: { VOL: .86, LD: .8, LE: .8 }, LD: { LE: .86, ZAG: .82, PD: .82, VOL: .78 }, LE: { LD: .86, ZAG: .82, PE: .82, VOL: .78 },
  VOL: { MC: .92, ZAG: .84, MEI: .78 }, MC: { VOL: .92, MEI: .9, PD: .78, PE: .78 }, MEI: { MC: .9, PD: .88, PE: .88, ATA: .84 },
  PD: { PE: .88, MEI: .86, ATA: .86, LD: .76 }, PE: { PD: .88, MEI: .86, ATA: .86, LE: .76 }, ATA: { PD: .86, PE: .86, MEI: .84 },
};
MB.encaixe = (j, pos) => {
  if (j.p === pos) return 1;
  if (pos === "GOL" || j.p === "GOL") return 0.25;
  if (j.alt && j.alt.includes(pos)) return 0.95;
  return (COMPAT[j.p] && COMPAT[j.p][pos]) || 0.68;
};

MB.ovr = j => MB.clamp(Math.round(30 + j.ca * 0.35), 30, 99);
MB.pot = j => MB.clamp(Math.round(30 + j.pa * 0.35), 30, 99);
// atributo "visivel" 1-20 (o banco guarda valores relativos a habilidade)
MB.attr = (j, k) => { const i = MB.AT[k]; return MB.clamp(Math.round(j.a[i] * (0.55 + j.ca / 400) + (j.d ? j.d[i] : 0)), 1, 20); };
MB.attrs = j => Object.keys(MB.AT).map(k => MB.attr(j, k));

// escala da economia (rodada 6, item 10): valores e salarios na faixa do futebol brasileiro de 2026.
// A curva cresce com o nivel: craque (85) ~13x a antiga, titular de Serie A (75) ~7x, Serie B/C (60-65) ~3-4x.
MB.ECO_V = o => MB.clamp(4 * Math.pow(1.05, o - 65), 1.5, 10);
MB.ECO_S = o => MB.clamp(2.5 * Math.pow(1.05, o - 65), 1.3, 8);
MB.valorMercado = j => {
  const o = MB.ovr(j), p = MB.pot(j);
  const base = j.i <= 23 ? Math.max(o, (o + p) / 2) : o;
  let v = 9e4 * Math.pow(1.165, base - 50);
  const fi = j.i <= 21 ? 1.5 : j.i <= 24 ? 1.3 : j.i <= 28 ? 1 : j.i <= 30 ? .8 : j.i <= 32 ? .55 : j.i <= 34 ? .35 : .18;
  v *= fi * MB.ECO_V(o);
  if (v > 1e6) v = Math.round(v / 1e5) * 1e5; else v = Math.round(v / 1e4) * 1e4;
  return Math.max(2e4, v);
};
MB.salario = j => Math.round((6000 + Math.pow(1.115, MB.ovr(j) - 50) * 11000) * MB.ECO_S(MB.ovr(j)) / 1000) * 1000;

// forca do jogador em campo numa posicao (condicao fisica e moral contam)
MB.forcaEm = (j, pos) => {
  const cond = Number.isFinite(j.cond) ? j.cond : 100, mor = Number.isFinite(j.moral) ? j.moral : 70;   // NaN nunca entra na forca
  return MB.ovr(j) * MB.encaixe(j, pos) * (0.72 + 0.28 * cond / 100) * (0.94 + mor / 1000);
};

MB.disponivel = j => !(j.lesao > 0) && !(j.susp > 0);

// escalacao automatica: [ids na ordem da formacao]
MB.autoEscalar = (S, clubeId, opts = {}) => {
  const c = S.clubes[clubeId];
  const form = MB.formPos(c.tatica);
  const elenco = MB.elenco(S, clubeId).filter(MB.disponivel);
  const usados = new Set();
  const xi = new Array(form.length).fill(null);
  // base: escalacao do tecnico; quem pode jogar fica na mesma vaga, so as vagas abertas (suspenso, lesionado, convocado) sao preenchidas
  if (Array.isArray(opts.base) && opts.base.length === form.length) {
    const ok = new Set(elenco.map(j => j.id));
    opts.base.forEach((id, i) => { if (id != null && ok.has(id) && !usados.has(id)) { xi[i] = id; usados.add(id); } });
  }
  // goleiro primeiro, depois posicoes mais "raras"
  const ordem = form.map((p, i) => i).sort((a, b) => (form[a] === "GOL" ? -1 : 0) - (form[b] === "GOL" ? -1 : 0));
  // rodizio: poupa quem esta cansado ou com carga alta de jogos
  const descanso = opts.rodizio ? (j => (j.cond < 72 ? 0.8 : j.cond < 84 ? 0.9 : 1) * ((j.fad || 0) > 26 ? 0.82 : (j.fad || 0) > 17 ? 0.91 : 1)) : (() => 1);
  for (let pass = 0; pass < 2; pass++) {
    for (const i of ordem) {
      if (xi[i] != null) continue;
      let best = null, bv = -1;
      for (const j of elenco) {
        if (usados.has(j.id)) continue;
        const enc = MB.encaixe(j, form[i]);
        if (pass === 0 && enc < 0.9) continue;
        const v = MB.forcaEm(j, form[i]) * descanso(j);
        if (v > bv) { bv = v; best = j; }
      }
      if (best) { xi[i] = best.id; usados.add(best.id); }
    }
  }
  return xi.filter(x => x != null).length === form.length ? xi : xi.map(x => x);
};

// ---- banco de reservas: 12 relacionados (lista de 23 da CBF) ----
MB.BANCO_MAX = 12;
MB.SETORES = [["gol", "Goleiro", ["GOL"]], ["def", "Defesa", ["ZAG", "LD", "LE"]], ["mei", "Meio-campo", ["VOL", "MC", "MEI"]], ["ata", "Ataque", ["PD", "PE", "ATA"]]];
MB.setorDe = p => (MB.SETORES.find(x => x[2].includes(p)) || MB.SETORES[2])[0];
// banco equilibrado: 1 goleiro, 4 defensores (2 zagueiros + laterais), 4 do meio, 3 do ataque; sobra vai para os melhores
MB.bancoAuto = (S, clubeId, xi, fixos = []) => {
  const fora = new Set(xi), out = [];
  const disp = MB.elenco(S, clubeId).filter(j => !fora.has(j.id) && MB.disponivel(j)).sort((a, b) => MB.ovr(b) - MB.ovr(a));
  const usa = j => { if (j && !out.includes(j.id) && out.length < MB.BANCO_MAX) out.push(j.id); };
  for (const id of fixos) usa(disp.find(j => j.id === id));
  const tem = f => out.filter(id => f(S.jogadores[id].p)).length;
  const cota = [[p => p === "GOL", 1], [p => p === "ZAG", 2], [p => p === "LD" || p === "LE", 2], [p => ["VOL", "MC", "MEI"].includes(p), 4], [p => ["PD", "PE", "ATA"].includes(p), 3]];
  for (const [f, n] of cota) for (const j of disp) { if (tem(f) >= n) break; if (f(j.p)) usa(j); }
  for (const j of disp) { if (j.p === "GOL" && tem(p => p === "GOL") >= 1) continue; usa(j); }
  return out;
};
// quem vai para o jogo: o banco escolhido pelo tecnico (completado pelo auxiliar se alguem nao puder jogar)
MB.reservas = (S, clubeId, xi) => {
  const c = S.clubes[clubeId], set = new Set(xi);
  const meus = (c && c.humano && Array.isArray(c.banco)) ? c.banco.filter(id => { const j = S.jogadores[id]; return j && j.c === clubeId && !set.has(id) && MB.disponivel(j); }) : [];
  // os escolhidos pelo tecnico vem primeiro; vaga que sobrar o auxiliar completa (banco sempre cheio, como no futebol de verdade)
  return MB.bancoAuto(S, clubeId, xi, meus).slice(0, MB.BANCO_MAX);
};

MB.elenco = (S, clubeId) => S.porClube[clubeId] ? S.porClube[clubeId].map(id => S.jogadores[id]).filter(Boolean) : [];

MB.reindexar = S => {
  S.porClube = {};
  for (const id in S.jogadores) {
    const j = S.jogadores[id];
    if (j.c == null) continue;
    (S.porClube[j.c] = S.porClube[j.c] || []).push(j.id);
  }
};

MB.forcaTime = (S, clubeId) => {
  const xi = MB.autoEscalar(S, clubeId).filter(Boolean).map(id => S.jogadores[id]);
  return MB.avg(xi.map(j => MB.ovr(j)));
};

// ----- nomes para jogadores gerados (base / completar elencos) -----
const NOMES_BR = ["Gabriel", "Lucas", "Matheus", "Pedro", "João", "Guilherme", "Rafael", "Vitor", "Kauã", "Arthur", "Davi",
  "Enzo", "Ryan", "Wesley", "Luan", "Igor", "Thiago", "Caio", "Felipe", "Breno", "Diego", "Renan", "Yuri", "Júlio",
  "Marcos", "Alan", "Douglas", "Leandro", "Nathan", "Hugo", "Otávio", "Murilo", "Kaio", "Erick", "Jean", "Patrick"];
const SOBRE_BR = ["Silva", "Santos", "Oliveira", "Souza", "Lima", "Pereira", "Costa", "Ferreira", "Almeida", "Ribeiro",
  "Carvalho", "Gomes", "Martins", "Rocha", "Barbosa", "Araújo", "Cardoso", "Nascimento", "Moreira", "Freitas", "Teixeira",
  "Mendes", "Batista", "Vieira", "Monteiro", "Pinto", "Nunes", "Ramos", "Campos", "Duarte"];
const NOMES_ES = ["Juan", "Matías", "Santiago", "Nicolás", "Facundo", "Agustín", "Diego", "Franco", "Lautaro", "Thiago",
  "Sebastián", "Bruno", "Joaquín", "Tomás", "Kevin", "Brian", "Cristian", "Luis", "Andrés", "Felipe"];
const SOBRE_ES = ["González", "Rodríguez", "Gómez", "Fernández", "López", "Díaz", "Martínez", "Pérez", "Sánchez", "Romero",
  "Sosa", "Torres", "Álvarez", "Ruiz", "Ramírez", "Flores", "Acosta", "Benítez", "Medina", "Herrera", "Suárez", "Castro"];
MB.nomeAleatorio = pais => pais === "Brasil" || !pais
  ? MB.pick(NOMES_BR) + " " + MB.pick(SOBRE_BR)
  : MB.pick(NOMES_ES) + " " + MB.pick(SOBRE_ES);

MB.novoJogador = (S, clubeId, pos, ca, idade) => {
  const c = S.clubes[clubeId];
  const id = S.proxId++;
  const a = new Array(26).fill(0).map(() => MB.rint(6, 15));
  const forte = { GOL: ["reflexos", "maos", "umx1", "posic"], ZAG: ["desarme", "marc", "cabec", "forca"],
    LD: ["veloc", "cruz", "desarme", "folego"], LE: ["veloc", "cruz", "desarme", "folego"], VOL: ["desarme", "passe", "marc", "folego"],
    MC: ["passe", "visao", "tecnica", "folego"], MEI: ["passe", "visao", "tecnica", "drible"], PD: ["veloc", "drible", "cruz", "tecnica"],
    PE: ["veloc", "drible", "cruz", "tecnica"], ATA: ["final", "semBola", "cabec", "forca"] }[pos];
  for (const k of forte) a[MB.AT[k]] = MB.rint(13, 19);
  if (pos !== "GOL") { a[MB.AT.reflexos] = 1; a[MB.AT.maos] = 1; a[MB.AT.umx1] = 1; }
  const j = { id, n: MB.nomeAleatorio(c ? c.pais : "Brasil"), c: clubeId, i: idade, nac: c ? c.pais : "Brasil", p: pos, alt: [],
    ca: Math.round(ca), pa: Math.round(Math.min(200, ca + (idade < 22 ? MB.rint(15, 70) : idade < 26 ? MB.rint(5, 25) : MB.rint(0, 10)))), num: 0, a,
    pe: MB.chance(.25) ? "E" : "D", gerado: true };
  MB.prepararJogador(j);
  S.jogadores[id] = j;
  (S.porClube[clubeId] = S.porClube[clubeId] || []).push(id);
  return j;
};

// a base atualizada de 2026 tem muitos jogadores sem atributos (zerados): o CM gera esses valores no inicio do jogo.
// Aqui geramos de forma fixa por jogador, conforme a qualidade (CA), a posicao e a idade, mantendo os valores reais que existirem.
const PERFIL_POS = {
  GOL: { f: ["reflexos", "maos", "umx1", "posic", "decis", "antec"], m: ["lider", "consist", "forca"], fr: ["final", "drible", "cruz", "longe", "falta", "tecnica", "semBola", "veloc", "cabec", "desarme", "marc"] },
  ZAG: { f: ["marc", "desarme", "cabec", "forca", "posic", "antec"], m: ["decis", "lider", "agres", "consist", "folego"], fr: ["drible", "cruz", "longe", "falta", "tecnica", "final", "visao"] },
  LD: { f: ["veloc", "folego", "cruz", "desarme", "marc"], m: ["passe", "drible", "posic", "tecnica", "semBola"], fr: ["cabec", "final", "longe", "falta", "forca"] },
  VOL: { f: ["desarme", "marc", "posic", "folego", "passe", "agres"], m: ["antec", "decis", "forca", "consist", "cabec"], fr: ["final", "drible", "cruz", "falta"] },
  MC: { f: ["passe", "visao", "tecnica", "folego", "decis"], m: ["drible", "longe", "desarme", "posic", "semBola", "antec"], fr: ["cabec", "forca"] },
  MEI: { f: ["passe", "visao", "tecnica", "drible", "decis", "longe", "falta"], m: ["final", "semBola", "cruz", "penalti", "veloc"], fr: ["marc", "desarme", "cabec", "forca"] },
  PD: { f: ["veloc", "drible", "cruz", "tecnica", "semBola"], m: ["final", "passe", "folego", "longe", "decis"], fr: ["marc", "desarme", "cabec", "forca"] },
  ATA: { f: ["final", "semBola", "cabec", "antec", "forca", "decis"], m: ["drible", "tecnica", "veloc", "penalti", "decisivo"], fr: ["marc", "desarme", "cruz", "visao"] },
};
PERFIL_POS.LE = PERFIL_POS.LD; PERFIL_POS.PE = PERFIL_POS.PD;
MB.completarAtributos = j => {
  if (!j.a || j._at) return;
  j._at = 1;
  const GK = ["reflexos", "maos", "umx1"].map(k => MB.AT[k]);
  const vazios = j.a.map((v, i) => v === 0 && (j.p === "GOL" || !GK.includes(i)) ? i : -1).filter(i => i >= 0);
  if (vazios.length < 6) return;            // jogador com atributos reais
  let x = (j.id * 2654435761 + 12345) >>> 0;
  const r = () => { x ^= x << 13; x >>>= 0; x ^= x >> 17; x ^= x << 5; x >>>= 0; return x / 4294967296; };
  const pf = PERFIL_POS[j.p] || PERFIL_POS.MC;
  const nivel = 7 + j.ca / 22;              // ca 100 -> ~11.5 ; ca 160 -> ~14
  for (const i of vazios) {
    const k = Object.keys(MB.AT)[i];
    let v = nivel + (r() - 0.5) * 4.5;
    if (pf.f.includes(k)) v += 3.2 + r() * 1.5; else if (pf.m.includes(k)) v += 0.8; else if (pf.fr.includes(k)) v -= 3.5 + r() * 1.5;
    if (["veloc", "folego"].includes(k) && j.i >= 30) v -= (j.i - 29) * 0.6;
    if (["decis", "antec", "lider", "consist", "posic"].includes(k)) v += Math.min(3, Math.max(-2, (j.i - 25) * 0.35));
    j.a[i] = Math.round(MB.clamp(v, 1, 20));
  }
  if (j.p !== "GOL") for (const i of GK) if (!j.a[i]) j.a[i] = 1;
};

// atributos estimados (rodada 6): reforca os 2 atributos principais da posicao, que ficavam abaixo dos originais
// (centroavantes estimados: finalizacao media 12,3 contra 14,1 dos originais de mesmo nivel)
const CHAVE_EST = { GOL: ["reflexos", "maos"], ZAG: ["marc", "desarme"], LD: ["veloc", "cruz"], LE: ["veloc", "cruz"], VOL: ["desarme", "marc"],
  MC: ["passe", "visao"], MEI: ["passe", "visao"], PD: ["drible", "veloc"], PE: ["drible", "veloc"], ATA: ["final", "semBola"] };
// conserta valores NaN (que no save viram null) em moral, fisico e notas: um NaN contaminava a posse e as notas de todos
MB.repararNaN = S => {
  let n = 0;
  const ok = v => typeof v === "number" && Number.isFinite(v);
  for (const j of Object.values(S.jogadores || {})) {
    if (!j) continue;
    if (!ok(j.moral)) { j.moral = 65; n++; }
    if (!ok(j.cond)) { j.cond = 95; n++; }
    if (j.fad != null && !ok(j.fad)) { j.fad = 0; n++; }
    if (Array.isArray(j.ult) && j.ult.some(v => !ok(v))) { j.ult = j.ult.filter(ok); n++; }
    if (j.est && j.est.j > 0 && !ok(j.est.notas)) { const u = (j.ult || []).filter(ok); j.est.notas = j.est.j * (u.length ? MB.avg(u) : 6.5); n++; }
  }
  for (const g of Object.values(S.jogos || {})) {
    if (g.st && Array.isArray(g.st.posse) && g.st.posse.some(v => !ok(v))) { g.st.posse = [50, 50]; n++; }
    if (g.sum && g.sum.t) for (const t of g.sum.t) for (const r of t.js || []) if (!ok(r[1])) { r[1] = 6.0; n++; }
  }
  return n;
};

MB.prepararJogador = j => {
  MB.completarAtributos(j);
  if (j.estim && !j.estimR6 && CHAVE_EST[j.p]) { j.a = j.a.slice(); for (const k of CHAVE_EST[j.p]) { const i = MB.AT[k]; j.a[i] = Math.min(20, (j.a[i] || 1) + 2); } j.estimR6 = 1; }
  if (j.cond == null) j.cond = 100;
  if (j.moral == null) j.moral = 70;
  j.lesao = j.lesao || 0; j.susp = j.susp || 0;
  j.est = j.est || { j: 0, g: 0, a: 0, notas: 0, am: 0, vm: 0 };
  j.valor = MB.valorMercado(j);
  j.sal = j.sal || MB.salario(j);
};

// completa elencos com menos de 22 jogadores (garante posicoes minimas)
MB.completarElenco = (S, clubeId) => {
  // no clube do jogador, o jogo nao cria reforcos sozinho: so sobe garotos da base
  // quando o elenco nao fecha um time (menos de 2 goleiros ou menos de 18 jogadores)
  if (clubeId === S.clubeId && S.tecnico) {
    const el = MB.elenco(S, clubeId), base = el.length ? MB.avg(el.map(j => j.ca)) : 90, subiram = [];
    const sobe = pos => { const j = MB.novoJogador(S, clubeId, pos, base * (0.62 + MB.rnd() * 0.12), MB.rint(17, 19)); j.base = clubeId; subiram.push(`${j.n} (${pos})`); };
    for (let k = el.filter(j => j.p === "GOL").length; k < 2; k++) sobe("GOL");
    while (MB.elenco(S, clubeId).length < 18) sobe(MB.pick(["ZAG", "MC", "ATA", "VOL", "LD", "LE", "MEI"]));
    if (subiram.length && MB.mensagem) MB.mensagem(S, "Categorias de base", "Garotos promovidos ao profissional", `Com o elenco curto, a base mandou para o profissional: ${subiram.join(", ")}.`);
    return;
  }
  const minimo = { GOL: 3, ZAG: 4, LD: 2, LE: 2, VOL: 3, MC: 3, MEI: 2, PD: 1, PE: 1, ATA: 3 };
  const el = MB.elenco(S, clubeId);
  const base = el.length ? MB.avg(el.map(j => j.ca)) : 90;
  const cnt = {};
  for (const j of el) cnt[j.p] = (cnt[j.p] || 0) + 1;
  for (const pos in minimo) {
    for (let k = cnt[pos] || 0; k < minimo[pos]; k++) MB.novoJogador(S, clubeId, pos, base * (0.88 + MB.rnd() * 0.16), MB.rint(18, 30));
  }
  while (MB.elenco(S, clubeId).length < 24) {
    MB.novoJogador(S, clubeId, MB.pick(["ZAG", "MC", "ATA", "VOL", "LD", "LE", "MEI"]), base * (0.75 + MB.rnd() * 0.2), MB.rint(17, 21));
  }
};

MB.caixaInicial = c => Math.round(Math.pow(c.rep / 1000, 3) * 5e5 / 1e5) * 1e5 + 5e5;
