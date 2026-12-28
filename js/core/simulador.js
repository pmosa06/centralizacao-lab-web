// Motor de cálculo do Simulador de Centralização. Funções puras, sem acesso ao DOM.
import { somar } from './calculos.js';

const normalizar = valores => {
  const total = somar(valores);
  return valores.map(v => v / total);
};

// 18 pontos ao 1.º, 17 ao 2.º ... 1 ao último (0 sem participação).
export const pontosPosicao = (posicao, n) => n + 1 - posicao;

// Posição na tabela: (19 - P) / 171.
export const quotaPosicao = (posicao, n) => pontosPosicao(posicao, n) / (n * (n + 1) / 2);

// Contribuição UEFA: soma, por época, dos pontos do clube a dividir pelos clubes da federação.
export function contribuicoesUEFA(nomes, uefa) {
  const bruto = nomes.map(nome => somar(uefa.epocas, e => (e.pontos[nome] ?? 0) / e.clubesFederacao));
  return { bruto, quotas: normalizar(bruto) };
}

// Classificação histórica: pontuação por época ponderada pelo peso da época.
export function pontuacaoHistorica(nomes, historico, n) {
  const bruto = nomes.map(nome => somar(historico.epocas, e => e.peso * (e.posicoes[nome] ? pontosPosicao(e.posicoes[nome], n) : 0)));
  return { bruto, quotas: normalizar(bruto) };
}

// Parte fixa das quotas (não depende da classificação simulada nem do bolo).
export function componentesFixas(nomes, dados, ies) {
  const n = nomes.length;
  const porNome = valores => Object.fromEntries(nomes.map((nome, i) => [nome, valores[i]]));
  return {
    uefa: porNome(contribuicoesUEFA(nomes, dados.uefa).quotas),
    historica: porNome(pontuacaoHistorica(nomes, dados.historico, n).quotas),
    igualitaria: porNome(nomes.map(() => 1 / n)),
    social: porNome(nomes.map(nome => ies[nome] / 100)),
    audiovisual: porNome(normalizar(nomes.map(nome => dados.pontuacoesFixas[nome][0]))),
    infraestruturas: porNome(normalizar(nomes.map(nome => dados.pontuacoesFixas[nome][1])))
  };
}

// ordem: nomes dos clubes por posição simulada (índice 0 = 1.º lugar).
// pontos: pontos associados a cada posição (por omissão, a sugestão de dados.pontosReferencia).
export function calcular({ ordem, dados, fixas, bolo, pontos = dados.pontosReferencia }) {
  const n = ordem.length;
  const pontosTabela = ordem.map((_, i) => pontos[i]);
  const quotasPontos = normalizar(pontosTabela);
  const pesos = Object.fromEntries(dados.pesos.map(p => [p.id, p.peso]));
  return ordem.map((nome, i) => {
    const componentes = {
      posicao: quotaPosicao(i + 1, n),
      pontos: quotasPontos[i],
      uefa: fixas.uefa[nome],
      historica: fixas.historica[nome],
      igualitaria: fixas.igualitaria[nome],
      social: fixas.social[nome],
      audiovisual: fixas.audiovisual[nome],
      infraestruturas: fixas.infraestruturas[nome]
    };
    const quota = somar(Object.keys(pesos), k => pesos[k] * componentes[k]);
    return { nome, posicao: i + 1, pontosTabela: pontosTabela[i], componentes, quota, receita: bolo * quota };
  });
}

// Indicadores derivados de cada clube: variação face à referência, quota TV e IPT.
export function indicadores(resultados, referencia, ies) {
  return resultados.map(r => {
    const ref = referencia[r.nome];
    const quotaTV = 100 * r.quota;
    return {
      ...r,
      referencia: ref,
      variacao: r.receita - ref,
      variacaoPct: 100 * (r.receita - ref) / ref,
      quotaTV,
      ies: ies[r.nome],
      difIES: quotaTV - ies[r.nome],
      ipt: quotaTV / ies[r.nome]
    };
  });
}
