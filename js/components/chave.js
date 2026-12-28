import { $ } from '../core/dom.js';

// Botões expansíveis da chave de distribuição: mostram título e texto do critério selecionado.
export function ligarChave({ atributo, caixa, info }) {
  document.querySelectorAll('[' + atributo + ']').forEach(btn => btn.addEventListener('click', () => {
    const box = $(caixa);
    const igual = btn.classList.contains('selected');
    document.querySelectorAll('[' + atributo + ']').forEach(b => b.classList.remove('selected'));
    box.replaceChildren();
    box.hidden = igual;
    if (igual) return;
    btn.classList.add('selected');
    const [titulo, corpo] = info[btn.getAttribute(atributo)];
    const h = document.createElement('strong');
    h.textContent = titulo;
    const p = document.createElement('p');
    p.textContent = corpo;
    box.append(h, p);
  }));
}

// Alerta expansível (aviso de épocas diferentes na Ligue 1).
export function ligarAlerta(botao, corpo) {
  $(botao).addEventListener('click', () => {
    const el = $(corpo);
    el.hidden = !el.hidden;
    $(botao).setAttribute('aria-expanded', String(!el.hidden));
  });
}
