// ARBITRAGEM REAL DA FEDERACAO PAULISTA (15/12, pedido do Ricardo): quem apita cada jogo, com assistentes, quarto arbitro, VAR e AVAR.
// Nomes so de escalas publicadas em 2026 (Gazeta Esportiva, 365Scores, Meu Timao, sumulas da FPF e outros), cada um na funcao em que
// apareceu. O quadro completo da FPF nao foi encontrado: para acrescentar, por o nome na lista. A escala sai do codigo do jogo: e sempre
// a mesma para o mesmo jogo e nao ocupa o save. REGRA: nunca ligar um nome daqui a erro, punicao ou polemica nos textos do jogo.
(() => {
  const Q = {
    arbitro: ["Raphael Claus", "Flávio Rodrigues de Souza", "Matheus Delgado Candançan", "Edina Alves Batista", "Daiane Muniz", "João Vitor Gobi", "Lucas Canetto Bellote", "Fabiano Monteiro dos Santos"],
    assistente: ["Danilo Ricardo Simon Manis", "Neuza Ines Back", "Evandro de Melo Lima", "Fabrini Bevilaqua Costa", "Alex Ang Ribeiro", "Daniel Paulo Ziolli", "Raphael de Albuquerque Lima", "Luiz Alberto Andrini Nogueira", "Felipe Camargo Moraes"],
    quarto: ["Marianna Nanni Batalha", "Gabriel Henrique Meira Bispo", "Adriano de Assis Miranda", "Pablo Rodrigo Soares de Oliveira"],
    video: ["Thiago Duarte Peixoto", "Adriano de Assis Miranda", "Márcio Henrique de Gois", "José Cláudio Rocha Filho", "Vinicius Gonçalves Dias Araujo", "Thiago Luis Scarascati"],
    avar: ["Herman Brumel Vani", "Rafael Gomes Felix da Silva", "Lilian da Silva Fernandes Bruno"],
  };
  MB.QUADRO_ARBITRAGEM = Q;
  MB.arbitragem = (jogo, comVar) => {
    let h = 2166136261; for (const c of `${jogo.data}|${jogo.m}|${jogo.v}|${jogo.comp}`) { h ^= c.charCodeAt(0); h = Math.imul(h, 16777619); }
    const ja = new Set(), tira = k => { const l = Q[k].filter(n => !ja.has(n)); h = Math.imul(h ^ h >>> 15, 2246822507) >>> 0; const n = l[h % l.length]; ja.add(n); return n; };
    const r = { arbitro: tira("arbitro"), a1: tira("assistente"), a2: tira("assistente"), quarto: tira("quarto") };
    if (comVar) { r.var = tira("video"); r.avar = tira("avar"); }
    return r;
  };
  MB.arbitragemHtml = a => `<div class="arbitragem peq"><span>Apito <b>${MB.esc(a.arbitro)}</b></span><span>Assistentes <b>${MB.esc(a.a1)}</b> e <b>${MB.esc(a.a2)}</b></span><span>Quarto árbitro <b>${MB.esc(a.quarto)}</b></span>${a.var ? `<span>VAR <b>${MB.esc(a.var)}</b></span><span>AVAR <b>${MB.esc(a.avar)}</b></span>` : ""}</div>`;
})();
