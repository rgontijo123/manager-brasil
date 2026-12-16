// Campeonatos estaduais: janeiro a marco, antes do Brasileirao
// Paulistao no formato do regulamento da FPF (16 clubes, turno unico, 8 para as quartas,
// quartas/semi/final em ida e volta com a melhor campanha decidindo em casa; 2 rebaixados).
// Demais estaduais: turno unico (ou turno e returno, se forem poucos clubes), semifinal e final em ida e volta.
var MB = globalThis.MB = globalThis.MB || {};

(() => {
  // estado de cada clube da base (ids do banco de dados)
  const UF = {
    SP: [2727, 8542, 9442, 5473, 1818, 7408, 1788, 3998, 8062, 4647, 5478, 8278, 8948, 4975, 5390, 9002],
    RJ: [4058, 4092, 1663, 1783, 8697, 1364, 8053], MG: [1016, 2833, 660, 3488, 10191, 5412],
    RS: [4586, 5396, 5689, 2309, 1186, 1841, 2822, 8060, 1090], PR: [1021, 2733, 8308, 6725, 8444, 2267, 6150],
    SC: [2412, 1075, 2802, 4021, 1950, 5636, 7079], GO: [4465, 1007, 2654, 706, 775, 2076],
    CE: [2318, 4132, 3999, 7608, 5434], PE: [8505, 7792, 5731, 544], BA: [1227, 2552, 7774, 10113],
    AL: [2077, 2087, 147], PB: [1786, 7499], RN: [56, 663], SE: [2696, 5466], PA: [8642, 9475], AM: [10529, 7107, 10023],
    MA: [10024, 7072], PI: [9590, 8088], MT: [3835, 7416], DF: [1843], MS: [10508], ES: [11102, 11123], TO: [7312],
  };
  // clubes do interior que completam cada estadual: [nome, curto, cor1, cor2, cidade]
  // participantes do Paulistao Serie A1 (Federacao Paulista de Futebol): ids da base + clubes criados abaixo
  const A1_IDS = [1788, 2727, 3998, 8062, 4647, 7408, 8542, 9002, 1818, 5473, 8278, 9442];
  const A1_NOVOS = ["Capivariano", "Juventus", "Noroeste", "Primavera"];
  // atletas inscritos na FPF (apelido|idade)
  const ELENCO_FPF = {
    Capivariano: "ANTONIO|18;BAIANINHO|27;CARLOS EDUARDO|25;CAUA VICTOR|18;DANIEL|19;ERIVALDO|20;GABRIEL PARIS|22;GUILHERME|27;GUSTAVO|18;JOÃO VICTOR|23;KAIQUE|20;KAYKY|20;LEONAN|26;LUCAS MARANHO|20;LUCAS MARUCAS|18;LUCAS RABELLO|19;LUIZ FELIPE|19;MARANHAO|21;MATHEUS|26;MURILLO|18;NOUSSAIR JILAL|19;OCTAVIO|25;PABLO VICTOR|18;RAVA|29;RICARDO|23;VINICIUS POPÓ|25;WENDEL|30;WILLIAM|20",
    Noroeste: "BRUNO|31;CARIOCA|17;CAUÃ AGUIAR|25;CUNHA|32;DANYLO ANDREY|17;DIOGO|16;DIOGO SILVA|40;ELICLEY|27;GABRIEL SILVA|18;IGOR|23;JOAO VITOR|23;MARLYSON|28;MAYCON|28;PACHECO|35;PAULO ALMEIDA|29;PEDRO|28;RENAN|23",
  };
  const titulo = t => t.toLowerCase().replace(/(^|\s)(\S)/g, (m, a, b) => a + b.toUpperCase()).replace(/\b(De|Da|Do|Dos|Das|E)\b/g, x => x.toLowerCase());
  const INTERIOR = {
    SP: [["Capivariano Futebol Clube", "Capivariano", "#c8102e", "#000000", "Carlos Colnaghi"], ["Clube Atlético Juventus", "Juventus", "#7a1f3d", "#ffffff", "Rua Javari"],
      ["Esporte Clube Noroeste", "Noroeste", "#c8102e", "#ffffff", "Alfredo de Castro"], ["Esporte Clube Primavera", "Primavera", "#1d3f8f", "#ffffff", "Ítalo Mário Limongi"]],
    RJ: [["Bangu Atlético Clube", "Bangu", "#c8102e", "#ffffff", "Moça Bonita"], ["Madureira Esporte Clube", "Madureira", "#f2c500", "#1d3f8f", "Conselheiro Galvão"], ["Associação Atlética Portuguesa (RJ)", "Portuguesa (RJ)", "#d52b1e", "#00843d", "Luso-Brasileiro"]],
    MG: [["Pouso Alegre Futebol Clube", "Pouso Alegre", "#f5d000", "#000000", "Manduzão"], ["Uberlândia Esporte Clube", "Uberlândia", "#00843d", "#ffffff", "Parque do Sabiá"], ["Esporte Clube Democrata (GV)", "Democrata (GV)", "#000000", "#ffffff", "Mamudão"], ["Villa Nova Atlético Clube", "Villa Nova (MG)", "#c8102e", "#ffffff", "Castor Cifuentes"]],
    RS: [["Esporte Clube Pelotas", "Pelotas", "#f5d000", "#1d3f8f", "Boca do Lobo"]],
    PR: [["Paraná Clube", "Paraná", "#1d3f8f", "#c8102e", "Vila Capanema"], ["Rio Branco Sport Club (PR)", "Rio Branco (PR)", "#000000", "#ffffff", "Gigante do Itiberê"], ["Azuriz Futebol Clube", "Azuriz", "#1d6fd1", "#ffffff", "Os Pioneiros"]],
    SC: [["Hercílio Luz Futebol Clube", "Hercílio Luz", "#c8102e", "#ffffff", "Aníbal Torres Costa"], ["Barra Futebol Clube", "Barra (SC)", "#1d3f8f", "#ffffff", "Sesc Itaguaçu"], ["Esporte Clube Concórdia", "Concórdia", "#c8102e", "#000000", "Domingos Machado de Lima"]],
    GO: [["Goianésia Esporte Clube", "Goianésia", "#1d3f8f", "#ffffff", "Valdeir José de Oliveira"], ["Inhumas Esporte Clube", "Inhumas", "#00843d", "#ffffff", "Zico Brandão"]],
    CE: [["Caucaia Esporte Clube", "Caucaia", "#00843d", "#000000", "Raimundão"], ["Maracanã Esporte Clube", "Maracanã (CE)", "#c8102e", "#ffffff", "Almir Dutra"], ["Horizonte Futebol Clube", "Horizonte", "#00843d", "#ffffff", "Domingão"]],
    PE: [["Central Sport Club", "Central", "#000000", "#ffffff", "Lacerdão"], ["Afogados da Ingazeira FC", "Afogados", "#1d3f8f", "#ffffff", "Vianão"], ["Maguary Esporte Clube", "Maguary", "#1d6fd1", "#ffffff", "Arena Pernambuco"], ["Petrolina Social Futebol Clube", "Petrolina", "#c8102e", "#ffffff", "Paulo de Souza Coelho"]],
    BA: [["Sociedade Desportiva Juazeirense", "Juazeirense", "#1d3f8f", "#ffffff", "Adauto Moraes"], ["Atlético de Alagoinhas", "Atlético (BA)", "#c8102e", "#ffffff", "Carneirão"], ["Esporte Clube Bahia de Feira", "Bahia de Feira", "#1d3f8f", "#c8102e", "Joia da Princesa"], ["Barcelona de Ilhéus", "Barcelona (BA)", "#1d3f8f", "#c8102e", "Mário Pessoa"]],
    AL: [["Murici Futebol Clube", "Murici", "#1d3f8f", "#ffffff", "José Gomes da Costa"], ["Clube Sociedade Esportiva", "CSE", "#c8102e", "#000000", "Juca Sampaio"], ["Coruripe Futebol Clube", "Coruripe", "#f5d000", "#1d3f8f", "Gerson Amaral"]],
    PB: [["Campinense Clube", "Campinense", "#c8102e", "#000000", "Amigão"], ["Sousa Esporte Clube", "Sousa", "#00843d", "#ffffff", "Marizão"], ["Nacional Atlético Clube (PB)", "Nacional de Patos", "#00843d", "#ffffff", "José Cavalcanti"], ["Serra Branca Esporte Clube", "Serra Branca", "#1d3f8f", "#ffffff", "Perpetão"]],
    RN: [["Potiguar de Mossoró", "Potiguar", "#c8102e", "#ffffff", "Nogueirão"], ["Globo Futebol Clube", "Globo", "#1d3f8f", "#ffffff", "Barretão"], ["Santa Cruz (RN)", "Santa Cruz (RN)", "#c8102e", "#000000", "Mariano Bezerra"], ["Força e Luz", "Força e Luz", "#000000", "#ffffff", "Juvenal Lamartine"]],
    SE: [["Club Sportivo Sergipe", "Sergipe", "#c8102e", "#ffffff", "João Hora"], ["Lagarto Futebol Clube", "Lagarto", "#00843d", "#ffffff", "Barretão (SE)"], ["Falcon Futebol Clube", "Falcon", "#000000", "#f5d000", "Batistão"], ["Associação Desportiva Socorrense", "Socorrense", "#1d3f8f", "#ffffff", "Wellington Elias"]],
    PA: [["Águia de Marabá", "Águia de Marabá", "#1d3f8f", "#ffffff", "Zinho de Oliveira"], ["Tuna Luso Brasileira", "Tuna Luso", "#00843d", "#c8102e", "Souza"], ["Bragantino Clube do Pará", "Bragantino (PA)", "#000000", "#ffffff", "Diogão"], ["Castanhal Esporte Clube", "Castanhal", "#f5d000", "#000000", "Modelão"]],
    AM: [["Nacional Futebol Clube", "Nacional (AM)", "#1d3f8f", "#ffffff", "Carlos Zamith"], ["Fast Clube", "Fast", "#c8102e", "#ffffff", "Arena da Amazônia"], ["São Raimundo Esporte Clube", "São Raimundo (AM)", "#1d3f8f", "#ffffff", "Ismael Benigno"]],
    MA: [["Moto Club de São Luís", "Moto Club", "#c8102e", "#000000", "Nhozinho Santos"], ["IAPE", "IAPE", "#1d3f8f", "#ffffff", "Castelão (MA)"], ["Sociedade Imperatriz de Desportos", "Imperatriz", "#1d3f8f", "#ffffff", "Frei Epifânio"], ["Pinheiro Atlético Clube", "Pinheiro", "#00843d", "#ffffff", "Costa Rodrigues"]],
    PI: [["Fluminense Esporte Clube (PI)", "Fluminense (PI)", "#7a1f3d", "#00843d", "Albertão"], ["Parnahyba Sport Club", "Parnahyba", "#1d3f8f", "#ffffff", "Pedro Alelaf"], ["Piauí Esporte Clube", "Piauí", "#c8102e", "#ffffff", "Lindolfo Monteiro"], ["4 de Julho Esporte Clube", "4 de Julho", "#1d3f8f", "#c8102e", "Deusdeth de Melo"]],
    MT: [["União Esporte Clube", "União (MT)", "#c8102e", "#ffffff", "Engenheiro Luthero Lopes"], ["Luverdense Esporte Clube", "Luverdense", "#00843d", "#f5d000", "Passo das Emas"], ["Clube Esportivo Operário Várzea-Grandense", "Operário (VG)", "#000000", "#ffffff", "Dito Souza"], ["Nova Mutum Esporte Clube", "Nova Mutum", "#00843d", "#ffffff", "Valdir Doilho Wons"]],
    DF: [["Sociedade Esportiva do Gama", "Gama", "#00843d", "#ffffff", "Bezerrão"], ["Ceilândia Esporte Clube", "Ceilândia", "#c8102e", "#000000", "Abadião"], ["Real Brasília Futebol Clube", "Real Brasília", "#1d3f8f", "#f5d000", "Defelê"], ["Capital Clube de Futebol", "Capital (DF)", "#1d3f8f", "#ffffff", "JK"], ["Brasília Futebol Clube", "Brasília", "#c8102e", "#ffffff", "Mané Garrincha"]],
    MS: [["Operário Futebol Clube (MS)", "Operário (MS)", "#000000", "#ffffff", "Morenão"], ["Esporte Clube Comercial (MS)", "Comercial (MS)", "#c8102e", "#ffffff", "Morenão"], ["Ivinhema Futebol Clube", "Ivinhema", "#1d3f8f", "#ffffff", "Saraivão"], ["Novoperário Futebol Clube", "Novoperário", "#000000", "#f5d000", "Jacques da Luz"], ["Dourados Atlético Clube", "Dourados", "#c8102e", "#000000", "Douradão"]],
    ES: [["Rio Branco Atlético Clube (ES)", "Rio Branco (ES)", "#000000", "#ffffff", "Kleber Andrade"], ["Vitória Futebol Clube (ES)", "Vitória (ES)", "#1d3f8f", "#ffffff", "Salvador Costa"], ["Desportiva Ferroviária", "Desportiva", "#7a1f3d", "#ffffff", "Engenheiro Araripe"], ["Real Noroeste Capixaba", "Real Noroeste", "#1d3f8f", "#c8102e", "José Olímpio da Rocha"]],
    TO: [["Palmas Futebol e Regatas", "Palmas", "#1d3f8f", "#f5d000", "Nilton Santos (TO)"], ["Araguaína Futebol e Regatas", "Araguaína", "#c8102e", "#ffffff", "Mirandão"], ["Tocantins Esporte Clube", "Tocantins", "#00843d", "#ffffff", "Ribeirão"], ["Gurupi Esporte Clube", "Gurupi", "#00843d", "#ffffff", "Resendão"], ["Interporto Futebol Clube", "Interporto", "#1d3f8f", "#ffffff", "Ribeirão"]],
  };
  // [id, uf, nome, apelido, tamanho, formato]
  MB.ESTADUAIS = [
    ["PAU", "SP", "Campeonato Paulista", "Paulistão", 16, "paulista"], ["CAR", "RJ", "Campeonato Carioca", "Carioca", 10],
    ["MIN", "MG", "Campeonato Mineiro", "Mineiro", 10], ["GAU", "RS", "Campeonato Gaúcho", "Gauchão", 10],
    ["PAR", "PR", "Campeonato Paranaense", "Paranaense", 10], ["CAT", "SC", "Campeonato Catarinense", "Catarinense", 10],
    ["GOI", "GO", "Campeonato Goiano", "Goianão", 8], ["CEA", "CE", "Campeonato Cearense", "Cearense", 8],
    ["PER", "PE", "Campeonato Pernambucano", "Pernambucano", 8], ["BAI", "BA", "Campeonato Baiano", "Baianão", 8],
    ["ALA", "AL", "Campeonato Alagoano", "Alagoano", 6], ["PBA", "PB", "Campeonato Paraibano", "Paraibano", 6],
    ["POT", "RN", "Campeonato Potiguar", "Potiguar", 6], ["SER", "SE", "Campeonato Sergipano", "Sergipano", 6],
    ["PAE", "PA", "Campeonato Paraense", "Parazão", 6], ["AMA", "AM", "Campeonato Amazonense", "Barezão", 6],
    ["MAR", "MA", "Campeonato Maranhense", "Maranhense", 6], ["PIA", "PI", "Campeonato Piauiense", "Piauiense", 6],
    ["MTO", "MT", "Campeonato Mato-Grossense", "Mato-Grossense", 6], ["BSB", "DF", "Campeonato Brasiliense", "Candangão", 6],
    ["MSU", "MS", "Campeonato Sul-Mato-Grossense", "Estadual do MS", 6], ["CAP", "ES", "Campeonato Capixaba", "Capixabão", 6],
    ["TOC", "TO", "Campeonato Tocantinense", "Tocantinense", 6],
  ];
  MB.EST_IDS = MB.ESTADUAIS.map(e => e[0]);
  for (const [id, , nome, curto, tam, fmt] of MB.ESTADUAIS) {
    MB.COMP_NOMES[id] = nome; MB.COMP_CURTO[id] = curto;
    MB.ZONAS[id] = fmt === "paulista" ? [[1, 8, "z-lib", "Quartas de final"], [tam - 1, tam, "z-reb", "Rebaixamento"]] : [[1, 4, "z-lib", "Semifinal"]];
  }
  MB.ehEstadual = id => MB.EST_IDS.includes(id);
  // "do Campeonato Paulista", "da Copa do Brasil"
  MB.daComp = id => /^(Copa|Liberta|Sul)/.test(MB.COMP_NOMES[id] || "") ? "da" : "do";

  // estado de um clube
  MB.ufDoClube = c => {
    if (c.uf) return c.uf;
    for (const uf in UF) if (UF[uf].includes(c.id)) return (c.uf = uf);
    return null;
  };

  // cria os clubes do interior que faltam (uma vez por save) e completa elencos
  MB.garantirClubesEstaduais = S => {
    let prox = Math.max(900000, ...Object.keys(S.clubes).map(Number)) + 1;
    for (const [, uf, , , tam] of MB.ESTADUAIS) {
      const atuais = Object.values(S.clubes).filter(c => c.pais === "Brasil" && MB.ufDoClube(c) === uf);
      const faltam = (INTERIOR[uf] || []).filter(([, curto]) => !atuais.some(c => c.curto === curto));
      const criar = uf === "SP" ? faltam : faltam.slice(0, Math.max(0, tam - atuais.length));   // SP: os da Serie A1 sempre existem
      for (const [nome, curto, cor1, cor2, estadio] of criar) {
        const id = prox++;
        const rep = MB.rint(1200, 2400);
        S.clubes[id] = { id, nome, curto, div: "E", pais: "Brasil", uf, rep, cor1, cor2, estadio, cap: MB.rint(4, 18) * 1000, tecnico: "", pos_ant: 99,
          caixa: MB.caixaInicial({ rep }), escalacao: null, humano: false, tatica: { form: MB.pick(["4-3-3", "4-4-2", "4-2-3-1"]), estilo: "eq" } };
        const base = (uf === "SP" ? 80 : 58) + MB.rnd() * 14;
        if (ELENCO_FPF[curto]) {
          // elenco inscrito na FPF: nomes e idades reais; posicao e atributos gerados
          const ciclo = ["GOL", "ZAG", "LD", "VOL", "MC", "ATA", "ZAG", "LE", "MEI", "PD", "ATA", "GOL", "ZAG", "VOL", "PE", "MC", "LD", "ZAG", "LE", "ATA", "MEI", "MC", "GOL", "PD", "VOL", "PE", "ATA", "MC"];
          ELENCO_FPF[curto].split(";").forEach((x, k) => {
            const [ap, idade] = x.split("|");
            const j = MB.novoJogador(S, id, ciclo[k % ciclo.length], base * (0.88 + MB.rnd() * 0.24) * (+idade < 19 ? 0.9 : 1), +idade);
            j.n = titulo(ap); j.fpf = true;
          });
        } else {
          const minimo = { GOL: 2, ZAG: 4, LD: 2, LE: 2, VOL: 2, MC: 3, MEI: 2, PD: 1, PE: 1, ATA: 3 };
          for (const p in minimo) for (let k = 0; k < minimo[p]; k++) MB.novoJogador(S, id, p, base * (0.9 + MB.rnd() * 0.2), MB.rint(19, 33));
        }
      }
    }
    // clubes da Serie D (e os do interior) precisam de elenco completo para o estadual
    for (const c of Object.values(S.clubes)) if ((c.div === "D" || c.div === "E") && MB.elenco(S, c.id).length < 20) MB.completarElenco(S, c.id);
  };

  // 21 datas (domingos e quartas) a partir de meados de janeiro, pulando as quartas da Copa do Brasil
  // calendario 2026 da CBF: estaduais em 11 datas, de 11/jan a 8/mar (domingos, mais as quartas 14 e 21/jan,
  // que ainda nao tem Brasileirao). Nos anos seguintes, o mesmo desenho no mesmo dia da semana.
  MB.datasEstaduais = ano => {
    const dia = (m, wd) => { let d = `${ano}-${m}`; while (MB.diaSemana(d) !== wd) d = MB.addDias(d, 1); return d; };
    return [dia("01-11", 0), dia("01-14", 3), dia("01-18", 0), dia("01-21", 3), dia("01-25", 0), dia("02-01", 0), dia("02-08", 0),
      dia("02-15", 0), dia("02-22", 0), dia("03-01", 0), dia("03-08", 0)];
  };

  MB.criarEstaduais = (S, datas) => {
    MB.garantirClubesEstaduais(S);
    for (const [id, uf, nome, , tam, fmt] of MB.ESTADUAIS) {
      // os maiores do estado (os da Serie A/B/C sempre entram)
      let cand = Object.values(S.clubes).filter(c => c.pais === "Brasil" && MB.ufDoClube(c) === uf)
        .sort((a, b) => ("ABCDE".indexOf(a.div) - "ABCDE".indexOf(b.div)) || b.rep - a.rep).slice(0, tam).map(c => c.id);
      if (fmt === "paulista") {
        if (S.pauProx) { S.pauA1 = S.pauProx; delete S.pauProx; }
        if (!S.pauA1) S.pauA1 = A1_IDS.filter(x => S.clubes[x]).concat(A1_NOVOS.map(n => (Object.values(S.clubes).find(c => c.curto === n && c.uf === "SP") || {}).id).filter(x => x != null));
        cand = S.pauA1.slice();
        S.comps[id] = MB.criarPaulistaA1(S, id, nome, cand, datas);
        continue;
      }
      if (cand.length < 4) continue;
      // 11 datas: ate 8 rodadas na 1a fase, semifinal em jogo unico (9a data) e final em ida e volta (10a e 11a)
      let rr = MB.roundRobin(MB.shuffle(cand.slice()));
      const turnos = cand.length >= 8 ? 1 : 2;
      rr = rr.slice(0, Math.min(8, rr.length / 2 * turnos));
      if (turnos === 1) rr = MB.distribuirMando(rr, cand);   // turno unico: equilibra casa/fora
      const comp = { id, nome, tipo: "estadual", uf, fmt: fmt || "padrao", clubes: cand, rodadas: [], fases: [],
        datas: { quartas: [datas[7]], semi: [datas[8]], final: [datas[9], datas[10]] } };
      rr.forEach((jogos, r) => comp.rodadas.push(jogos.map(([m, v]) => MB.novoJogo(S, id, `${r + 1}ª rodada`, datas[r], m, v, { rodada: r + 1 }))));
      S.comps[id] = comp;
    }
  };

  // Paulistao A1: 4 grupos de 4 (potes por forca); cada clube enfrenta os 12 dos outros grupos em turno unico;
  // 2 primeiros de cada grupo nas quartas (jogo unico), semifinal em jogo unico, final em ida e volta;
  // mando da melhor campanha geral; os 2 piores na classificacao geral caem
  // Decide o mando de cada jogo de um turno unico: metade dos jogos em casa e no maximo 2 seguidos com o mesmo mando.
  // (alternancia perfeita e impossivel quando todos enfrentam todos os outros grupos, pois ha "triangulos" de confrontos)
  MB.distribuirMando = (pares, clubes) => {
    const total = {}; for (const c of clubes) total[c] = 0;
    for (const r of pares) for (const [x, y] of r) { total[x]++; total[y]++; }
    let melhor = null, melhorPena = Infinity;
    for (let tent = 0; tent < 400 && melhorPena > 0; tent++) {
      const casa = {}, seq = {}, ult = {};
      for (const c of clubes) { casa[c] = 0; seq[c] = 0; ult[c] = null; }
      const rods = [];
      let pena = 0;
      for (const r of pares) {
        const js = [];
        for (const [x, y] of r) {
          // quanto cada um "precisa" jogar em casa: sequencia fora, saldo de mandos e um pouco de sorte (varia a cada tentativa)
          const quer = c => (ult[c] === "F" ? seq[c] * 3 : ult[c] === "C" ? -seq[c] * 3 : 0) + (total[c] / 2 - casa[c]) + (tent ? MB.rnd() * 1.5 : 0);
          const [m, v] = quer(x) >= quer(y) ? [x, y] : [y, x];
          js.push([m, v]);
          for (const [c, l] of [[m, "C"], [v, "F"]]) { seq[c] = ult[c] === l ? seq[c] + 1 : 1; ult[c] = l; if (seq[c] > 2) pena += 10; }
          casa[m]++;
        }
        rods.push(js);
      }
      for (const c of clubes) pena += Math.abs(casa[c] - total[c] / 2) > 0.5 ? 5 * Math.abs(casa[c] - total[c] / 2) : 0;
      if (pena < melhorPena) { melhorPena = pena; melhor = rods; }
    }
    return melhor;
  };

  // Paulistao 2026 (FPF, "estilo Champions"): 16 clubes numa tabela unica, 4 potes de 4 por forca; cada clube faz 8 jogos:
  // 3 contra os do proprio pote e 5 contra clubes dos outros potes. Os 8 primeiros vao as quartas (jogo unico na casa da
  // melhor campanha), semifinal e final tambem em jogo unico; os 2 ultimos caem. Fontes: Lance, Band e Goal (FPF, 2026).
  MB.criarPaulistaA1 = (S, id, nome, clubes, datas) => {
    const ord = clubes.slice().sort((a, b) => S.clubes[b].rep - S.clubes[a].rep);
    const potes = [0, 1, 2, 3].map(k => MB.shuffle(ord.slice(k * 4, k * 4 + 4)));
    const pares = [];
    // 3 rodadas dentro do pote (todos contra todos em grupos de 4)
    for (const [i1, j1, i2, j2] of [[0, 1, 2, 3], [0, 2, 1, 3], [0, 3, 1, 2]]) {
      const js = [];
      for (const p of potes) if (p[i1] != null && p[j1] != null) { js.push([p[i1], p[j1]]); if (p[i2] != null && p[j2] != null) js.push([p[i2], p[j2]]); }
      pares.push(js);
    }
    // 5 rodadas entre potes, sem repetir adversario: 2x (A-B, C-D), 2x (A-C, B-D), 1x (A-D, B-C), com deslocamentos diferentes
    for (const [a, b, c, d, k] of [[0, 1, 2, 3, 0], [0, 1, 2, 3, 1], [0, 2, 1, 3, 2], [0, 2, 1, 3, 3], [0, 3, 1, 2, 0]]) {
      const js = [];
      for (let i = 0; i < 4; i++) for (const [x, y] of [[potes[a][i], potes[b][(i + k) % 4]], [potes[c][i], potes[d][(i + k) % 4]]])
        if (x != null && y != null) js.push([x, y]);
      pares.push(js);
    }
    const ordem = MB.shuffle([0, 1, 2, 3, 4, 5, 6, 7]);
    const rodadas = MB.distribuirMando(ordem.map(k => pares[k]), clubes);
    const comp = { id, nome, tipo: "estadual", uf: "SP", fmt: "paulista", clubes: clubes.slice(), rodadas: [], fases: [], potes,
      datas: { quartas: [datas[8]], semi: [datas[9]], final: [datas[10]] } };
    rodadas.forEach((js, r) => comp.rodadas.push(js.map(([m, v]) => MB.novoJogo(S, id, `${r + 1}ª rodada`, datas[r], m, v, { rodada: r + 1 }))));
    return comp;
  };

  // o estadual do clube (null se o estado nao tem)
  MB.estadualDoClube = (S, c) => MB.EST_IDS.find(id => S.comps[id] && S.comps[id].clubes.includes(c)) || null;
  // estadual que ainda esta em andamento para o clube (para o painel)
  MB.estadualAtivo = (S, c) => { const id = MB.estadualDoClube(S, c); return id && !S.comps[id].campeao ? id : null; };
  // competicao "da vez" do clube: o estadual (inclusive no mata-mata) ate ter campeao; depois, a divisao nacional
  MB.compEmFoco = S => {
    const est = MB.estadualAtivo(S, S.clubeId);
    if (est) return est;
    const div = S.clubes[S.clubeId].div;
    return ["A", "B", "C"].includes(div) ? div : "A";
  };

  // avanca as fases dos estaduais; devolve [[id, fase]] como as copas
  MB.atualizarEstaduais = S => {
    const novos = [];
    for (const id of MB.EST_IDS) {
      const comp = S.comps[id];
      if (!comp || comp.campeao) continue;
      const camp = c => comp.classif.indexOf(c);    // melhor campanha = melhor colocacao na 1a fase
      // pares [pior, melhor]: a ida e na casa do pior, a volta na casa de quem fez melhor campanha
      const par = (x, y) => camp(x) < camp(y) ? [y, x] : [x, y];
      if (!comp.fases.length) {
        if (![].concat(...comp.rodadas).every(g => S.jogos[g].jogado)) continue;
        const t = MB.tabela(S, id).map(x => x.c);
        comp.classif = t;
        if (comp.fmt === "paulista") {
          comp.rebaixados = t.slice(-2);
          const um = (x, y) => camp(x) < camp(y) ? [x, y] : [y, x];      // jogo unico na casa da melhor campanha
          // tabela unica (2026): 1o x 8o, 2o x 7o, 3o x 6o, 4o x 5o; saves antigos com grupos seguem o cruzamento antigo
          const pares = comp.grupos ? (g => [um(g[0][0], g[1][1]), um(g[1][0], g[0][1]), um(g[2][0], g[3][1]), um(g[3][0], g[2][1])])(comp.grupos.map(gr => t.filter(c => gr.clubes.includes(c))))
            : [[t[0], t[7]], [t[1], t[6]], [t[2], t[5]], [t[3], t[4]]];
          comp.fases.push(MB.criarConfrontos(S, id, "Quartas de final", pares, comp.datas.quartas));
          // quem sobe da A2 no lugar dos rebaixados: os melhores paulistas fora da A1
          const fora = Object.values(S.clubes).filter(c => c.pais === "Brasil" && MB.ufDoClube(c) === "SP" && !comp.clubes.includes(c.id))
            .sort((a, b) => ("ABCDE".indexOf(a.div) - "ABCDE".indexOf(b.div)) || b.rep - a.rep).slice(0, 2).map(c => c.id);
          S.pauProx = comp.clubes.filter(c => !comp.rebaixados.includes(c)).concat(fora);
          if (MB.noticia) MB.noticia(S, "rodada", `${comp.rebaixados.map(c => S.clubes[c].curto).join(" e ")} caem no Paulistão`,
            `Com as piores campanhas da primeira fase, ${comp.rebaixados.map(c => S.clubes[c].curto).join(" e ")} disputarão a Série A2. ${fora.length ? `Sobem ${fora.map(c => S.clubes[c].curto).join(" e ")}.` : ""}`, { clube: S.clubeId });
          novos.push([id, "Quartas de final"]);
        } else {
          // semifinal em jogo unico (calendario de 11 datas): na casa da melhor campanha
          comp.fases.push(MB.criarConfrontos(S, id, "Semifinal", comp.datas.semi.length === 1 ? [[t[0], t[3]], [t[1], t[2]]] : [[t[3], t[0]], [t[2], t[1]]], comp.datas.semi));
          novos.push([id, "Semifinal"]);
        }
        continue;
      }
      const fase = comp.fases[comp.fases.length - 1];
      if (!fase.confrontos.every(cf => cf.vencedor || MB.decidirConfronto(S, cf))) continue;
      const venc = fase.confrontos.map(cf => cf.vencedor).sort((a, b) => camp(a) - camp(b));
      if (venc.length === 1) {
        comp.campeao = venc[0];
        const cf = fase.confrontos[0];
        comp.vice = cf.a === venc[0] ? cf.b : cf.a;
        S.temporada.campeoes[id] = comp.campeao;
        novos.push([id, "campeao"]);
      } else if (venc.length === 4) {
        // semifinal: 1a x 4a e 2a x 3a melhores campanhas (Paulistao: jogo unico na casa da melhor)
        const un = comp.fmt === "paulista" || comp.datas.semi.length === 1 ? (x, y) => [x, y] : par;
        comp.fases.push(MB.criarConfrontos(S, id, "Semifinal", [un(venc[0], venc[3]), un(venc[1], venc[2])], comp.datas.semi));
        novos.push([id, "Semifinal"]);
      } else {
        // final em jogo unico (Paulistao 2026): na casa da melhor campanha; em ida e volta, a volta e na casa dela
        comp.fases.push(MB.criarConfrontos(S, id, "Final", [comp.datas.final.length === 1 ? [venc[0], venc[1]] : par(venc[0], venc[1])], comp.datas.final));
        novos.push([id, "Final"]);
      }
    }
    return novos;
  };
})();
