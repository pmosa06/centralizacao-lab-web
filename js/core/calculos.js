// Fórmulas centralizadas. Funções puras, sem acesso ao DOM.

export const somar = (lista, f = x => x) => lista.reduce((s, x) => s + f(x), 0);

// Quotas de Expressividade Social (IES) normalizadas para 100 % e ordenadas por valor decrescente.
export function quotasIES(clubes, quotas) {
  const total = somar(quotas);
  return clubes.map((name, i) => ({ name, share: 100 * quotas[i] / total })).sort((a, b) => b.share - a.share);
}

// IES de uma liga com ponderações (em %) e valores por clube: soma ponderada das quotas de cada variável.
// valores: { clube: { variável: número } }; devolve as quotas pela ordem de `clubes`.
export function quotasPonderadas(clubes, valores, pesos) {
  const ids = Object.keys(pesos);
  const w = somar(ids, k => pesos[k]);
  const totais = Object.fromEntries(ids.map(k => [k, somar(clubes, c => valores[c][k])]));
  return clubes.map(c => somar(ids, k => pesos[k] / w * 100 * valores[c][k] / totais[k]));
}
// Quota percentual de uma receita no total (ligas estrangeiras).
export const quotaTV = (valor, total) => 100 * valor / total;

// Concentração de um conjunto de linhas TV no total (percentagem).
export const concentracaoTV = (linhas, total) => 100 * somar(linhas, r => r.valor) / total;

// Concentração de um conjunto de clubes na Expressividade Social (percentagem).
export const concentracaoIES = lista => somar(lista, c => c.share);

// Liga Portugal: quota TV e IES recalculado com as ponderações em vigor.
export const quotaTVPortugal = (clube, totalTV) => clube.tv / totalTV * 100;

export const totaisIndicadores = (clubes, pesos) =>
  Object.fromEntries(Object.keys(pesos).map(k => [k, somar(clubes, c => c[k])]));

export function pontuacoesPortugal(clubes, pesos, totais, totalTV) {
  const w = somar(Object.values(pesos));
  return clubes.map(c => ({
    ...c,
    fan: Object.keys(pesos).reduce((s, k) => s + (w ? pesos[k] / w : .25) * 100 * c[k] / totais[k], 0),
    tvShare: quotaTVPortugal(c, totalTV)
  }));
}
