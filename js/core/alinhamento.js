// Índice de Alinhamento TV–IES: A = 100 − ½·Σ|TV_i − IES_i|, com as duas distribuições normalizadas a 100%.
// Módulo puro (sem DOM). Precisão total: o arredondamento só ocorre na apresentação.
import { somar } from './calculos.js';
import { quotasAtivasLiga } from './ies-ligas.js';


// Quotas (0–100) de uma lista de valores; null se o total não for positivo.
export function normalizar(valores) {
  const total = somar(valores);
  return total > 0 ? valores.map(v => 100 * v / total) : null;
}

// Índice sobre duas listas alinhadas por posição (mesmos clubes pela mesma ordem). null = N/D.
export function indiceAlinhamento(tv, ies) {
  if (!tv.length || tv.length !== ies.length) return null;
  const a = normalizar(tv);
  const b = normalizar(ies);
  if (!a || !b) return null;
  const distancia = 0.5 * somar(a.map((x, i) => Math.abs(x - b[i])));
  return Math.min(100, Math.max(0, 100 - distancia));
}

// Universo comum entre mapas identificador → valor (TV e IES). Renormaliza dentro do universo comum e mede a cobertura.
export function alinhamentoUniverso(tv, ies) {
  const comuns = [...tv.keys()].filter(k => ies.has(k));
  const totalTV = somar([...tv.values()]);
  const totalIES = somar([...ies.values()]);
  if (!comuns.length) return { indice: null, clubes: 0, comuns, coberturaTV: 0, coberturaIES: 0 };
  const v = comuns.map(k => tv.get(k));
  const s = comuns.map(k => ies.get(k));
  return {
    indice: indiceAlinhamento(v, s),
    clubes: comuns.length,
    comuns,
    coberturaTV: totalTV > 0 ? 100 * somar(v) / totalTV : 0,
    coberturaIES: totalIES > 0 ? 100 * somar(s) / totalIES : 0
  };
}

// Variação entre cenários (pontos); null se algum índice for N/D.
export const variacao = (inicial, final) => (inicial === null || final === null ? null : final - inicial);

// Liga estrangeira com os dados ativos: receitas TV por clube e IES (quotas ativas, com os aliases da liga).
export function alinhamentoLiga(id, dados, alias = {}) {
  if (!dados.tv || !dados.tv.linhas) return { indice: null, clubes: 0, comuns: [], coberturaTV: 0, coberturaIES: 0, semReceitas: true };
  const tv = new Map(dados.tv.linhas.map(([nome, ...partes]) => [nome, somar(partes)]));
  const quotas = quotasAtivasLiga(id, dados);
  const ies = new Map(dados.ies.clubes.map((nome, i) => [alias[nome] || nome, quotas[i]]));
  return alinhamentoUniverso(tv, ies);
}

// Portugal: dois cenários (individual = receita de referência; centralizado = quotas simuladas) com o mesmo IES.
// Os clubes são identificados pelo nome (único, confirmado) e o universo tem de coincidir nos três mapas.
export function alinhamentoPortugal(referencia, quotasCentralizadas, ies) {
  const chaves = Object.keys(referencia);
  const iguais = m => Object.keys(m).length === chaves.length && chaves.every(k => k in m);
  if (new Set(chaves).size !== chaves.length || !iguais(quotasCentralizadas) || !iguais(ies)) throw new Error('alinhamento: universo de clubes inconsistente em Portugal');
  const mapa = o => new Map(chaves.map(k => [k, o[k]]));
  const individual = alinhamentoUniverso(mapa(referencia), mapa(ies));
  const centralizado = alinhamentoUniverso(mapa(quotasCentralizadas), mapa(ies));
  return { individual, centralizado, variacao: variacao(individual.indice, centralizado.indice) };
}

// Épocas de referência a partir do subtítulo da página («Receitas … 2025/26 · Expressividade Social 2026/27»).
export function epocasDoSubtitulo(subtitulo) {
  const [financeiro = '', social = ''] = subtitulo.split('·');
  const epoca = t => (t.match(/\d{4}\/\d{2}/) || [null])[0];
  return { tv: epoca(financeiro), ies: epoca(social) };
}
