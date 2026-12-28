import { el } from '../core/dom.js';

// Sistema de temas por liga. Toda a identidade (cores, fonte, logótipo, estilo) vem de data/temas.json;
// os elementos gráficos de cada liga estão em css/ligas.css, selecionados por [data-liga].

const FONTES = {
  'Montserrat': '"Montserrat", "Segoe UI", system-ui, sans-serif',
  'Barlow Condensed': '"Barlow Condensed", "Arial Narrow", "Roboto Condensed", Impact, sans-serif',
  'Open Sans': '"Open Sans", "Segoe UI", system-ui, sans-serif'
};

// Define data-liga e as variáveis CSS (--lg-*) de um elemento.
export function aplicarTema(elemento, id, tema) {
  elemento.dataset.liga = id;
  const e = elemento.style;
  Object.entries(tema.cores).forEach(([k, v]) => e.setProperty('--lg-' + k.replace(/[A-Z]/g, m => '-' + m.toLowerCase()), v));
  const estilo = tema.estilo || {};
  if (estilo.raio) e.setProperty('--lg-raio', estilo.raio);
  if (estilo.caixa) e.setProperty('--lg-caixa', estilo.caixa);
  if (estilo.pesoTitulo) e.setProperty('--lg-peso-titulo', estilo.pesoTitulo);
  if (tema.fonte) e.setProperty('--lg-fonte-titulo', FONTES[tema.fonte] || tema.fonte);
  if (tema.fonteCorpo) e.setProperty('--lg-fonte-corpo', FONTES[tema.fonteCorpo] || tema.fonteCorpo);
  if (tema.logo) {
    e.setProperty('--lg-logo-h', tema.logo.altura + 'px');
    e.setProperty('--lg-logo-h-cartao', tema.logo.alturaCartao + 'px');
  }
}

// Logótipo oficial da liga (variante do tema), numa chapa clara quando o logótipo não tem versão para fundo escuro.
export function logoLiga(tema, classe) {
  const caixa = el('span', classe + (tema.logo.chapa ? ' logo-chapa' : ''));
  caixa.append(el('img', 'logo-liga', null, { src: tema.logo.src, alt: tema.logo.alt, decoding: 'async' }));
  return caixa;
}

// As cores dos gráficos têm de estar definidas antes de desenhar as páginas.
export function aplicarCoresGraficos(temas, configuracoes, jupiler) {
  Object.entries(temas.ligas).forEach(([id, tema]) => {
    if (tema.cabecalho === false) return;
    if (configuracoes[id]) configuracoes[id].cores = { tv: tema.cores.serieTv, ies: tema.cores.serieIes, comparacao: tema.cores.serieIes };
    if (id === 'jupiler-pro-league') jupiler.cor = tema.cores.serieIes;
  });
}

// Aplica o tema aos painéis e às janelas de pressupostos das ligas estrangeiras.
export function aplicarTemas(temas, paginas) {
  Object.entries(temas.ligas).forEach(([id, tema]) => {
    if (tema.cabecalho === false) return;
    const painel = document.getElementById(paginas[id]?.painel);
    if (painel) aplicarTema(painel, id, tema);
    document.querySelectorAll('dialog.dlg-pr[data-modelo="' + id + '"]').forEach(d => aplicarTema(d, id, tema));
  });
}