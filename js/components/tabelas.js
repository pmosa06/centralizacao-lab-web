import { $ } from '../core/dom.js';

// Acrescenta uma linha de células de texto a uma tabela (tbody).
export function linhaTabela(corpo, textos) {
  const tr = document.createElement('tr');
  textos.forEach(t => {
    const td = document.createElement('td');
    td.textContent = t;
    tr.append(td);
  });
  corpo.append(tr);
}

export const limpar = (...ids) => ids.forEach(id => $(id).replaceChildren());
