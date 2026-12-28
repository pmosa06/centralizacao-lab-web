import { $, el } from '../core/dom.js';

// Menu «Análise Detalhada» e menu móvel. Os itens vêm de data/paginas.json.
export function iniciarNavegacao(paginas) {
  const menu = $('menuAnalise');
  const botao = $('navAnalise');
  const burger = $('navBurger');
  const barra = $('navMenu');

  const itens = [{ href: '#/analise', rota: '/analise', texto: 'Visão geral', destaque: true }]
    .concat(paginas.ordemLigas.map(id => ({ href: '#/analise/' + id, rota: '/analise/' + id, texto: paginas.paginas[id].nome })));
  menu.replaceChildren(...itens.map(i => {
    const li = el('li', i.destaque ? 'menu-geral' : null);
    li.append(el('a', null, i.texto, { href: i.href, 'data-rota': i.rota }));
    return li;
  }));

  const abrir = aberto => {
    menu.hidden = !aberto;
    botao.setAttribute('aria-expanded', String(aberto));
  };
  const abrirBarra = aberta => {
    barra.classList.toggle('aberta', aberta);
    burger.setAttribute('aria-expanded', String(aberta));
    if (!aberta) abrir(false);
  };

  botao.addEventListener('click', () => abrir(menu.hidden));
  burger.addEventListener('click', () => abrirBarra(!barra.classList.contains('aberta')));
  // Cada ligação fecha os menus (a navegação é feita por hash).
  barra.addEventListener('click', e => { if (e.target.closest('a')) abrirBarra(false); });
  document.addEventListener('click', e => { if (!e.target.closest('.nav-drop')) abrir(false); });
  document.addEventListener('keydown', e => {
    if (e.key !== 'Escape') return;
    if (!menu.hidden) { abrir(false); botao.focus(); }
    else if (barra.classList.contains('aberta')) { abrirBarra(false); burger.focus(); }
  });
}
