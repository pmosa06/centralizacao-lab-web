// Fonte única do IES da Liga Portugal: combina os dados de referência com o cenário do utilizador.
// Utilizada pela página de análise e pelo simulador (sem cópias dos valores).
import * as estado from './estado.js';
import { somar, totaisIndicadores, pontuacoesPortugal } from './calculos.js';

export const MODELO_PORTUGAL = 'portugal';

const TIPOS = { poll: 'percentagem', members: 'absoluto', attendance: 'absoluto', digital: 'absoluto' };

export function registarIESPortugal(dados) {
  const colunas = Object.keys(dados.ponderacoes).map(id => ({ id, tipo: TIPOS[id] }));
  estado.registar({
    id: MODELO_PORTUGAL,
    linhas: dados.clubes.map(c => c.name),
    colunas,
    ref: Object.fromEntries(dados.clubes.map(c => [c.name, Object.fromEntries(colunas.map(k => [k.id, c[k.id]]))])),
    pesosRef: dados.ponderacoes
  });
}

// Clubes com os valores ativos, ponderações ativas e IES recalculado. As receitas TV nunca mudam.
export function iesPortugal(dados) {
  const a = estado.ativo(MODELO_PORTUGAL);
  const clubes = dados.clubes.map(c => ({ ...c, ...a.valores[c.name] }));
  const pesos = { ...a.pesos };
  const totalTV = somar(clubes, c => c.tv);
  const totais = totaisIndicadores(clubes, pesos);
  return { clubes, pesos, totais, totalTV, pontuacoes: pontuacoesPortugal(clubes, pesos, totais, totalTV) };
}
