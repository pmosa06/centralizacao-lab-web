// Separadores acessíveis (WAI-ARIA tabs) sobre HTML já existente: cada botão [role=tab] aponta, por data-painel,
// para o id do seu painel. Só um painel fica visível; os restantes mantêm-se no DOM (estado e dados preservados).
// Teclado: ← → (↑ ↓) mudam de separador, Início/Fim vão ao primeiro/último; Enter/Espaço ativam o botão focado.
export function ativarSeparadores(lista, { aoMudar, inicial } = {}) {
  const botoes = [...lista.querySelectorAll('[data-painel]')];
  lista.setAttribute('role', 'tablist');
  const painelDe = b => document.getElementById(b.dataset.painel);
  botoes.forEach(b => {
    b.setAttribute('role', 'tab');
    b.type = 'button';
    const p = painelDe(b);
    if (p) { p.setAttribute('role', 'tabpanel'); if (b.id) p.setAttribute('aria-labelledby', b.id); b.setAttribute('aria-controls', p.id); }
  });

  function mostrar(id, focar) {
    const alvo = botoes.find(b => b.dataset.painel === id) || botoes[0];
    botoes.forEach(b => {
      const ativo = b === alvo;
      b.setAttribute('aria-selected', String(ativo));
      b.tabIndex = ativo ? 0 : -1;
      b.classList.toggle('ativo', ativo);
      const p = painelDe(b);
      if (p) p.hidden = !ativo;
    });
    if (focar) alvo.focus();
    if (aoMudar) aoMudar(alvo.dataset.painel);
    return alvo.dataset.painel;
  }

  botoes.forEach((b, i) => {
    b.addEventListener('click', () => mostrar(b.dataset.painel));
    b.addEventListener('keydown', e => {
      const passo = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 }[e.key];
      let destino = null;
      if (passo) destino = (i + passo + botoes.length) % botoes.length;
      else if (e.key === 'Home') destino = 0;
      else if (e.key === 'End') destino = botoes.length - 1;
      if (destino === null) return;
      e.preventDefault();
      mostrar(botoes[destino].dataset.painel, true);
    });
  });

  mostrar(inicial || botoes[0].dataset.painel);
  return { mostrar, ativo: () => (botoes.find(b => b.getAttribute('aria-selected') === 'true') || botoes[0]).dataset.painel };
}
