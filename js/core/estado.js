// Estado partilhado dos pressupostos editáveis (IES das ligas e pontuações do simulador).
// Dois níveis: dados de referência (imutáveis) e cenário do utilizador (apenas alterações).
// Vive em memória: persiste na navegação entre páginas, mas não entre sessões.
import { lerNumero, validarModelo } from './validacao.js';

const modelos = new Map();
const pedidos = new Set();

function congelar(o) {
  Object.values(o).forEach(v => { if (v && typeof v === 'object') congelar(v); });
  return Object.freeze(o);
}

function copiar(o) {
  return JSON.parse(JSON.stringify(o));
}

// def: { id, linhas, colunas: [{ id, tipo }], ref: { linha: { col: número } }, pesosRef? }
export function registar(def) {
  const d = congelar(copiar(def));
  const m = { def: d, rascunho: { valores: {}, pesos: {} }, ouvintes: new Set() };
  m.aval = validarModelo(d, m.rascunho);
  m.ativo = m.aval.ativo;
  modelos.set(d.id, m);
}

const obter = id => {
  const m = modelos.get(id);
  if (!m) throw new Error('estado: modelo desconhecido (' + id + ')');
  return m;
};

function reavaliar(m) {
  m.aval = validarModelo(m.def, m.rascunho);
  if (m.aval.valido) m.ativo = m.aval.ativo;
  m.ouvintes.forEach(f => f());
}

const limparSeIgual = (mapa, chave, texto, ref) => {
  const r = lerNumero(texto);
  if (r.ok && r.valor === ref) delete mapa[chave]; else mapa[chave] = texto;
};

export function editarCelula(id, linha, col, texto) {
  const m = obter(id);
  const linhaRascunho = (m.rascunho.valores[linha] ||= {});
  limparSeIgual(linhaRascunho, col, texto, m.def.ref[linha][col]);
  if (!Object.keys(linhaRascunho).length) delete m.rascunho.valores[linha];
  reavaliar(m);
}

export function editarPeso(id, col, texto) {
  const m = obter(id);
  limparSeIgual(m.rascunho.pesos, col, texto, m.def.pesosRef[col]);
  reavaliar(m);
}

// Repõe apenas o modelo indicado.
export function repor(id) {
  const m = obter(id);
  m.rascunho = { valores: {}, pesos: {} };
  reavaliar(m);
}

export const definicao = id => obter(id).def;
export const avaliacao = id => obter(id).aval;
export const rascunho = id => obter(id).rascunho;

// Valores e ponderações efetivamente ativos (último resultado válido).
export const ativo = id => obter(id).ativo;

// Lista das diferenças entre os valores ativos e a referência.
export function alteracoes(id) {
  const { def, ativo: a } = obter(id);
  const lista = [];
  def.linhas.forEach(l => def.colunas.forEach(c => {
    if (a.valores[l][c.id] !== def.ref[l][c.id]) lista.push({ linha: l, coluna: c.id });
  }));
  if (def.pesosRef) Object.entries(def.pesosRef).forEach(([c, p]) => { if (a.pesos[c] !== p) lista.push({ linha: null, coluna: c }); });
  return lista;
}

export const personalizado = id => alteracoes(id).length > 0;

// Existem valores introduzidos que ainda não são válidos (e por isso não estão ativos).
export const pendente = id => !obter(id).aval.valido;

export function assinar(id, f) {
  const { ouvintes } = obter(id);
  ouvintes.add(f);
  return () => ouvintes.delete(f);
}

// Pedido de abertura da janela «Pressupostos do Modelo» de uma página (ex.: a partir do simulador).
export function pedirAbertura(id, origem = null) {
  pedidos.forEach(f => f(id, origem));
}

export function aoPedirAbertura(f) {
  pedidos.add(f);
  return () => pedidos.delete(f);
}
