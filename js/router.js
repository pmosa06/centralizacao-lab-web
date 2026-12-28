// Router por hash. Alterna apenas a visibilidade dos painéis e dos cabeçalhos;
// nunca recria o conteúdo. O tratamento de hashchange é síncrono e idempotente.

// rotas: [{ caminho, paineis: [ids], nav: 'inicio'|'simulador'|'analise', titulo }]
export function iniciarRouter(rotas, { aoMudar } = {}) {
  const todosPaineis = [...new Set(rotas.flatMap(r => r.paineis))];

  function resolver() {
    const caminho = (location.hash.replace(/^#/, '') || '/').replace(/\/+$/, '') || '/';
    return rotas.find(r => r.caminho === caminho) || rotas[0];
  }

  function aplicar(rota, mover) {
    todosPaineis.forEach(id => {
      const e = document.getElementById(id);
      if (e) e.classList.toggle('hidden', !rota.paineis.includes(id));
    });
    document.querySelectorAll('[data-nav],[data-rota]').forEach(a => {
      const ativo = (a.dataset.nav && a.dataset.nav === rota.nav) || (a.dataset.rota && a.dataset.rota === rota.caminho);
      if (ativo) a.setAttribute('aria-current', 'page'); else a.removeAttribute('aria-current');
    });
    document.title = rota.titulo + ' | Centralização Lab';
    if (aoMudar) aoMudar(rota);
    if (mover) {
      window.scrollTo(0, 0);
      const titulo = rota.paineis.map(id => document.getElementById(id)?.querySelector('h1')).find(Boolean);
      if (titulo) titulo.focus({ preventScroll: true });
    }
  }

  const aoAlterar = () => aplicar(resolver(), true);
  window.addEventListener('hashchange', aoAlterar);
  aplicar(resolver(), false);
  return { resolver, irPara: h => { location.hash = h; } };
}
