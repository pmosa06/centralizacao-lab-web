import { el } from '../core/dom.js';
import { aplicarTema, logoLiga } from './temas.js';

// Componentes reutilizáveis da landing e da página «Análise Detalhada».
// Todo o texto é inserido com textContent; os dados vêm de data/*.json.

export function chipNatureza(naturezas, chave) {
  return el('span', 'chip chip-' + chave, naturezas[chave] || chave);
}

export function mapaFontes(fontes) {
  return Object.fromEntries(Object.values(fontes).flat().map(f => [f.id, f]));
}

function ligacaoFonte(f) {
  const rotulo = f.entidade + (f.data !== 'N/D' ? ' · ' + f.data : '');
  if (!f.url) return el('span', 'fonte-link', rotulo, { title: f.titulo });
  const a = el('a', 'fonte-link', rotulo, { href: f.url, title: f.titulo });
  if (/^https?:/.test(f.url)) { a.target = '_blank'; a.rel = 'noopener noreferrer'; }
  return a;
}

export function listaReferencias(ids, fontes) {
  const caixa = el('span', 'refs');
  ids.forEach(id => { if (fontes[id]) caixa.append(ligacaoFonte(fontes[id])); });
  return caixa;
}

export function tabelaArgumentos(destino, argumentos, fontes) {
  const tabela = el('table', 'tab-arg');
  tabela.append(el('caption', 'sr-only', 'Argumentos a favor e contra a centralização'));
  const cab = el('tr');
  [['Argumentos a favor', 'col-favor'], ['Argumentos contra', 'col-contra']].forEach(([t, c]) => cab.append(el('th', c, t, { scope: 'col' })));
  const thead = el('thead');
  thead.append(cab);
  tabela.append(thead);
  const corpo = el('tbody');
  const n = Math.max(argumentos.favor.length, argumentos.contra.length);
  const celula = (item, classe) => {
    const td = el('td', classe);
    if (item) {
      td.append(el('p', null, item.texto));
      if (item.fontes) td.append(listaReferencias(item.fontes, fontes));
    }
    return td;
  };
  for (let i = 0; i < n; i++) {
    const tr = el('tr');
    tr.append(celula(argumentos.favor[i], 'arg-ben'), celula(argumentos.contra[i], 'arg-risco'));
    corpo.append(tr);
  }
  tabela.append(corpo);
  const envolucro = el('div', 'scroll');
  envolucro.append(tabela);
  destino.replaceChildren(envolucro);
}
// Cada bloco de mercado tem um botão «+» que abre o detalhe da liga (modelo, pontos, limite e fontes).
export function painelInstabilidade(destino, dados, fontes, cartoes) {
  destino.replaceChildren();
  destino.append(el('div', 'eyebrow eyebrow-claro', dados.eyebrow), el('h3', 'instab-titulo', dados.titulo), el('p', 'instab-texto', dados.texto));
  const grelha = el('div', 'instab-grelha');
  dados.itens.forEach((i, n) => {
    const c = el('article', 'instab-item');
    const cartao = cartoes.find(x => x.liga === i.liga);
    const topo = el('div', 'instab-topo');
    topo.append(el('span', 'instab-tag', i.tendencia));
    c.append(topo, el('h4', null, i.mercado), el('p', null, i.texto));
    if (cartao) {
      const id = 'instabDetalhe' + n;
      const botao = el('button', 'instab-mais', '+', { type: 'button', 'aria-expanded': 'false', 'aria-controls': id, 'aria-label': 'Mostrar detalhe: ' + i.mercado });
      const det = el('div', 'instab-detalhe', null, { id, hidden: '' });
      det.append(el('h5', null, cartao.tema), el('p', 'instab-det-texto', cartao.texto));
      const ul = el('ul', 'instab-pontos');
      cartao.pontos.forEach(t => ul.append(el('li', null, t)));
      det.append(ul, el('p', 'instab-limite', cartao.limite));
      if (cartao.fontes.length) { const r = listaReferencias(cartao.fontes, fontes); r.classList.add('instab-refs'); det.append(r); }
      botao.addEventListener('click', () => {
        const aberto = botao.getAttribute('aria-expanded') === 'true';
        botao.setAttribute('aria-expanded', String(!aberto));
        botao.textContent = aberto ? '+' : '−';
        botao.setAttribute('aria-label', (aberto ? 'Mostrar' : 'Ocultar') + ' detalhe: ' + i.mercado);
        det.hidden = aberto;
        c.classList.toggle('instab-aberto', !aberto);
      });
      topo.append(botao);
      c.append(det);
    }
    grelha.append(c);
  });
  destino.append(grelha, el('p', 'instab-nota', dados.nota));
  const refs = listaReferencias(dados.fontes, fontes);
  refs.classList.add('instab-refs');
  destino.append(refs);
}
// Cartões da Visão Geral: todos com a mesma estrutura (faixa com logótipo + corpo), a identidade vem de data/temas.json.
export function cartoesLigas(destino, paginas, ordem, temas) {
  destino.replaceChildren(...ordem.map(id => {
    const p = paginas[id];
    const tema = temas && temas.ligas[id];
    const a = el('a', 'cartao cartao-liga', null, { href: '#/analise/' + id });
    a.style.setProperty('--acento', (tema && tema.cores.textoForte) || p.acento);
    if (tema) {
      const faixa = el('span', 'cartao-faixa lg-superficie' + (tema.estilo && tema.estilo.claro ? ' lg-claro' : ''));
      aplicarTema(faixa, id, tema);
      faixa.append(logoLiga(tema, 'logo-caixa'));
      a.append(faixa);
    }
    const corpo = el('span', 'cartao-corpo');
    const topo = el('span', 'cartao-topo');
    topo.append(el('span', 'tag-pais', p.pais), el('span', 'cartao-ir', '→', { 'aria-hidden': 'true' }));
    corpo.append(topo, el('h3', null, p.nome));
    if (tema && tema.descricao) corpo.append(el('p', 'cartao-descricao', tema.descricao));
    const pe = el('span', 'cartao-pe');
    pe.append(el('p', 'cartao-sub', p.subtitulo));
    if (p.aviso) pe.append(el('span', 'tag-aviso', 'Atenção: ' + p.aviso));
    corpo.append(pe);
    a.append(corpo);
    return a;
  }));
}
export function calendario(destino, itens) {
  const lista = el('ol', 'calendario');
  itens.forEach(i => {
    const li = el('li');
    const topo = el('div', 'cal-topo');
    topo.append(el('time', 'cal-data', i.data));
    li.append(topo, el('p', null, i.texto));
    lista.append(li);
  });
  destino.replaceChildren(lista);
}

// Texto branco só se tiver contraste AA (4,5:1) sobre a cor do segmento; caso contrário usa o azul-marinho.
function contrasteBranco(hex) {
  const c = hex.replace('#', '');
  if (!/^[0-9a-f]{6}$/i.test(c)) return 21;
  const l = [0, 2, 4].map(i => parseInt(c.slice(i, i + 2), 16) / 255).map(v => (v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4)));
  return 1.05 / (0.2126 * l[0] + 0.7152 * l[1] + 0.0722 * l[2] + 0.05);
}

// Calcula as percentagens por grupo a partir dos pesos do simulador (sem duplicar valores).
export function barraChave(destino, chave, pesos) {
  const grupos = chave.grupos.map(g => ({
    ...g,
    valor: g.ids.reduce((s, id) => s + (pesos.find(p => p.id === id)?.peso || 0), 0) * 100
  }));
  const fmt = v => v.toLocaleString('pt-PT', { maximumFractionDigits: 1 }) + '%';
  const barra = el('div', 'chave-barra', null, { role: 'img', 'aria-label': 'Chave de distribuição: ' + grupos.map(g => g.nome + ' ' + fmt(g.valor)).join('; ') });
  grupos.forEach(g => {
    const s = el('span', null, g.valor >= 5 ? fmt(g.valor) : '');
    s.style.width = g.valor + '%';
    s.style.background = g.cor;
    if (contrasteBranco(g.cor) < 4.5) { s.style.color = '#0b1240'; s.style.textShadow = 'none'; }
    barra.append(s);
  });
  const legenda = el('ul', 'chave-legenda');
  grupos.forEach(g => {
    const li = el('li');
    const q = el('i', 'swatch');
    q.style.background = g.cor;
    li.append(q, el('b', null, fmt(g.valor)), document.createTextNode(' ' + g.nome));
    legenda.append(li);
  });
  destino.replaceChildren(barra, legenda, el('p', 'muted', 'Chave aprovada a ' + chave.data + '. ' + chave.nota));
}

export function listaFontes(destino, grupos, rotulos, naturezas) {
  destino.replaceChildren(...Object.entries(grupos).map(([nome, itens]) => {
    const det = el('details', 'fontes-grupo');
    det.append(el('summary', null, rotulos[nome] + ' (' + itens.length + ')'));
    const corpo = el('div', 'details-body');
    const ul = el('ul', 'fontes-lista');
    itens.forEach(f => {
      const li = el('li');
      li.append(chipNatureza(naturezas, f.natureza), document.createTextNode(' '));
      const a = f.url ? el('a', null, f.titulo, { href: f.url }) : document.createTextNode(f.titulo);
      if (f.url && /^https?:/.test(f.url)) { a.target = '_blank'; a.rel = 'noopener noreferrer'; }
      li.append(a, el('span', 'fonte-meta', ' — ' + f.entidade + ', ' + f.data));
      ul.append(li);
    });
    corpo.append(ul);
    det.append(corpo);
    return det;
  }));
}
