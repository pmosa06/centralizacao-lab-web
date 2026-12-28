// IES das ligas estrangeiras com variáveis de entrada recuperadas e reconciliadas (data/ies/<liga>.json).
// As quotas de referência (data/ligas/<liga>.json) não são alteradas: sem alterações do utilizador, são essas as usadas.
import * as estado from './estado.js';
import { quotasPonderadas } from './calculos.js';

// Regista o modelo editável de uma liga; o identificador do modelo é o id da liga.
export function registarIESLiga(id, entrada) {
  estado.registar({
    id,
    linhas: Object.keys(entrada.valores),
    colunas: entrada.variaveis.map(v => ({ id: v.id, tipo: v.tipo })),
    ref: entrada.valores,
    pesosRef: entrada.pesos
  });
}

// Quotas do IES pela ordem de dados.ies.clubes: as de referência ou, havendo alterações válidas, as recalculadas.
export function quotasAtivasLiga(id, dados) {
  if (!estado.personalizado(id)) return dados.ies.quotas;
  const a = estado.ativo(id);
  return quotasPonderadas(dados.ies.clubes, a.valores, a.pesos);
}

// Cópia dos dados da liga com as quotas ativas do IES (os dados originais não são modificados).
export function dadosAtivosLiga(id, dados) {
  return { ...dados, ies: { ...dados.ies, quotas: quotasAtivasLiga(id, dados) } };
}
