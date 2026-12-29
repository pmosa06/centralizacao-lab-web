import { el } from '../core/dom.js';
import { aplicarTema, logoLiga } from './temas.js';

const LOGO = 'img/branding/liga-portugal-logo-claro.svg';

// Cabeçalho próprio de cada página. Usa textContent: o conteúdo vem de data/paginas.json.
export function criarCabecalho(id, p, marca, temas) {
  const tema = !p.marca && temas && temas.ligas[id] && temas.ligas[id].cabecalho !== false ? temas.ligas[id] : null;
  const classe = p.marca ? 'page-head-lp' : tema ? 'page-head-tema lg-superficie' + (tema.estilo && tema.estilo.claro ? ' lg-claro' : '') : 'page-head-liga';
  const cab = el('header', 'page-head ' + classe, null, { id: 'cab-' + id });
  if (p.acento) cab.style.setProperty('--acento', p.acento);
  if (tema) aplicarTema(cab, id, tema);
  const dentro = el('div', 'page-head-inner');

  const texto = el('div', 'page-head-texto');
  const trilho = el('nav', 'migalhas', null, { 'aria-label': 'Localização' });
  if (id === 'simulador') {
    trilho.append(ligacao('#/', 'Início'), el('span', null, ' › '), el('span', null, 'Simulador'));
  } else {
    trilho.append(ligacao('#/analise', 'Análise Detalhada'), el('span', null, ' › '), el('span', null, p.nome));
  }
  texto.append(trilho, el('div', 'eyebrow', p.eyebrow.toUpperCase()), el('h1', null, p.titulo, { tabindex: '-1' }), el('p', 'page-head-sub', p.subtitulo));
  if (p.contexto) texto.append(el('p', 'page-head-ctx', p.contexto));

  const etiquetas = el('div', 'page-head-tags');
  if (p.pais) etiquetas.append(el('span', 'tag-pais', p.pais));
  if (p.aviso) etiquetas.append(el('span', 'tag-aviso', 'Atenção: ' + p.aviso));
  if (etiquetas.children.length) texto.append(etiquetas);

  const acoes = el('div', 'page-head-acoes');
  if (id === 'portugal') acoes.append(ligacao('#/simulador', 'Experimentar o simulador', 'btn btn-verde'));
  if (acoes.children.length) texto.append(acoes);
  dentro.append(texto);

  // A nota de independência consta apenas do hero da página inicial e do rodapé do site.
  if (p.marca) {
    const lado = el('div', 'page-head-marca');
    const img = el('img', 'logo-lp', null, { src: LOGO, alt: 'Liga Portugal', width: '180', height: '58' });
    lado.append(img);
    dentro.append(lado);
  }
  if (tema) {
    const lado = el('div', 'page-head-marca page-head-logo');
    lado.append(logoLiga(tema, 'logo-caixa'));
    dentro.append(lado);
  }
  cab.append(dentro);
  return cab;
}

function ligacao(href, texto, classe) {
  return el('a', classe || null, texto, { href });
}

// Coloca no cabeçalho da página o indicador de cenário e os botões dos pressupostos (antes das restantes ações).
// Com `destino`, os botões vão para essa zona (fora do hero) e o indicador fica no fim do texto do cabeçalho.
export function montarControlosModelo(id, controlos, destino) {
  if (destino) {
    const texto = document.querySelector('#cab-' + id + ' .page-head-texto');
    if (!texto) throw new Error('cabecalho: página sem cabeçalho (' + id + ')');
    const cenario = el('div', 'page-head-cenario');
    cenario.append(controlos.indicador.elemento);
    texto.append(cenario);
    destino.prepend(...controlos.botoes);
    return;
  }
  let acoes = document.querySelector('#cab-' + id + ' .page-head-acoes');
  if (!acoes) {
    // Páginas sem ações próprias (ligas estrangeiras): a zona é criada ao receber os controlos do modelo.
    const texto = document.querySelector('#cab-' + id + ' .page-head-texto');
    if (!texto) throw new Error('cabecalho: página sem cabeçalho (' + id + ')');
    acoes = el('div', 'page-head-acoes');
    texto.append(acoes);
  }
  const cenario = el('div', 'page-head-cenario');
  cenario.append(controlos.indicador.elemento);
  acoes.before(cenario);
  acoes.prepend(...controlos.botoes);
}

// Navegação contextual no fim de cada análise: liga anterior, visão geral e liga seguinte (ordem de data/paginas.json).
export function criarPaginacao(id, ordem, paginas, temas) {
  const i = ordem.indexOf(id);
  const nav = el('nav', 'pager-ligas', null, { id: 'pager-' + id, 'aria-label': 'Navegar entre análises' });
  const tema = temas && temas.ligas[id];
  nav.style.setProperty('--acento', (tema && tema.cores.textoForte) || paginas[id].acento);
  const vizinho = (j, seta) => {
    if (j < 0 || j >= ordem.length) return el('span', 'pager-vazio');
    const alvo = paginas[ordem[j]];
    const a = el('a', 'pager-lado pager-' + seta, null, { href: '#/analise/' + ordem[j], rel: seta === 'ant' ? 'prev' : 'next' });
    a.append(el('small', null, seta === 'ant' ? '← Liga anterior' : 'Liga seguinte →'), el('b', null, alvo.nome));
    return a;
  };
  nav.append(vizinho(i - 1, 'ant'), el('a', 'pager-centro', 'Visão geral das ligas', { href: '#/analise' }), vizinho(i + 1, 'seg'));
  return nav;
}

// Insere cada cabeçalho antes do respetivo painel (como irmão, sem tocar no conteúdo do painel).
export function inserirCabecalhos(paginas, marca, temas, ordemLigas = []) {
  Object.entries(paginas).forEach(([id, p]) => {
    if (!p.painel || !p.titulo) return;
    const painel = document.getElementById(p.painel);
    if (!painel) return;
    painel.before(criarCabecalho(id, p, marca, temas));
    if (ordemLigas.includes(id)) painel.after(criarPaginacao(id, ordemLigas, paginas, temas));
  });
}
