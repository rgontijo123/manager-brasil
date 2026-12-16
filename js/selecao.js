// FASE 1/2 da concorrencia (PROMPT_DEVS_concorrencia.md), itens 3 e 16 (data-f9): Selecao Brasileira e Copa do Mundo.
// Fatos conferidos na web em 10/12/2026:
// - Datas FIFA (calendario masculino 2026-2030): 2027 22-30/mar, 7-15/jun, 20/set-5/out (4 jogos), 8-16/nov; 2028 20-28/mar,
//   29/mai-6/jun, 18/set-3/out, 13-21/nov; 2029 19-27/mar, 4-12/jun, 24/set-9/out, 12-20/nov. 2026: 23-31/mar, 21/set-6/out, 9-17/nov.
// - Copa 2026 (EUA, Mexico, Canada), 11/jun a 19/jul, 48 selecoes em 12 grupos de 4; passam os 2 primeiros e os 8 melhores
//   terceiros (fase de 32). Grupos reais do sorteio de 5/12/2025, com os classificados da repescagem de marco/2026.
//   Brasil no Grupo C: Marrocos (13/6), Haiti (19/6), Escocia (24/6).
// - Eliminatorias sul-americanas para 2030: 10 selecoes, turno e returno (18 rodadas), a partir do 2o semestre de 2027.
//   Argentina, Uruguai e Paraguai ja classificados (jogos do centenario), mas jogam e pontuam; das outras 7, 3 vao direto e
//   1 vai a repescagem. Copa 2030: Espanha, Portugal e Marrocos tambem classificados como sedes.
// Simplificacoes: o chaveamento da fase de 32 e por campanha (1o x 32o...), nao a tabela fixa da FIFA; a repescagem e sorteada
// pela forca. O tecnico da Selecao controlado pela IA tem nome ficticio.
// Estado (do mundo): S.selecao. Jogos do Brasil pelo motor completo (ao vivo, se o usuario for o tecnico); os demais em modo rapido.
(() => {
  const T = MB.telas;
  // cod: [nome, confederacao, forca (escala do ovr), apelidos no banco, cor1, cor2]
  const NAC = {
    BRA: ["Brasil", "CONMEBOL", 86, ["Brasil", "Brazil"], "#f7d417", "#1d8a3a"],
    ARG: ["Argentina", "CONMEBOL", 86, ["Argentina"], "#75aadb", "#ffffff"],
    URU: ["Uruguai", "CONMEBOL", 81, ["Uruguay", "Uruguai"], "#5ea8e0", "#ffffff"],
    COL: ["Colômbia", "CONMEBOL", 80, ["Colômbia", "Colombia"], "#fcd116", "#003893"],
    EQU: ["Equador", "CONMEBOL", 78, ["Equador", "Ecuador"], "#ffdd00", "#034ea2"],
    PAR: ["Paraguai", "CONMEBOL", 77, ["Paraguai", "Paraguay"], "#d52b1e", "#ffffff"],
    CHI: ["Chile", "CONMEBOL", 75, ["Chile"], "#d52b1e", "#0039a6"],
    VEN: ["Venezuela", "CONMEBOL", 74, ["Venezuela"], "#7b1e2c", "#ffffff"],
    PER: ["Peru", "CONMEBOL", 73, ["Peru"], "#ffffff", "#d91023"],
    BOL: ["Bolívia", "CONMEBOL", 69, ["Bolívia", "Bolivia"], "#007934", "#ffffff"],
    ESP: ["Espanha", "UEFA", 88, ["Espanha", "Spain"], "#c60b1e", "#ffc400"],
    FRA: ["França", "UEFA", 88, ["França", "France"], "#0055a4", "#ffffff"],
    ING: ["Inglaterra", "UEFA", 87, ["England", "Inglaterra"], "#ffffff", "#cf142b"],
    POR: ["Portugal", "UEFA", 86, ["Portugal"], "#c8102e", "#046a38"],
    ALE: ["Alemanha", "UEFA", 85, ["Germany", "Alemanha"], "#ffffff", "#000000"],
    HOL: ["Holanda", "UEFA", 84, ["Holanda", "Netherlands"], "#ff6c00", "#ffffff"],
    ITA: ["Itália", "UEFA", 83, ["Itália", "Italy"], "#0066cc", "#ffffff"],
    BEL: ["Bélgica", "UEFA", 82, ["Bélgica", "Belgium"], "#e30613", "#000000"],
    CRO: ["Croácia", "UEFA", 81, ["Croácia", "Croatia"], "#ffffff", "#ff0000"],
    DIN: ["Dinamarca", "UEFA", 80, ["Denmark", "Dinamarca"], "#c8102e", "#ffffff"],
    SUI: ["Suíça", "UEFA", 80, ["Suíça", "Switzerland"], "#ff0000", "#ffffff"],
    AUT: ["Áustria", "UEFA", 80, ["Áustria", "Austria"], "#ed2939", "#ffffff"],
    NOR: ["Noruega", "UEFA", 79, ["Noruega", "Norway"], "#ba0c2f", "#ffffff"],
    TUR: ["Turquia", "UEFA", 79, ["Turquia", "Turkey"], "#e30a17", "#ffffff"],
    SER: ["Sérvia", "UEFA", 79, ["Sérvia", "Serbia"], "#c6363c", "#0c4076"],
    SUE: ["Suécia", "UEFA", 78, ["Suécia", "Sweden"], "#fecc00", "#006aa7"],
    POL: ["Polônia", "UEFA", 78, ["Polônia", "Poland"], "#ffffff", "#dc143c"],
    UCR: ["Ucrânia", "UEFA", 78, ["Ucrânia", "Ukraine"], "#ffd500", "#005bbb"],
    ESC: ["Escócia", "UEFA", 76, ["Escócia", "Scotland"], "#0065bf", "#ffffff"],
    TCH: ["Tchéquia", "UEFA", 76, ["Rep. Tcheca", "Czech Republic", "Tchéquia"], "#d7141a", "#ffffff"],
    HUN: ["Hungria", "UEFA", 75, ["Hungria", "Hungary"], "#ce2939", "#477050"],
    GRE: ["Grécia", "UEFA", 75, ["Grécia", "Greece"], "#0d5eaf", "#ffffff"],
    BOS: ["Bósnia", "UEFA", 74, ["Bósnia-Herzegovina", "Bosnia-Herzegovina"], "#002395", "#fecb00"],
    IRL: ["Irlanda", "UEFA", 74, ["Irlanda", "Ireland", "Republic of Ireland"], "#169b62", "#ffffff"],
    GAL: ["País de Gales", "UEFA", 74, ["Wales", "País de Gales"], "#c8102e", "#00b140"],
    GEO: ["Geórgia", "UEFA", 74, ["Geórgia", "Georgia"], "#ffffff", "#ff0000"],
    MAR: ["Marrocos", "CAF", 81, ["Morocco", "Marrocos"], "#c1272d", "#006233"],
    SEN: ["Senegal", "CAF", 79, ["Senegal"], "#ffffff", "#00853f"],
    CMF: ["Costa do Marfim", "CAF", 78, ["Ivory Coast", "Costa do Marfim"], "#ff8200", "#ffffff"],
    NGA: ["Nigéria", "CAF", 78, ["Nigéria", "Nigeria"], "#008751", "#ffffff"],
    EGI: ["Egito", "CAF", 76, ["Egito", "Egypt"], "#ce1126", "#ffffff"],
    ARL: ["Argélia", "CAF", 76, ["Argélia", "Algeria"], "#ffffff", "#006633"],
    GAN: ["Gana", "CAF", 75, ["Gana", "Ghana"], "#ffffff", "#000000"],
    CAM: ["Camarões", "CAF", 75, ["Camarões", "Cameroon"], "#007a5e", "#ce1126"],
    MLI: ["Mali", "CAF", 75, ["Mali"], "#14b53a", "#fcd116"],
    TUN: ["Tunísia", "CAF", 74, ["Tunísia", "Tunisia"], "#e70013", "#ffffff"],
    RDC: ["RD Congo", "CAF", 74, ["República Democrática do Congo", "DR Congo"], "#007fff", "#ce1021"],
    RSA: ["África do Sul", "CAF", 73, ["África do Sul", "South Africa"], "#ffb81c", "#007749"],
    CPV: ["Cabo Verde", "CAF", 72, ["Cabo Verde", "Cape Verde"], "#003893", "#ffffff"],
    JAP: ["Japão", "AFC", 79, ["Japão", "Japan"], "#000080", "#ffffff"],
    COR: ["Coreia do Sul", "AFC", 77, ["South Korea", "Coreia do Sul"], "#c60c30", "#ffffff"],
    IRA: ["Irã", "AFC", 76, ["Irã", "Iran"], "#ffffff", "#239f40"],
    AUS: ["Austrália", "AFC", 75, ["Austrália", "Australia"], "#ffcd00", "#00843d"],
    ARS: ["Arábia Saudita", "AFC", 72, ["Arábia Saudita", "Saudi Arabia"], "#ffffff", "#006c35"],
    UZB: ["Uzbequistão", "AFC", 72, ["Uzbequistão", "Uzbekistan"], "#ffffff", "#0099b5"],
    CAT: ["Catar", "AFC", 71, ["Catar", "Qatar"], "#8a1538", "#ffffff"],
    IRQ: ["Iraque", "AFC", 71, ["Iraque", "Iraq"], "#ffffff", "#007a3d"],
    JOR: ["Jordânia", "AFC", 71, ["Jordan", "Jordânia"], "#ffffff", "#ce1126"],
    EAU: ["Emirados Árabes", "AFC", 70, ["Emirados Árabes Unidos", "United Arab Emirates"], "#ffffff", "#00732f"],
    EUA: ["Estados Unidos", "CONCACAF", 78, ["Estados Unidos", "USA"], "#ffffff", "#0a3161"],
    MEX: ["México", "CONCACAF", 78, ["México", "Mexico"], "#006847", "#ffffff"],
    CAN: ["Canadá", "CONCACAF", 77, ["Canadá", "Canada"], "#d80621", "#ffffff"],
    PAN: ["Panamá", "CONCACAF", 72, ["Panamá", "Panama"], "#d21034", "#ffffff"],
    CRC: ["Costa Rica", "CONCACAF", 71, ["Costa Rica"], "#ce1126", "#002b7f"],
    JAM: ["Jamaica", "CONCACAF", 71, ["Jamaica"], "#ffd100", "#009b3a"],
    CUW: ["Curaçao", "CONCACAF", 69, ["Curaçao", "Curacao"], "#002b7f", "#f9e814"],
    HAI: ["Haiti", "CONCACAF", 67, ["Haiti"], "#00209f", "#d21034"],
    NZL: ["Nova Zelândia", "OFC", 68, ["Nova Zelândia", "New Zealand"], "#ffffff", "#000000"],
  };
  MB.NACOES = NAC;
  const nomeN = c => NAC[c] ? NAC[c][0] : c;
  const forca = c => (NAC[c] ? NAC[c][2] : 65);
  const CONMEBOL = Object.keys(NAC).filter(c => NAC[c][1] === "CONMEBOL");
  // Copa 2026: grupos reais (A a L)
  const GRUPOS_2026 = [["MEX", "RSA", "COR", "TCH"], ["CAN", "BOS", "CAT", "SUI"], ["BRA", "MAR", "HAI", "ESC"], ["EUA", "PAR", "AUS", "TUR"],
    ["ALE", "CUW", "CMF", "EQU"], ["HOL", "JAP", "SUE", "TUN"], ["BEL", "EGI", "IRA", "NZL"], ["ESP", "CPV", "ARS", "URU"],
    ["FRA", "SEN", "IRQ", "NOR"], ["ARG", "ARL", "AUT", "JOR"], ["POR", "RDC", "UZB", "COL"], ["ING", "CRO", "GAN", "PAN"]];
  const SEDES = { 2026: ["EUA", "MEX", "CAN"], 2030: ["ESP", "POR", "MAR", "ARG", "URU", "PAR"], 2034: ["ARS"] };
  const anoCopa = a => a % 4 === 2;
  // tecnicos ficticios para a IA
  const TEC_IA = ["Augusto Valadares", "Renato Albuquerque", "Sérgio Lacerda", "Márcio Teixeira Lobo", "Wagner Bastos", "Hélio Prates"];

  // ---------------- calendario FIFA ----------------
  const JAN = {
    2026: [["03-23", "03-31", 2], ["09-21", "10-06", 4], ["11-09", "11-17", 2]],
    2027: [["03-22", "03-30", 2], ["06-07", "06-15", 2], ["09-20", "10-05", 4], ["11-08", "11-16", 2]],
    2028: [["03-20", "03-28", 2], ["05-29", "06-06", 2], ["09-18", "10-03", 4], ["11-13", "11-21", 2]],
    2029: [["03-19", "03-27", 2], ["06-04", "06-12", 2], ["09-24", "10-09", 4], ["11-12", "11-20", 2]],
  };
  const janelas = ano => (JAN[ano] || (anoCopa(ano) ? JAN[2026] : ano % 4 === 0 ? JAN[2028] : JAN[2029]))
    .map(([a, b, n], i) => ({ key: ano + "-" + i, ini: `${ano}-${a}`, fim: `${ano}-${b}`, n }));
  MB.janelasFIFA = janelas;   // substitui as janelas fixas do comando.js (convocacao dos clubes)
  const datasJanela = w => [3, 8, 10, 15].slice(0, w.n).map(d => MB.addDias(w.ini, d));
  // janelas das Eliminatorias para a Copa do ano Y: de setembro de Y-3 a junho de Y-1, sem junho de Y-2 (Copa America)
  const janelasElim = Y => janelas(Y - 3).filter(w => w.ini.slice(5) >= "09").concat(janelas(Y - 2).filter(w => !/-0[56]-/.test(w.ini)), janelas(Y - 1).filter(w => w.ini.slice(5) <= "06-30"));

  // ---------------- estado ----------------
  MB.garantirSelecao = S => {
    if (!S.selecao) S.selecao = { v: 1, tec: { tipo: "ia", nome: MB.pick(TEC_IA), desde: S.ano }, tatica: { form: "4-3-3", estilo: "eq" }, lista: null,
      conv: {}, jogos: [], elim: null, copa: null, hist: [], convite: null, avisado: null, lembrete: {}, prox: 1 };
    if (MB.multiChavesMundo && MB.multiChavesMundo.add) MB.multiChavesMundo.add("selecao");
    return S.selecao;
  };
  const souTecnico = S => S.selecao && S.selecao.tec.tipo === "usuario";
  const doBR = g => g.m === "BRA" || g.v === "BRA";
  // jogos do Brasil: amistosos e arquivo (sel.jogos) + Eliminatorias e Copa em andamento (sem copia: o save nao duplica objetos)
  MB.jogosBR = S => {
    const sel = S.selecao; if (!sel) return [];
    const L = sel.jogos.slice(), ids = new Set(L.map(g => g.id));
    for (const g of (sel.elim ? sel.elim.jogos : []).concat(sel.copa ? sel.copa.jogos : [])) if (doBR(g) && !ids.has(g.id)) L.push(g);
    return L.sort((a, b) => (a.data < b.data ? -1 : a.data > b.data ? 1 : 0));
  };
  // antes de trocar de Eliminatorias ou de Copa, guarda os jogos do Brasil no arquivo
  const arquivar = (S, lst) => { for (const g of lst || []) if (doBR(g) && g.jogado && !S.selecao.jogos.some(x => x.id === g.id)) S.selecao.jogos.push(g); };

  // ---------------- jogadores ----------------
  const APELIDO = {};
  for (const c in NAC) for (const a of NAC[c][3]) APELIDO[a] = c;
  const nacDe = j => APELIDO[j.nac] || null;
  const QUOTA = { GOL: 3, ZAG: 4, LD: 2, LE: 2, VOL: 3, MC: 2, MEI: 3, PD: 2, PE: 2, ATA: 3 };
  const ativos = (S, cod) => Object.values(S.jogadores).filter(j => j.c != null && !j.aposentado && nacDe(j) === cod);
  // melhores por posicao (cota), completando com os melhores que sobrarem
  function escolherLista(lst, n, quota) {
    const ord = lst.slice().sort((a, b) => MB.ovr(b) - MB.ovr(a)), sel = [], usados = new Set();
    for (const [p, q] of Object.entries(quota)) for (const j of ord.filter(x => x.p === p && !usados.has(x.id)).slice(0, q)) { sel.push(j); usados.add(j.id); }
    for (const j of ord) { if (sel.length >= n) break; if (!usados.has(j.id)) { sel.push(j); usados.add(j.id); } }
    return sel.slice(0, n);
  }
  MB.sugestaoConvocacao = S => escolherLista(ativos(S, "BRA").filter(j => !(j.lesao > 7)), 26, QUOTA).map(j => j.id);
  MB.convocaveis = S => ativos(S, "BRA").sort((a, b) => MB.ovr(b) - MB.ovr(a)).slice(0, 90);

  // ---------------- jogos rapidos (selecoes da IA) ----------------
  const poisson = l => { let k = 0, p = 1; const L = Math.exp(-l); do { k++; p *= MB.rnd(); } while (p > L); return k - 1; };
  function rapido(g) {
    const adv = g.neutro ? 0 : 1.5;
    const d = forca(g.m) + adv - forca(g.v);
    g.gm = poisson(1.25 * Math.exp(d * 0.085)); g.gv = poisson(1.25 * Math.exp(-d * 0.085));
    if (g.unico && g.gm === g.gv) { const pm = MB.rnd() < 0.5 + d * 0.01; g.pm = pm ? 5 : MB.rint(2, 4); g.pv = pm ? MB.rint(2, 4) : 5; }
    g.jogado = true;
  }
  const vencedor = g => g.gm > g.gv ? g.m : g.gv > g.gm ? g.v : g.pm != null ? (g.pm > g.pv ? g.m : g.v) : null;

  // ---------------- jogos do Brasil pelo motor ----------------
  const ID_BASE = 980000;   // 990001 e do Desafio (gestao.js)
  const naoEnum = (obj, k, v) => Object.defineProperty(obj, k, { value: v, enumerable: false, configurable: true, writable: true });
  const SOBRE = { CAF: ["Diallo", "Traoré", "Mensah", "Koné", "Ndiaye", "Mbeki", "Okafor", "Touré", "Camara", "Bamba", "Sarr", "Boateng"],
    AFC: ["Al-Hassan", "Kareem", "Park", "Rahimov", "Nasser", "Kim", "Al-Saadi", "Yusupov", "Haddad", "Jaber", "Lee", "Omar"],
    CONCACAF: ["Pierre", "Joseph", "Brown", "Martina", "Campbell", "Jean", "Bernard", "Reid", "Charles", "Williams", "Gordon", "Simon"],
    OFC: ["Wood", "Smith", "Taylor", "Bell", "Cacace", "Payne", "Stamenic", "Boxall", "Thomas", "Waine", "Just", "Garbett"],
    UEFA: ["Novak", "Horvat", "Berg", "Larsen", "Kovač", "Müller", "Nowak", "Dahl", "Petrov", "Svensson", "Moreau", "Kelly"],
    CONMEBOL: ["Gómez", "Rojas", "Vargas", "Romero", "Suárez", "Paredes", "Molina", "Castro", "Ríos", "Benítez", "Ortiz", "Flores"] };
  const INIC = "ABCDEFGHIJKLMNOPRSTVWY";
  let temp = [];
  function limparTemp(S) {
    for (const [o, k] of temp) delete o[k];
    temp = [];
    MB._jogoSel = false;
  }
  // elenco da selecao adversaria: jogadores do banco com a nacionalidade; faltando gente, completa com jogadores provisorios
  function elencoNacao(S, cod, idClube) {
    const lst = escolherLista(ativos(S, cod).filter(j => !(j.lesao > 0)), 23, { GOL: 3, ZAG: 4, LD: 2, LE: 2, VOL: 2, MC: 3, MEI: 2, PD: 2, PE: 1, ATA: 2 });
    const ids = lst.map(j => j.id);
    const falta = 20 - ids.length;
    if (falta > 0) {
      const pos = ["GOL", "ZAG", "ZAG", "LD", "LE", "VOL", "MC", "MC", "MEI", "PD", "PE", "ATA", "ATA", "ZAG", "VOL", "MC", "ATA", "GOL", "LD", "LE"]
        .filter((p, i, a) => lst.filter(j => j.p === p).length < a.slice(0, i + 1).filter(x => x === p).length);
      const sob = SOBRE[NAC[cod] ? NAC[cod][1] : "UEFA"];
      const alvo = forca(cod) - 4;
      for (let i = 0; i < falta; i++) {
        const p = pos[i % Math.max(1, pos.length)] || "MC";
        let ca = alvo * 1.9;
        let j = MB.novoJogador(S, idClube, p, ca, MB.rint(21, 31));
        for (let k = 0; k < 3 && Math.abs(MB.ovr(j) - alvo) > 2; k++) { ca *= alvo / Math.max(30, MB.ovr(j)); j.ca = Math.round(ca); MB.prepararJogador(j); }
        j.n = `${INIC[(i * 7 + cod.charCodeAt(0)) % INIC.length]}. ${sob[(i * 5 + cod.charCodeAt(1)) % sob.length]}`;
        j.nac = nomeN(cod);
        delete S.jogadores[j.id]; naoEnum(S.jogadores, j.id, j); temp.push([S.jogadores, j.id]);
        ids.push(j.id);
      }
    }
    return ids;
  }
  function clubeTemp(S, cod, id, ids, humano) {
    const sel = S.selecao, n = NAC[cod] || [cod, "", 65, [], "#888", "#fff"];
    const c = { id, nome: cod === "BRA" ? "Seleção Brasileira" : `Seleção de ${n[0]}`, curto: n[0], div: "SEL", pais: n[0], rep: n[2] * 110, cor1: n[4], cor2: n[5],
      estadio: cod === "BRA" ? MB.pick(["Maracanã", "Mineirão", "Arena Pernambuco", "Mané Garrincha", "Arena Castelão"]) : "", cap: 65000, humano: !!humano,
      tatica: MB.taticaPadrao(cod === "BRA" ? Object.assign({}, sel.tatica) : { form: "4-3-3", estilo: "eq" }), ordens: {}, caixa: 0, tecnico: cod === "BRA" ? (souTecnico(S) ? S.tecnico.nome : sel.tec.nome) : "" };
    naoEnum(S.clubes, id, c); temp.push([S.clubes, id]);
    naoEnum(S.porClube, id, ids); temp.push([S.porClube, id]);
    MB._jogoSel = true;
    c.escalacao = MB.autoEscalar(S, id);
    return c;
  }
  // monta a partida do motor para um jogo da selecao (g: registro do jogo, com codigos m/v)
  function prepararMotor(S, g, humano) {
    limparTemp(S);
    const sel = S.selecao, ladoBR = g.m === "BRA" ? 0 : 1;
    const idM = ID_BASE + 1, idV = ID_BASE + 2;
    const conv = (sel.conv[g.janela] || {}).ids || MB.sugestaoConvocacao(S);
    const idsBR = conv.filter(id => S.jogadores[id] && !(S.jogadores[id].lesao > 0));
    // cortados por lesao: o auxiliar chama os proximos da lista (o elenco precisa de pelo menos 20)
    if (idsBR.length < 20) for (const id of MB.convocaveis(S).filter(j => !(j.lesao > 0) && !idsBR.includes(j.id)).map(j => j.id)) { if (idsBR.length >= 20) break; idsBR.push(id); }
    const ids = [ladoBR === 0 ? idsBR : null, ladoBR === 1 ? idsBR : null];
    MB._jogoSel = true;
    const idAdv = ladoBR === 0 ? idV : idM, codAdv = ladoBR === 0 ? g.v : g.m;
    naoEnum(S.clubes, idAdv, { id: idAdv, pais: nomeN(codAdv) }); temp.push([S.clubes, idAdv]);
    ids[1 - ladoBR] = elencoNacao(S, codAdv, idAdv);
    clubeTemp(S, g.m, idM, ids[0], humano && ladoBR === 0);
    clubeTemp(S, g.v, idV, ids[1], humano && ladoBR === 1);
    return { id: g.id, m: idM, v: idV, comp: "SEL", data: g.data, neutro: !!g.neutro, unico: !!g.unico, fase: g.fase || "", sel: g.id };
  }
  // fecha o jogo: placar, gols, estatisticas da selecao e cansaco de quem jogou
  function registrar(S, g, P) {
    const ladoBR = g.m === "BRA" ? 0 : 1;
    g.gm = P.placar[0]; g.gv = P.placar[1];
    if (P.pen) { g.pm = P.pen[0]; g.pv = P.pen[1]; }
    g.jogado = true;
    g.gols = P.gols.map(x => ({ min: x.min, t: x.t, j: x.j, n: S.jogadores[x.j] ? MB.apelido(S.jogadores[x.j].n) : "", pen: x.pen }));
    const tm = P.t[ladoBR];
    g.notas = tm.campo.map(x => ({ j: x.id, n: Number(x.nota.toFixed(1)) }));
    for (const x of tm.campo) {
      const j = S.jogadores[x.id]; if (!j) continue;
      j.sel = j.sel || { j: 0, g: 0 };
      j.sel.j++; j.sel.g += P.gols.filter(k => k.j === x.id && k.t === ladoBR).length;
      const mins = x.entrou != null ? Math.max(5, 93 - x.entrou) : x.saiu ? (x.saiuMin || 60) : 93;
      j.fad = MB.clamp((j.fad || 0) + 9 * mins / 93, 0, 45);
    }
  }
  function simularBrasil(S, g) {
    const jg = prepararMotor(S, g, false);
    try {
      const P = MB.novaPartida(S, jg, { texto: false }); P.auto = true;
      MB.simularTudo(P);
      if (MB.precisaPenaltis(S, P)) MB.disputaPenaltis(P);
      registrar(S, g, P);
    } finally { limparTemp(S); }
    depoisDoJogoBR(S, g);
  }

  // ---------------- convocacao e jogos das janelas ----------------
  const jogoReg = (S, o) => Object.assign({ id: "sel-" + (S.selecao.prox++), jogado: false }, o);
  function amistosos(S, w) {
    const sel = S.selecao;
    const usados = new Set(MB.jogosBR(S).slice(-6).map(g => g.m === "BRA" ? g.v : g.m));
    const cand = Object.keys(NAC).filter(c => c !== "BRA" && forca(c) >= 74 && !usados.has(c));
    return datasJanela(w).map((data, i) => {
      const adv = MB.pick(cand.filter(c => !sel.jogos.some(g => g.data >= w.ini && (g.m === c || g.v === c))));
      const casa = i % 2 === 0;
      return jogoReg(S, { data, comp: "AMI", fase: "Amistoso", m: casa ? "BRA" : adv, v: casa ? adv : "BRA", neutro: !casa && MB.rnd() < 0.5, janela: w.key });
    });
  }
  function convocar(S, w, ehCopa) {
    const sel = S.selecao, k = MB.comando ? MB.comando(S) : (S.cmd || (S.cmd = { conv: {} }));
    const lista = souTecnico(S) && sel.lista && sel.lista.length >= 18 ? sel.lista.filter(id => S.jogadores[id] && S.jogadores[id].c != null).slice(0, 26) : MB.sugestaoConvocacao(S);
    const fim = w.fim;
    for (const id of lista) S.jogadores[id].conv = { ini: w.ini, fim };
    sel.conv[w.key] = { ini: w.ini, fim, ids: lista.slice() };
    if (k && k.conv) k.conv[w.key] = { ini: w.ini, fim, ids: lista.slice() };   // o comando.js nao convoca de novo
    // jogos do Brasil na janela (Eliminatorias ou amistosos)
    if (!ehCopa) {
      const el = sel.elim && !sel.elim.fim && sel.elim.jan.includes(w.key);
      if (!el) sel.jogos.push(...amistosos(S, w));
    }
    const meus = lista.filter(id => S.jogadores[id].c === S.clubeId);
    const nome = id => MB.apelido(S.jogadores[id].n);
    const jogosW = MB.jogosBR(S).filter(g => g.janela === w.key);
    const txtJ = jogosW.map(g => `${MB.fmtData(g.data)}: ${nomeN(g.m)} x ${nomeN(g.v)}`).join("; ");
    if (meus.length) {
      const jc = MB.jogosDoClube(S, S.clubeId).filter(g => !g.jogado && g.data >= w.ini && g.data <= fim).length;
      MB.mensagem(S, "Departamento de futebol", `Convocação da Seleção: ${meus.length} ${meus.length === 1 ? "jogador" : "jogadores"} do clube`,
        `${souTecnico(S) ? "Você convocou" : "A CBF convocou"} ${meus.map(nome).join(", ")} para ${ehCopa ? "a Copa do Mundo" : `a Data FIFA de ${MB.fmtData(w.ini)} a ${MB.fmtData(fim)}`}. ${jc ? `O clube tem ${jc} ${jc === 1 ? "jogo" : "jogos"} nesse período sem ${meus.length === 1 ? "ele" : "eles"}.` : "O clube não joga nesse período."}`);
    }
    MB.noticia(S, "chegada", ehCopa ? `Brasil divulga os 26 da Copa do Mundo` : `Seleção convoca ${lista.length} para a Data FIFA`,
      `${souTecnico(S) ? S.tecnico.nome : sel.tec.nome} chamou ${lista.slice(0, 26).sort((a, b) => MB.ovr(S.jogadores[b]) - MB.ovr(S.jogadores[a])).slice(0, 6).map(nome).join(", ")} e outros. ${txtJ ? "Jogos: " + txtJ + "." : ""}`);
  }

  // ---------------- Eliminatorias ----------------
  function criarElim(S, Y) {
    const sel = S.selecao, js = janelasElim(Y);
    if (sel.elim) arquivar(S, sel.elim.jogos);
    const datas = js.flatMap(w => datasJanela(w).map(d => [d, w.key]));
    const times = CONMEBOL.slice();
    // turno pelo metodo do circulo (9 rodadas de 5 jogos), returno invertido
    const rod = [], arr = times.slice();
    for (let r = 0; r < 9; r++) {
      const jr = [];
      for (let i = 0; i < 5; i++) { const a = arr[i], b = arr[9 - i]; jr.push(r % 2 ? [b, a] : [a, b]); }
      rod.push(jr);
      arr.splice(1, 0, arr.pop());
    }
    const todas = rod.concat(rod.map(jr => jr.map(([a, b]) => [b, a])));
    const jogos = [];
    todas.forEach((jr, r) => { const [data, key] = datas[r] || datas[datas.length - 1]; for (const [m, v] of jr) jogos.push({ id: `eli${Y}-${r}-${m}`, data, comp: "ELI", fase: `${r + 1}ª rodada`, m, v, neutro: false, janela: key, jogado: false }); });
    sel.elim = { copa: Y, jan: js.map(w => w.key), jogos, fim: false };
    MB.noticia(S, "temporada", `Começam as Eliminatórias para a Copa de ${Y}`, `São 18 rodadas, em turno e returno, até junho de ${Y - 1}.${Y === 2030 ? " Argentina, Uruguai e Paraguai já estão garantidos pelos jogos do centenário, mas jogam e pontuam; das outras sete, três vão direto e a quarta vai à repescagem." : " Seis vão direto e o sétimo vai à repescagem."}`);
  }
  MB.tabelaElim = S => {
    const el = S.selecao && S.selecao.elim; if (!el) return [];
    const t = {};
    for (const c of CONMEBOL) t[c] = { c, j: 0, v: 0, e: 0, d: 0, gp: 0, gc: 0, p: 0 };
    for (const g of el.jogos.filter(x => x.jogado)) {
      const a = t[g.m], b = t[g.v];
      a.j++; b.j++; a.gp += g.gm; a.gc += g.gv; b.gp += g.gv; b.gc += g.gm;
      if (g.gm > g.gv) { a.v++; b.d++; a.p += 3; } else if (g.gm < g.gv) { b.v++; a.d++; b.p += 3; } else { a.e++; b.e++; a.p++; b.p++; }
    }
    return Object.values(t).sort((a, b) => b.p - a.p || (b.gp - b.gc) - (a.gp - a.gc) || b.gp - a.gp);
  };
  function fecharElim(S) {
    const sel = S.selecao, el = sel.elim, Y = el.copa;
    el.fim = true;
    const tab = MB.tabelaElim(S), sedes = SEDES[Y] || [];
    const outros = tab.filter(x => !sedes.includes(x.c));
    const diretas = Y === 2030 ? 3 : 6;
    el.classificados = tab.filter(x => sedes.includes(x.c)).map(x => x.c).concat(outros.slice(0, diretas).map(x => x.c));
    el.repescagem = outros[diretas] ? outros[diretas].c : null;
    if (el.repescagem) {
      const p = 1 / (1 + Math.exp(-(forca(el.repescagem) - 72) / 4));
      el.passouRep = MB.rnd() < p;
      if (el.passouRep) el.classificados.push(el.repescagem);
    }
    const posBR = tab.findIndex(x => x.c === "BRA") + 1;
    const foi = el.classificados.includes("BRA");
    sel.hist.unshift({ ano: Y - 1, comp: "Eliminatórias", txt: `${posBR}º lugar: ${foi ? "classificado para a Copa de " + Y : el.repescagem === "BRA" ? "eliminado na repescagem" : "fora da Copa"}` });
    MB.noticia(S, "temporada", foi ? `Brasil garantido na Copa de ${Y}` : `Brasil fica fora da Copa de ${Y}`,
      `As Eliminatórias acabaram: ${tab.slice(0, 7).map((x, i) => `${i + 1}º ${nomeN(x.c)} (${x.p})`).join(", ")}.${el.repescagem ? ` ${nomeN(el.repescagem)} ${el.passouRep ? "venceu" : "perdeu"} a repescagem.` : ""}`);
    if (!foi) trocarTecnico(S, `O Brasil ficou fora da Copa de ${Y}.`, true);
  }

  // ---------------- Copa do Mundo ----------------
  function participantes(S, Y) {
    const sedes = (SEDES[Y] || []).filter(c => NAC[c]);
    const el = S.selecao.elim && S.selecao.elim.copa === Y ? S.selecao.elim : null;
    const conm = el && el.classificados ? el.classificados.slice() : CONMEBOL.slice().sort((a, b) => forca(b) - forca(a)).slice(0, 6);
    const lst = new Set(sedes.concat(conm));
    const quota = { UEFA: 16, CAF: 9, AFC: 8, CONCACAF: 6, OFC: 1 };
    for (const [cf, q] of Object.entries(quota)) {
      const ja = [...lst].filter(c => NAC[c][1] === cf).length;
      Object.keys(NAC).filter(c => NAC[c][1] === cf && !lst.has(c)).sort((a, b) => forca(b) + MB.rnd() * 5 - forca(a) - MB.rnd() * 5).slice(0, Math.max(0, q - ja)).forEach(c => lst.add(c));
    }
    const resto = Object.keys(NAC).filter(c => !lst.has(c) && NAC[c][1] !== "UEFA" && NAC[c][1] !== "CONMEBOL").sort((a, b) => forca(b) - forca(a));
    while (lst.size < 48 && resto.length) lst.add(resto.shift());
    return [...lst].slice(0, 48);
  }
  function sortear(S, Y, times) {
    const sedes = SEDES[Y] || [];
    const ord = times.slice().sort((a, b) => (sedes.includes(b) - sedes.includes(a)) || forca(b) - forca(a));
    const potes = [0, 1, 2, 3].map(i => ord.slice(i * 12, i * 12 + 12));
    for (let t = 0; t < 300; t++) {
      const G = Array.from({ length: 12 }, () => []);
      let ok = true;
      for (const pote of potes) {
        const p = pote.slice().sort(() => MB.rnd() - 0.5);
        for (const c of p) {
          const cf = NAC[c][1];
          const livres = G.map((g, i) => i).filter(i => G[i].length < potes.indexOf(pote) + 1 && G[i].filter(x => NAC[x][1] === cf).length < (cf === "UEFA" ? 2 : 1));
          if (!livres.length) { ok = false; break; }
          G[MB.pick(livres)].push(c);
        }
        if (!ok) break;
      }
      if (ok) return G;
    }
    return Array.from({ length: 12 }, (_, i) => potes.map(p => p[i]));
  }
  function criarCopa(S, Y) {
    const sel = S.selecao;
    if (sel.copa) arquivar(S, sel.copa.jogos);
    const grupos = Y === 2026 ? GRUPOS_2026.map(g => g.slice()) : sortear(S, Y, participantes(S, Y));
    const sedes = SEDES[Y] || [];
    const jogos = [];
    grupos.forEach((G, gi) => {
      const d0 = 11 + Math.floor(gi / 2) + (Y === 2026 && gi === 2 ? 1 : 0);
      [[[0, 1], [2, 3]], [[0, 2], [1, 3]], [[3, 0], [1, 2]]].forEach((md, r) => {
        const dia = d0 + [0, 6, 11][r];
        const data = `${Y}-06-${String(dia).padStart(2, "0")}`;
        for (const [a, b] of md) {
          let m = G[a], v = G[b];
          if (sedes.includes(v) && !sedes.includes(m)) [m, v] = [v, m];
          jogos.push({ id: `copa${Y}-g${gi}-${r}-${m}`, data, comp: "COPA", fase: `Grupo ${"ABCDEFGHIJKL"[gi]}, ${r + 1}ª rodada`, grupo: gi, m, v, neutro: !sedes.includes(m), jogado: false });
        }
      });
    });
    sel.copa = { ano: Y, grupos, jogos, fase: "grupos", campeao: null, mata: [] };
    const gBR = grupos.findIndex(g => g.includes("BRA"));
    MB.noticia(S, "temporada", gBR >= 0 ? `Copa do Mundo ${Y}: Brasil no Grupo ${"ABCDEFGHIJKL"[gBR]}` : `Copa do Mundo ${Y} sem o Brasil`,
      gBR >= 0 ? `Adversários na primeira fase: ${grupos[gBR].filter(c => c !== "BRA").map(nomeN).join(", ")}. São 48 seleções em 12 grupos; passam os dois primeiros e os oito melhores terceiros.` : "Pela primeira vez, a Seleção não disputa um Mundial.");
  }
  MB.tabelaGrupo = (S, gi) => {
    const cp = S.selecao.copa, t = {};
    for (const c of cp.grupos[gi]) t[c] = { c, j: 0, v: 0, e: 0, d: 0, gp: 0, gc: 0, p: 0, g: gi };
    for (const g of cp.jogos.filter(x => x.grupo === gi && x.jogado)) {
      const a = t[g.m], b = t[g.v];
      a.j++; b.j++; a.gp += g.gm; a.gc += g.gv; b.gp += g.gv; b.gc += g.gm;
      if (g.gm > g.gv) { a.v++; b.d++; a.p += 3; } else if (g.gm < g.gv) { b.v++; a.d++; b.p += 3; } else { a.e++; b.e++; a.p++; b.p++; }
    }
    return Object.values(t).sort((a, b) => b.p - a.p || (b.gp - b.gc) - (a.gp - a.gc) || b.gp - a.gp || forca(b.c) - forca(a.c));
  };
  const ORDEM32 = [1, 32, 16, 17, 9, 24, 8, 25, 5, 28, 12, 21, 4, 29, 13, 20, 3, 30, 14, 19, 11, 22, 6, 27, 7, 26, 10, 23, 2, 31, 15, 18];
  const FASES = [["32", "Fase de 32", ["06-28", "06-28", "06-29", "06-29", "06-30", "06-30", "07-01", "07-01", "07-02", "07-02", "07-03", "07-03", "06-28", "06-29", "06-30", "07-01"]],
    ["16", "Oitavas de final", ["07-04", "07-04", "07-05", "07-05", "07-06", "07-06", "07-07", "07-07"]], ["4", "Quartas de final", ["07-09", "07-10", "07-10", "07-11"]],
    ["2", "Semifinal", ["07-14", "07-15"]], ["1", "Final", ["07-19"]]];
  function montarMata(S) {
    const cp = S.selecao.copa, Y = cp.ano;
    const tabs = cp.grupos.map((_, gi) => MB.tabelaGrupo(S, gi));
    const crit = (a, b) => b.p - a.p || (b.gp - b.gc) - (a.gp - a.gc) || b.gp - a.gp;
    const seeds = tabs.map(t => t[0]).sort(crit).concat(tabs.map(t => t[1]).sort(crit), tabs.map(t => t[2]).sort(crit).slice(0, 8));
    const lado = ORDEM32.map(s => seeds[s - 1]);
    for (let i = 0; i < 32; i += 2) if (lado[i].g === lado[i + 1].g) { const k = (i + 3) % 32; [lado[i + 1], lado[k]] = [lado[k], lado[i + 1]]; }
    cp.mata = [lado.map(x => x.c)];
    cp.eliminadosGrupo = tabs.flatMap(t => t.slice(2)).map(x => x.c).filter(c => !lado.some(x => x.c === c));
    criarRodadaMata(S, 0);
  }
  function criarRodadaMata(S, f) {
    const cp = S.selecao.copa, Y = cp.ano, vivos = cp.mata[f], [, nome, datas] = FASES[f];
    const sedes = SEDES[Y] || [];
    for (let i = 0; i < vivos.length; i += 2) {
      const a = vivos[i], b = vivos[i + 1];
      const m = sedes.includes(b) && !sedes.includes(a) ? b : a, v = m === a ? b : a;
      cp.jogos.push({ id: `copa${Y}-k${f}-${i}`, data: `${Y}-${datas[i / 2] || datas[0]}`, comp: "COPA", fase: nome, k: f, slot: i / 2, m, v, neutro: !sedes.includes(m), unico: true, jogado: false });
    }
    cp.fase = nome;
    if (f === 3) { /* disputa de 3o lugar criada junto com a final */ }
  }
  // depois de cada dia da Copa: fecha a fase quando todos os jogos dela acabaram
  function avancarCopa(S) {
    const cp = S.selecao.copa; if (!cp || cp.campeao) return;
    if (cp.fase === "grupos") { if (cp.jogos.every(g => g.jogado)) { montarMata(S); brasilNaCopa(S); } return; }
    const f = cp.mata.length - 1, rodada = cp.jogos.filter(g => g.k === f);
    if (!rodada.length || !rodada.every(g => g.jogado)) return;
    const venc = rodada.sort((a, b) => a.slot - b.slot).map(vencedor);
    if (f === 4) {
      const ter = cp.jogos.find(g => g.k === "3");
      if (ter && !ter.jogado) return;
      cp.campeao = venc[0]; cp.vice = rodada[0].m === cp.campeao ? rodada[0].v : rodada[0].m;
      fimCopa(S);
      return;
    }
    cp.mata.push(venc);
    if (f === 3) {   // semifinais jogadas: final e disputa de 3o lugar
      const perd = rodada.map(g => (vencedor(g) === g.m ? g.v : g.m));
      cp.jogos.push({ id: `copa${cp.ano}-3o`, data: `${cp.ano}-07-18`, comp: "COPA", fase: "Disputa de 3º lugar", k: "3", m: perd[0], v: perd[1], neutro: true, unico: true, jogado: false });
    }
    criarRodadaMata(S, f + 1);
    brasilNaCopa(S);
  }
  // o Brasil caiu? libera os convocados e registra
  function brasilNaCopa(S) {
    const sel = S.selecao, cp = sel.copa;
    const vivo = cp.mata.length ? cp.mata[cp.mata.length - 1].includes("BRA") : cp.grupos.some(g => g.includes("BRA"));
    const temJogo = cp.jogos.some(g => !g.jogado && (g.m === "BRA" || g.v === "BRA"));
    if (!vivo && !temJogo && !cp.brasilFora && cp.grupos.some(g => g.includes("BRA"))) {
      cp.brasilFora = cp.fase;
      const w = sel.conv[cp.ano + "-copa"];
      if (w) { w.fim = S.data; for (const id of w.ids) if (S.jogadores[id] && S.jogadores[id].conv) S.jogadores[id].conv.fim = S.data; }
      const ult = cp.jogos.filter(g => doBR(g) && g.jogado).pop();
      const fase = !ult || ult.grupo != null ? "na fase de grupos" : `na ${ult.fase.toLowerCase()}`;
      MB.noticia(S, "temporada", `Brasil eliminado ${fase} da Copa`, `A Seleção se despede do Mundial de ${cp.ano}. Os jogadores voltam aos clubes.`);
      cp.brasilCaiu = fase;
    }
  }
  function fimCopa(S) {
    const sel = S.selecao, cp = sel.copa;
    const br = cp.campeao === "BRA";
    const res = br ? "campeão" : cp.vice === "BRA" ? "vice-campeão" : cp.brasilCaiu ? `eliminado ${cp.brasilCaiu}` : cp.grupos.some(g => g.includes("BRA")) ? "3º ou 4º lugar" : "não disputou";
    sel.hist.unshift({ ano: cp.ano, comp: "Copa do Mundo", txt: `${res}${souTecnico(S) ? " (com você)" : ` (técnico ${sel.tec.nome})`}; campeão: ${nomeN(cp.campeao)}` });
    if (br && souTecnico(S) && S.tecnico && S.tecnico.titulos) S.tecnico.titulos.push(`Copa do Mundo ${cp.ano}`);
    MB.noticia(S, "temporada", br ? `BRASIL CAMPEÃO DO MUNDO!` : `${nomeN(cp.campeao)} é campeã do mundo`,
      `A final de ${cp.ano}: ${(() => { const f = cp.jogos.find(g => g.k === 4); return f ? `${nomeN(f.m)} ${f.gm} x ${f.gv} ${nomeN(f.v)}${f.pm != null ? ` (${f.pm} x ${f.pv} nos pênaltis)` : ""}` : ""; })()}. O Brasil terminou ${res}.`);
    const w = sel.conv[cp.ano + "-copa"];
    if (w) for (const id of w.ids) if (S.jogadores[id] && S.jogadores[id].conv) S.jogadores[id].conv.fim = S.data;
    // a CBF avalia o trabalho
    const quartas = cp.mata.length >= 3 && cp.mata[2].includes("BRA"), semi = cp.mata.length >= 4 && cp.mata[3].includes("BRA");
    if (!br) {
      if (souTecnico(S)) { if (!quartas) trocarTecnico(S, `A eliminação ${cp.brasilCaiu || ""} na Copa custou o cargo.`, true); }
      else if (!semi || MB.rnd() < 0.7) trocarTecnico(S, `Depois da Copa, a CBF decidiu mudar o comando da Seleção.`, false);
    }
  }

  // ---------------- tecnico: troca, convite e saida ----------------
  const majors = S => (S.tecnico && S.tecnico.titulos || []).filter(t => /Série A|Libertadores|Copa do Brasil|Copa do Mundo/.test(t)).length;
  function trocarTecnico(S, motivo, demitido) {
    const sel = S.selecao;
    if (souTecnico(S)) {
      sel.tec = { tipo: "ia", nome: MB.pick(TEC_IA.filter(n => n !== sel.tec.nome)), desde: S.ano };
      MB.mensagem(S, "CBF", "Você não é mais o técnico da Seleção", `${motivo} A CBF agradece o trabalho. ${sel.tec.nome} assume a Seleção. Seu cargo no clube não muda.`);
      MB.noticia(S, "demissao", `CBF troca o técnico da Seleção`, `${S.tecnico.nome} deixa a Seleção. ${sel.tec.nome} é o novo técnico.`);
      return;
    }
    const antigo = sel.tec.nome;
    sel.tec = { tipo: "ia", nome: MB.pick(TEC_IA.filter(n => n !== antigo)), desde: S.ano };
    if (majors(S) >= 1 && !sel.convite && S.clubeId != null) {
      sel.convite = { data: S.data, ate: MB.addDias(S.data, 10) };
      sel.tec.interino = true;
      MB.mensagem(S, "CBF", "Convite para comandar a Seleção Brasileira",
        `${motivo} ${antigo} deixou o cargo, e a CBF quer você. O cargo é acumulado com o clube: você convoca 26 jogadores para cada Data FIFA e comanda os jogos das Eliminatórias, os amistosos e a Copa do Mundo. Resultado ruim custa o cargo na Seleção, não no clube. Responda em até 10 dias; ${sel.tec.nome} fica como interino.`,
        { tipo: "selecao", ate: sel.convite.ate });
    } else MB.noticia(S, "demissao", `${antigo} deixa a Seleção`, `${motivo} ${sel.tec.nome} é o novo técnico.`);
  }
  MB.responderSelecao = (S, aceita) => {
    const sel = MB.garantirSelecao(S);
    const m = S.caixaEntrada.find(x => x.acao && x.acao.tipo === "selecao" && !x.acao.feito);
    if (!sel.convite) return { msg: "O convite não está mais de pé." };
    if (m) { m.acao.feito = true; m.acao.resp = aceita ? "sim" : "nao"; m.lida = true; }
    sel.convite = null;
    if (aceita) {
      sel.tec = { tipo: "usuario", desde: S.ano };
      sel.lista = MB.sugestaoConvocacao(S);
      MB.noticia(S, "chegada", `${S.tecnico.nome} é o novo técnico da Seleção`, `${S.tecnico.nome} acumula o cargo com o ${S.clubes[S.clubeId].curto}.`);
      return { msg: "Você é o técnico da Seleção. A convocação está na tela Seleção." };
    }
    sel.tec.interino = false;
    MB.noticia(S, "chegada", `${sel.tec.nome} é efetivado na Seleção`, `Depois da recusa de ${S.tecnico.nome}, a CBF efetivou o interino.`);
    return { msg: "Convite recusado." };
  };
  MB.sairSelecao = S => { if (!souTecnico(S)) return { msg: "" }; trocarTecnico(S, "Você pediu para sair.", false); return { msg: "Você deixou a Seleção." }; };
  MB._trocarTecnicoSel = trocarTecnico;   // testes

  // queda de rendimento: 6 jogos com menos de 40% dos pontos derruba o tecnico da IA
  function avaliarTecnico(S) {
    const sel = S.selecao, ult = MB.jogosBR(S).filter(g => g.jogado && g.comp !== "COPA").slice(-6);
    if (ult.length < 6 || souTecnico(S)) return;
    const pts = ult.reduce((s, g) => { const br = g.m === "BRA" ? [g.gm, g.gv] : [g.gv, g.gm]; return s + (br[0] > br[1] ? 3 : br[0] === br[1] ? 1 : 0); }, 0);
    if (pts / 18 < 0.4 && S.ano - sel.tec.desde >= 1) trocarTecnico(S, `Com ${pts} pontos nos últimos seis jogos, ${sel.tec.nome} caiu.`, false);
  }

  function depoisDoJogoBR(S, g) {
    const br = g.m === "BRA" ? [g.gm, g.gv] : [g.gv, g.gm], adv = nomeN(g.m === "BRA" ? g.v : g.m);
    const res = br[0] > br[1] ? "vence" : br[0] < br[1] ? "perde para" : "empata com";
    const art = (g.gols || []).filter(x => x.t === (g.m === "BRA" ? 0 : 1)).map(x => `${x.n} ${x.min}'`).join(", ");
    for (const m of S.caixaEntrada) if (m.acao && m.acao.tipo === "seljogo" && m.acao.id === g.id) { m.acao.feito = true; m.lida = true; }
    MB.noticia(S, "jogo", `Brasil ${res} ${adv === "Estados Unidos" ? "os " : ""}${adv}: ${nomeN(g.m)} ${g.gm} x ${g.gv} ${nomeN(g.v)}${g.pm != null ? ` (${g.pm} x ${g.pv} nos pênaltis)` : ""}`,
      `${g.fase}${g.comp === "ELI" ? " das Eliminatórias" : g.comp === "COPA" ? ` da Copa do Mundo ${g.data.slice(0, 4)}` : ""}. ${art ? "Gols do Brasil: " + art + "." : ""}`, { selecao: true });
  }

  // ---------------- dia a dia ----------------
  function jogarDiaSel(S) {
    const sel = S.selecao, hoje = S.data;
    const lst = [];
    if (sel.elim && !sel.elim.fim) lst.push(...sel.elim.jogos.filter(g => !g.jogado && g.data <= hoje));
    if (sel.copa && !sel.copa.campeao) lst.push(...sel.copa.jogos.filter(g => !g.jogado && g.data <= hoje));
    lst.push(...sel.jogos.filter(g => !g.jogado && g.data <= hoje && g.comp === "AMI"));
    const vistos = new Set();
    for (const g of lst) {
      if (vistos.has(g.id)) continue; vistos.add(g.id);
      if (g.m === "BRA" || g.v === "BRA") simularBrasil(S, g); else rapido(g);
    }
    if (sel.elim && !sel.elim.fim && sel.elim.jogos.every(g => g.jogado)) fecharElim(S);
    if (sel.copa && sel.copa.ano === +S.data.slice(0, 4)) for (let i = 0; i < 6; i++) { const f0 = sel.copa.fase, m0 = sel.copa.mata.length; avancarCopa(S); if (sel.copa.campeao || (sel.copa.fase === f0 && sel.copa.mata.length === m0)) break; }
  }
  function diaSelecao(S) {
    const sel = MB.garantirSelecao(S), ano = +S.data.slice(0, 4);
    // Eliminatorias: criadas na primeira janela de setembro do ciclo
    for (const Y of [ano + 3, ano + 2, ano + 1]) if (anoCopa(Y) && (!sel.elim || sel.elim.copa !== Y) && Y >= 2030) {
      const js = janelasElim(Y);
      if (S.data >= MB.addDias(js[0].ini, -14) && S.data <= js[js.length - 1].fim && (!sel.elim || sel.elim.fim)) criarElim(S, Y);
    }
    // Copa do ano: sorteio/grupos em maio, convocacao 12 dias antes de 1/jun
    if (anoCopa(ano) && (!sel.copa || sel.copa.ano !== ano) && S.data >= `${ano}-05-01` && S.data <= `${ano}-06-10`) criarCopa(S, ano);
    const wCopa = { key: ano + "-copa", ini: `${ano}-06-01`, fim: `${ano}-07-19`, n: 0 };
    const jan = janelas(ano).concat(anoCopa(ano) && sel.copa && sel.copa.ano === ano && sel.copa.grupos.some(g => g.includes("BRA")) ? [wCopa] : []);
    for (const w of jan) {
      if (sel.conv[w.key] || S.data > w.fim) continue;
      const dias = (MB.s2d(w.ini) - MB.s2d(S.data)) / 864e5;
      if (souTecnico(S) && dias <= 25 && dias > 12 && !sel.lembrete[w.key]) {
        sel.lembrete[w.key] = true;
        MB.mensagem(S, "CBF", `Convocação até ${MB.fmtData(MB.addDias(w.ini, -12))}`, `A lista para ${w.key.endsWith("copa") ? "a Copa do Mundo" : `a Data FIFA de ${MB.fmtData(w.ini)} a ${MB.fmtData(w.fim)}`} sai em ${MB.fmtData(MB.addDias(w.ini, -12))}. Monte os 26 na tela Seleção; sem lista, vale a sugestão do auxiliar.`);
      }
      if (dias <= 12) {
        convocar(S, w, w.key.endsWith("copa"));
        if (w.key.endsWith("copa") && ano === 2026 && !sel.jogos.some(g => g.id === "sel-prep-2026")) sel.jogos.push({ id: "sel-prep-2026", data: "2026-06-06", comp: "AMI", fase: "Amistoso de preparação", m: "BRA", v: "PAN", neutro: true, janela: w.key, jogado: false });
      }
    }
    // convite com prazo vencido: recusa automatica
    if (sel.convite && S.data > sel.convite.ate) { MB.responderSelecao(S, false); }
    jogarDiaSel(S);
    // depois de cada janela, a CBF avalia
    for (const w of janelas(ano)) if (S.data === w.fim) avaliarTecnico(S);
  }

  MB._diaSelecao = diaSelecao; MB._prepSel = prepararMotor; MB._limparSel = limparTemp;   // testes
  const fimOrig = MB.fimDoDia;
  MB.fimDoDia = function (S) {
    try { diaSelecao(S); } catch (e) { console.error("selecao", e); limparTemp(S); }
    const r = fimOrig.apply(this, arguments);
    // amanha (ja e "hoje") tem jogo do Brasil com o usuario no comando: mensagem com acao, que faz o avancar parar
    try {
      const g = MB.jogoSelHoje(S);
      if (g && S.selecao.avisado !== g.id) {
        S.selecao.avisado = g.id; MB._irSelecao = true;
        MB.mensagem(S, "CBF", `Hoje tem jogo da Seleção: ${nomeN(g.m)} x ${nomeN(g.v)}`,
          `${g.fase}${g.comp === "ELI" ? " das Eliminatórias" : g.comp === "COPA" ? " da Copa do Mundo" : ""}. Comande o time ao vivo ou deixe com o auxiliar.`, { tipo: "seljogo", id: g.id });
      }
    } catch (e) { console.error("selecao", e); }
    return r;
  };
  // jogo do Brasil hoje com o usuario no comando: o dia para uma vez
  MB.jogoSelHoje = S => S.selecao && souTecnico(S) ? MB.jogosBR(S).find(g => !g.jogado && g.data === S.data) || null : null;
  const avOrig = MB.avancar;
  MB.avancar = function (S) {
    try {
      const g = MB.jogoSelHoje(S);
      if (g && S.selecao.avisado !== g.id) {
        S.selecao.avisado = g.id; MB._irSelecao = true;
        return { tipo: "parada", motivo: `Hoje tem jogo da Seleção: ${nomeN(g.m)} x ${nomeN(g.v)}. Jogue na tela Seleção (se continuar, o auxiliar comanda).` };
      }
    } catch (e) { console.error("selecao", e); }
    return avOrig.apply(this, arguments);
  };
  const dispOrig = MB.disponivel;
  MB.disponivel = function (j) { return MB._jogoSel ? !!j && !(j.lesao > 0) : dispOrig.apply(this, arguments); };
  const ntOrig = MB.novaTemporada;
  MB.novaTemporada = function (S) { const r = ntOrig.apply(this, arguments); try { MB.garantirSelecao(S); } catch (e) { console.error("selecao", e); } return r; };
  const cmOrig = MB.criarMundo;
  MB.criarMundo = function () { const S = cmOrig.apply(this, arguments); try { if (S) MB.garantirSelecao(S); } catch (e) { console.error("selecao", e); } return S; };

  // ---------------- jogar ao vivo (tela de partida) ----------------
  MB.jogarSelecaoAoVivo = S => {
    const g = MB.jogoSelHoje(S); if (!g) return false;
    const jg = prepararMotor(S, g, true);
    const ladoBR = g.m === "BRA" ? 0 : 1;
    const ctx = { clubeId: S.clubeId, fin: MB.finalizarPartida, dep: MB.depoisDoMeuJogo };
    S.clubeId = ladoBR === 0 ? jg.m : jg.v;
    const restaurar = () => { S.clubeId = ctx.clubeId; MB.finalizarPartida = ctx.fin; MB.depoisDoMeuJogo = ctx.dep; MB._jogoSel = false; };
    MB.finalizarPartida = (S2, P) => { registrar(S2, g, P); jg.gm = g.gm; jg.gv = g.gv; if (g.pm != null) { jg.pm = g.pm; jg.pv = g.pv; } };
    MB.depoisDoMeuJogo = () => {
      restaurar();
      try { depoisDoJogoBR(S, g); jogarDiaSel(S); } catch (e) { console.error("selecao", e); }
      if (g.k === 4 && vencedor(g) === "BRA" && MB.audio && MB.audio.fogos) MB.audio.fogos(true);
      setTimeout(() => { const b = document.getElementById("pj-col"); if (b) b.remove(); }, 0);   // sem coletiva do clube
      return "ok";
    };
    try { MB.partida.iniciar(S, jg); } catch (e) { restaurar(); limparTemp(S); throw e; }
    return true;
  };

  // ---------------- tela ----------------
  if (!T) return;
  const escN = (c, sz = 16) => `<span class="sel-band" style="width:${sz}px;height:${Math.round(sz * 0.7)}px;background:linear-gradient(90deg,${NAC[c] ? NAC[c][4] : "#888"} 50%,${NAC[c] ? NAC[c][5] : "#ccc"} 50%)"></span>`;
  const linhaJogo = g => `<tr><td class="peq suave">${MB.fmtData(g.data)}</td><td class="peq">${MB.esc(g.fase)}</td><td class="num">${escN(g.m)} ${MB.esc(nomeN(g.m))}</td>
    <td class="num"><b>${g.jogado ? `${g.gm} x ${g.gv}${g.pm != null ? ` <span class="suave">(${g.pm}x${g.pv})</span>` : ""}` : "x"}</b></td><td>${MB.esc(nomeN(g.v))} ${escN(g.v)}</td></tr>`;
  const tabelaHtml = (rows, marca) => `<table class="tabela"><thead><tr><th></th><th>Seleção</th><th class="num">P</th><th class="num">J</th><th class="num">V</th><th class="num">E</th><th class="num">D</th><th class="num">SG</th></tr></thead><tbody>
    ${rows.map((x, i) => `<tr class="${x.c === "BRA" ? "meu" : ""} ${marca ? marca(i, x) : ""}"><td>${i + 1}</td><td>${escN(x.c)} ${MB.esc(nomeN(x.c))}</td><td class="num"><b>${x.p}</b></td><td class="num">${x.j}</td><td class="num">${x.v}</td><td class="num">${x.e}</td><td class="num">${x.d}</td><td class="num">${x.gp - x.gc}</td></tr>`).join("")}</tbody></table>`;

  T.selecao = () => {
    const s = MB.app.S, sel = MB.garantirSelecao(s), eu = souTecnico(s);
    const ano = +s.data.slice(0, 4);
    const prox = janelas(ano).concat(janelas(ano + 1)).concat(anoCopa(ano) ? [{ key: ano + "-copa", ini: `${ano}-06-01`, fim: `${ano}-07-19` }] : []).filter(w => w.fim >= s.data).sort((a, b) => (a.ini < b.ini ? -1 : 1))[0];
    const fechada = prox && sel.conv[prox.key];
    const hoje = MB.jogoSelHoje(s);
    const jogos = MB.jogosBR(s);
    const passados = jogos.filter(g => g.jogado).slice(-8), futuros = jogos.filter(g => !g.jogado).slice(0, 6);
    const lista = new Set(eu ? (sel.lista || []) : (fechada ? fechada.ids : MB.sugestaoConvocacao(s)));
    const cand = MB.convocaveis(s);
    const grupos = [["Goleiros", ["GOL"]], ["Defensores", ["ZAG", "LD", "LE"]], ["Meio-campistas", ["VOL", "MC", "MEI"]], ["Atacantes", ["PD", "PE", "ATA"]]];
    const listaHtml = grupos.map(([n, ps]) => {
      const js = cand.filter(j => ps.includes(j.p)).slice(0, ps.length === 1 ? 8 : 18);
      return `<h4 style="margin:10px 0 4px">${n} <span class="suave peq">(${js.filter(j => lista.has(j.id)).length})</span></h4><table class="tabela peq">${js.map(j => `<tr class="${lista.has(j.id) ? "meu" : ""}">
        ${eu && !fechada ? `<td><input type="checkbox" data-conv="${j.id}" ${lista.has(j.id) ? "checked" : ""}></td>` : `<td>${lista.has(j.id) ? "✓" : ""}</td>`}
        <td><span class="pos ${j.p}">${j.p}</span></td><td class="clicavel" onclick="MB.telas.jogador(${j.id})">${MB.esc(j.n)}</td><td>${s.clubes[j.c] ? MB.esc(s.clubes[j.c].curto) : ""}</td><td class="num">${j.i}</td><td class="num"><b>${MB.ovr(j)}</b></td>
        <td class="num suave">${j.sel ? `${j.sel.j} j, ${j.sel.g} g` : ""}</td><td class="peq txt-desce">${j.lesao > 0 ? "lesionado" : ""}</td></tr>`).join("")}</table>`;
    }).join("");
    const elim = sel.elim, cp = sel.copa && sel.copa.ano === ano ? sel.copa : null;
    const cab = `<div class="card"><div style="display:flex;justify-content:space-between;align-items:center;gap:12px;flex-wrap:wrap">
      <div><h3 style="margin:0">${escN("BRA", 22)} Seleção Brasileira</h3><p class="peq" style="margin:4px 0 0">Técnico: <b>${eu ? MB.esc(s.tecnico.nome) + " (você)" : MB.esc(sel.tec.nome) + (sel.tec.interino ? " (interino)" : "")}</b>
        ${prox ? ` · próxima ${prox.key.endsWith("copa") ? "Copa do Mundo" : "Data FIFA"}: ${MB.fmtData(prox.ini)} a ${MB.fmtData(prox.fim)}${fechada ? " (lista fechada)" : ` · convocação em ${MB.fmtData(MB.addDias(prox.ini, -12))}`}` : ""}</p></div>
      <div>${hoje ? `<button class="btn grande" onclick="MB.telas.selJogar(true)">Jogar ${MB.esc(nomeN(hoje.m))} x ${MB.esc(nomeN(hoje.v))}</button> <button class="btn sec" onclick="MB.telas.selJogar(false)">Auxiliar comanda</button>` : ""}
        ${eu ? `<button class="btn sec" onclick="MB.telas.selSair()">Deixar a Seleção</button>` : ""}</div></div>
      ${!eu ? `<p class="peq suave" style="margin:8px 0 0">${sel.convite ? "Há um convite da CBF na sua caixa de entrada." : "A CBF procura técnicos campeões (Série A, Copa do Brasil ou Libertadores) quando troca o comando da Seleção: depois de uma Copa, de uma campanha ruim ou de uma eliminação."}</p>` : ""}</div>`;
    const convCard = `<div class="card"><h3>${eu && !fechada ? `Convocação: <span id="sel-n">${lista.size}</span>/26` : fechada ? "Convocados" : "Provável lista (sugestão do auxiliar)"}</h3>
      ${eu && !fechada ? `<div style="display:flex;gap:8px;flex-wrap:wrap;margin-bottom:6px"><button class="btn sec" onclick="MB.telas.selSugestao()">Sugestão do auxiliar</button>
        <label class="peq">Formação <select id="sel-form">${Object.keys(MB.FORMACOES).map(f => `<option ${f === sel.tatica.form ? "selected" : ""}>${f}</option>`).join("")}</select></label>
        <span class="peq suave">Marque 26 nomes. A lista é enviada sozinha no dia da convocação.</span></div>` : ""}${listaHtml}</div>`;
    const jogosCard = `<div class="card"><h3>Jogos</h3>${futuros.length || passados.length ? `<table class="tabela">${futuros.concat(passados.reverse()).map(linhaJogo).join("")}</table>` : '<p class="peq suave">Nenhum jogo marcado. Os jogos aparecem na convocação de cada Data FIFA.</p>'}</div>`;
    const elimCard = elim ? `<div class="card"><h3>Eliminatórias para a Copa de ${elim.copa}</h3>${tabelaHtml(MB.tabelaElim(s), (i, x) => (SEDES[elim.copa] || []).includes(x.c) ? "suave" : "")}
      <p class="peq suave">${elim.copa === 2030 ? "Argentina, Uruguai e Paraguai já estão na Copa. Das outras sete, três vão direto e a quarta vai à repescagem." : "Seis vão direto; o sétimo vai à repescagem."}</p></div>` : "";
    const copaCard = cp ? `<div class="card"><h3>Copa do Mundo ${cp.ano}${cp.campeao ? `: campeão ${MB.esc(nomeN(cp.campeao))}` : ` · ${MB.esc(cp.fase === "grupos" ? "fase de grupos" : cp.fase)}`}</h3>
      <div class="sel-grupos">${cp.grupos.map((g, gi) => `<div><h4>Grupo ${"ABCDEFGHIJKL"[gi]}</h4><table class="tabela peq">${MB.tabelaGrupo(s, gi).map((x, i) => `<tr class="${x.c === "BRA" ? "meu" : ""}"><td>${i + 1}</td><td>${escN(x.c, 14)} ${MB.esc(nomeN(x.c))}</td><td class="num"><b>${x.p}</b></td><td class="num">${x.gp - x.gc}</td></tr>`).join("")}</table></div>`).join("")}</div>
      ${cp.mata.length ? `<h4>Mata-mata</h4><table class="tabela">${cp.jogos.filter(g => g.k != null).map(linhaJogo).join("")}</table>` : ""}</div>` : "";
    const histCard = sel.hist.length ? `<div class="card"><h3>Histórico</h3><table class="tabela peq">${sel.hist.map(h => `<tr><td>${h.ano}</td><td>${MB.esc(h.comp)}</td><td>${MB.esc(h.txt)}</td></tr>`).join("")}</table></div>` : "";
    MB.ui.tela(`<h1>Seleção</h1>${cab}<div class="grade" style="grid-template-columns:minmax(0,1.25fr) minmax(0,1fr)"><div>${convCard}</div><div>${jogosCard}${copaCard}${elimCard}${histCard}</div></div>`);
    document.querySelectorAll("[data-conv]").forEach(cb => cb.onchange = () => {
      const id = +cb.dataset.conv, L = new Set(sel.lista || []);
      if (cb.checked) { if (L.size >= 26) { cb.checked = false; return MB.ui.aviso("A lista já tem 26 nomes."); } L.add(id); } else L.delete(id);
      sel.lista = [...L]; const n = document.getElementById("sel-n"); if (n) n.textContent = L.size;
      cb.closest("tr").classList.toggle("meu", cb.checked);
    });
    const f = document.getElementById("sel-form"); if (f) f.onchange = () => { sel.tatica.form = f.value; MB.app.salvarAuto(); };
  };
  T.selSugestao = () => { const s = MB.app.S; s.selecao.lista = MB.sugestaoConvocacao(s); MB.app.salvarAuto(); T.selecao(); };
  T.selJogar = vivo => {
    const s = MB.app.S;
    if (vivo) { MB.jogarSelecaoAoVivo(s); return; }
    const g = MB.jogoSelHoje(s); if (!g) return;
    simularBrasil(s, g); MB.app.salvarAuto();
    MB.ui.aviso(`${nomeN(g.m)} ${g.gm} x ${g.gv} ${nomeN(g.v)}${g.pm != null ? ` (pên. ${g.pm} x ${g.pv})` : ""}`); T.selecao();
  };
  T.selSair = () => { if (!confirm("Deixar o comando da Seleção?")) return; const r = MB.sairSelecao(MB.app.S); MB.app.salvarAuto(); MB.ui.aviso(r.msg); T.selecao(); };
  // convite na caixa de entrada
  const acaoAnt = T.acaoExtra;
  T.acaoExtra = (s, m) => {
    const prev = acaoAnt ? acaoAnt(s, m) : "";
    if (m.acao && m.acao.tipo === "seljogo") {
      const g = MB.jogoSelHoje(s);
      if (m.acao.feito || !g || g.id !== m.acao.id) return prev + '<p class="peq suave">Jogo encerrado.</p>';
      return prev + `<div style="display:flex;gap:10px;margin-top:8px"><button class="btn" onclick="MB.telas.selJogar(true)">Jogar ao vivo</button><button class="btn sec" onclick="MB.telas.selJogar(false)">Auxiliar comanda</button></div>`;
    }
    if (!m.acao || m.acao.tipo !== "selecao") return prev;
    if (m.acao.feito) return prev + `<p class="peq suave">${m.acao.resp === "sim" ? "Convite aceito." : "Convite recusado."}</p>`;
    return prev + `<div style="display:flex;gap:10px;margin-top:8px"><button class="btn" onclick="MB.telas.selResp(true)">Aceitar (acumular com o clube)</button><button class="btn sec" onclick="MB.telas.selResp(false)">Recusar</button></div>`;
  };
  T.selResp = sim => { const r = MB.responderSelecao(MB.app.S, sim); MB.app.salvarAuto(); MB.app.atualizarMenu(); MB.ui.aviso(r.msg); if (sim) MB.app.irPara("selecao"); else T.caixa(); };

  if (MB.app) {
    const irOrig = MB.app.irPara;
    MB.app.irPara = k => {
      if (k === "caixa" && MB._irSelecao) { MB._irSelecao = false; k = "selecao"; }
      if (k === "selecao") { if (MB.partida.emAndamento()) return MB.ui.aviso("A partida está em andamento."); irOrig("selecao"); T.selecao(); return; }
      irOrig(k);
    };
    const menuOrig = MB.app.atualizarMenu;
    MB.app.atualizarMenu = () => {
      menuOrig();
      const ref = document.querySelector('#menu button[data-k="tabelas"]');
      if (!ref || document.querySelector('#menu button[data-k="selecao"]')) return;
      const b = document.createElement("button");
      b.dataset.k = "selecao"; b.className = MB.app.atual === "selecao" ? "ativo" : "";
      b.innerHTML = `<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M12 3l8 3v6c0 4.5-3.4 8-8 9-4.6-1-8-4.5-8-9V6z"/><path d="M12 8l1.2 2.4 2.6.4-1.9 1.8.5 2.6L12 14l-2.4 1.2.5-2.6-1.9-1.8 2.6-.4z"/></svg><span>Seleção</span>`;
      b.onclick = () => MB.app.irPara("selecao");
      ref.after(b);
    };
  }
})();
