import { $, el } from '../core/dom.js';
import { euro, pct, sinal } from '../core/formato.js';
import { somar, quotaTVPortugal } from '../core/calculos.js';
import { iesPortugal, MODELO_PORTUGAL } from '../core/ies.js';
import * as estado from '../core/estado.js';
import { linhaBarra, linhaComparacao, rotuloClube } from '../components/graficos.js';
import { linhaTabela, limpar } from '../components/tabelas.js';
import { definirTextos } from '../components/metricas.js';
import { criarPainelPressupostos, criarControlosModelo } from '../components/pressupostos.js';

const GRANDES = ['SL Benfica', 'FC Porto', 'Sporting CP'];

export function iniciarPortugal(dados, meta) {
  const clubes = dados.clubes;
  const clubesPorNome = Object.fromEntries(clubes.map(c => [c.name, c]));
  const totalTV = somar(clubes, c => c.tv);
  const quota = c => quotaTVPortugal(c, totalTV);
  // Valores ativos do IES (referência ou cenário do utilizador); as receitas TV são sempre as de referência.
  const ies = () => iesPortugal(dados);
  const pontuacoes = () => ies().pontuacoes;
  const rotulos = Object.fromEntries(meta.variaveis.map(v => [v.id, v.designacao]));

  function construirTV() {
    const ordem = [...clubes].sort((a, b) => b.tv - a.tv);
    definirTextos({ totalTV: euro(totalTV) + ' M€', topTV: pct(somar(clubes.slice(0, 3), quota)) });
    limpar('tvRows', 'tvDetail');
    const pesquisa = $('tvSearch').value.toLocaleLowerCase('pt-PT').trim();
    ordem.filter(c => c.name.toLocaleLowerCase('pt-PT').includes(pesquisa)).forEach(c => {
      linhaBarra($('tvRows'), c, quota(c), Math.max(...clubes.map(quota)), c.color, pct(quota(c)) + ' · ' + euro(c.tv) + ' M€');
      linhaTabela($('tvDetail'), [c.name, euro(c.tv), c.kind]);
    });
  }

  function construirAdeptos() {
    const { pontuacoes: p, pesos, totais } = ies();
    const ordem = [...p].sort((a, b) => b.fan - a.fan);
    limpar('fanRows', 'fanDetail');
    const max = ordem[0].fan;
    ordem.forEach(c => {
      linhaBarra($('fanRows'), c, c.fan, max, c.color);
      linhaTabela($('fanDetail'), [c.name, ...Object.keys(pesos).map(k => pct(100 * c[k] / totais[k])), pct(c.fan)]);
    });
    definirTextos({ weightStatus: 'Ponderações em vigor: ' + Object.entries(pesos).map(([k, v]) => rotulos[k] + ' ' + euro(v).replace(',00', '') + '%').join(' · ') + '.' });
  }

  function construirComparacao() {
    const ordem = pontuacoes().sort((a, b) => b.fan - a.fan);
    limpar('compareRows', 'iptBody');
    const max = Math.max(...ordem.map(c => Math.max(c.fan, c.tvShare)));
    ordem.forEach(c => {
      const delta = c.tvShare - c.fan;
      linhaComparacao($('compareRows'), { clube: c, ies: c.fan, tv: c.tvShare, delta, max, classe: 'row compare-row' });
      linhaTabela($('iptBody'), [c.name, pct(c.fan), pct(c.tvShare), sinal(delta), euro(c.tvShare / c.fan)]);
    });
    const grandes = ordem.filter(c => GRANDES.includes(c.name));
    const f = somar(grandes, c => c.fan), t = somar(grandes, c => c.tvShare);
    definirTextos({
      topFans: pct(f),
      gapTop: (t - f >= 0 ? '+' : '') + euro(t - f) + ' p.p.',
      headlineInsight: 'Os três grandes representam ' + pct(f) + ' da Expressividade Social estimados, mas ' + pct(t) + ' das receitas televisivas indicativas.'
    });
    const p = $('insights');
    p.replaceChildren();
    [`Os três grandes concentram ${pct(f)} da Expressividade Social estimada e ${pct(t)} das receitas televisivas indicativas. A diferença é de ${euro(t - f)} pontos percentuais.`,
     `Os restantes 15 clubes representam ${pct(100 - f)} da Expressividade Social estimada e ${pct(100 - t)} da receita indicativa.`,
     'Estas diferenças dependem dos pesos do modelo de Expressividade Social e dos valores financeiros assumidos; não demonstram, por si só, se a distribuição é justa ou economicamente eficiente.'
    ].forEach(linha => {
      const el = document.createElement('p');
      el.textContent = linha;
      p.append(el);
    });
  }

  const renderizar = () => { construirAdeptos(); construirComparacao(); };

  // Quotas normalizadas e IES com os valores ativos: distingue valor bruto (painel), quota normalizada e IES final.
  function criarResumo() {
    const caixa = el('div', 'pr-resumo');
    caixa.append(el('h3', 'pr-sub', 'Quotas normalizadas e IES'));
    caixa.append(el('p', 'muted', 'Quota de cada clube em cada variável (valor ÷ total) e IES final, calculados com os valores e as ponderações ativos.'));
    const scroll = el('div', 'scroll');
    const tabela = el('table');
    const tr = el('tr');
    ['Clube', ...meta.variaveis.map(v => v.designacao), 'IES'].forEach(t => tr.append(el('th', null, t)));
    tabela.append(el('thead'), el('tbody', null, null, { id: 'fanDetail' }));
    tabela.firstChild.append(tr);
    scroll.append(tabela);
    caixa.append(scroll);
    return caixa;
  }

  function prepararPressupostos() {
    const painel = criarPainelPressupostos({
      modelo: MODELO_PORTUGAL,
      titulo: meta.titulo,
      explicacao: meta.explicacao,
      variaveis: meta.variaveis,
      rotuloLinha: nome => rotuloClube(clubesPorNome[nome]),
      extra: criarResumo(),
      nota: meta.notaFinal,
      semMetadados: true
    });
    return criarControlosModelo({ modelo: MODELO_PORTUGAL, painel, rota: '/analise/portugal', voltar: { href: '#/simulador', texto: 'Voltar ao simulador' } });
  }

  const controlos = prepararPressupostos();
  estado.assinar(MODELO_PORTUGAL, renderizar);
  $('tvSearch').addEventListener('input', construirTV);
  construirTV();
  renderizar();
  return controlos;
}