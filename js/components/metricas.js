import { $ } from '../core/dom.js';

// Big Numbers: preenche os indicadores principais (id -> texto).
export function definirTextos(mapa) {
  Object.entries(mapa).forEach(([id, texto]) => { $(id).textContent = texto; });
}
