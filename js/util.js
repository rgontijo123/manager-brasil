// Utilidades gerais
var MB = globalThis.MB = globalThis.MB || {};

MB.rnd = Math.random;
MB.rint = (a, b) => a + Math.floor(MB.rnd() * (b - a + 1));
MB.pick = arr => arr[Math.floor(MB.rnd() * arr.length)];
MB.chance = p => MB.rnd() < p;
MB.clamp = (v, a, b) => Math.max(a, Math.min(b, v));
MB.shuffle = arr => { for (let i = arr.length - 1; i > 0; i--) { const j = Math.floor(MB.rnd() * (i + 1)); [arr[i], arr[j]] = [arr[j], arr[i]]; } return arr; };
MB.sum = arr => arr.reduce((a, b) => a + b, 0);
MB.avg = arr => arr.length ? MB.sum(arr) / arr.length : 0;
// escolha ponderada: itens [[peso, valor], ...]
MB.weighted = items => {
  const tot = MB.sum(items.map(x => Math.max(0, x[0])));
  let r = MB.rnd() * tot;
  for (const [w, v] of items) { r -= Math.max(0, w); if (r <= 0) return v; }
  return items[items.length - 1][1];
};

// datas no formato "AAAA-MM-DD"
MB.d2s = d => d.toISOString().slice(0, 10);
MB.s2d = s => new Date(s + "T12:00:00Z");
MB.addDias = (s, n) => { const d = MB.s2d(s); d.setUTCDate(d.getUTCDate() + n); return MB.d2s(d); };
MB.diaSemana = s => MB.s2d(s).getUTCDay(); // 0 domingo
MB.DIAS = ["domingo", "segunda", "terça", "quarta", "quinta", "sexta", "sábado"];
MB.MESES = ["jan", "fev", "mar", "abr", "mai", "jun", "jul", "ago", "set", "out", "nov", "dez"];
MB.fmtData = s => { const d = MB.s2d(s); return `${d.getUTCDate()} ${MB.MESES[d.getUTCMonth()]} ${d.getUTCFullYear()}`; };
MB.fmtDataLonga = s => `${MB.DIAS[MB.diaSemana(s)]}, ${MB.fmtData(s)}`;

MB.dinheiro = v => {
  const a = Math.abs(v), s = v < 0 ? "-" : "";
  if (a >= 1e6) return `${s}R$ ${(a / 1e6).toFixed(a >= 1e8 ? 0 : 1).replace(".", ",")} mi`;
  if (a >= 1e3) return `${s}R$ ${Math.round(a / 1e3)} mil`;
  return `${s}R$ ${Math.round(a)}`;
};

// clubes que o torcedor trata no feminino: "a Portuguesa", "da Ponte Preta", "na Chapecoense"
MB.CLUBES_FEM = ["Portuguesa", "Ponte Preta", "Chapecoense", "Ferroviária", "Inter de Limeira", "Aparecidense", "Princesa Solimões",
  "Univ. de Chile", "Univ. Católica", "LDU Quito"];
// troca o artigo masculino antes desses nomes (o/do/no/ao/pelo -> a/da/na/à/pela), em texto ou HTML
MB.artigos = (() => {
  let re = null, reUp = null;
  const esc = n => n.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  const troca = { o: "a", O: "A", do: "da", Do: "Da", no: "na", No: "Na", ao: "à", Ao: "À", pelo: "pela", Pelo: "Pela", DO: "DA", NO: "NA", AO: "À", PELO: "PELA" };
  return t => {
    if (typeof t !== "string" || !t) return t;
    if (!re) {
      const nomes = MB.CLUBES_FEM.map(esc).join("|");
      re = new RegExp(`(^|[^\\wÀ-ú])(o|O|do|Do|no|No|ao|Ao|pelo|Pelo) (${nomes})(?![\\wÀ-ú])`, "g");
      reUp = new RegExp(`(^|[^\\wÀ-ú])(DO|NO|AO|PELO) (${MB.CLUBES_FEM.map(n => esc(n.toUpperCase())).join("|")})(?![\\wÀ-ú])`, "g");
    }
    return t.replace(re, (m, a, art, n) => `${a}${troca[art]} ${n}`).replace(reUp, (m, a, art, n) => `${a}${troca[art]} ${n}`);
  };
})();
MB.esc = s => String(s == null ? "" : s).replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));

// cor do texto legivel sobre uma cor de fundo
MB.textoSobre = hex => {
  const h = (hex || "#333333").replace("#", "");
  const r = parseInt(h.slice(0, 2), 16), g = parseInt(h.slice(2, 4), 16), b = parseInt(h.slice(4, 6), 16);
  return (r * 299 + g * 587 + b * 114) / 1000 > 150 ? "#111111" : "#ffffff";
};

// primeiro nome curto para narracao ("Giorgian de Arrascaeta" -> "Arrascaeta")
MB.apelido = nome => {
  if (!nome) return "";
  const partes = nome.split(" ").filter(Boolean);
  if (partes.length <= 2) return nome;            // "Bruno Henrique", "Lucas Paquetá"
  let resto = partes.slice(1);                    // "Giorgian de Arrascaeta" -> "Arrascaeta"
  while (resto.length > 1 && ["de", "da", "do", "dos", "das"].includes(resto[0])) resto = resto.slice(1);
  return resto.join(" ");
};

// Icones de linha (SVG 24x24, traco 2): substituem os emojis da interface
MB.ICONES = {
  inicio: '<path d="M3 10.5 12 3l9 7.5"/><path d="M5 9.5V21h14V9.5"/><path d="M10 21v-6h4v6"/>',
  elenco: '<circle cx="9" cy="8" r="3.5"/><path d="M2.5 20c0-3.6 2.9-6 6.5-6s6.5 2.4 6.5 6"/><path d="M16 4.6a3.5 3.5 0 0 1 0 6.8M18 14.3c2.1.7 3.5 2.8 3.5 5.7"/>',
  tatica: '<rect x="3" y="4" width="18" height="16" rx="2"/><path d="M12 4v16"/><circle cx="12" cy="12" r="2.6"/><path d="M3 9h3v6H3M21 9h-3v6h3"/>',
  treino: '<circle cx="12" cy="13.5" r="7.5"/><path d="M12 10v3.5l2.5 2M9.5 2.5h5M12 2.5V6"/>',
  jogos: '<rect x="3" y="5" width="18" height="16" rx="2"/><path d="M3 10h18M8 3v4M16 3v4"/>',
  tabelas: '<path d="M8 21h8M12 16.5V21M7 4h10v5a5 5 0 0 1-10 0V4Z"/><path d="M17 6h3v1.5a3.5 3.5 0 0 1-3.2 3.5M7 6H4v1.5A3.5 3.5 0 0 0 7.2 11"/>',
  mercado: '<path d="M4 8h15l-4-4M20 16H5l4 4"/>',
  noticias: '<path d="M4 5h12v14a2 2 0 0 0 2 2H6a2 2 0 0 1-2-2V5Z"/><path d="M16 9h4v10a2 2 0 0 1-2 2M7.5 9h5M7.5 13h5M7.5 17h3"/>',
  caixa: '<rect x="3" y="5" width="18" height="14" rx="2"/><path d="m3.5 7 8.5 6 8.5-6"/>',
  clube: '<path d="M12 3 4 6v6c0 4.5 3.4 8 8 9 4.6-1 8-4.5 8-9V6l-8-3Z"/>',
  data: '<rect x="3" y="5" width="18" height="16" rx="2"/><path d="M3 10h18M8 3v4M16 3v4"/>',
  caixaR: '<rect x="3" y="6" width="18" height="14" rx="2.5"/><path d="M3 10.5h18M16 15h2"/><path d="M6 6V5a2 2 0 0 1 2-2h9"/>',
  play: '<path d="M7 4.5v15l12-7.5z" fill="currentColor" stroke="none"/>',
  pausa: '<path d="M8 5v14M16 5v14"/>',
  fim: '<path d="M5 5l9 7-9 7V5Z" fill="currentColor" stroke="none"/><path d="M18.5 5v14"/>',
  sub: '<path d="M7 4 3 8l4 4M3 8h13M17 20l4-4-4-4M21 16H8"/>',
  mic: '<rect x="9" y="3" width="6" height="11" rx="3"/><path d="M5 11a7 7 0 0 0 14 0M12 18v3"/>',
  torcida: '<path d="M4 9v6h4l5 4V5L8 9H4Z"/><path d="M16.5 8.5a5 5 0 0 1 0 7M19 6a8.5 8.5 0 0 1 0 12"/>',
  bola: '<circle cx="12" cy="12" r="9"/><path d="m12 7 4 3-1.5 4.5h-5L8 10z"/><path d="M12 3v4M16 10l4.5-1.5M14.5 14.5l2.5 4M9.5 14.5 7 18.5M8 10 3.5 8.5"/>',
  sair: '<path d="M15 4h3a2 2 0 0 1 2 2v12a2 2 0 0 1-2 2h-3M10 17l5-5-5-5M15 12H4"/>',
  dado: '<rect x="3.5" y="3.5" width="17" height="17" rx="3.5"/><circle cx="8.5" cy="8.5" r="1.2" fill="currentColor"/><circle cx="15.5" cy="15.5" r="1.2" fill="currentColor"/><circle cx="12" cy="12" r="1.2" fill="currentColor"/>',
  alvo: '<circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="5"/><circle cx="12" cy="12" r="1.2" fill="currentColor"/>',
  trofeu: '<path d="M8 4h8v5a4 4 0 0 1-8 0V4Z"/><path d="M8 6H4.5a3 3 0 0 0 3.5 4M16 6h3.5a3 3 0 0 1-3.5 4M12 13v4M8.5 20.5h7M9.5 17h5v3.5h-5z"/>',
  editar: '<path d="M4 20h4L19 9l-4-4L4 16v4Z"/><path d="m13.5 6.5 4 4"/>',
  disco: '<path d="M5 3h11l4 4v13a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1V4a1 1 0 0 1 1-1Z"/><path d="M8 3v5h7V3"/><rect x="7" y="13" width="10" height="7" rx="1"/>',
  apito: '<circle cx="8.5" cy="14.5" r="5"/><path d="M12 11 20.5 6.5V11H13"/><circle cx="8.5" cy="14.5" r="1.2" fill="currentColor"/>'
};
MB.ic = (nome, tam = 18) => `<svg class="ic" width="${tam}" height="${tam}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${MB.ICONES[nome] || ""}</svg>`;

// distancia simples entre duas cores (0 a ~441), para evitar uniformes que somem no gramado ou se confundem
MB.distCor = (a, b) => {
  const p = h => { h = (h || "#000").replace("#", ""); if (h.length === 3) h = h.split("").map(x => x + x).join(""); return [0, 2, 4].map(i => parseInt(h.slice(i, i + 2), 16) || 0); };
  const x = p(a), y = p(b);
  return Math.hypot(x[0] - y[0], x[1] - y[1], x[2] - y[2]);
};

// contraste WCAG entre duas cores (1 a 21); 3 = minimo para numeros grandes/graficos
MB.contraste = (a, b) => {
  const lum = h => { h = (h || "#000").replace("#", ""); if (h.length === 3) h = h.split("").map(x => x + x).join("");
    const c = [0, 2, 4].map(i => { const v = (parseInt(h.slice(i, i + 2), 16) || 0) / 255; return v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4); });
    return 0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2]; };
  const x = lum(a), y = lum(b); return (Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05);
};

// plural simples: MB.pl(1, "ponto") = "1 ponto"; MB.pl(3, "vitória") = "3 vitórias"; MB.pl(2, "gol") = "2 gols"
MB.pl = (n, s, p) => `${n} ${n === 1 || n === -1 ? s : (p || (s === "gol" ? "gols" : /[rz]$/.test(s) ? s + "es" : /l$/.test(s) ? s.slice(0, -1) + "is" : s + "s"))}`;
// artigo da fase de mata-mata: "da final", "das semifinais", "das quartas de final", "da 2ª fase"
MB.daFase = f => {
  const x = String(f || "").toLowerCase();
  if (x === "semifinal" || x === "semifinais") return "das semifinais";
  if (/^(quartas|oitavas|dezesseis)/.test(x)) return "das " + x;
  return "da " + x;
};
// "no Paulistão" / "na Copa do Brasil" / "na Série A"
MB.naComp = id => { const n = (MB.COMP_CURTO && MB.COMP_CURTO[id]) || (MB.COMP_NOMES && MB.COMP_NOMES[id]) || ""; return (/^(Copa|Liberta|Sul|Série|Recopa|Supercopa)/.test(n) ? "na " : "no ") + n; };
