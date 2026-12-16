// FALAR COM O JOGADOR PELA TRANSMISSAO 3D (PROMPT_DEVS_critica_3d.md, 15/12): tocar num jogador para o jogo e abre as ordens dele.
// As frases sao as ordens individuais do motor (MB.ORDENS) e a marcacao individual: mudam o jogo de verdade, nao so o desenho.
(() => {
  if (typeof document === "undefined") return;
  const O = MB.ordem3d = {};
  const FALA = { bola: { curto: "Toca curto a bola", chutao: "Não brinca atrás, dá chutão" }, lado: { dir: "Fecha mais o lado direito", esq: "Fecha mais o lado esquerdo" }, apoio: { apoia: "Sobe, apoia o ataque", fica: "Fica atrás, só marca" },
    ponta: { linha: "Vai na linha de fundo", dentro: "Corta para dentro e chuta" }, recompor: { sim: "Volta para marcar" }, area: { area: "Fica na área", sai: "Sai da área para armar" } };
  const GESTO = { curto: "calma", chutao: "longe", dir: "lado", esq: "lado", apoia: "sobe", fica: "calma", linha: "sobe", dentro: "aponta", sim: "calma", area: "sobe", sai: "calma" };
  O.falas = (S, j, ord) => { const r = Object.entries(ord || {}).map(([k, v]) => k === "marcar" ? S.jogadores[v] && "fica só no " + MB.apelido(S.jogadores[v].n) : FALA[k] && FALA[k][v] && FALA[k][v][0].toLowerCase() + FALA[k][v].slice(1)).filter(Boolean); return r.length ? `${MB.apelido(j.n)}, ${r.slice(0, 2).join(" e ")}!` : `${MB.apelido(j.n)}, joga solto!`; };
  // o que o tecnico diz e o gesto dele para cada comando (cmds do motor)
  O.doComando = (M, l, c) => {
    const S = M.S;
    if (c.tipo === "ordem") { const j = S.jogadores[c.id]; if (!j) return null; const v = Object.entries(c.ord || {}).pop(); return { txt: O.falas(S, j, c.ord), g: !v ? "sobe" : v[0] === "marcar" ? "aponta" : GESTO[v[1]] || "aponta" }; }
    if (c.tipo === "estilo") return { of: { txt: "Vamos para cima!", g: "sobe" }, def: { txt: "Recua e fecha o time!", g: "calma" }, eq: { txt: "Equilíbrio, sem pressa!", g: "calma" } }[c.estilo];
    if (c.tipo === "grito") { const G = MB.GRITOS && MB.GRITOS[c.g]; return { txt: G ? G.fala || G.rot : "Vamos!", g: { segura: "calma", toca: "calma", torcida: "sobe" }[c.g] || "sobe" }; }
    if (c.tipo === "ins") { const n = Object.entries(c.ins || {}).map(([k, v]) => MB.INSTRUCOES[k] && MB.INSTRUCOES[k].op[v]).filter(Boolean); return n.length ? { txt: n.slice(0, 2).join(" e ") + "!", g: c.ins.largura === "aberto" ? "lado" : "aponta" } : null; }
    if (c.tipo === "form" || c.tipo === "troca") return { txt: c.tipo === "form" ? `Muda para o ${c.form}!` : "Troca de posição!", g: "lado" };
    return null;
  };
  let aberto = null;
  O.aberto = () => !!aberto;
  O.fechar = () => { if (!aberto) return; const a = aberto; aberto = null; a.el.remove(); document.removeEventListener("keydown", a.tecla, true); a.marca(null); a.volta(); };
  // M: partida; l, i: lado e vaga no campo; onde: elemento que recebe o painel; marca(k): destaca o jogador no gramado
  O.abrir = (M, l, i, onde, marca) => {
    const x = M.P.t[l].campo[i], S = M.S, j = x && S.jogadores[x.id]; if (!j || x.saiu || M.parado === "fim" || M.parado === "intervalo") return;
    const volta = aberto ? aberto.volta : MB.partida._pausar(); if (aberto) { aberto.volta = () => { }; O.fechar(); }
    const meu = l === M.lado, tm = M.P.t[M.lado], clube = S.clubes[tm.id], el = document.createElement("div"); el.className = "v3d-ordem"; el.setAttribute("role", "dialog"); el.setAttribute("aria-label", "Ordem para o jogador");
    const pend = tm.cmds.filter(c => c.tipo === "ordem" && c.id === x.id).pop(), ord = Object.assign({}, pend ? pend.ord : x.ord), esc = MB.esc, nm = q => esc(MB.apelido(S.jogadores[q.id].n));
    const cab = `<div class="vo-cab"><span class="vo-num" style="background:${M.kit[l].f};color:${M.kit[l].b}">${j.num || ""}</span><div><b>${nm(x)}</b><small>${esc(MB.POS_NOMES[x.pos] || x.pos)} · nota ${x.nota.toFixed(1)} · físico ${Math.round(j.cond)}%</small></div><button class="vo-x" aria-label="Fechar">✕</button></div>`;
    const tecla = ev => { if (ev.key === "Escape") { ev.stopPropagation(); ev.preventDefault(); O.fechar(); } };
    aberto = { el, volta, marca, tecla }; document.addEventListener("keydown", tecla, true); marca(l + "-" + i);
    const mandar = (id, o) => {
      const q = tm.campo.find(y => y.id === id && !y.saiu); if (!q) return O.fechar();
      tm.cmds.push({ tipo: "ordem", id, ord: Object.assign({}, o) });
      clube.ordens = clube.ordens || {}; if (Object.keys(o).length) clube.ordens[id] = Object.assign({}, o); else delete clube.ordens[id];   // como no painel Tatica: vale tambem para os proximos jogos
      MB.ui.aviso(`${MB.apelido(S.jogadores[id].n)} recebeu a instrução.`); O.fechar();
    };
    const desenhar = () => {
      if (meu) {
        const valem = Object.entries(MB.ORDENS).filter(([, d]) => d.pos.includes(x.pos)), ult = O._ult;
        const alvos = M.P.t[1 - M.lado].campo.filter(y => !y.saiu && y.pos !== "GOL");
        const av = ult && (ult === "marcar" ? ord.marcar && MB.avaliarOrdem(j, "marcar", null, S.jogadores[ord.marcar]) : ord[ult] && MB.avaliarOrdem(j, ult, ord[ult]));
        el.innerHTML = cab + `<div class="vo-corpo"><p>Jogo parado. O que você quer dizer para ele?</p><div class="vo-falas">${valem.map(([k]) => Object.entries(FALA[k] || {}).map(([v, t]) => `<button data-k="${k}" data-v="${v}" aria-pressed="${ord[k] === v}">${t}</button>`).join("")).join("")}</div>
          ${x.pos === "GOL" ? "" : `<label>Fica só nesse jogador <select><option value="">Ninguém</option>${alvos.map(y => `<option value="${y.id}" ${ord.marcar === y.id ? "selected" : ""}>${S.jogadores[y.id].num || ""} ${nm(y)} (${y.pos})</option>`).join("")}</select></label>`}
          <p class="vo-dica ${av && av.v >= .15 ? "boa" : av && av.v <= -.15 ? "ruim" : ""}">${av && av.txt ? esc(av.txt) : "Toque numa frase para escolher; toque de novo para tirar."}</p></div>
          <div class="vo-pe"><button class="btn" data-ok>Passar a ordem</button><button class="btn sec" data-solto>Joga solto</button></div>`;
        el.querySelectorAll("[data-k]").forEach(b => b.onclick = () => { const { k, v } = b.dataset; if (ord[k] === v) delete ord[k]; else ord[k] = v; O._ult = k; const y = el.querySelector(".vo-corpo").scrollTop; desenhar(); el.querySelector(".vo-corpo").scrollTop = y; });
        const s = el.querySelector("select"); if (s) s.onchange = () => { if (s.value) ord.marcar = +s.value; else delete ord.marcar; O._ult = "marcar"; desenhar(); };
        el.querySelector("[data-ok]").onclick = () => mandar(x.id, ord); el.querySelector("[data-solto]").onclick = () => mandar(x.id, {});
      } else {
        const A = k => y => MB.attr(S.jogadores[y.id], k), forca = y => A("marc")(y) * 2 + A("veloc")(y) + A("desarme")(y), meus = tm.campo.filter(y => !y.saiu && y.pos !== "GOL").sort((a, b) => forca(b) - forca(a)).slice(0, 6);
        const t = MB.tendencia(j, x.pos, x.ord);
        el.innerHTML = cab + (x.pos === "GOL" ? `<div class="vo-corpo"><p>O goleiro adversário não recebe marcação individual.</p></div>` : `<div class="vo-corpo"><p>${t ? "Ele " + esc(t) + ". " : ""}Quem fica só nele?</p><div class="vo-falas">${meus.map(y => `<button data-m="${y.id}" aria-pressed="${!!(y.ord && y.ord.marcar === x.id)}">${nm(y)} (${y.pos})</button>`).join("")}</div></div>`);
        el.querySelectorAll("[data-m]").forEach(b => b.onclick = () => { const y = tm.campo.find(q => q.id === +b.dataset.m), p = tm.cmds.filter(c => c.tipo === "ordem" && c.id === y.id).pop(), o = Object.assign({}, p ? p.ord : y.ord); if (o.marcar === x.id) delete o.marcar; else o.marcar = x.id; mandar(y.id, o); });
      }
      el.querySelector(".vo-x").onclick = () => O.fechar();
    };
    O._ult = null; desenhar(); onde.appendChild(el); const f = el.querySelector(".vo-falas button"); if (f && innerWidth > 800) f.focus({ preventScroll: true });
  };
})();
