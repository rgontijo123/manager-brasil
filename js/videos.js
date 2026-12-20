// VIDEOS DA PARTIDA (PROMPT_DEVS_videos_partida.md): clipes curtos, sem som, do tecnico na beira do campo.
// Biblioteca em web/videos (gerada por preparar_videos.py): manifest.json diz o que existe para cada clube.
// Modos: "nao" (desligado), "discreto" (so o painel ao lado) e "cinema" (painel maior e, na entrada, no gol e no VAR, a tela toda da arena).
// Placar, minuto, nomes e selos sao desenhados pelo jogo por cima do video. Sem clipe, entra o estadio nas cores do clube.
// O clipe "tecnico" e o tecnico do jogador: o adversario so usa "tecnico_rival". Sem a biblioteca, nada disto aparece.
(() => {
  if (typeof document === "undefined") return;
  const V = MB.videos = {};
  let porId = null, perfis = {}, padrao = null, M = null, cena = null, ultFim = 0, timer = null, fila = [];
  const $ = id => document.getElementById(id);
  const MODOS = { nao: "desligado", discreto: "discreto", cinema: "cinema" };
  V.modo = () => { const m = localStorage.getItem("mb-videos"); return MODOS[m] ? m : innerWidth > 760 ? "cinema" : "discreto"; };
  V.tem = () => !!porId;
  // movimento reduzido ou economia de dados: so as fotos, sem baixar video
  const soFoto = () => matchMedia("(prefers-reduced-motion: reduce)").matches || !!(navigator.connection && navigator.connection.saveData);

  // ---------- biblioteca ----------
  V.pronto = fetch("videos/manifest.json", { cache: "no-cache" }).then(r => r.ok ? r.json() : null).then(m => {
    if (!m || !m.clubes || !(Object.keys(m.clubes).length || Object.keys(m.perfis || {}).length)) return false;
    perfis = m.perfis || {}; padrao = m.padrao || null;
    porId = {}; for (const c of Object.values(m.clubes)) porId[c.id] = c;
    return true;
  }).catch(() => false);
  // sem um clipe proprio para o lance, vale outro que mostre a mesma reacao
  const RESERVA = { fim_vitoria: ["gol_favor"], fim_derrota: ["gol_contra"], susto: ["reclamacao"], tecnico_rival: ["tecnico"], lance_a_lance: ["tecnico"] };
  // ou um trecho do clipe do tecnico em que ele esta com a cara certa (preparar_videos.py, MOMENTOS).
  // Nunca o tecnico dando instrucao numa hora de reagir: se nao houver trecho que sirva, a cena nao usa video.
  const HUMOR = { tecnico: ["ordem"], substituicao: ["ordem"], reclamacao: ["bronca"], susto: ["bronca", "tenso"], quase: ["quase", "tenso"], var: ["tenso"], gol_contra: ["tenso"],
    gol_favor: ["feliz"], fim_vitoria: ["feliz"], fim_derrota: ["tenso"], fim_empate: ["tenso"], repouso: ["tenso", "ordem"],
    lance_a_lance: ["ordem", "tenso"], cobra_juiz: ["bronca"], pede_calma: ["ordem", "tenso"], orienta: ["ordem"], lamenta: ["tenso"], inconforma: ["bronca", "tenso"], alivio: ["tenso", "ordem"] };
  // perfil do tecnico escolhido pelo jogador (carreira): troca o conjunto de clipes do tecnico dele em qualquer clube
  // ELENCO (elenco_tecnicos.py): tecnicos ficticios em 6 reacoes, um para cada jeito de rosto do editor. Os campos sao os de MB.AV_OPCOES.
  // Regra de ouro: quem aparece na beira do campo e sempre quem o jogador escolheu ou montou, nunca um tecnico qualquer.
  const ELENCO = {
    t01: { pele: 2, cab: "topete", corCab: 2, barba: "rala", oculos: null }, t02: { pele: 0, cab: "curto", corCab: 7, barba: null, oculos: "aro" },
    t03: { pele: 0, cab: "curto", corCab: 5, barba: "rala", oculos: null }, t04: { pele: 1, cab: "careca", corCab: 1, barba: "cheia", oculos: null },
    t05: { pele: 2, cab: "comprido", corCab: 1, barba: "cheia", oculos: null }, t06: { pele: 3, cab: "curto", corCab: 0, barba: "cavanhaque", oculos: null },
  };
  const VIDEO_JEITO = { "tecnico-2": { pele: 5, cab: "crespo", corCab: 0, barba: "cheia", oculos: null } };
  const CENA = { quase: ["maos", "cabisbaixo"], susto: ["bronca", "tenso"], gol_favor: ["festa"], gol_contra: ["cabisbaixo", "tenso"], var: ["tenso"], reclamacao: ["bronca", "tenso"], substituicao: ["ordem", "tenso"],
    tecnico: ["ordem"], grito: ["bronca", "ordem"], entrada: ["tenso"], repouso: ["tenso"], fim_vitoria: ["festa"], fim_derrota: ["cabisbaixo"], fim_empate: ["tenso"],
    // lances do dia a dia do jogo: nenhum deles usa a pose de festa, que e so de gol e de vitoria
    cobra_juiz: ["bronca", "tenso"], pede_calma: ["tenso", "ordem"], orienta: ["ordem", "tenso"], lamenta: ["cabisbaixo", "tenso"], inconforma: ["maos", "bronca"], alivio: ["tenso", "ordem"], anda: ["tenso"], cobra: ["bronca"], abatido: ["cabisbaixo"] };
  const tem = (o, k) => typeof k === "string" && Object.prototype.hasOwnProperty.call(o, k);
  const foto = (k, pose) => `_tecnicos/elenco/${k}/${pose}.webp`;
  const doElenco = (k, cat) => CENA[cat] ? { fotos: CENA[cat].map(p => foto(k, p)), poster: foto(k, CENA[cat][0]), recorte: 1, pose: CENA[cat][0], duracao: CENA[cat].length > 1 ? 4.6 : cat === "gol_favor" ? 4.6 : 3.6, poses: CENA[cat] } : null;
  // o tecnico mais parecido com o rosto montado: pesa mais a pele, depois o cabelo, a barba e os oculos
  const GRUPO = { curto: 0, topete: 0, raspado: 1, careca: 1, calvo: 1, moicano: 1, crespo: 2, cacheado: 2, black: 3, trancas: 4, comprido: 5 };
  const longe = (a, b) => {
    const gris = c => c === 7 || c === 8, semCab = x => x.cab === "careca" || x.cab === "raspado";
    return Math.abs((a.pele || 0) - b.pele) * 2.4 + (a.cab === b.cab ? 0 : GRUPO[a.cab] === GRUPO[b.cab] ? 1 : 3)
      + (semCab(a) || semCab(b) ? 0 : gris(a.corCab) !== gris(b.corCab) ? 2.5 : Math.min(2, Math.abs(a.corCab - b.corCab) * .5))
      + (a.barba === b.barba ? 0 : !a.barba || !b.barba ? 1.6 : .8) + (!!a.oculos === !!b.oculos ? 0 : 1.6);
  };
  const opcoes = () => Object.assign({}, ELENCO, Object.fromEntries(Object.keys(perfis).filter(k => VIDEO_JEITO[k]).map(k => [k, VIDEO_JEITO[k]])));
  V.parecido = (ap, menos) => { const a = Object.assign({ pele: 2, cab: "curto", corCab: 1, barba: null, oculos: null }, ap), o = opcoes(); return Object.keys(o).filter(k => k !== menos).sort((x, y) => longe(a, o[x]) - longe(a, o[y]))[0]; };
  // escolha guardada (S.tecnico.vp): "auto" = parecido com o rosto montado, "clube" = os clipes do clube (so no PC de quem tem), ou um tecnico pelo nome.
  // Sem escolha: os clipes do clube, se existirem neste aparelho; senao, o parecido com o rosto.
  const temClube = () => !!(porId && Object.keys(porId).length);
  const quem = t => { const v = t && t.vp; return tem(perfis, v) || tem(ELENCO, v) ? v : v === "clube" && temClube() ? null : V.parecido(t && t.ap); };
  V.escolha = () => { const S = MB.app && MB.app.S; return (S && S.tecnico ? S.tecnico.vp : localStorage.getItem("mb-tec-vp")) || "auto"; };
  V.escolher = k => { const S = MB.app && MB.app.S; if (S && S.tecnico) S.tecnico.vp = k; localStorage.setItem("mb-tec-vp", k); };
  // o que vai para o aparelho do amigo: ele nao tem os clipes do clube, entao recebe o parecido
  V.paraAmigo = t => ({ ap: t.ap || null, vp: quem(t) || V.parecido(t.ap) });
  // o mesmo tecnico, recortado, para a mesa da coletiva
  V.retrato = (S, pose) => { if (!porId || !S || !S.tecnico) return null; const k = quem(S.tecnico); if (tem(ELENCO, k)) return "videos/" + foto(k, pose); const x = k && V.clipe(S.clubeId, "repouso", null, k); return x && x.recorte ? "videos/" + x.poster : null; };
  V.perfis = () => Object.entries(perfis).map(([k, p]) => ({ k, nome: p.nome, foto: "videos/" + ((p.momentos || {}).tenso || p.geral.tecnico).poster }));
  // clipe com "casa" mostra o estadio do clube: so vale com o time do jogador mandante
  let casa = false;
  const semFora = cl => cl && !casa ? Object.fromEntries(Object.entries(cl).filter(([, x]) => !x.casa)) : cl;
  V.clipe = (clube, cat, rival, perfil) => {
    if (tem(ELENCO, perfil)) return doElenco(perfil, cat);
    const pf = perfis[perfil], c = porId && porId[clube], cats = [cat].concat(RESERVA[cat] || []), hs = HUMOR[cat] || [];
    const fontes = pf ? [[(pf.clubes || {})[clube], (pf.momentosClube || {})[clube]], [pf.geral, pf.momentos]]
      : [c && [semFora((c.contra || {})[rival])], c && [c.clipes, c.momentos], cat !== "tecnico_rival" && padrao && [padrao.geral, padrao.momentos]].filter(Boolean);
    const pode = x => x && (!x.quem || x.quem === "generico" || x.quem === perfil);   // rosto do Ricardo (ou do tecnico negro) so com o avatar dele escolhido; vale p/ video e poster
    for (const [cl, mo] of fontes) {
      // gol e fim de jogo: a cena inteira da festa; nos outros lances, o trecho certo
      if (cat !== "tecnico") for (const k of cats) if (cl && pode(cl[k]) && !(cl[k].recorte && hs.some(h => mo && mo[h]))) return cl[k];   // recortado: o trecho marcado, em que ele nao sai do quadro
      for (const h of hs) if (mo && pode(mo[h])) return Object.assign({ humor: h }, mo[h]);
      if ((cat === "tecnico" || cat === "lance_a_lance") && cl && pode(cl.tecnico) && !mo) return cl.tecnico;
    }
    return null;
  };
  // partida por link: do outro lado tambem ha uma pessoa, entao o tecnico dela aparece nas cenas do time dela.
  // Cada um ve o tecnico que o outro escolheu; so quando os dois escolheram o mesmo, o do amigo troca pelo segundo mais parecido.
  const aoVivo = () => !!(M && M.P.sala);
  const perfilMeu = () => quem(M ? M.S.tecnico : MB.app && MB.app.S && MB.app.S.tecnico);
  const clipeRival = cat => {
    const ele = idDe(1 - M.lado), eu = idDe(M.lado);
    if (!aoVivo()) return V.clipe(ele, "tecnico_rival", eu);
    const t = clubeDe(1 - M.lado).tec || {}, n = [...String(nomeTec(1 - M.lado))].reduce((a, c) => a + c.charCodeAt(0), 0), ks = Object.keys(ELENCO), meu = perfilMeu();
    let k = tem(perfis, t.vp) || tem(ELENCO, t.vp) ? t.vp : t.ap ? V.parecido(t.ap) : ks[n % ks.length];
    if (k === meu) k = V.parecido(t.ap || opcoes()[k], meu);
    return V.clipe(ele, cat, eu, k);
  };
  // o video inteiro fica na memoria (blob): assim da para comecar de qualquer ponto, mesmo sem o servidor aceitar pedacos
  const blobs = new Map();
  const baixar = x => {
    if (!blobs.has(x.video)) blobs.set(x.video, fetch("videos/" + x.video).then(r => { if (!r.ok) throw new Error(r.status); return r.blob(); }).then(b => URL.createObjectURL(b)).catch(() => { blobs.delete(x.video); return null; }));
    return blobs.get(x.video);
  };
  // so os clipes dos dois clubes do proximo jogo; os do jogo anterior saem da memoria
  V.preparar = (meu, rival, emCasa) => {
    casa = M ? M.lado === 0 && !M.jogo.neutro : !!emCasa;
    if (!porId || V.modo() === "nao" || soFoto()) return [];
    const quer = new Map(), poe = x => { if (x && x.fotos) x.fotos.forEach(f => { new Image().src = "videos/" + f; }); else if (x) quer.set(x.video, x); };
    for (const k of ["entrada", "confronto", "tecnico", "lance_a_lance", "gol_favor", "gol_contra", "substituicao", "reclamacao", "var", "fim_vitoria", "fim_derrota", "fim_empate", "quase", "susto", "grito", "encarada"]) poe(V.clipe(meu, k, rival, perfilMeu()));
    if (M && aoVivo()) for (const k of ["tecnico", "gol_favor", "substituicao", "reclamacao", "quase"]) poe(clipeRival(k)); else poe(V.clipe(rival, "tecnico_rival", meu));
    for (const [k, p] of blobs) if (!quer.has(k)) { blobs.delete(k); p.then(u => u && URL.revokeObjectURL(u)); }
    for (const x of quer.values()) baixar(x);
    return [...quer.keys()];
  };

  // ---------- desenho ----------
  const clubeDe = l => M.S.clubes[M.P.t[l].id];
  const idDe = l => { const c = clubeDe(l); return c.oid || c.id; };   // partida por link: o clube da sala guarda o id de origem
  const nomeTec = l => l === M.lado ? M.S.tecnico.nome : clubeDe(l).tecnico || "Técnico";
  const rosto = (l, tam) => {
    const c = clubeDe(l);
    try { return l === M.lado ? MB.avatarTecnico(M.S, c, tam) : MB.avatar(MB.tecFake(nomeTec(l)), c, tam, { terno: true }); } catch (e) { return MB.ui.escudo(c, tam); }
  };
  const escuro = h => /^#/.test(h || "") && MB.textoSobre(h) === "#111111" ? "#39424f" : h || "#39424f";
  // um quadro: estadio nas cores do clube + (clipe ou rosto desenhado)
  function quadro(l, x, semRosto, o = {}) {
    const c = clubeDe(l);
    return `<div class="vp-quadro" style="--c1:${c.cor1};--c2:${escuro(c.cor2)}"><div class="vp-estadio"></div>
      ${x && x.fotos ? `${semRosto ? "" : `<div class="vp-brasao">${MB.ui.escudo(c, 150)}</div>`}<div class="vp-fig vp-f-${x.pose}">${x.fotos.map((f, i, l) => `<img class="vp-rec${l.length > 1 ? ` vp-p${i}` : ""}" src="videos/${f}" alt="">`).join("")}</div>` : o.duelo && !x ? `<div class="vp-emblema">${MB.ui.escudo(c, 150)}</div>` : x && x.recorte ? `${semRosto ? "" : `<div class="vp-brasao">${MB.ui.escudo(c, 150)}</div>`}<img class="vp-rec" src="videos/${x.poster}" alt="">${o.parado ? "" : `<canvas class="vp-rec" width="480" height="854"></canvas><video class="vp-fonte" muted playsinline></video>`}` : x && o.parado ? `<img class="vp-foto${x.quem ? " vp-inteiro" : ""}" src="videos/${x.poster}" alt="">` : x ? `<video class="${x.quem ? "vp-inteiro" : ""}" muted playsinline disablepictureinpicture poster="videos/${x.poster}"></video>` : o.craque ? `<div class="vp-rosto vp-craque">${MB.avatar(o.craque, c, 190)}</div>` : semRosto ? `<div class="vp-emblema">${MB.ui.escudo(c, 96)}</div>` : `<div class="vp-rosto">${rosto(l, 130)}</div>`}</div>`;
  }
  const sigla = l => { const c = clubeDe(l); return `${MB.ui.escudo(c, 18)}<b>${MB.esc(MB.siglaClube(c))}</b>`; };
  const placarHtml = () => `<div class="vp-placar">${sigla(0)}<span class="vp-gols"></span>${sigla(1)}<span class="vp-min"></span><small>${MB.esc(MB.COMP_NOMES[M.jogo.comp] || "")}</small></div>`;
  const tarjaHtml = o => `<div class="vp-tarja"><span><b>${MB.esc(o.titulo)}</b>${o.sub ? `<small>${MB.esc(o.sub)}</small>` : ""}</span></div>`;
  // ritmo de cada reacao: a tensa vai em camera lenta
  const VEL = { tenso: .55, quase: .5, bronca: .8, feliz: .7 };
  const vel = x => x && x.t ? Math.max(VEL[x.humor] || 1, 0.5) : 1;
  const quanto = x => x ? x.t ? (x.t[1] - x.t[0]) / vel(x) : x.duracao : 0;
  // a cena nova nasce por cima da antiga, transparente, e so aparece (em fade) quando o primeiro quadro esta pronto; a antiga sai depois
  const FADE = 550;
  function desenhar(host, o) {
    const lados = o.duelo ? [M.lado, 1 - M.lado] : [o.lado];
    const clipes = o.duelo ? [V.clipe(idDe(M.lado), "tecnico", idDe(1 - M.lado), perfilMeu()), clipeRival("tecnico")] : [o.x];
    const cena = document.createElement("div");
    cena.className = `vp-cena${o.duelo ? " duelo" : ""}${o.parado ? " parado" : ""}${o.cat === "gol_favor" ? " vp-gol" : ""}`;
    cena.innerHTML = `${lados.map((l, i) => quadro(l, clipes[i], o.semRosto, o)).join("")}${o.duelo ? '<span class="vp-x">×</span>' : ""}
      ${placarHtml()}${o.selo ? `<span class="vp-selo">${MB.esc(o.selo)}</span>` : ""}${o.grito ? `<div class="vp-grito">${MB.esc(o.grito)}</div>` : ""}${tarjaHtml(o)}`;
    host.appendChild(cena);
    placarAoVivo();
    let foi = false;
    const mostrar = () => {
      if (foi || !cena.isConnected) return; foi = true;
      if (o.aoMostrar) o.aoMostrar();
      requestAnimationFrame(() => { cena.offsetWidth; cena.classList.add("mostra"); });
      setTimeout(() => { let a = cena.previousElementSibling; while (a) { const b = a.previousElementSibling; a.remove(); a = b; } }, FADE + 80);
    };
    const imgs = [...cena.querySelectorAll("img.vp-rec, img.vp-foto")], vids = [...cena.querySelectorAll("video")];
    Promise.all(imgs.map(i => i.decode ? i.decode().catch(() => { }) : 0)).then(() => { if (!vids.length || o.parado || soFoto()) mostrar(); });
    setTimeout(mostrar, 900);   // internet lenta: entra com a foto
    if (o.parado || soFoto()) return;
    vids.forEach((v, i) => {
      const x = clipes.filter(c => c && c.video)[i], ini = x.t ? x.t[0] : 0, fim = x.t ? x.t[1] : Infinity;
      v.muted = true; v.loop = !!o.loop; if (o.loop) v.classList.add("vp-loop");   // reacao acontece uma vez; o lance a lance ambiente fica em loop
      const parar = () => { v.dataset.parou = 1; v.pause(); };
      v.onerror = () => { v.remove(); mostrar(); };
      v.onended = parar;
      const olhar = () => { if (!v.isConnected || v.dataset.parou) return; if (v.currentTime >= fim - .03) return parar(); requestAnimationFrame(olhar); };
      baixar(x).then(u => {
        if (!u || !v.isConnected) return mostrar();
        v.src = u; v.defaultPlaybackRate = v.playbackRate = vel(x);
        if (ini) v.currentTime = ini;
        v.addEventListener(ini ? "seeked" : "loadeddata", () => { olhar(); if (i === 0) setTimeout(mostrar, 60); }, { once: true });
        v.play().catch(() => { });
        if (x.recorte) recortar(v);
      });
    });
  }
  // As fotos do elenco ficam firmes: nada de deformar a imagem para fingir movimento (o pescoco e os bracos esticavam). A reacao e a troca de foto; o CSS so move a figura inteira.
  // tecnico recortado: metade de cima do video e a imagem, metade de baixo e a transparencia
  function recortar(v) {
    const cv = v.parentNode.querySelector("canvas"), img = v.parentNode.querySelector("img.vp-rec"), g = cv && cv.getContext("webgl", { premultipliedAlpha: false });
    if (!g) return;   // sem WebGL fica a foto
    const sh = (t, c) => { const s = g.createShader(t); g.shaderSource(s, c); g.compileShader(s); return s; }, p = g.createProgram();
    g.attachShader(p, sh(g.VERTEX_SHADER, "attribute vec2 a;varying vec2 u;void main(){u=vec2(a.x*.5+.5,.5-a.y*.5);gl_Position=vec4(a,0.,1.);}"));
    g.attachShader(p, sh(g.FRAGMENT_SHADER, "precision mediump float;varying vec2 u;uniform sampler2D t;void main(){vec3 c=texture2D(t,vec2(u.x,clamp(u.y*.5,0.,.498))).rgb;float a=texture2D(t,vec2(u.x,.5+clamp(u.y*.5,.002,.5))).r;gl_FragColor=vec4(c,smoothstep(.06,.94,a));}"));
    g.linkProgram(p); g.useProgram(p);
    g.bindBuffer(g.ARRAY_BUFFER, g.createBuffer()); g.bufferData(g.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), g.STATIC_DRAW);
    const l = g.getAttribLocation(p, "a"); g.enableVertexAttribArray(l); g.vertexAttribPointer(l, 2, g.FLOAT, false, 0, 0);
    g.bindTexture(g.TEXTURE_2D, g.createTexture());
    for (const [k, w] of [[g.TEXTURE_WRAP_S, g.CLAMP_TO_EDGE], [g.TEXTURE_WRAP_T, g.CLAMP_TO_EDGE], [g.TEXTURE_MIN_FILTER, g.LINEAR], [g.TEXTURE_MAG_FILTER, g.LINEAR]]) g.texParameteri(g.TEXTURE_2D, k, w);
    let ult = -1;
    const q = () => {
      if (!v.isConnected) { const x = g.getExtension("WEBGL_lose_context"); if (x) x.loseContext(); return; }
      if (v.readyState >= 2 && v.currentTime !== ult) {
        ult = v.currentTime; g.texImage2D(g.TEXTURE_2D, 0, g.RGB, g.RGB, g.UNSIGNED_BYTE, v); g.drawArrays(g.TRIANGLE_STRIP, 0, 4);
        if (img && img.style.visibility !== "hidden") img.style.visibility = "hidden";
      }
      requestAnimationFrame(q);
    };
    q();
  }
  // placar e minuto copiados da tela: o video nunca conta um gol antes da narracao
  function placarAoVivo() {
    const g = [$("pl0"), $("pl1")].map(e => e ? e.textContent : "0").join(" – "), t = $("relogio") ? $("relogio").textContent : "";
    document.querySelectorAll(".vp-gols").forEach(e => { if (e.textContent !== g) e.textContent = g; });
    document.querySelectorAll(".vp-min").forEach(e => { if (e.textContent !== t) e.textContent = t; });
  }
  // entre os lances ele troca de pose de vez em quando: observa, orienta, cobra. O que ele faz depende do placar e do minuto.
  let voltaRep = 0, repEm = 0, repDur = 0;
  function animo() {
    const n = [+($("pl0") || {}).textContent || 0, +($("pl1") || {}).textContent || 0], d = M ? n[M.lado] - n[1 - M.lado] : 0, fim = M && M.relogio >= 72;
    const A = ["anda", "De olho no jogo"], O = ["orienta", "Orienta o time"], C = ["cobra", "Cobra reação"], B = ["abatido", "Pensa no que mudar"], K = ["orienta", "Pede calma"], L = ["orienta", "Manda o time para a frente"];
    return d < 0 ? (fim ? [C, L, A] : [A, O, B, C]) : d > 0 ? (fim ? [K, A, O] : [A, O]) : fim ? [A, L, C] : [A, O];
  }
  function repouso(forca) {
    const p = $("vp-painel"); if (!p || !M) return;
    if (!forca && p.lastElementChild && p.lastElementChild.classList.contains("parado")) return;   // ja esta em repouso
    const L = animo(), [cat, sub] = forca ? L[++voltaRep % L.length] : L[0]; if (!forca) voltaRep = 0;
    const perfil = perfilMeu(), amb = !tem(ELENCO, perfil) && V.clipe(idDe(M.lado), "lance_a_lance", idDe(1 - M.lado), perfil);
    if (amb && amb.video && amb.quem && !soFoto()) {   // lance a lance: imagem da transmissao em loop ate um evento interromper
      repEm = performance.now(); repDur = 1e9;
      desenhar(p, { lado: M.lado, x: amb, loop: true, titulo: nomeTec(M.lado), sub: "Lance a lance" });
      return;
    }
    const x = V.clipe(idDe(M.lado), tem(ELENCO, perfil) ? cat : "repouso", idDe(1 - M.lado), perfil);
    if (x && x.fotos) { x.fotos = x.fotos.slice(0, 1); x.poses = x.poses.slice(0, 1); }
    repEm = performance.now(); repDur = (cat === "anda" ? 14000 : 8000) + Math.random() * 4000;
    desenhar(p, { lado: M.lado, x, parado: true, titulo: nomeTec(M.lado), sub: x && x.fotos ? sub : clubeDe(M.lado).nome });
  }
  function recolher() { const a = $("vp-arena"); if (a) { a.classList.remove("mostra"); setTimeout(() => { if (!a.classList.contains("mostra") && !(cena && cena.grande)) a.innerHTML = ""; }, 650); } }
  function acabar() { const era = cena; cena = null; if (!era || era.prio >= 1) ultFim = performance.now(); if (era && era.deGol && !(fila[0] && fila[0].deGol)) golEm = 0;
    if (!(era && era.grande && fila[0] && fila[0].grande)) recolher();   // entrada -> tecnico contra tecnico: uma cena funde na outra, sem mostrar o campo no meio
    if (era && !era.grande) repouso(); proximo(); }
  function proximo() { if (!cena && fila.length) tocar(fila.shift()); }

  // ---------- fila: gol e VAR passam na frente; as outras cenas respeitam um tempo de respiro ----------
  const RESPIRO = { 1: 6000, 1.5: 0, 2: 1500, 2.5: 0, 3: 0 };
  function tocar(o) {
    if (!M || !$("vp-painel") || V.modo() === "nao") return false;
    const agora = performance.now();
    if (cena ? o.prio < cena.prio || (o.prio === cena.prio && o.prio < 3 && !o.grito) : !o.seguida && agora - ultFim < RESPIRO[o.prio] && !o.grito) return false;
    const eu = idDe(M.lado), ele = idDe(1 - M.lado);
    if (o.prio >= 3 && !o.seguida) fila = [];
    o.x = o.lado === M.lado ? V.clipe(eu, o.cat, ele, perfilMeu()) : clipeRival(o.cat);
    if (o.cat === "confronto" && !o.x) o.duelo = true;
    if (!o.x && o.prio < 2) return false;   // sem a reacao certa, o lance comum fica so no campinho
    if (o.x && o.x.fotos) o.dur = Math.min(o.dur, o.x.duracao); else if (o.x && o.x.t) o.dur = Math.min(o.dur, Math.max(3, quanto(o.x) + 1.4));   // nao fica parado no ultimo quadro por muito tempo
    o.grande = !!o.grande && V.modo() === "cinema" && innerWidth > 760 && !(document.body.classList.contains("em-tv") && (!o.doInicio || MB.visao3d.cheia()));   // na transmissao 3D o tecnico fica no canto: nao tapa o replay
    if (cena && cena.grande && !o.grande) recolher();
    cena = o; o.resta = o.dur * 1000; o.ult = agora; o.desde = agora;
    const host = o.grande ? $("vp-arena") : $("vp-painel");
    if (o.grande) {   // a cena cabe na parte visivel da tela: a faixa com o nome nunca fica escondida embaixo
      const r = host.parentNode.getBoundingClientRect(), sobra = innerHeight - Math.max(r.top, 0) - 14;
      host.style.height = r.top > 0 && r.height > sobra ? Math.max(260, sobra) + "px" : "100%";
    }
    if (o.grande) { repouso(); o.aoMostrar = () => { if (cena === o) host.classList.add("mostra"); }; }
    desenhar(host, o);
    return true;
  }
  // o jogo espera a festa (ou a tristeza) do gol terminar: nao sai uma falta com o tecnico ainda comemorando. Por link nao da para esperar: ver V.evento.
  let golEm = 0, ultEv = null;
  V.segura = () => !!(M && golEm && !M.P.sala && !M.pulando && M.vel !== "rapido" && performance.now() - golEm < 7000 && (!cena || cena.deGol || performance.now() - golEm < 1300));
  V._quem = () => { const p = x => x && x.poster; return M ? { meu: p(V.clipe(idDe(M.lado), "repouso", idDe(1 - M.lado), perfilMeu())), dele: p(clipeRival("repouso")) } : null; };
  V._tocar = tocar; V._cena = () => cena;   // testes

  // pausa, painel aberto por cima ou aba escondida: o video para e continua de onde estava
  function pulso() {
    if (!M || !$("vp-painel")) { clearInterval(timer); timer = null; return; }
    placarAoVivo();
    const md = $("modal"), anda = !M.pausaUsuario && !M.congelado && !document.hidden && (!md || md.classList.contains("oculto")), ag = performance.now();
    document.querySelectorAll("#vp-painel video, #vp-arena video").forEach(v => { if (!v.src || v.dataset.parou) return; if (anda && v.paused) v.play().catch(() => { }); else if (!anda && !v.paused) v.pause(); });
    // classico: os dois tecnicos se encaram perto do fim do 1o tempo, uma vez por jogo
    if (!cena && anda && M.rodando && !M.encarou && M.vel !== "rapido" && M.relogio >= 41 && M.relogio < 45 && V.clipe(idDe(M.lado), "encarada", idDe(1 - M.lado), perfilMeu()))
      M.encarou = tocar({ cat: "encarada", lado: M.lado, prio: 2, dur: 5, titulo: `${nomeTec(M.lado)} × ${nomeTec(1 - M.lado)}`, sub: "Clima quente entre os técnicos" });
    if (!cena && anda && ag - repEm > repDur && M.vel !== "rapido" && !$("vp-painel").querySelector("video.vp-loop")) {
      const p = $("vp-painel").lastElementChild;
      if (p && p.querySelector(".vp-fig")) repouso(true);
      else if (ag - repEm > 6000 && ag - ultFim > 4500) { repEm = ag; tocar({ cat: "tecnico", lado: M.lado, prio: .5, dur: 4.5, titulo: nomeTec(M.lado), sub: "Orienta o time" }); }   // tecnico em video: toca o trecho dele dando instrucao
    }
    if (!cena) return;
    if (anda) cena.resta -= ag - cena.ult;
    cena.ult = ag;
    if (cena.resta <= 0) acabar();
  }

  // ---------- ganchos da partida (partida.js) ----------
  const botao = () => { const b = $("vp-modo"); if (b) { b.textContent = "Vídeo: " + MODOS[V.modo()]; b.classList.toggle("ativo", V.modo() !== "nao"); } };
  function lugares() {
    const lado = document.querySelector(".painel-lado"), arena = document.querySelector(".arena");
    if (!lado || !arena) return false;
    ["vp-painel", "vp-arena"].forEach(i => $(i) && $(i).remove());
    document.body.classList.toggle("vp-cinema", V.modo() === "cinema");
    if (V.modo() === "nao") return false;
    const p = document.createElement("div"); p.id = "vp-painel";
    // no celular o painel fica junto do lance em destaque, acima do campinho
    if (innerWidth <= 760) arena.prepend(p); else lado.prepend(p);
    const a = document.createElement("div"); a.id = "vp-arena"; a.onclick = () => { if (cena && cena.grande) acabar(); }; a.title = "Clique para voltar ao campo"; arena.appendChild(a);
    return true;
  }
  V.montar = Mx => {
    M = Mx; cena = null; fila = []; ultFim = 0; golEm = 0; repEm = performance.now();
    if (!porId) return;
    const som = $("b-torc");
    if (som) {
      som.parentNode.insertAdjacentHTML("afterend", `<div class="grupo"><button id="vp-modo" title="Vídeos da partida: desligado, discreto ou cinema"></button></div>`);
      botao();
      $("vp-modo").onclick = () => {
        const l = Object.keys(MODOS); localStorage.setItem("mb-videos", l[(l.indexOf(V.modo()) + 1) % l.length]);
        cena = null; fila = []; botao();
        if (lugares()) { V.preparar(idDe(M.lado), idDe(1 - M.lado)); repouso(); ligar(); }
      };
    }
    if (!lugares()) return;
    V.preparar(idDe(M.lado), idDe(1 - M.lado));
    repouso(); ligar();
    if (M.vel === "rapido") return;
    const c = clubeDe(M.lado);
    fila = [{ cat: "confronto", lado: M.lado, prio: 2, dur: 5, grande: true, seguida: true, doInicio: true, titulo: `${nomeTec(M.lado)} × ${nomeTec(1 - M.lado)}`, sub: "Técnico contra técnico" }];
    tocar({ cat: "entrada", lado: M.lado, prio: 2, dur: 4.2, grande: true, seguida: true, doInicio: true, semRosto: true, titulo: M.jogo.neutro ? "Os times em campo" : clubeDe(0).estadio || "Os times em campo", sub: c.nome });
  };
  function ligar() { clearInterval(timer); timer = setInterval(pulso, 200); }
  const craque = e => { const j = e.jog != null ? M.S.jogadores[e.jog] : null; return j ? MB.apelido(j.n) : ""; };
  // [chance do meu time, chance do adversario]
  const REACAO = { trave: ["Na trave!", "A trave salvou!"], defesa: ["O goleiro pegou!", "O goleiro salvou!"], fora: ["Pra fora!", "Passou perto!"], bloqueio: ["Travaram na hora!", "A defesa cortou!"] };
  V.evento = (Mx, e) => {
    if (Mx !== M || !porId || M.pulando || M.vel === "rapido" || V.modo() === "nao" || e.t == null) return;
    if (["passe", "contexto", "ambiente", "plantao", "acrescimo", "tatica", "catimba"].includes(e.tipo)) return;
    ultEv = e;
    if (cena && cena.ev && cena.ev !== e && (cena.deGol || cena.prio >= 3 || performance.now() - cena.desde > 2500)) { fila = fila.filter(o => !o.ev); acabar(); ultFim = 0; }   // saiu outro lance: a reacao ao anterior acabou
    const meu = e.t === M.lado, c = clubeDe(e.t), eu = { titulo: nomeTec(M.lado), sub: clubeDe(M.lado).nome };
    if (e.tipo === "gol") {
      // espera um instante: primeiro a bola na rede no campinho, depois a festa
      golEm = performance.now();
      const Mi = M; setTimeout(() => { if (M !== Mi || M.pulando || ultEv !== e) return;
        if (meu) tocar({ ev: e, deGol: true, cat: "gol_favor", lado: M.lado, prio: 3, dur: 5.2, grande: true, doInicio: true, semRosto: true, craque: e.jog != null ? M.S.jogadores[e.jog] : null, titulo: `Gol de ${craque(e) || c.curto}!`, sub: c.nome, selo: "GOL" });
        else if (aoVivo()) {   // primeiro a festa do tecnico que marcou, depois a reacao do daqui
          if (tocar({ ev: e, deGol: true, cat: "gol_favor", lado: e.t, prio: 3, dur: 4.5, doInicio: true, titulo: `Gol de ${craque(e) || c.curto}!`, sub: `${nomeTec(e.t)} · ${c.nome}`, selo: "GOL" }))
            fila.push(Object.assign({ ev: e, deGol: true, cat: "gol_contra", lado: M.lado, prio: 3, dur: 4, seguida: true }, eu, { sub: `Gol do ${c.curto}` }));
        } else tocar(Object.assign({ ev: e, deGol: true, cat: "gol_contra", lado: M.lado, prio: 3, dur: 4.6 }, eu, { sub: `Gol do ${c.curto}` })); }, 1100);
    } else if (e.tipo === "var") {
      // a decisao foi boa para quem? gol ou penalti anulado e cartao que vira vermelho prejudicam o time do lance; penalti marcado e vermelho revisto ajudam
      const ajudou = /é pênalti|revisto|validado/i.test(e.varTit || ""), bom = ajudou === meu;
      tocar(Object.assign({ ev: e, cat: V.clipe(idDe(M.lado), "var", idDe(1 - M.lado), perfilMeu()) ? "var" : bom ? "alivio" : "inconforma", lado: M.lado, prio: 3, dur: 5, selo: "VAR" }, eu, { titulo: e.varTit || "VAR: gol anulado", sub: bom ? `Decisão a favor do ${clubeDe(M.lado).curto}` : `${nomeTec(M.lado)} não se conforma` }));
    } else if (e.origem === "penalti" && e.tipo !== "gol") tocar(Object.assign({ ev: e, cat: meu ? "quase" : "alivio", lado: M.lado, prio: 3, dur: 4.8, selo: "PÊNALTI" }, eu, meu ? { titulo: "Perdeu o pênalti!", sub: craque(e) } : { titulo: e.tipo === "defesa" ? "Pegou o pênalti!" : "Pênalti para fora!", sub: `O ${clubeDe(M.lado).curto} segue vivo` }));
    else if (e.tipo === "falta" && !aoVivo()) tocar(Object.assign({ ev: e, cat: meu ? "pede_calma" : "cobra_juiz", lado: M.lado, prio: 1, dur: 3.8 }, eu, { sub: meu ? `Falta do ${c.curto}: pede calma` : "Falta sofrida: cobra cartão do juiz" }));
    else if (e.tipo === "escanteio" && !aoVivo()) tocar(Object.assign({ ev: e, cat: "orienta", lado: M.lado, prio: 1, dur: 3.6 }, eu, { sub: meu ? "Escanteio: manda os zagueiros para a área" : "Escanteio contra: acerta a marcação" }));
    else if (e.tipo === "impedimento" && meu && !aoVivo()) tocar(Object.assign({ ev: e, cat: "lamenta", lado: M.lado, prio: 1, dur: 3.6 }, eu, { sub: "Impedido: lamenta o ataque perdido" }));
    else if (e.tipo === "lesao" && meu) tocar(Object.assign({ ev: e, cat: "lamenta", lado: M.lado, prio: 2, dur: 4.4 }, eu, { sub: `Preocupado com ${craque(e) || "a lesão"}` }));
    else if (e.tipo === "vermelho" && !meu && !aoVivo()) tocar(Object.assign({ ev: e, cat: "orienta", lado: M.lado, prio: 2, dur: 4.6 }, eu, { sub: `${c.curto} com um a menos: manda atacar` }));
    else if (e.tipo === "amarelo" && !meu && !aoVivo()) tocar(Object.assign({ ev: e, cat: "cobra_juiz", lado: M.lado, prio: 1.5, dur: 3.8 }, eu, { sub: `Amarelo para ${craque(e)}: pede mais rigor` }));
    else if (e.tipo === "sub" && meu) tocar(Object.assign({ ev: e, cat: "substituicao", lado: M.lado, prio: 1, dur: 4.5 }, eu, { sub: `Mexe no ${c.curto}` }));
    else if (e.tipo === "vermelho" && meu) tocar(Object.assign({ ev: e, cat: "reclamacao", lado: M.lado, prio: 2, dur: 5 }, eu, { sub: `${craque(e)} expulso` }));
    else if (e.tipo === "amarelo" && meu) tocar(Object.assign({ ev: e, cat: "reclamacao", lado: M.lado, prio: 1.5, dur: 4 }, eu, { sub: `Amarelo para ${craque(e)}` }));
    else if (aoVivo() && !meu && ["sub", "vermelho", "amarelo"].includes(e.tipo)) {
      const q = craque(e);
      tocar({ ev: e, cat: e.tipo === "sub" ? "substituicao" : "reclamacao", lado: e.t, prio: e.tipo === "vermelho" ? 2 : 1, dur: 4.5, titulo: nomeTec(e.t), sub: e.tipo === "sub" ? `Mexe no ${c.curto}` : e.tipo === "vermelho" ? `${q} expulso` : `Amarelo para ${q}` });
    } else if (REACAO[e.tipo] && (e.imp >= 2 || e.tipo === "trave")) {
      // a reacao e sempre do tecnico do jogador: lamenta a chance dele, cobra a defesa na chance do outro
      const [t1, t2] = REACAO[e.tipo], q = craque(e), forte = e.tipo === "trave" || e.imp >= 3;
      if (aoVivo() && !meu) tocar({ ev: e, cat: "quase", lado: e.t, prio: forte ? 2.5 : 1, dur: 4.8, titulo: t1, sub: q ? `${q} quase marca` : `${nomeTec(e.t)} lamenta`, selo: e.tipo === "trave" ? "NA TRAVE" : null });
      else tocar({ ev: e, cat: meu ? "quase" : "susto", lado: M.lado, prio: forte ? 2.5 : 1, dur: 4.8, titulo: meu ? t1 : t2, sub: meu ? (q ? `${q} quase marca` : `Quase o gol do ${c.curto}`) : `${nomeTec(M.lado)} cobra a defesa`, selo: e.tipo === "trave" ? "NA TRAVE" : null });
    }
  };
  // strip no alto da janela de intervalo e de fim de jogo
  function faixa(o) {
    const cx = $("modal-conteudo"); if (!cx || !M || !porId || V.modo() === "nao") return;
    const d = document.createElement("div"); d.className = "vp-faixa"; cx.prepend(d);
    o.lado = M.lado; o.x = V.clipe(idDe(M.lado), o.cat, idDe(1 - M.lado), perfilMeu()); o.semRosto = o.cat === "entrada";
    desenhar(d, o);
  }
  V.intervalo = () => { cena = null; fila = []; recolher(); if (M && V.modo() === "cinema") { repouso(); faixa({ cat: "entrada", titulo: "Intervalo", sub: clubeDe(0).estadio || "" }); } };
  V.fim = g => {
    if (!M) return;
    cena = null; fila = []; recolher();
    const a = M.lado === 0 ? g.gm - g.gv : g.gv - g.gm, p = g.pm == null ? 0 : M.lado === 0 ? g.pm - g.pv : g.pv - g.pm, d = a || p;
    faixa({ cat: d > 0 ? "fim_vitoria" : d < 0 ? "fim_derrota" : "fim_empate", doInicio: true, titulo: d > 0 ? "Vitória!" : d < 0 ? "Derrota" : "Empate", sub: `${nomeTec(M.lado)} · ${clubeDe(M.lado).nome}` });
  };
  V.fechar = () => { M = null; cena = null; fila = []; clearInterval(timer); timer = null; };

  // lance de perigo animado no campinho: a cena que cobre o campo sai da frente
  if (MB.lance2d && MB.lance2d.lance) {
    const orig = MB.lance2d.lance;
    MB.lance2d.lance = (Mx, e) => { const R = orig(Mx, e); if (R && !R.ignorado && (e.imp || 0) >= 2 && cena && cena.grande) { fila = []; acabar(); } return R; };
  }
  // grito da beira do campo: aparece o tecnico gritando
  if (MB.gritar) {
    const orig = MB.gritar;
    MB.gritar = function (P, lado, tipo) {
      const r = orig.apply(this, arguments);
      try { if (r && r.ok && M && P === M.P && lado === M.lado && M.vel !== "rapido") tocar({ cat: V.clipe(idDe(lado), "grito", idDe(1 - lado), perfilMeu()) ? "grito" : "tecnico", lado, prio: 2, dur: 5, doInicio: true, titulo: nomeTec(lado), sub: clubeDe(lado).nome, grito: MB.GRITOS[tipo].fala || "Vamos, torcida! Com a gente!" }); } catch (e) { }
      return r;
    };
  }
  // tela do rosto do tecnico: quem aparece na beira do campo, em qualquer clube. Mexeu no rosto, o tecnico acompanha; tocou num tecnico, o rosto acompanha.
  if (MB.telas && MB.telas.editorRosto) {
    const orig = MB.telas.editorRosto;
    MB.telas.editorRosto = function (ap, clube, aoEscolher, aoFechar) {
      let k = V.escolha(), atual = Object.assign({}, ap);
      const r = orig.call(this, ap, clube, a => { if (porId) V.escolher(k); return aoEscolher(a); }, aoFechar);
      const corpo = $("ro-corpo"); if (!corpo || !porId) return r;
      const c = clube || { cor1: "#39424f", cor2: "#39424f" }, meu = temClube() && V.clipe(clube ? clube.id : 0, "tecnico");
      const auto = () => { const p = V.parecido(atual); return tem(ELENCO, p) ? foto(p, "tenso") : V.clipe(0, "repouso", 0, p).poster; };
      const lista = [{ k: "auto", nome: "Parecido com o meu rosto", foto: auto() }]
        .concat(meu && meu.quem === "generico" ? [{ k: "clube", nome: "Técnico do clube", foto: meu.poster, vid: 1 }] : [])
        .concat(Object.keys(ELENCO).map(e => ({ k: e, foto: foto(e, "tenso") })), V.perfis().map(p => ({ k: p.k, foto: p.foto.replace(/^videos\//, ""), vid: 1 })));
      lista.forEach((p, i) => { if (!p.nome) p.nome = `Técnico ${i}`; });
      corpo.insertAdjacentHTML("beforebegin", `<div class="vp-escolha"><h3>Quem aparece na beira do campo</h3><p class="peq suave">O técnico que reage aos lances. Monte o seu rosto mais abaixo e ele acompanha, ou toque direto em um destes.</p><div>${lista.map(p => `<button data-vpf="${p.k}"><span style="--c1:${c.cor1};--c2:${escuro(c.cor2)}"><img src="videos/${p.foto}" alt="" loading="lazy">${p.vid ? "<i>vídeo</i>" : ""}</span>${MB.esc(p.nome)}</button>`).join("")}</div></div>`);
      const bts = [...document.querySelectorAll("[data-vpf]")], marcar = () => bts.forEach(b => b.setAttribute("aria-pressed", b.dataset.vpf === k));
      marcar();
      let meuToque = false;
      MB.telas.rostoMudou = a => { atual = a; bts[0].querySelector("img").src = "videos/" + auto(); if (!meuToque) { k = "auto"; marcar(); } };
      bts.forEach(b => b.onclick = () => {
        k = b.dataset.vpf; marcar();
        if (tem(ELENCO, k) && MB.telas.rostoPor) { meuToque = true; MB.telas.rostoPor(Object.assign({}, ELENCO[k])); meuToque = false; }
      });
      return r;
    };
  }
  // carreira nova herda a escolha feita neste aparelho
  if (MB.criarMundo) { const orig = MB.criarMundo; MB.criarMundo = function () { const S = orig.apply(this, arguments), k = localStorage.getItem("mb-tec-vp"); if (S && S.tecnico && k) S.tecnico.vp = k; return S; }; }
  // tela antes do jogo: ja vai baixando os clipes
  if (MB.telas && MB.telas.preJogo) {
    const orig = MB.telas.preJogo;
    MB.telas.preJogo = function (g) { const r = orig.apply(this, arguments); try { const eu = MB.app.S.clubeId; if (g.m === eu || g.v === eu) V.preparar(eu, g.m === eu ? g.v : g.m, g.m === eu && !g.neutro); } catch (e) { } return r; };
  }
})();
