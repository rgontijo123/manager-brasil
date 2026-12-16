// VIDA REAL (PROMPT_DEVS_vida_real.md): trocas de tecnico e transferencias de verdade entram na carreira, cada uma no seu dia.
// Fontes: web/dados/novidades.json (gerado por atualizar_novidades.js) e, uma vez por dia, as tabelas de tecnicos da Wikipedia (API publica).
// So entra fato com data e materia citada. O clube de quem joga nunca e mexido: ali quem manda e o jogador.
var MB = globalThis.MB = globalThis.MB || {};
(() => {
  const N = MB.novidades = {};
  // ---------- leitura das tabelas (usada aqui e no gerador) ----------
  const norma = s => String(s || "").normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().replace(/[^a-z0-9]+/g, " ").trim();
  const MES = { january: 1, february: 2, march: 3, april: 4, may: 5, june: 6, july: 7, august: 8, september: 9, october: 10, november: 11, december: 12 };
  const dataDe = s => { const m = /(\d{1,2}) ([A-Za-z]+) (20\d\d)/.exec(s || "") , k = m && MES[m[2].toLowerCase()]; return k ? `${m[3]}-${String(k).padStart(2, "0")}-${m[1].padStart(2, "0")}` : null; };
  const tirarNotas = s => { let a; do { a = s; s = s.replace(/\{\{(?:efn|efn-lr|refn|sfn)[^{}]*\}\}/gi, ""); } while (a !== s); return s; };
  // mostra so o texto: [[Pagina|Nome]] vira Nome; bandeiras e notas somem
  const texto = s => tirarNotas(String(s || "").replace(/<ref[^>]*\/>|<ref[\s\S]*?<\/ref>|<!--[\s\S]*?-->/gi, "")).replace(/\{\{dts\|([^{}]*)\}\}/gi, "$1").replace(/\{\{[^{}]*\}\}/g, "").replace(/\[\[(?:[^\[\]|]*\|)?([^\[\]]*)\]\]/g, "$1").replace(/\[https?:\S+ ?([^\]]*)\]/g, "$1").replace(/<[^>]*>/g, "").replace(/'{2,}/g, "").replace(/\s+/g, " ").trim();
  const nomeLimpo = s => { const t = texto(s).replace(/\((?:caretaker|interim|footballer)[^)]*\)/gi, "").trim(); return /^[\p{L}][\p{L}' .\-]{2,38}$/u.test(t) ? t : null; };
  const materia = s => { const m = /url\s*=\s*(https?:\/\/[^\s|}<>"']+)/g, r = []; let x; while ((x = m.exec(s))) if (!/web\.archive\.org/.test(x[1])) r.push(x[1]); return r.pop() || null; };
  // tabela da Wikipedia em linhas de celulas, com rowspan resolvido
  const tabela = w => {
    const linhas = [], resto = [];
    for (const bloco of w.replace(/<ref[\s\S]*?(?:<\/ref>|\/>)/gi, r => r.replace(/\n/g, " ").replace(/\|/g, "\u0001")).split(/\n\|-[^\n]*/).slice(1)) {
      const cels = []; let cab = false;
      for (const l of bloco.split("\n")) {
        if (l[0] === "!") cab = true;
        else if (l[0] === "|" && !l.startsWith("|}") && !l.startsWith("|+")) cels.push(...l.slice(1).split("||"));
        else if (cels.length) cels[cels.length - 1] += "\n" + l;
      }
      if (cab || !cels.length) continue;
      const lin = []; let k = 0;
      for (let c = 0; c < 14; c++) {
        if (resto[c] && resto[c].n > 0) { lin.push(resto[c].v); resto[c].n--; continue; }
        if (k >= cels.length) break;
        let v = cels[k++], m = /^\s*((?:[\w-]+\s*=\s*(?:"[^"]*"|[^\s|"]+)\s*)+)\|/.exec(v), n = 1;
        if (m) { const q = /rowspan\s*=\s*"?(\d+)/i.exec(m[1]); n = q ? +q[1] : 1; v = v.slice(m[0].length); }
        v = v.replace(/\u0001/g, "|");
        if (n > 1) resto[c] = { v, n: n - 1 };
        lin.push(v);
      }
      linhas.push(lin);
    }
    return linhas;
  };
  // nomes usados pela Wikipedia que diferem dos do jogo
  const APELIDO = { "athletico paranaense": 1021, "atletico mineiro": 1016, "vasco da gama": 1663, "red bull bragantino": 1818, "operario ferroviario": 8308, "operario": 8308, "operario pr": 8308, "botafogo sp": 1788, "botafogo pb": 1786, "sport": 8505, "sport recife": 8505, "america mineiro": 660, "atletico goianiense": 1007, "athletic": 10191, "vila nova": 2654, "internacional": 5396, "sao paulo": 9442, "santos": 5473, "flamengo": 4058, "corinthians": 2727, "palmeiras": 8542, "fluminense": 4092, "botafogo": 1783, "vitoria": 2552, "sao bernardo": 8278, "santa cruz": 5731, ypiranga: 1186, anapolis: 706 };
  const indice = clubes => { const m = new Map(), dup = new Set(); for (const c of Object.values(clubes)) if (c.pais === "Brasil") { const k = norma(c.curto); if (m.has(k)) dup.add(k); m.set(k, c.id); } dup.forEach(k => m.delete(k)); for (const k in APELIDO) if (clubes[APELIDO[k]] || Object.values(clubes).some(c => c.id === APELIDO[k])) m.set(k, APELIDO[k]); return m; };
  N.norma = norma; N.texto = texto; N.dataDe = dataDe; N.tabela = tabela; N.nomeLimpo = nomeLimpo; N.materia = materia; N.indice = indice;
  // trocas de tecnico de uma pagina de campeonato: [{tipo, clube, sai, entra, int, data, url}]
  N.lerTecnicos = (wiki, clubes) => {
    const i = wiki.search(/(?:Coaching|Managerial) changes\s*=/); if (i < 0) return [];
    const f = wiki.indexOf("\n|}", i), ix = indice(clubes), out = [];
    for (const l of tabela(wiki.slice(i, f < 0 ? i + 60000 : f))) {
      const clube = ix.get(norma(texto(l[0]))), sai = nomeLimpo(l[1]), entra = nomeLimpo(l[5]), dS = dataDe(texto(l[3])), dE = dataDe(texto(l[6])), url = materia(l[7] || "");
      if (clube == null) continue;
      if (entra && dE) out.push({ tipo: "tecnico", clube, sai, entra, int: /caretaker|interim/i.test(texto(l[5])) ? 1 : 0, data: dE, url });
      else if (sai && dS && url) out.push({ tipo: "tecnico", clube, sai, entra: null, data: dS, url });
    }
    return out;
  };
  // transferencias em definitivo de uma pagina de temporada. So vale se o banco do jogo tem o jogador, com esse nome, no clube de origem.
  N.lerTransferencias = (wiki, pagClube, clubes, jogadores) => {
    const ix = new Map(indice(clubes)), out = [];
    for (const c of Object.values(clubes)) if (!ix.has(norma(c.curto))) ix.set(norma(c.curto), c.id);
    const nomes = new Map(); for (const j of Object.values(jogadores)) { const k = norma(j.n); nomes.set(k, (nomes.get(k) || []).concat(j)); }
    const re = /^(={2,4})\s*(.*?)\s*\1\s*$/gm, tit = []; let m; while ((m = re.exec(wiki))) tit.push({ t: m[2].toLowerCase(), i: m.index });
    tit.forEach((h, n) => {
      const lado = /^(transfers )?in$/.test(h.t) ? "in" : /^(transfers )?out$/.test(h.t) ? "out" : null; if (!lado) return;
      for (const l of tabela(wiki.slice(h.i, (tit[n + 1] || { i: wiki.length }).i))) {
        const tx = l.map(texto), tudo = tx.join(" ");
        if (/loan|retire|aposent|return/i.test(tudo)) continue;
        const data = tx.map(dataDe).find(Boolean), url = l.map(materia).find(Boolean); if (!data || !url) continue;
        const k = tx.findIndex(t => nomes.has(norma(t))); if (k < 0) continue;
        const outro = tx.filter((t, i) => i !== k).map(t => ix.get(norma(t))).find(c => c != null && c !== pagClube); if (outro == null) continue;
        const de = lado === "in" ? outro : pagClube, para = lado === "in" ? pagClube : outro, js = nomes.get(norma(tx[k])).filter(j => j.c === de);
        if (js.length === 1) out.push({ tipo: "jogador", id: js[0].id, nome: js[0].n, de, para, data, url });
      }
    });
    return out;
  };

  // ---------- no jogo ----------
  if (typeof document === "undefined") return;
  const INICIO = "2026-01-04", DADOS = "dados/novidades.json", WIKI = "https://en.wikipedia.org/w/api.php?action=parse&prop=wikitext&format=json&formatversion=2&redirects=1&origin=*&page=";
  const chave = x => `${x.tipo[0]}${x.tipo === "tecnico" ? x.clube : x.id}:${x.data}`, seguro = u => /^https?:\/\/[^\s"'<>]+$/.test(u || "") ? u : null;
  let itens = [], gerado = "", vivo = [], quando = 0;
  const juntar = () => {
    const m = new Map(); for (const x of itens.concat(vivo)) m.set(chave(x), x);
    const l = [...m.values()].map((x, i) => [x, i]).sort((a, b) => a[0].data < b[0].data ? -1 : a[0].data > b[0].data ? 1 : a[1] - b[1]).map(x => x[0]);
    // noticia ainda sem anuncio oficial sai da lista quando aparece o fato confirmado do mesmo clube
    return l.filter(x => !x.previsto || !l.some(y => !y.previsto && y.entra && y.clube === x.clube && y.data >= x.desde));
  };
  N.lista = juntar;
  N.pronto = fetch(DADOS, { cache: "no-cache" }).then(r => r.ok ? r.json() : null).then(d => { if (d && Array.isArray(d.itens)) { itens = d.itens; gerado = d.gerado || ""; } }).catch(() => { });
  try { const g = JSON.parse(localStorage.getItem("mb-vida-real") || "null"); if (g) { vivo = g.itens || []; quando = g.quando || 0; } } catch (e) { }
  // uma vez por dia: as Series A e B deste ano e do proximo
  N.buscar = async forcar => {
    const S = MB.app && MB.app.S; if (!S || (!forcar && Date.now() - quando < 20 * 36e5)) return false;
    const a = new Date(), anos = a.getMonth() >= 9 ? [a.getFullYear(), a.getFullYear() + 1] : [a.getFullYear()], novos = []; let ok = 0;
    for (const ano of anos) for (const s of "AB") try {
      const r = await fetch(WIKI + encodeURIComponent(`${ano} Campeonato Brasileiro Série ${s}`)), d = r.ok ? await r.json() : null;
      if (d && d.parse) { ok++; novos.push(...N.lerTecnicos(d.parse.wikitext, S.clubes)); }
    } catch (e) { }
    if (!ok) return false;
    const hoje = a.toISOString().slice(0, 10), velho = new Map(vivo.map(x => [chave(x), x])); for (const x of novos) if (x.data <= hoje) velho.set(chave(x), x);
    vivo = [...velho.values()]; quando = Date.now();
    try { localStorage.setItem("mb-vida-real", JSON.stringify({ quando, itens: vivo })); } catch (e) { }
    return true;
  };
  if (MB.multiChavesMundo) { MB.multiChavesMundo.add("vr"); MB.multiChavesMundo.add("vrOff"); }   // com varios tecnicos, vale para o mundo todo
  const humanos = S => new Set([S.clubeId].concat(((S.multi && S.multi.tecs) || []).map(t => t.clubeId)));
  // aplica o que ja aconteceu ate a data da carreira
  N.aplicar = S => {
    if (!S || !S.clubes || S.vrOff || !juntar().length) return 0;
    const novo = !S.vr, feito = new Set(S.vr = S.vr || []), meus = humanos(S), rec = MB.addDias(S.data, -12); let n = 0, atrasadas = 0;
    for (const x of juntar()) {
      const k = chave(x); if (x.data > S.data || feito.has(k)) continue;
      S.vr.push(k); feito.add(k);
      const recente = x.data >= INICIO && x.data >= rec;
      if (x.tipo === "tecnico") {
        const c = S.clubes[x.clube]; if (!c || meus.has(c.id)) continue;
        const contar = recente && ("AB".includes(c.div) || c.div === (S.clubes[S.clubeId] || {}).div);   // noticia so das Series A e B e da divisao do usuario
        if (!x.entra) { if (norma(c.tecnico) !== norma(x.sai)) continue; c.tecnico = "a definir"; if (contar) MB.noticia(S, "transferencia", `${x.sai} não é mais técnico do ${c.curto}`, `O ${c.curto} está sem treinador e procura um nome para o cargo.`, { clube: c.id, real: 1 }); n++; continue; }
        if (norma(c.tecnico) === norma(x.entra)) continue;
        const ant = c.tecnico && c.tecnico !== "a definir" ? c.tecnico : null, era = Object.values(S.clubes).find(o => o.id !== c.id && o.pais === "Brasil" && !meus.has(o.id) && norma(o.tecnico) === norma(x.entra));
        if (era) era.tecnico = "a definir";
        c.tecnico = x.entra; n++; if (!recente) atrasadas++;
        if (contar) MB.noticia(S, "transferencia", x.int ? `${x.entra} assume o ${c.curto} como interino` : `${x.entra} é o novo técnico do ${c.curto}`,
          `${ant ? `Ele entra no lugar de ${ant}.` : "O cargo estava vago."}${era ? ` O ${era.curto} agora precisa de outro treinador.` : ""}`, { clube: c.id, real: 1 });
      } else if (x.tipo === "jogador") {
        const j = S.jogadores[x.id], a = S.clubes[x.de], b = S.clubes[x.para];
        // na carreira ele pode ja ter seguido outro caminho: entao fica como esta
        if (!j || !a || !b || j.c !== x.de || j.emp || j.aposentado || norma(j.n) !== norma(x.nome) || meus.has(x.de) || meus.has(x.para)) continue;
        MB.mudarClube(S, j, x.para); n++; if (MB.completarElenco) MB.completarElenco(S, x.de);
        if (recente) MB.noticia(S, "transferencia", `${j.n} troca o ${a.curto} pelo ${b.curto}`, `${j.n} é reforço do ${b.curto}.`, { jogador: j.id, clube: b.id, real: 1 });
      }
    }
    if (novo && atrasadas && S.data > "2026-01-25") MB.mensagem(S, "Departamento de futebol", "O mundo do jogo foi atualizado", `${atrasadas} trocas de técnico que aconteceram na vida real até ${MB.fmtData(S.data)} entraram na sua carreira. As próximas chegam aos poucos, cada uma no seu dia. Veja em Notícias, aba Vida real.`);
    return n;
  };
  const rodar = () => { const S = MB.app && MB.app.S; if (S) try { return N.aplicar(S); } catch (e) { console.warn("vida real", e); } };
  const fimOrig = MB.fimDoDia;
  MB.fimDoDia = function (S) { const r = fimOrig.apply(this, arguments); try { N.aplicar(S); } catch (e) { console.warn("vida real", e); } return r; };
  const irOrig = MB.app.irPara; let visto = null;
  MB.app.irPara = function () {   // carreira aberta agora: poe em dia e, sem segurar a tela, procura novidades
    const S = MB.app.S;
    if (S && S !== visto) { visto = S; N.pronto.then(() => { rodar(); return N.buscar(); }).then(t => { if (t && MB.app.S === S) rodar(); }); }
    return irOrig.apply(this, arguments);
  };

  // ---------- tela: Noticias, aba Vida real ----------
  const esc = MB.esc, T = MB.telas; let manch = null, manchEm = 0;
  const manchetes = async () => {   // RSS oficial do ge: so titulo e link para a materia
    if (manch && Date.now() - manchEm < 18e5) return manch;
    const r = await fetch("/api/noticias"); if (!r.ok) throw new Error(r.status);   // o ge nao deixa o navegador ler direto: passa pelo servidor do jogo
    manch = (await r.json()).itens.map(i => ({ t: String(i.t), u: seguro(i.u), d: new Date(i.d) })).filter(i => i.u); manchEm = Date.now();
    return manch;
  };
  N.tela = () => {
    const S = MB.app.S, c = id => S.clubes[id], nome = id => c(id) ? c(id).curto : "?", feito = new Set(S.vr || []), hoje = juntar().filter(x => x.data >= INICIO).reverse(), meus = humanos(S);
    const sit = x => x.tipo === "tecnico" && meus.has(x.clube) || x.tipo === "jogador" && (meus.has(x.de) || meus.has(x.para)) ? "No seu clube quem decide é você" : S.vrOff ? "Desligado" : feito.has(chave(x)) ? "Já vale na sua carreira" : `Chega em ${MB.fmtData(x.data)}`;
    MB.ui.tela(`<div class="abas" id="vr-abas"></div><div class="card"><h3>Vida real na sua carreira</h3>
      <p class="peq suave" style="margin:0 0 10px">Trocas de técnico e transferências de verdade entram no jogo no mesmo dia em que aconteceram. O clube que você dirige não muda. ${quando ? `Última busca: ${new Date(quando).toLocaleString("pt-BR", { day: "2-digit", month: "2-digit", hour: "2-digit", minute: "2-digit" })}.` : gerado ? `Dados de ${MB.fmtData(gerado)}.` : ""}</p>
      <div class="linha-ctrl"><button class="btn" id="vr-busca">Procurar novidades agora</button><button class="btn sec" id="vr-liga">${S.vrOff ? "Ligar" : "Desligar"} nesta carreira</button></div></div>
      <div class="card"><h3>O que mudou</h3><ul class="vr-lista">${hoje.slice(0, 40).map(x => { const u = seguro(x.url); return `<li><small>${MB.fmtData(x.data)}</small><div><b>${x.tipo === "jogador" ? `${esc(x.nome)}: do ${esc(nome(x.de))} para o ${esc(nome(x.para))}` : x.entra ? `${esc(x.entra)} ${x.previsto ? "deve assumir" : "assume"} o ${esc(nome(x.clube))}${x.int ? " (interino)" : ""}` : `${esc(x.sai)} deixa o ${esc(nome(x.clube))}`}</b><span class="peq suave">${sit(x)}${x.previsto ? " · ainda sem anúncio oficial" : ""}${u ? ` · <a href="${esc(u)}" target="_blank" rel="noopener noreferrer">ver a matéria</a>` : ""}</span></div></li>`; }).join("") || '<li class="suave">Sem novidades por enquanto.</li>'}</ul><p class="peq suave">Fonte das trocas de técnico: tabelas da Wikipédia (CC BY-SA), com a matéria citada em cada linha.</p></div>
      <div class="card"><h3>Manchetes do mercado no ge</h3><div id="vr-ge" class="suave">Buscando…</div><p class="peq suave">Só para leitura: manchete não muda a sua carreira. O link abre o site do ge.</p></div>`);
    abas("real");
    document.getElementById("vr-liga").onclick = () => { if (S.vrOff) { delete S.vrOff; rodar(); } else S.vrOff = 1; MB.app.salvarAuto(); N.tela(); };
    document.getElementById("vr-busca").onclick = async e => { const b = e.target; b.disabled = true; b.textContent = "Procurando…"; const antes = juntar().length, ok = await N.buscar(true); const n = rodar(); if (ok) MB.app.salvarAuto(); if (document.getElementById("vr-busca") === b) N.tela(); const d = juntar().length - antes; MB.ui.aviso(!ok ? "Sem conexão com a fonte agora. Tente mais tarde." : d > 0 ? `${d} ${d > 1 ? "novidades encontradas" : "novidade encontrada"}.` : n ? `${n} mudanças aplicadas na carreira.` : "Tudo em dia: nenhuma novidade desde a última busca."); };
    manchetes().then(l => { const d = document.getElementById("vr-ge"); if (d) d.innerHTML = l.length ? `<ul class="vr-lista">${l.map(i => `<li><small>${isNaN(i.d) ? "" : i.d.toLocaleDateString("pt-BR", { day: "2-digit", month: "2-digit" })}</small><div><a href="${esc(i.u)}" target="_blank" rel="noopener noreferrer">${esc(i.t)}</a></div></li>`).join("")}</ul>` : "Nenhuma manchete de mercado agora."; }).catch(() => { const d = document.getElementById("vr-ge"); if (d) d.textContent = "Sem conexão com o ge agora."; });
  };
  const notOrig = T.noticias;
  const abas = aba => {
    let d = document.querySelector("#vr-abas") || document.querySelector(".abas"); if (!d) return;
    if (d.id === "vr-abas") d.innerHTML = [["tudo", "Tudo"], ["meu", "Meu time"], ["rodada", "Rodada"], ["mercado", "Mercado"], ["copas", "Copas"]].map(([k, n]) => `<button onclick="MB.telas.noticias('${k}')">${n}</button>`).join("");
    d.insertAdjacentHTML("beforeend", `<button class="${aba === "real" ? "ativo" : ""}" onclick="MB.novidades.tela()">Vida real</button>`);
  };
  T.noticias = function () { const r = notOrig.apply(this, arguments); abas(); return r; };
})();
