// Manager Brasil no celular: barra de baixo, gaveta "Mais", tabelas com nome fixo e o QR "Jogar no celular" no PC.
// Carregado por ultimo. Nao muda regra de jogo; so a forma de navegar em tela pequena. Ver PROMPT_DEVS_celular.md
var MB = globalThis.MB = globalThis.MB || {};

MB.cel = (() => {
  const C = {};
  const mq = window.matchMedia("(max-width: 760px)");
  C.ativo = () => mq.matches;
  // [chave, rotulo, icone]; "continuar" e "mais" sao especiais
  const NAV = [["painel", "Início", "inicio"], ["elenco", "Elenco", "elenco"], ["continuar", "Continuar", "play"],
               ["tatica", "Tática", "tatica"], ["jogos", "Jogos", "jogos"], ["mais", "Mais", null]];
  const IC_MAIS = '<svg class="ic" width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M4 6h16M4 12h16M4 18h16"/></svg>';

  const emPartida = () => !!(MB.partida && MB.partida.emAndamento && MB.partida.emAndamento());

  function montar() {
    if (document.getElementById("nav-cel")) return;
    const nav = document.createElement("nav");
    nav.id = "nav-cel";
    nav.innerHTML = NAV.map(([k, n, ic]) => k === "continuar"
      ? `<button class="cel-continuar" data-k="${k}" aria-label="Continuar"><span class="bola-cont">${MB.ic("play", 24)}</span><span>${n}</span></button>`
      : `<button data-k="${k}">${ic ? MB.ic(ic, 22) : IC_MAIS}<span>${n}</span></button>`).join("");
    nav.addEventListener("click", ev => {
      const b = ev.target.closest("button[data-k]"); if (!b) return;
      const k = b.dataset.k;
      if (k === "mais") return C.gaveta(!document.body.classList.contains("cel-gaveta"));
      C.gaveta(false);
      if (k === "continuar") return MB.app.continuar();
      MB.app.irPara(k);
    });
    document.body.appendChild(nav);
    const fundo = document.createElement("div");
    fundo.id = "cel-fundo";
    fundo.addEventListener("click", () => C.gaveta(false));
    document.body.appendChild(fundo);
    // na gaveta, escolher um item fecha a gaveta
    document.getElementById("menu").addEventListener("click", ev => { if (ev.target.closest("button")) setTimeout(() => C.gaveta(false), 0); });
  }

  C.gaveta = abrir => document.body.classList.toggle("cel-gaveta", !!abrir && C.ativo());

  // estado da barra: some sem carreira aberta e durante a partida (a partida tem os proprios controles)
  C.atualizar = () => {
    const nav = document.getElementById("nav-cel"); if (!nav) return;
    const s = MB.app && MB.app.S;
    const mostra = !!s && !emPartida() && C.ativo();
    document.body.classList.toggle("cel-com-nav", mostra);
    if (!mostra) { C.gaveta(false); return; }
    const novas = s.caixaEntrada ? s.caixaEntrada.filter(m => !m.lida).length : 0;
    nav.querySelectorAll("button[data-k]").forEach(b => {
      b.classList.toggle("ativo", b.dataset.k === MB.app.atual);
      const k = b.dataset.k;
      let bd = b.querySelector(".badge");
      if (k === "mais") {
        if (novas && !bd) { bd = document.createElement("span"); bd.className = "badge"; b.appendChild(bd); }
        if (bd) { if (novas) bd.textContent = novas; else bd.remove(); }
      }
    });
    // atalhos que so existem no celular, no fim da gaveta: salvar e voltar ao inicio
    const menu = document.getElementById("menu");
    if (menu && !menu.querySelector(".cel-extra") && menu.children.length) {
      const d = document.createElement("div");
      d.className = "cel-extra";
      d.innerHTML = `<button onclick="MB.telas.menuJogo()">${MB.ic("disco", 18)}<span>Salvar</span></button>`;
      menu.appendChild(d);
    }
  };

  // tabelas largas: a coluna do nome (jogador, clube) fica presa a esquerda enquanto o resto rola
  const RX_NOME = /^(jogador|clube|nome|time|equipe|t[eé]cnico|atleta)$/i;
  C.tabelas = raiz => {
    if (!C.ativo()) return;
    (raiz || document).querySelectorAll("#tela table:not([data-cel])").forEach(t => {
      t.dataset.cel = "1";
      const ths = t.querySelectorAll("thead tr:first-child th, tr:first-child th");
      let idx = -1;
      ths.forEach((th, i) => { if (idx < 0 && RX_NOME.test(th.textContent.trim())) idx = i; });
      if (idx < 0) return;
      t.querySelectorAll("tr").forEach(tr => { const cel = tr.children[idx]; if (cel && !cel.hasAttribute("colspan")) cel.classList.add("cel-fixa"); });
    });
  };

  // ---- fase 2 ----
  // P2.1 listas de jogadores (elenco, mercado, clubes) viram cartoes; um seletor escolhe o numero da direita.
  // A tabela original continua na pagina (escondida no celular): tocar no cartao dispara o clique da linha.
  const FIXAS = ["pos", "jogador", "idade", "nível", "lista"];
  C.cartoes = raiz => {
    (raiz || document).querySelectorAll("#tela table:not([data-cart])").forEach(t => {
      t.dataset.cart = "1";
      if (t.querySelector("tr[data-res], input, select")) return;            // tatica e "planejar saidas" ficam em tabela
      const linhas = [...t.querySelectorAll("tr")].filter(tr => /MB\.telas\.jogador\(/.test(tr.getAttribute("onclick") || ""));
      if (linhas.length < 2) return;
      const hdr = [...t.querySelector("tr").children].map(th => th.textContent.trim());
      const ix = n => hdr.findIndex(h => h.toLowerCase() === n);
      const iPos = ix("pos"), iNome = ix("jogador"), iIdade = ix("idade"), iNivel = ix("nível"), iLista = ix("lista");
      if (iNome < 0) return;
      let iTags = -1; hdr.forEach((h, i) => { if (!h && i > iNome) iTags = i; });
      const extras = hdr.map((h, i) => ({ h, i })).filter(o => o.h && !FIXAS.includes(o.h.toLowerCase()));
      const box = document.createElement("div");
      box.className = "cel-cards";
      const chave = "mb-cel-ver";
      const escolhido = () => { const v = localStorage.getItem(chave); const e = extras.find(o => o.h === v) || extras.find(o => /^(valor|físico|clube)$/i.test(o.h)) || extras[0]; return e; };
      const cel = (tr, i) => (i >= 0 && tr.children[i]) ? tr.children[i].innerHTML : "";
      const desenhar = () => {
        const ver = escolhido();
        box.innerHTML = (extras.length ? `<div class="cel-ver"><span>Ver:</span>${extras.map(o => `<button class="${ver && o.h === ver.h ? "ativo" : ""}" data-h="${MB.esc(o.h)}">${MB.esc(o.h)}</button>`).join("")}</div>` : "") +
          linhas.map((tr, k) => `<div class="cel-cart ${tr.classList.contains("meu") ? "meu" : ""} ${tr.classList.contains("indisp") ? "indisp" : ""}" data-k="${k}">
            <div class="cc-pos">${cel(tr, iPos)}</div>
            <div class="cc-meio"><div class="cc-nome">${cel(tr, iNome)}</div>
              <div class="cc-sub">${iIdade >= 0 ? `${tr.children[iIdade].textContent.trim()} anos` : ""}${iLista >= 0 ? " " + cel(tr, iLista) : ""} ${cel(tr, iTags)}</div></div>
            ${ver ? `<div class="cc-val" title="${MB.esc(ver.h)}">${cel(tr, ver.i)}</div>` : ""}
            <div class="cc-niv">${cel(tr, iNivel)}</div></div>`).join("");
      };
      box.addEventListener("click", ev => {
        const b = ev.target.closest(".cel-ver button");
        if (b) { localStorage.setItem(chave, b.dataset.h); return desenhar(); }
        const c = ev.target.closest(".cel-cart");
        if (c && !ev.target.closest("a")) linhas[+c.dataset.k].click();
      });
      desenhar();
      t.classList.add("cel-com-cartoes");
      t.after(box);
    });
  };

  // P2.2 filtros do mercado recolhidos num botao que resume o que esta filtrando
  C.filtrosMercado = () => {
    const f = document.querySelector("#tela .linha-ctrl.filtros");
    const card = f && f.closest(".card");
    if (!card || card.dataset.celf) return;
    card.dataset.celf = "1";
    const v = id => { const el = document.getElementById(id); return el ? el.value : ""; };
    const txt = id => { const el = document.getElementById(id); return el && el.value ? el.options[el.selectedIndex].text : ""; };
    const partes = [v("m-nome") && `“${v("m-nome")}”`, v("m-pos"), v("m-max") && `até R$ ${v("m-max")} mi`, v("m-idade") && `até ${v("m-idade")} anos`,
      txt("m-clube"), txt("m-div"), txt("m-sit"), v("m-pe") && "pé " + txt("m-pe")].filter(Boolean);
    const nat = [...card.querySelectorAll("[data-at]")].filter(i => +i.value > 0).length;
    if (nat) partes.push(`${nat} atributo${nat > 1 ? "s" : ""}`);
    const b = document.createElement("button");
    b.type = "button"; b.className = "btn sec cel-bt-filtros";
    b.innerHTML = `<span>Filtros</span><small>${partes.length ? MB.esc(partes.join(" · ")) : "nenhum: todos os jogadores"}</small><i>▾</i>`;
    b.onclick = () => card.classList.toggle("cel-filtros-on");
    card.prepend(b);
  };

  // P2.3 tatica: ao escolher um jogador, uma faixa explica o proximo toque
  C.dicaTatica = () => {
    let d = document.getElementById("cel-dica");
    const selSlot = document.querySelector("#tela .campo .slot.sel"), selRes = document.querySelector("#tela tr[data-res].meu");
    const on = C.ativo() && (selSlot || selRes);
    if (!document.querySelector(".gaveta-jog")) document.body.classList.remove("cel-ver-perfil");
    if (!on) { if (d) d.remove(); return; }
    if (!d) { d = document.createElement("div"); d.id = "cel-dica"; document.body.appendChild(d); }
    const nome = selSlot ? (selSlot.querySelector(".nm") || {}).textContent : (selRes.children[1] || {}).textContent;
    const html = C.ativo() ? `<b>${MB.esc(nome || "Jogador")}</b> escolhido.` : `<b>${MB.esc(nome || "Jogador")}</b> escolhido. ${selSlot ? "Toque em outra posição ou num reserva (a lista abaixo do campo já mostra quem serve) para trocar. Toque nele de novo para as ordens individuais." : "Agora toque na posição do campo onde ele vai jogar."}
      ${document.querySelector(".gaveta-jog") ? `<div><button class="btn sec mini" onclick="document.body.classList.toggle('cel-ver-perfil')">Ver perfil</button></div>` : ""}`;
    if (d._html !== html) { d.innerHTML = html; d._html = html; }
  };

  // Filtro por posicao na Tatica (banco e fora da lista). Vale no celular e no PC.
  // Ao tocar num titular do campinho, o filtro vai sozinho para "quem joga na posicao dele".
  C._fRes = "todos";
  C.filtroReservas = () => {
    const linhas = [...document.querySelectorAll("#tela tr[data-res]")];
    const campo = document.querySelector("#tela .campo");
    if (!linhas.length || !campo) return;
    const s = MB.app.S, c = s && s.clubes[s.clubeId];
    if (!c) return;
    const selSlot = campo.querySelector(".slot.sel");
    const form = MB.formPos ? MB.formPos(c.tatica) : [];
    const posSel = selSlot ? form[+selSlot.dataset.slot] : null;
    let bar = document.getElementById("res-filtro");
    if (!bar) {
      bar = document.createElement("div");
      bar.id = "res-filtro"; bar.className = "res-filtro";
      bar.addEventListener("click", ev => {
        const b = ev.target.closest("button[data-f]"); if (!b) return;
        C._fRes = b.dataset.f; C._fManual = true; C.filtroReservas();
      });
      const ancora = document.querySelector("#tela .banco-card") || linhas[0].closest(".card");
      ancora.parentElement.insertBefore(bar, ancora);
    }
    // escolheu um titular: filtra por quem serve na posicao dele (ate a pessoa escolher outro filtro)
    if (posSel && C._ultSel !== posSel) { C._fRes = "pos:" + posSel; C._fManual = false; }
    if (!posSel && C._ultSel && !C._fManual) C._fRes = "todos";
    C._ultSel = posSel;
    const setores = MB.SETORES || [];
    const chips = [["todos", "Todos"]].concat(posSel ? [["pos:" + posSel, `Servem de ${posSel}`]] : []).concat(setores.map(([k, nome]) => ["set:" + k, nome]));
    // "servem": jogam bem na posicao; se ninguem do elenco serve, mostra o setor dela (quem pode improvisar)
    const servePuro = (j, p) => MB.encaixe ? MB.encaixe(j, p) >= 0.8 : j.p === p;
    const setorDe = p => (setores.find(x => x[2].includes(p)) || [, , [p]])[2];
    const algum = p => linhas.some(tr => { const j = s.jogadores[+tr.dataset.res]; return j && servePuro(j, p); });
    const serve = (j, p) => algum(p) ? servePuro(j, p) : setorDe(p).includes(j.p);
    const passa = id => {
      const j = s.jogadores[id]; if (!j) return true;
      const f = C._fRes;
      if (f === "todos") return true;
      if (f.startsWith("pos:")) return serve(j, f.slice(4));
      if (f.startsWith("set:")) { const st = setores.find(x => String(x[0]) === f.slice(4)); return !st || st[2].includes(j.p); }
      return true;
    };
    let n = 0;
    linhas.forEach(tr => { const ok = passa(+tr.dataset.res); tr.style.display = ok ? "" : "none"; if (ok) n++; });
    // setores do banco que ficaram vazios somem enquanto o filtro esta ligado
    document.querySelectorAll("#tela .banco-setor").forEach(d => { const vis = [...d.querySelectorAll("tr[data-res]")].some(tr => tr.style.display !== "none"); d.style.display = (C._fRes === "todos" || vis) ? "" : "none"; });
    const html = `<span class="peq suave">Reservas:</span>${chips.map(([k, n2]) => `<button data-f="${k}" class="${C._fRes === k ? "ativo" : ""}">${MB.esc(n2)}</button>`).join("")}<span class="peq suave res-n">${n} jogador${n === 1 ? "" : "es"}</span>`;
    if (bar._html !== html) { bar.innerHTML = html; bar._html = html; }
  };

  // Tatica no celular: os reservas ficavam ~1500px abaixo do campo.
  // - os cartoes com reservas (banco e fora da lista) sobem para logo abaixo do campo (classe cel-res + order no CSS)
  // - ao tocar num titular, abre uma folha com os reservas que servem na posicao: um toque troca
  C.trocaTatica = () => {
    document.querySelectorAll("#tela .grade.gtat .card").forEach(cd => { if (cd.querySelector("tr[data-res]")) cd.classList.add("cel-res"); });
    let f = document.getElementById("cel-troca");
    const selSlot = C.ativo() && document.querySelector("#tela .campo .slot.sel");
    const s = MB.app.S, c = s && s.clubes[s.clubeId];
    if (!selSlot || !c || C._trocaFechada === selSlot.dataset.slot) {
      if (f) f.remove();
      if (!selSlot) C._trocaFechada = null;
      document.body.classList.remove("cel-troca-on");
      return;
    }
    const i = +selSlot.dataset.slot, pos = (MB.formPos(c.tatica) || [])[i];
    const tit = s.jogadores[c.escalacao[i]];
    const linhas = [...document.querySelectorAll("#tela tr[data-res]")].filter(tr => tr.style.display !== "none");
    const lista = linhas.map(tr => ({ j: s.jogadores[+tr.dataset.res], banco: !!tr.closest(".banco-card"), indisp: tr.classList.contains("indisp") || tr.classList.contains("barrado") }))
      .filter(x => x.j).map(x => ({ ...x, f: Math.round(MB.forcaEm(x.j, pos)) }))
      .sort((a, b) => (a.indisp - b.indisp) || (b.f - a.f));
    const chips = [["pos:" + pos, `Servem de ${pos}`], ["todos", "Todos"]];
    if (C._trocaLugar !== undefined && C._trocaLugar !== i) C._trocaLugar = undefined;
    const lugar = C._trocaLugar === i;
    const html = `<div class="ct-cab"><div><small>Trocar</small> <b>${MB.esc(tit ? MB.apelido(tit.n) : "vaga")}</b> <span class="pos ${pos}">${pos}</span>${tit ? ` <small>${tit.i} anos · nível ${Math.round(MB.forcaEm(tit, pos))}</small>` : ""}</div>
        <button class="ct-x" data-a="fechar" aria-label="Fechar">✕</button></div>
      <div class="ct-acoes">${tit ? `<button data-a="perfil">Ver perfil</button>` : ""}<button data-a="lugar" class="${lugar ? "ativo" : ""}">${lugar ? "Toque no outro titular…" : "Trocar de lugar"}</button><button data-a="ordens">Ordens</button></div>
      ${lugar ? `<p class="ct-aviso">Toque no campo, no titular que vai trocar de lugar com ${MB.esc(tit ? MB.apelido(tit.n) : "ele")}.</p>` : ""}
      <div class="ct-chips"><span class="peq suave">Reservas:</span>${chips.map(([k, n]) => `<button data-f="${k}" class="${C._fRes === k ? "ativo" : ""}">${MB.esc(n)}</button>`).join("")}<span class="peq suave">${lista.length}</span></div>
      <div class="ct-lista">${lista.length ? lista.map(x => `<button class="ct-j ${x.indisp ? "indisp" : ""}" data-id="${x.j.id}">
          <span class="pos ${x.j.p}">${x.j.p}</span><span class="ct-nome">${MB.esc(x.j.n)}<small>${x.j.i} anos · ${x.banco ? "no banco" : "fora da lista"} · físico ${Math.round(x.j.cond)}%</small></span>
          <span class="ct-f" title="Nível na posição ${pos}">${MB.ui.ovr(x.f)}</span></button>`).join("")
        : '<p class="peq suave">Ninguém do elenco neste filtro. Toque em <b>Todos</b>.</p>'}</div>`;
    if (!f) {
      f = document.createElement("div"); f.id = "cel-troca";
      f.addEventListener("click", ev => {
        const b = ev.target.closest("button"); if (!b) return;
        const sl = document.querySelector("#tela .campo .slot.sel");
        if (b.dataset.id) { C._viaFolha = true; try { return MB.telas.clicarReserva(+b.dataset.id); } finally { C._viaFolha = false; } }
        if (b.dataset.f) { C._fRes = b.dataset.f; C._fManual = true; C.filtroReservas(); return C.trocaTatica(); }
        if (b.dataset.a === "fechar") { C._trocaFechada = sl && sl.dataset.slot; return C.trocaTatica(); }
        if (b.dataset.a === "ordens" && sl) return MB.telas.clicarSlot(+sl.dataset.slot);
        if (b.dataset.a === "perfil" && sl) { const s2 = MB.app.S, c2 = s2.clubes[s2.clubeId], id = c2.escalacao[+sl.dataset.slot]; if (id != null) MB.telas.jogador(id); return; }
        if (b.dataset.a === "lugar" && sl) { C._trocaLugar = C._trocaLugar === +sl.dataset.slot ? undefined : +sl.dataset.slot; return C.trocaTatica(); }
      });
      document.body.appendChild(f);
      // o titular escolhido fica visivel acima da folha
      // (repete: a tela ainda se ajeita depois da primeira rolagem)
      [80, 400, 800].forEach(ms => setTimeout(() => {
        const sl = document.querySelector("#tela .campo .slot.sel"); if (!sl) return;
        const fo = document.getElementById("cel-troca");
        const r = sl.getBoundingClientRect(), livre = Math.min(fo ? fo.getBoundingClientRect().top : innerHeight, innerHeight * 0.52 - 70);   // espaco acima da folha (altura maxima dela)
        if (r.bottom > livre || r.top < 60) window.scrollBy(0, r.top - Math.max(70, livre - r.height - 20));
      }, ms));
    }
    if (f._html !== html) { f.innerHTML = html; f._html = html; }
    document.body.classList.add("cel-troca-on");
  };

  // P2.4 partida: placar minimo preso no topo quando o placar grande sai da tela
  C.placarFixo = () => {
    // Batedores sai da barra fixa de baixo (Tatica, Substituir, pausar, fim e sair) e fica com a postura do time
    const bc = document.getElementById("b-cobr"), ge = document.getElementById("g-est");
    if (bc && ge && C.ativo() && bc.parentNode !== ge.parentNode) ge.insertAdjacentElement("afterend", bc);
    let p = document.getElementById("cel-placar");
    const meio = document.querySelector("#tela .placar-vivo .tv-meio");
    const mostra = C.ativo() && meio && emPartida() && meio.getBoundingClientRect().bottom < 56;
    if (!mostra) { if (p) p.classList.remove("on"); return; }
    if (!p) {
      p = document.createElement("div"); p.id = "cel-placar";
      p.addEventListener("click", ev => {
        const b = ev.target.closest("button[data-b]");
        if (b) { const alvo = document.getElementById(b.dataset.b); if (alvo) alvo.click(); return; }
        window.scrollTo({ top: 0, behavior: "smooth" });
      });
      document.body.appendChild(p);
    }
    const esc = sel => { const e = document.querySelector(sel); return e ? e.outerHTML : ""; };
    const g = id => (document.getElementById(id) || {}).textContent || "";
    const html = `<span class="cp-t">${esc("#tela .tv-time:not(.dir) .escudo")}</span><b>${g("pl0")} × ${g("pl1")}</b><span class="cp-t">${esc("#tela .tv-time.dir .escudo")}</span>
      <span class="cp-min">${g("relogio")}</span><button data-b="b-tat" class="btn mini">Tática</button><button data-b="b-sub" class="btn sec mini">Subst.</button>`;
    if (p._html !== html) { p.innerHTML = html; p._html = html; }
    p.classList.add("on");
  };

  // ---- PC: "Jogar no celular" (abre o jogo na rede de casa e mostra o QR) ----
  C.abrirNoCelular = async () => {
    MB.ui.modal(`<h2>Jogar no celular</h2><p class="suave">Abrindo o jogo na rede de casa…</p>`);
    let d = null;
    try { d = await (await fetch("/api/rede?ligar=1")).json(); } catch (e) { }
    if (!d || !d.url) {
      return MB.ui.modal(`<h2>Jogar no celular</h2><p>Não encontrei a rede de casa neste PC. Confira se o PC está conectado ao Wi-Fi ou ao roteador por cabo e tente de novo.</p>`);
    }
    MB.ui.modal(`<h2>Jogar no celular</h2>
      <div class="qr-cel">
        <div class="qr">${d.svg || ""}</div>
        <div>
          <ol>
            <li>Conecte o celular no <b>mesmo Wi-Fi</b> deste PC.</li>
            <li>Aponte a câmera do celular para o código${d.svg ? "" : " (ou digite o endereço abaixo no navegador do celular)"}.</li>
            <li>Se o Windows perguntar sobre o <b>firewall</b>, clique em <b>Permitir</b>. Se o celular não abrir, deixe o Wi-Fi do PC como rede <b>Privada</b> (Configurações › Rede e Internet › Wi-Fi) e libere o jogo no firewall (veja o manual).</li>
          </ol>
          <div class="url">${MB.esc(d.url)}</div>
          <p class="peq suave">Deixe o jogo aberto no PC enquanto joga: os saves ficam aqui e aparecem nos dois. Não jogue a mesma carreira no PC e no celular ao mesmo tempo.<br>
          Dica: no celular, use “Adicionar à tela inicial” para abrir como um app.</p>
        </div>
      </div>`);
  };

  // menos texto no celular: mensagem longa mostra 4 linhas e um "Ler tudo"; tatica ganha uma linha que explica o toque
  C.textos = () => {
    document.querySelectorAll("#tela .msg .msg-txt:not([data-lm])").forEach(p => {
      p.dataset.lm = "1";
      if (p.scrollHeight <= p.clientHeight + 4) return;
      const b = document.createElement("button");
      b.type = "button"; b.className = "ler-mais"; b.textContent = "Ler tudo ▾";
      const vira = () => { const ab = p.classList.toggle("aberto"); b.textContent = ab ? "Mostrar menos ▴" : "Ler tudo ▾"; };
      b.onclick = vira; p.addEventListener("click", ev => { if (!ev.target.closest("a, .clicavel, [onclick]")) vira(); });
      p.after(b);
    });
    const campoCard = document.querySelector("#tela .grade.gtat > .card:first-child");
    if (campoCard && !document.querySelector("#tela .cel-tat-dica")) {
      const d = document.createElement("p"); d.className = "cel-tat-dica";
      d.textContent = "Toque num jogador do campo para ver o perfil e trocar por um reserva.";
      campoCard.prepend(d);
    }
  };

  C.fase2 = () => {
    const tela = document.getElementById("tela");
    C.atualizar();
    C.filtroReservas();
    if (!C.ativo()) { C.dicaTatica(); C.trocaTatica(); C.placarFixo(); return; }
    C.cartoes(tela); C.tabelas(tela); C.filtrosMercado(); C.dicaTatica(); C.trocaTatica(); C.placarFixo(); C.textos();
  };

  function iniciar() {
    montar();
    // a barra acompanha o menu do jogo (troca de tela, mensagens novas, inicio/fim de partida)
    const am = MB.app.atualizarMenu;
    MB.app.atualizarMenu = (...a) => { const r = am.apply(MB.app, a); C.atualizar(); return r; };
    const at = MB.app.atualizarTopo;
    MB.app.atualizarTopo = (...a) => {
      const r = at.apply(MB.app, a);
      const info = document.getElementById("topo-info");
      if (info && MB.app.S && !info.querySelector(".bt-celular") && location.hostname === "127.0.0.1") {
        const b = document.createElement("button");
        b.className = "pill pill-btn bt-celular"; b.title = "Jogar esta carreira no celular, pelo Wi-Fi de casa";
        b.innerHTML = '<svg class="ic" width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><rect x="7" y="2" width="10" height="20" rx="2"/><path d="M11 18h2"/></svg>Celular';
        b.onclick = C.abrirNoCelular;
        info.insertBefore(b, info.querySelector(".pill-btn"));
      }
      return r;
    };
    // tatica: cada toque redesenha a tela, que voltava ao topo; no celular a rolagem fica onde estava
    const T = MB.telas;
    for (const k of ["clicarSlot", "clicarReserva"]) {
      const f = T && T[k]; if (!f) continue;
      T[k] = (...a) => { const y = window.scrollY; const r = f.apply(T, a); if (C.ativo()) window.scrollTo(0, y); return r; };
    }
    // celular: tocar num jogador e so escolher/ver; troca so pela folha "Trocar" (reserva) ou pelo botao "Trocar de lugar".
    // Antes, tocar em dois titulares seguidos trocava os dois de posicao sem querer.
    const slotOrig = T && T.clicarSlot, resOrig = T && T.clicarReserva;
    if (slotOrig) T.clicarSlot = i => {
      if (!C.ativo()) return slotOrig(i);
      const sl = document.querySelector("#tela .campo .slot.sel"), resSel = document.querySelector("#tela tr[data-res].meu");
      const atual = sl ? +sl.dataset.slot : null;
      if (atual != null && atual !== i && C._trocaLugar === atual) { C._trocaLugar = undefined; const r = slotOrig(i); MB.ui.aviso("Os dois trocaram de lugar."); return r; }
      if ((atual != null && atual !== i) || resSel) { const y = window.scrollY; C._trocaFechada = null; T.fecharPerfil(); window.scrollTo(0, y); }
      C._trocaFechada = null;
      return slotOrig(i);
    };
    if (resOrig) T.clicarReserva = id => {
      if (!C.ativo() || C._viaFolha) return resOrig(id);
      return T.jogador(id);   // na lista de reservas da pagina: so ver o perfil
    };
    const tela = document.getElementById("tela");
    let pend = false;   // a partida muda a tela varias vezes por segundo: agrupa num quadro so
    new MutationObserver(() => {
      if (pend) return; pend = true;
      requestAnimationFrame(() => { pend = false; C.fase2(); });
    }).observe(tela, { childList: true, subtree: true });
    window.addEventListener("scroll", () => C.placarFixo(), { passive: true });
    mq.addEventListener("change", () => { C.atualizar(); C.tabelas(); });
    C.atualizar();
  }

  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", iniciar); else iniciar();
  return C;
})();
