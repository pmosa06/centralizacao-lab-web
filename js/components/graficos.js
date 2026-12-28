import { pct, sinal } from '../core/formato.js';

const iniciais = n => n.split(' ').map(s => s[0]).slice(0, 2).join('');

export const emblema = c => {
  const el = document.createElement('span');
  el.className = 'crest';
  el.style.color = c.color;
  if (c.emblema) {
    const img = document.createElement('img');
    img.src = c.emblema;
    img.alt = 'Emblema ' + c.name;
    el.append(img);
    el.style.background = 'transparent';
  } else {
    el.textContent = iniciais(c.name);
  }
  return el;
};

export const rotuloClube = c => {
  const el = document.createElement('div');
  el.className = 'club';
  el.append(emblema(c));
  const texto = document.createElement('span');
  texto.className = 'name';
  texto.textContent = c.name;
  texto.title = c.name;
  el.append(texto);
  return el;
};

export const barra = (valor, max, cor) => {
  const b = document.createElement('div');
  b.className = 'bar';
  const fill = document.createElement('div');
  fill.className = 'fill';
  fill.style.width = Math.min(100, 100 * valor / max) + '%';
  fill.style.background = cor;
  b.append(fill);
  return b;
};

export const valor = t => {
  const d = document.createElement('span');
  d.className = 'val';
  d.textContent = t;
  return d;
};

// Linha de gráfico de barras: rótulo do clube, barra e valor (texto opcional).
export function linhaBarra(pai, clube, n, max, cor, texto) {
  const row = document.createElement('div');
  row.className = 'row';
  row.append(rotuloClube(clube), barra(n, max, cor), valor(texto ?? pct(n)));
  pai.append(row);
}

// Linha de comparação IES vs. TV (barras duplas, quotas e diferença).
export function linhaComparacao(pai, { clube, ies, tv, delta, max, classe, colunas, cores = ['#4b84c3', '#e3a84d'] }) {
  const row = document.createElement('div');
  row.className = classe;
  if (colunas) row.style.gridTemplateColumns = colunas;
  const barras = document.createElement('div');
  barras.className = 'two-bars';
  [[ies, cores[0]], [tv, cores[1]]].forEach(([n, cor]) => {
    const pista = document.createElement('div');
    pista.className = 'mini-bar';
    const fill = document.createElement('span');
    fill.style.width = 100 * n / max + '%';
    fill.style.background = cor;
    pista.append(fill);
    barras.append(pista);
  });
  const dif = valor(sinal(delta));
  dif.classList.add(delta >= 0 ? 'positive' : 'negative');
  row.append(rotuloClube(clube), barras, valor(pct(ies)), valor(pct(tv)), dif);
  pai.append(row);
}
