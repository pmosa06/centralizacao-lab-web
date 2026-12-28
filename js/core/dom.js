export const $ = id => document.getElementById(id);

// Cria um elemento; o texto é sempre inserido como texto (nunca como HTML).
export function el(tag, classe, texto, atributos = {}) {
  const e = document.createElement(tag);
  if (classe) e.className = classe;
  if (texto !== undefined && texto !== null) e.textContent = texto;
  Object.entries(atributos).forEach(([k, v]) => e.setAttribute(k, v));
  return e;
}

export async function carregar(url, tipo = 'json') {
  const r = await fetch(url);
  if (!r.ok) throw new Error(url + ' (' + r.status + ')');
  return tipo === 'json' ? r.json() : r.text();
}
