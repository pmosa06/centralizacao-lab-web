import { $, el } from '../core/dom.js';
import { aplicarTema, logoLiga } from '../components/temas.js';
import { listaTerminologia } from '../components/ajuda.js';
import { barraChave, calendario, cartoesLigas, listaFontes, mapaFontes, painelInstabilidade, tabelaArgumentos } from '../components/cartoes.js';

const ROTULOS_FONTES = { portugal: 'Portugal: notícias, posições e documentos', estudos: 'Investigação académica, estudos e anuários', internacional: 'Ligas internacionais' };

export function iniciarLanding(landing, simulador) {
  const fontes = mapaFontes(landing.fontes);
  const nat = landing.naturezas;
  barraChave($('lpChave'), landing.chave, simulador.pesos);
  barraChave($('simChave'), landing.chave, simulador.pesos);
  calendario($('lpCalendario'), landing.calendario);
  tabelaArgumentos($('lpArgumentos'), landing.argumentos, fontes);
  $('lpEuropaMsg').textContent = landing.europa.mensagem + ' ' + landing.europa.sintese;
  painelInstabilidade($('lpInstab'), landing.europa.instabilidade, fontes, landing.europa.cartoes);
  $('lpEuropaAviso').textContent = landing.europa.aviso;
  listaFontes($('lpFontes'), landing.fontes, ROTULOS_FONTES, nat);
  $('lpTerminologia')?.replaceChildren(listaTerminologia());
  // Só os atalhos da landing: os [data-ir] do simulador têm navegação própria.
  document.querySelectorAll('#inicio [data-ir]').forEach(b => b.addEventListener('click', () => {
    const alvo = document.getElementById(b.dataset.ir);
    if (alvo) alvo.scrollIntoView({ behavior: window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' });
  }));
}

// Logótipos oficiais das ligas analisadas, ligados às páginas de análise já existentes.
export function iniciarLogosEuropa(paginas, temas) {
  const destino = $('lpEuropaLogos');
  if (!destino) return;
  destino.replaceChildren(...paginas.ordemLigas.map(id => {
    const tema = temas.ligas[id], p = paginas.paginas[id];
    const li = el('li');
    const a = el('a', 'europa-logo', null, { href: '#/analise/' + id, 'aria-label': 'Abrir a análise: ' + p.nome });
    const faixa = el('span', 'cartao-faixa lg-superficie' + (tema.estilo && tema.estilo.claro ? ' lg-claro' : ''));
    aplicarTema(faixa, id, tema);
    faixa.append(logoLiga(tema, 'logo-caixa'));
    a.append(faixa, el('span', 'europa-logo-nome', p.nome));
    li.append(a);
    return li;
  }));
}

export function iniciarAnalise(paginas, temas) {
  cartoesLigas($('lpLigasCartoes'), paginas.paginas, paginas.ordemLigas, temas);
  const nota = document.createElement('p');
  nota.className = 'muted al-ligacao';
  const a = document.createElement('a');
  a.href = '#/simulador';
  a.textContent = 'Índice de Alinhamento TV–IES: ver a análise comparativa europeia no simulador';
  nota.append(a);
  $('lpLigasCartoes').after(nota);
}
