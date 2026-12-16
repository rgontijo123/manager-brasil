// Cards de jogador e avatares gerados (sem foto real: um rosto desenhado, sempre o mesmo para cada jogador)
var MB = globalThis.MB = globalThis.MB || {};

(() => {
  // gerador deterministico por jogador
  const semente = n => { let x = (n * 2654435761) >>> 0; return () => { x ^= x << 13; x >>>= 0; x ^= x >> 17; x ^= x << 5; x >>>= 0; return x / 4294967296; }; };
  const escolha = (r, pesos) => { const tot = pesos.reduce((s, p) => s + p[0], 0); let k = r() * tot; for (const p of pesos) { if ((k -= p[0]) <= 0) return p[1]; } return pesos[pesos.length - 1][1]; };

  const PELES = ["#f6d7c3", "#eac2a0", "#d9a77f", "#c08a62", "#a06c46", "#7c4f31", "#5a3622"];
  const PELE_NAC = {
    Brasil: [[2, 0], [3, 1], [3, 2], [3, 3], [3, 4], [2, 5], [1.2, 6]],
    Argentina: [[4, 0], [5, 1], [3, 2], [1, 3], [.3, 5]], Uruguai: [[4, 0], [5, 1], [2, 2], [1, 3], [.5, 5]], Chile: [[2, 1], [4, 2], [3, 3]],
    Colômbia: [[1, 1], [3, 2], [3, 3], [2, 4], [2, 5], [1, 6]], Equador: [[1, 1], [2, 2], [3, 3], [2, 4], [2, 5], [1.5, 6]],
    Paraguai: [[2, 1], [4, 2], [3, 3]], Peru: [[1, 1], [3, 2], [4, 3], [1, 4]], Venezuela: [[1, 1], [3, 2], [3, 3], [2, 4], [1, 5]], Bolívia: [[2, 2], [4, 3], [2, 4]],
  };
  const AFRICA = /Nigéria|Gana|Camarões|Senegal|Costa do Marfim|Angola|Moçambique|Congo|Mali|Guiné|Cabo Verde|Haiti|Jamaica/;
  const CABELOS = ["#1b1410", "#2b1d14", "#3d2a1c", "#5a3b22", "#8a5a30", "#b98a4e", "#d8b878"];
  // opcoes do editor de rosto (tecnico): indices/nomes aceitos em opc.ap
  MB.AV_OPCOES = {
    pele: PELES, corCab: CABELOS.concat(["#8d8a86", "#d9d6d0", "#7a2e1a"]),
    cab: [["curto", "Curto"], ["raspado", "Raspado"], ["topete", "Topete"], ["comprido", "Comprido"], ["cacheado", "Cacheado"], ["crespo", "Crespo"], ["black", "Black power"], ["trancas", "Tranças"], ["moicano", "Moicano"], ["calvo", "Calvo nas entradas"], ["careca", "Careca"]],
    barba: [[null, "Sem barba"], ["rala", "Por fazer"], ["cheia", "Cheia"], ["bigode", "Bigode"], ["cavanhaque", "Cavanhaque"]],
    oculos: [[null, "Sem óculos"], ["aro", "Armação fina"], ["grosso", "Armação grossa"]],
  };

  MB.avatar = (j, clube, tam = 96, opc = {}) => {
    const r = semente(j.id + 7);
    const pesoPele = AFRICA.test(j.nac || "") ? [[3, 5], [4, 6], [1, 4]] : (PELE_NAC[j.nac] || [[3, 0], [3, 1], [2, 2], [1, 3], [1, 4], [1, 5]]);
    const ap = opc.ap || null;
    const ip = ap && ap.pele != null ? ap.pele : escolha(r, pesoPele), pele = PELES[ip];
    const sombra = PELES[Math.min(6, ip + 1)];
    let corCab = ip >= 4 ? CABELOS[escolha(r, [[6, 0], [2, 1]])] : CABELOS[escolha(r, [[3, 0], [3, 1], [3, 2], [2, 3], [1, 4], [.8, 5], [.5, 6]])];
    if (j.i >= 33 && r() < 0.5) corCab = "#8d8a86";
    if (ap && ap.corCab != null) corCab = MB.AV_OPCOES.corCab[ap.corCab];
    let estilo = escolha(r, ip >= 4
      ? [[4, "raspado"], [3, "crespo"], [2, "black"], [1.5, "trancas"], [1, "careca"], [1.5, "curto"], [1, "moicano"]]
      : [[4, "curto"], [2, "raspado"], [2, "topete"], [1.5, "comprido"], [1, "careca"], [1.2, "cacheado"], [1, "moicano"]]);
    let barba = escolha(r, [[5, null], [3, "rala"], [2, "cheia"], [1.2, "bigode"]]);
    if (ap) { if (ap.cab) estilo = ap.cab; if (ap.barba !== undefined) barba = ap.barba; }
    const oculos = ap ? ap.oculos : null;
    const kit0 = clube && MB.kitDe ? MB.kitDe(clube) : null;
    const cor1 = kit0 ? kit0.k1 : clube ? clube.cor1 : "#445", cor2 = kit0 ? kit0.k2 : clube ? (clube.cor2 === clube.cor1 ? MB.textoSobre(clube.cor1) : clube.cor2) : "#ccd";
    const kit = clube && MB.kitDe ? MB.kitDe(clube) : null;
    const listra = !kit && r() < 0.35;
    const olhoY = 47 + r() * 2, rostoL = 21 + r() * 3, queixo = 66 + r() * 4;
    const uid = "av" + j.id + (opc.uid || "");
    let cab = "";
    const c = corCab;
    switch (estilo) {
      case "curto": cab = `<path d="M${50 - rostoL - 1} 44 Q${50 - rostoL} 20 50 19 Q${50 + rostoL} 20 ${50 + rostoL + 1} 44 Q${50 + rostoL - 3} 31 50 30 Q${50 - rostoL + 3} 31 ${50 - rostoL - 1} 44Z" fill="${c}"/>`; break;
      case "raspado": cab = `<path d="M${50 - rostoL} 42 Q${50 - rostoL} 21 50 21 Q${50 + rostoL} 21 ${50 + rostoL} 42 Q${50 + rostoL - 2} 30 50 29 Q${50 - rostoL + 2} 30 ${50 - rostoL} 42Z" fill="${c}" opacity=".55"/>`; break;
      case "topete": cab = `<path d="M${50 - rostoL - 1} 44 Q${50 - rostoL - 2} 18 46 14 Q60 10 ${50 + rostoL + 2} 22 Q${50 + rostoL + 2} 32 ${50 + rostoL + 1} 44 Q${50 + rostoL - 3} 30 50 30 Q${50 - rostoL + 3} 31 ${50 - rostoL - 1} 44Z" fill="${c}"/>`; break;
      case "comprido": cab = `<path d="M${50 - rostoL - 3} 64 Q${50 - rostoL - 5} 16 50 16 Q${50 + rostoL + 5} 16 ${50 + rostoL + 3} 64 L${50 + rostoL - 1} 64 Q${50 + rostoL} 32 50 30 Q${50 - rostoL} 32 ${50 - rostoL + 1} 64Z" fill="${c}"/>`; break;
      case "cacheado": cab = Array.from({ length: 11 }, (_, k) => { const ang = Math.PI * (1.05 + k * 0.09); return `<circle cx="${50 + Math.cos(ang) * (rostoL + 1)}" cy="${38 + Math.sin(ang) * 20}" r="7" fill="${c}"/>`; }).join("") + `<ellipse cx="50" cy="26" rx="${rostoL}" ry="9" fill="${c}"/>`; break;
      case "crespo": cab = `<path d="M${50 - rostoL - 1} 42 Q${50 - rostoL - 2} 17 50 17 Q${50 + rostoL + 2} 17 ${50 + rostoL + 1} 42 Q${50 + rostoL - 2} 29 50 28 Q${50 - rostoL + 2} 29 ${50 - rostoL - 1} 42Z" fill="${c}"/>`; break;
      case "black": cab = `<ellipse cx="50" cy="28" rx="${rostoL + 9}" ry="19" fill="${c}"/>`; break;
      case "trancas": cab = `<path d="M${50 - rostoL - 1} 42 Q${50 - rostoL - 2} 17 50 17 Q${50 + rostoL + 2} 17 ${50 + rostoL + 1} 42 Q${50 + rostoL - 2} 29 50 28 Q${50 - rostoL + 2} 29 ${50 - rostoL - 1} 42Z" fill="${c}"/>` + [-14, -7, 0, 7, 14].map(dx => `<line x1="${50 + dx}" y1="19" x2="${50 + dx * 1.1}" y2="30" stroke="${sombra}" stroke-width="1.2" opacity=".6"/>`).join("") + [-1, 1].map(sd => `<path d="M${50 + sd * (rostoL + 1)} 40 q${sd * 3} 12 ${sd * 2} 24" stroke="${c}" stroke-width="4" fill="none" stroke-linecap="round"/>`).join(""); break;
      case "calvo": cab = `<path d="M${50 - rostoL - 1} 46 Q${50 - rostoL - 1} 30 ${50 - rostoL + 5} 26 L${50 - rostoL + 6} 36 Q${50 - rostoL + 2} 38 ${50 - rostoL - 1} 46Z M${50 + rostoL + 1} 46 Q${50 + rostoL + 1} 30 ${50 + rostoL - 5} 26 L${50 + rostoL - 6} 36 Q${50 + rostoL - 2} 38 ${50 + rostoL + 1} 46Z" fill="${c}"/>`; break;
      case "moicano": cab = `<path d="M44 34 Q44 12 50 11 Q56 12 56 34 Q53 28 50 28 Q47 28 44 34Z" fill="${c}"/><path d="M${50 - rostoL} 42 Q${50 - rostoL} 24 44 22 L44 30 Q${50 - rostoL + 2} 32 ${50 - rostoL} 42Z M${50 + rostoL} 42 Q${50 + rostoL} 24 56 22 L56 30 Q${50 + rostoL - 2} 32 ${50 + rostoL} 42Z" fill="${c}" opacity=".45"/>`; break;
      default: cab = "";
    }
    let bb = "";
    if (barba === "rala") bb = `<path d="M${50 - rostoL + 2} 55 Q${50 - rostoL + 4} ${queixo + 2} 50 ${queixo + 3} Q${50 + rostoL - 4} ${queixo + 2} ${50 + rostoL - 2} 55 Q50 ${queixo - 4} ${50 - rostoL + 2} 55Z" fill="${corCab}" opacity=".35"/>`;
    if (barba === "cheia") bb = `<path d="M${50 - rostoL + 1} 50 Q${50 - rostoL + 2} ${queixo + 5} 50 ${queixo + 6} Q${50 + rostoL - 2} ${queixo + 5} ${50 + rostoL - 1} 50 Q${50 + rostoL - 6} 58 50 58 Q${50 - rostoL + 6} 58 ${50 - rostoL + 1} 50Z" fill="${corCab}" opacity=".9"/><ellipse cx="50" cy="${queixo - 4}" rx="5" ry="2" fill="#b0605a" opacity=".8"/>`;
    if (barba === "cavanhaque") bb = `<path d="M43 59 Q50 55 57 59 Q50 58 43 59Z" fill="${corCab}" stroke="${corCab}" stroke-width="1.6"/><path d="M45.5 ${queixo - 4} Q50 ${queixo + 5} 54.5 ${queixo - 4} Q50 ${queixo - 1} 45.5 ${queixo - 4}Z" fill="${corCab}" opacity=".9"/>`;
    if (barba === "bigode") bb = `<path d="M43 59 Q50 55 57 59 Q50 58 43 59Z" fill="${corCab}" stroke="${corCab}" stroke-width="1.6"/>`;
    const svg = `<svg class="avatar" viewBox="0 0 100 100" width="${tam}" height="${tam}" xmlns="http://www.w3.org/2000/svg">
      <defs><clipPath id="${uid}c"><rect x="0" y="0" width="100" height="100" rx="0"/></clipPath><clipPath id="${uid}cam"><path d="M8 104 Q10 80 32 76 L42 72 L58 72 L68 76 Q90 80 92 104Z"/></clipPath>
        <linearGradient id="${uid}g" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${cor1}"/><stop offset="1" stop-color="${cor1}" stop-opacity=".85"/></linearGradient></defs>
      <g clip-path="url(#${uid}c)">
        ${opc.terno ? `<path d="M8 104 Q10 80 32 76 L42 72 L58 72 L68 76 Q90 80 92 104Z" fill="#1c2230"/>
        <path d="M42 72 L50 92 L58 72Z" fill="#f2f4f7"/><path d="M48.2 77 L51.8 77 L53 96 L50 100 L47 96Z" fill="${cor1}"/>
        <path d="M42 72 L36 78 L46 98 L50 92Z M58 72 L64 78 L54 98 L50 92Z" fill="#2a3244"/>` : `<path d="M8 104 Q10 80 32 76 L42 72 L58 72 L68 76 Q90 80 92 104Z" fill="url(#${uid}g)"/>
        ${kit && kit.tipo !== "liso" ? `<g clip-path="url(#${uid}cam)">${({
          listras: [14, 28, 42, 56, 70, 84].map((x, k) => `<rect x="${x - 3.5}" y="70" width="7" height="36" fill="${kit.k3 && k % 2 ? kit.k3 : kit.k2}"/>`).join(""),
          aros: [80, 92].map(y => `<rect x="0" y="${y}" width="100" height="6" fill="${kit.k2}"/>`).join(""),
          faixa: `<polygon points="22,72 34,70 86,106 70,106" fill="${kit.k2}"/>`,
          faixaH: kit.k3 ? `<rect x="0" y="84" width="100" height="5" fill="${kit.k2}"/><rect x="0" y="89" width="100" height="5" fill="${kit.k3}"/>` : `<rect x="0" y="84" width="100" height="8" fill="${kit.k2}"/>` })[kit.tipo] || ""}</g>`
          : listra ? `<path d="M44 73 L56 73 L58 104 L42 104Z" fill="${cor2}" opacity=".85"/>` : `<path d="M20 86 Q18 96 18 104 L14 104 Q14 90 20 86Z M80 86 Q82 96 82 104 L86 104 Q86 90 80 86Z" fill="${cor2}" opacity=".9"/>`}
        <path d="M40 72 L50 82 L60 72" fill="none" stroke="${kit && kit.tipo !== "liso" ? (kit.k3 || kit.k2) : cor2}" stroke-width="3"/>`}
        <rect x="43" y="60" width="14" height="15" rx="4" fill="${sombra}"/>
        <ellipse cx="${50 - rostoL}" cy="${olhoY + 3}" rx="3.2" ry="5" fill="${pele}"/><ellipse cx="${50 + rostoL}" cy="${olhoY + 3}" rx="3.2" ry="5" fill="${pele}"/>
        <path d="M${50 - rostoL} 40 Q${50 - rostoL} 22 50 22 Q${50 + rostoL} 22 ${50 + rostoL} 40 Q${50 + rostoL} 57 ${50 + rostoL - 7} ${queixo - 2} Q50 ${queixo + 2} ${50 - rostoL + 7} ${queixo - 2} Q${50 - rostoL} 57 ${50 - rostoL} 40Z" fill="${pele}"/>
        ${bb}
        <path d="M${43 - 4} ${olhoY - 4.5} q4 -2 8 0 M${57 - 4} ${olhoY - 4.5} q4 -2 8 0" stroke="${corCab === "#8d8a86" ? "#6d6a66" : corCab}" stroke-width="1.8" fill="none" stroke-linecap="round"/>
        <ellipse cx="43" cy="${olhoY}" rx="2.6" ry="1.9" fill="#fff"/><ellipse cx="57" cy="${olhoY}" rx="2.6" ry="1.9" fill="#fff"/>
        <circle cx="43.3" cy="${olhoY}" r="1.4" fill="#2a1d15"/><circle cx="57.3" cy="${olhoY}" r="1.4" fill="#2a1d15"/>
        <path d="M50 ${olhoY + 1} L48 ${olhoY + 9} Q50 ${olhoY + 10.5} 52 ${olhoY + 9}" stroke="${sombra}" stroke-width="1.3" fill="none"/>
        <path d="M45 ${queixo - 7} Q50 ${queixo - 4.5} 55 ${queixo - 7}" stroke="#7a3f34" stroke-width="1.6" fill="none" stroke-linecap="round"/>
        ${cab}
        ${oculos ? `<g fill="none" stroke="${oculos === "grosso" ? "#15181e" : "#3a3f48"}" stroke-width="${oculos === "grosso" ? 2.4 : 1.2}"><rect x="37" y="${olhoY - 4.5}" width="12" height="9" rx="${oculos === "grosso" ? 2 : 4}"/><rect x="51" y="${olhoY - 4.5}" width="12" height="9" rx="${oculos === "grosso" ? 2 : 4}"/><path d="M49 ${olhoY - 1} Q50 ${olhoY - 2.5} 51 ${olhoY - 1} M37 ${olhoY - 1} L${50 - rostoL} ${olhoY - 2} M63 ${olhoY - 1} L${50 + rostoL} ${olhoY - 2}"/></g>` : ""}
      </g></svg>`;
    return svg;
  };

  // rosto do tecnico: o escolhido no editor (S.tecnico.ap) ou o sorteado pelo nome
  MB.tecFake = nome => ({ id: ((nome || "Você").length * 7919 + 13), nac: "Brasil", i: 48, p: "MC" });
  MB.avatarTecnico = (S, clube, tam = 96, ap) => MB.avatar(MB.tecFake(S && S.tecnico ? S.tecnico.nome : ""), clube, tam, { terno: true, ap: ap || (S && S.tecnico && S.tecnico.ap) || null });
  // sorteia uma aparencia completa (para a grade do editor)
  MB.sortearAparencia = () => {
    const O = MB.AV_OPCOES, R = Math.random, pk = a => a[Math.floor(R() * a.length)];
    const pele = Math.floor(R() * 7);
    const cab = pk(pele >= 4 ? ["raspado", "crespo", "black", "trancas", "careca", "curto", "calvo"] : ["curto", "raspado", "topete", "comprido", "careca", "cacheado", "calvo", "curto", "topete"]);
    const corCab = R() < 0.3 ? pk([7, 7, 8]) : pele >= 4 ? pk([0, 0, 1]) : Math.floor(R() * 7);
    return { pele, cab, corCab, barba: pk(O.barba)[0], oculos: R() < 0.25 ? pk(["aro", "grosso"]) : null };
  };

  // resumo de atributos no estilo dos cards (escala 1-99)
  const esc99 = v => Math.round(MB.clamp(18 + v * 4, 1, 99));
  MB.resumoCarta = j => {
    const a = k => MB.attr(j, k), m = (...ks) => MB.avg(ks.map(a));
    if (j.p === "GOL") return [["REF", esc99(a("reflexos"))], ["MÃO", esc99(a("maos"))], ["1x1", esc99(a("umx1"))], ["POS", esc99(a("posic"))], ["DEC", esc99(a("decis"))], ["FÍS", esc99(m("forca", "folego"))]];
    return [["RIT", esc99(m("veloc", "folego"))], ["FIN", esc99(m("final", "longe", "cabec"))], ["PAS", esc99(m("passe", "visao", "cruz"))],
      ["DRI", esc99(m("drible", "tecnica"))], ["DEF", esc99(m("marc", "desarme", "posic"))], ["FÍS", esc99(m("forca", "folego", "agres"))]];
  };
  MB.ui = MB.ui || {};
  MB.ui.carta = (j, clube, opc = {}) => {
    const o = MB.ovr(j);
    const tipo = o >= 82 ? "lenda" : o >= 72 ? "ouro" : o >= 63 ? "prata" : "bronze";
    const res = MB.resumoCarta(j);
    return `<div class="carta ${tipo}${opc.mini ? " mini" : ""}">
      <div class="carta-topo"><div class="carta-ovr">${o}<small>${j.p}</small></div>
        <div class="carta-esc">${clube ? MB.ui.escudo(clube, opc.mini ? 22 : 30) : ""}<span class="carta-nac">${MB.esc((j.nac || "").slice(0, 3).toUpperCase())}</span></div></div>
      <div class="carta-foto">${MB.avatar(j, clube, opc.mini ? 84 : 132)}</div>
      <div class="carta-nome">${MB.esc(MB.apelido(j.n))}</div>
      ${opc.mini ? "" : `<div class="carta-at">${res.map(([k, v]) => `<div><b>${v}</b><span>${k}</span></div>`).join("")}</div>`}
    </div>`;
  };
})();
