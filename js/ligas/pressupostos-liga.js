import { el } from '../core/dom.js';
import { pct } from '../core/formato.js';
import * as estado from '../core/estado.js';
import { somar } from '../core/calculos.js';
import { quotasAtivasLiga, dadosAtivosLiga } from '../core/ies-ligas.js';
import { criarPainelPressupostos, criarControlosModelo } from '../components/pressupostos.js';

// «Pressupostos do Modelo» de uma liga estrangeira com variáveis de entrada reconciliadas.
// Cada alteração recalcula o IES e volta a desenhar a página da liga (aoAlterar); as receitas TV não mudam.
export function iniciarPressupostosLiga({ id, nome, dados, entrada, meta, aoAlterar }) {
  const clubes = dados.ies.clubes;
  const variaveis = entrada.variaveis;

  const caixa = el('div', 'pr-resumo');
  caixa.append(el('h3', 'pr-sub', 'Quotas normalizadas e IES'));
  caixa.append(el('p', 'muted', 'Quota de cada clube em cada variável (valor ÷ total) e IES recalculado com os valores e as ponderações ativos, comparado com o IES de referência da plataforma.'));
  const scroll = el('div', 'scroll');
  const tabela = el('table');
  const cab = el('tr');
  ['Clube', ...variaveis.map(v => v.designacao), 'IES recalculado', 'IES de referência'].forEach(t => cab.append(el('th', null, t)));
  const corpo = el('tbody');
  tabela.append(el('thead'), corpo);
  tabela.firstChild.append(cab);
  scroll.append(tabela);
  caixa.append(scroll);

  function atualizarResumo() {
    const a = estado.ativo(id);
    const totais = Object.fromEntries(variaveis.map(v => [v.id, somar(clubes, c => a.valores[c][v.id])]));
    const quotas = quotasAtivasLiga(id, dados);
    corpo.replaceChildren();
    clubes.forEach((c, i) => {
      const tr = el('tr');
      tr.append(el('td', 'forte', c));
      variaveis.forEach(v => tr.append(el('td', null, pct(100 * a.valores[c][v.id] / totais[v.id]))));
      tr.append(el('td', null, pct(quotas[i])), el('td', 'ref-pr', pct(dados.ies.quotas[i])));
      corpo.append(tr);
    });
  }

  const painel = criarPainelPressupostos({
    modelo: id,
    titulo: meta.titulo + ': ' + nome,
    explicacao: meta.explicacao,
    variaveis,
    extra: caixa,
    nota: meta.notaFinal,
    semMetadados: true,
    aoAlterar: () => { atualizarResumo(); aoAlterar(dadosAtivosLiga(id, dados)); }
  });
  return criarControlosModelo({ modelo: id, painel, rota: '/analise/' + id });
}
