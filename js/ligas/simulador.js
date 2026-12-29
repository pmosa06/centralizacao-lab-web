import { $ } from '../core/dom.js';
import { euro, pct, sinal } from '../core/formato.js';
import { somar } from '../core/calculos.js';
import { iesPortugal, MODELO_PORTUGAL } from '../core/ies.js';
import * as modelos from '../core/estado.js';
import { listaTerminologia } from '../components/ajuda.js';
import { componentesFixas, calcular, indicadores, contribuicoesUEFA, pontuacaoHistorica } from '../core/simulador.js';
import { rotuloClube, emblema, linhaComparacao } from '../components/graficos.js';
import { limpar } from '../components/tabelas.js';
import { definirTextos } from '../components/metricas.js';
import { criarPainelPressupostos, criarControlosModelo } from '../components/pressupostos.js';
import { alinhamentoPortugal } from '../core/alinhamento.js';
import { criarSecaoAlinhamento, metodologiaAlinhamento } from '../components/alinhamento.js';
import { ativarSeparadores } from '../components/separadores.js';

const GRANDES = ['SL Benfica', 'FC Porto', 'Sporting CP'];
const eur = v => euro(v) + ' M€';
const pp = v => sinal(v) + ' p.p.';

const COLUNAS = [
  { id: 'nome', rotulo: 'Clube' },
  { id: 'receita', rotulo: 'Receita simulada (M€)', fmt: euro, forte: true },
  { id: 'referencia', rotulo: 'Receita referência 2025/26 (M€)', fmt: euro },
  { id: 'variacao', rotulo: 'Variação (M€)', fmt: sinal, sinal: true },
  { id: 'variacaoPct', rotulo: 'Variação (%)', fmt: v => sinal(v) + '%', sinal: true },
  { id: 'quotaTV', rotulo: 'Quota TV (%)', fmt: pct },
  { id: 'ies', rotulo: 'IES (%)', fmt: pct },
  { id: 'difIES', rotulo: 'Diferença TV–IES (p.p.)', fmt: sinal, sinal: true },
  { id: 'ipt', rotulo: 'IPT', fmt: euro }
];

function el(tag, classe, texto) {
  const e = document.createElement(tag);
  if (classe) e.className = classe;
  if (texto !== undefined) e.textContent = texto;
  return e;
}

function tabela(cabecalho, linhas) {
  const wrap = el('div', 'scroll');
  const t = el('table');
  const th = el('thead');
  const tr = el('tr');
  cabecalho.forEach(c => tr.append(el('th', '', c)));
  th.append(tr);
  const tb = el('tbody');
  linhas.forEach(l => {
    const r = el('tr');
    l.forEach(c => r.append(el('td', '', c)));
    tb.append(r);
  });
  t.append(th, tb);
  wrap.append(t);
  return wrap;
}

function detalhe(titulo, aberto, ...filhos) {
  const d = el('details');
  d.open = aberto;
  const s = el('summary', '', titulo);
  const corpo = el('div', 'details-body');
  corpo.append(...filhos);
  d.append(s, corpo);
  return d;
}

const paragrafo = t => el('p', '', t);
const lista = itens => {
  const ul = el('ul', 'source-list');
  itens.forEach(i => ul.append(el('li', '', i)));
  return ul;
};

const MODELO_SIMULADOR = 'simulador';

export function iniciarSimulador(portugal, dados, meta, contexto) {
  const clubes = portugal.clubes;
  const nomes = clubes.map(c => c.name);
  const porNome = Object.fromEntries(clubes.map(c => [c.name, c]));
  const chaves = Object.keys(dados.pontuacoesFixas);
  if (nomes.length !== 18 || nomes.some(n => !chaves.includes(n)) || dados.classificacaoInicial.ordem.some(n => !porNome[n])) {
    throw new Error('simulador: clubes inconsistentes com data/ligas/portugal.json');
  }

  modelos.registar({
    id: MODELO_SIMULADOR,
    linhas: nomes,
    colunas: [{ id: 'audiovisual', tipo: 'pontuacao' }, { id: 'infraestruturas', tipo: 'pontuacao' }],
    ref: Object.fromEntries(nomes.map(n => [n, { audiovisual: dados.pontuacoesFixas[n][0], infraestruturas: dados.pontuacoesFixas[n][1] }]))
  });

  // O IES vem sempre da fonte única da Liga Portugal (valores ativos) e as pontuações AV/infraestruturas do estado do simulador.
  let ies;
  let fixas;
  function recalcularBase() {
    ies = Object.fromEntries(iesPortugal(portugal).pontuacoes.map(c => [c.name, c.fan]));
    const ativas = modelos.ativo(MODELO_SIMULADOR).valores;
    const pontuacoesFixas = Object.fromEntries(nomes.map(n => [n, [ativas[n].audiovisual, ativas[n].infraestruturas]]));
    fixas = componentesFixas(nomes, { ...dados, pontuacoesFixas }, ies);
  }
  recalcularBase();
  const referencia = Object.fromEntries(clubes.map(c => [c.name, c.tv]));
  const totalReferencia = somar(Object.values(referencia));

  const estado = { ordem: [...dados.classificacaoInicial.ordem], pontos: [...dados.pontosReferencia], bolo: dados.boloInicial, simulado: false, sort: { col: 'receita', dir: -1 } };
  let arrasto = null;
  let barra;

  const resultados = (ordem = estado.ordem, pontos = estado.pontos) => indicadores(calcular({ ordem, dados, fixas, bolo: estado.bolo, pontos }), referencia, ies);

  // Qualquer alteração aos dados de entrada esconde os resultados até nova simulação.
  function invalidar() {
    barra?.atualizar();
    estado.simulado = false;
    $('simResultados').hidden = true;
    $('simMetricas').hidden = true;
    $('simRunMsg').textContent = '';
  }

  function mover(de, para) {
    if (para < 0 || para >= estado.ordem.length || de === para) return;
    const [nome] = estado.ordem.splice(de, 1);
    estado.ordem.splice(para, 0, nome);
    renderizarClassificacao();
    invalidar();
    return nome;
  }

  function renderizarClassificacao(focar) {
    const ol = $('simClass');
    ol.replaceChildren();
    estado.ordem.forEach((nome, i) => {
      const li = el('li', 'sim-class-row');
      li.draggable = true;
      li.dataset.nome = nome;
      li.append(el('span', 'sim-pos', String(i + 1)), rotuloClube(porNome[nome]), pontosEditaveis(i, nome));
      const botoes = el('span', 'sim-move');
      [['▲', -1, 'Subir '], ['▼', 1, 'Descer ']].forEach(([simbolo, d, texto]) => {
        const b = el('button', 'reset', simbolo);
        b.type = 'button';
        b.dataset.dir = d;
        b.setAttribute('aria-label', texto + nome);
        b.disabled = i + d < 0 || i + d >= estado.ordem.length;
        b.addEventListener('click', () => { mover(i, i + d); focarBotao(nome, d); });
        botoes.append(b);
      });
      li.append(botoes);
      li.addEventListener('dragstart', e => {
        arrasto = i;
        if (e.dataTransfer) { e.dataTransfer.setData('text/plain', String(i)); e.dataTransfer.effectAllowed = 'move'; }
        li.classList.add('dragging');
      });
      li.addEventListener('dragend', () => { li.classList.remove('dragging'); ol.querySelectorAll('.over').forEach(x => x.classList.remove('over')); });
      li.addEventListener('dragover', e => { e.preventDefault(); li.classList.add('over'); });
      li.addEventListener('dragleave', () => li.classList.remove('over'));
      li.addEventListener('drop', e => {
        e.preventDefault();
        const de = arrasto;
        arrasto = null;
        if (de !== null) mover(de, i);
      });
      ol.append(li);
    });
    if (focar) focarBotao(...focar);
  }

  function pontosEditaveis(i, nome) {
    const campo = el('input', 'sim-pts');
    campo.type = 'number';
    campo.min = '0';
    campo.step = 'any';
    campo.value = estado.pontos[i];
    campo.title = 'Pontos da posição ' + (i + 1) + ' (sugestão: ' + dados.pontosReferencia[i] + ')';
    campo.setAttribute('aria-label', 'Pontos da posição ' + (i + 1) + ' (' + nome + ')');
    campo.draggable = false;
    campo.addEventListener('input', () => {
      const v = Number(campo.value);
      const valido = campo.value.trim() !== '' && Number.isFinite(v) && v >= 0;
      campo.classList.toggle('invalido', !valido);
      if (!valido) return;
      estado.pontos[i] = v;
      invalidar();
    });
    campo.addEventListener('change', () => { campo.value = estado.pontos[i]; campo.classList.remove('invalido'); });
    return campo;
  }

  function focarBotao(nome, d) {
    const li = [...$('simClass').children].find(x => x.dataset.nome === nome);
    const b = li && (li.querySelector('button[data-dir="' + d + '"]:not(:disabled)') || li.querySelector('button:not(:disabled)'));
    if (b) b.focus();
  }

  function renderizarMetricas(res) {
    const grandes = res.filter(r => GRANDES.includes(r.nome));
    const receita = somar(grandes, r => r.receita);
    const quota = somar(grandes, r => r.quotaTV);
    const ref = somar(grandes, r => r.ies);
    definirTextos({
      simM1: eur(estado.bolo),
      simM2: eur(receita),
      simM3: pct(quota),
      simM4: String(res.filter(r => r.variacao > 0).length),
      simM5: String(res.filter(r => r.variacao < 0).length),
      simM6: pp(quota - ref)
    });
  }

  function linhaCartao(pai, rotulo, valor, classe) {
    const l = el('div', 'big3-line');
    const v = el('b', classe || '', valor);
    l.append(el('span', '', rotulo), v);
    pai.append(l);
  }

  function renderizarGrandes(res) {
    const caixa = $('simBig3');
    caixa.replaceChildren();
    GRANDES.map(n => res.find(r => r.nome === n)).forEach(r => {
      const c = porNome[r.nome];
      const cartao = el('article', 'big3-card');
      cartao.style.borderTopColor = c.color;
      cartao.dataset.clube = r.nome;
      const topo = el('div', 'big3-head');
      const e = emblema(c);
      e.classList.add('big3-crest');
      const t = el('div');
      t.append(el('strong', '', r.nome), el('small', '', 'Posição simulada: ' + r.posicao + '.º'));
      topo.append(e, t);
      const subiu = r.variacao >= 0;
      const destaque = el('div', 'big3-value', euro(r.receita) + ' M€');
      const classe = subiu ? 'positive' : 'negative';
      const seta = subiu ? '▲ ' : '▼ ';
      const corpo = el('div', 'big3-lines');
      linhaCartao(corpo, 'Receita de referência', eur(r.referencia));
      linhaCartao(corpo, 'Variação absoluta', seta + sinal(r.variacao) + ' M€', classe);
      linhaCartao(corpo, 'Variação percentual', seta + sinal(r.variacaoPct) + '%', classe);
      linhaCartao(corpo, 'Quota TV (%)', pct(r.quotaTV));
      linhaCartao(corpo, 'Índice de Expressividade Social (IES)', pct(r.ies));
      linhaCartao(corpo, 'Diferença TV–IES', (r.difIES >= 0 ? '▲ ' : '▼ ') + pp(r.difIES), r.difIES >= 0 ? 'positive' : 'negative');
      cartao.append(topo, destaque, corpo);
      caixa.append(cartao);
    });
  }

  function renderizarTabela(res) {
    const cabeca = $('simHead');
    cabeca.replaceChildren();
    const tr = el('tr');
    COLUNAS.forEach(col => {
      const th = el('th');
      const b = el('button', 'sort-btn', col.rotulo + (estado.sort.col === col.id ? (estado.sort.dir > 0 ? ' ▲' : ' ▼') : ''));
      b.type = 'button';
      b.addEventListener('click', () => {
        estado.sort = estado.sort.col === col.id ? { col: col.id, dir: -estado.sort.dir } : { col: col.id, dir: col.id === 'nome' ? 1 : -1 };
        atualizar();
      });
      th.setAttribute('aria-sort', estado.sort.col === col.id ? (estado.sort.dir > 0 ? 'ascending' : 'descending') : 'none');
      th.append(b);
      tr.append(th);
    });
    cabeca.append(tr);
    limpar('simBody');
    const ordenado = [...res].sort((a, b) => {
      const x = a[estado.sort.col], y = b[estado.sort.col];
      return (typeof x === 'string' ? x.localeCompare(y, 'pt-PT') : x - y) * estado.sort.dir;
    });
    ordenado.forEach(r => {
      const linha = el('tr');
      COLUNAS.forEach(col => {
        const td = el('td');
        if (col.id === 'nome') td.append(rotuloClube(porNome[r.nome]));
        else {
          td.textContent = col.fmt(r[col.id]);
          if (col.sinal) td.className = r[col.id] >= 0 ? 'positive' : 'negative';
          if (col.forte) td.classList.add('forte');
        }
        linha.append(td);
      });
      $('simBody').append(linha);
    });
  }

  function renderizarGraficos(res) {
    limpar('simCompare');
    const max = Math.max(...res.map(r => Math.max(r.ies, r.quotaTV)));
    [...res].sort((a, b) => b.ies - a.ies).forEach(r => {
      linhaComparacao($('simCompare'), { clube: porNome[r.nome], ies: r.ies, tv: r.quotaTV, delta: r.difIES, max, classe: 'row compare-row' });
    });
  }

  function renderizarInterpretacao(res) {
    const grandes = GRANDES.map(n => res.find(r => r.nome === n));
    const restantes = res.filter(r => !GRANDES.includes(r.nome));
    const receita = somar(grandes, r => r.receita);
    const quota = somar(grandes, r => r.quotaTV);
    const quotaIES = somar(grandes, r => r.ies);
    const refGrandes = somar(grandes, r => r.referencia);
    const quotaRefGrandes = 100 * refGrandes / totalReferencia;
    const porVariacao = (a, b) => b.variacao - a.variacao;
    const todosBeneficiados = res.filter(r => r.variacao > 0).sort(porVariacao);
    const todosPrejudicados = res.filter(r => r.variacao < 0).sort((a, b) => -porVariacao(a, b));
    const ganho = somar(todosBeneficiados, r => r.variacao);
    const perda = Math.abs(somar(todosPrejudicados, r => r.variacao));
    const lista3 = lista => lista.slice(0, 3).map(r => `${r.nome} (${sinal(r.variacao)} M€; ${sinal(r.variacaoPct)}%)`).join('; ');
    const clubes = n => `${n} ${n === 1 ? 'clube' : 'clubes'}`;

    $('simHeadline').textContent = `Com um total de receitas televisivas de ${eur(estado.bolo)}, os três grandes recebem ${eur(receita)} (Quota TV: ${pct(quota)}), contra ${pct(quotaIES)} de IES: diferença de ${pp(quota - quotaIES)}`;

    // Separa o efeito do total de receitas (todos os clubes à quota de referência) do efeito da chave (o restante).
    const fator = estado.bolo / totalReferencia;
    const variacaoBolo = 100 * (fator - 1);
    const mantendoQuotas = refGrandes * fator;
    const transferencia = somar(res.map(r => r.receita - r.referencia * fator).filter(d => d > 0));
    const base = resultados(dados.classificacaoInicial.ordem, dados.pontosReferencia);
    const baseGrandes = somar(base.filter(r => GRANDES.includes(r.nome)), r => r.receita);
    const iguais = estado.ordem.every((n, i) => n === dados.classificacaoInicial.ordem[i]) && estado.pontos.every((p, i) => p === dados.pontosReferencia[i]);
    const maisAfetado = [...res].map(r => ({ nome: r.nome, d: r.receita - base.find(b => b.nome === r.nome).receita })).sort((a, b) => Math.abs(b.d) - Math.abs(a.d))[0];

    const mediaGrandes = receita / grandes.length;
    const mediaRestantes = somar(restantes, r => r.receita) / restantes.length;
    const quotaRestantes = somar(restantes, r => r.quotaTV);
    const iesRestantes = somar(restantes, r => r.ies);
    const acima = res.filter(r => r.difIES > 0);
    const abaixo = res.filter(r => r.difIES < 0);
    const porDif = [...res].sort((a, b) => b.difIES - a.difIES);
    const maiorGrande = [...grandes].sort((a, b) => b.difIES - a.difIES)[0];
    const por = campo => Object.fromEntries(res.map(r => [r.nome, r[campo]]));
    const al = alinhamentoPortugal(por('referencia'), por('quotaTV'), por('ies'));
    const indInd = al.individual.indice;
    const indCen = al.centralizado.indice;

    const blocos = {
      benef: {
        tipo: 'positivo', titulo: 'Maiores beneficiários', numero: String(todosBeneficiados.length), legenda: todosBeneficiados.length === 1 ? 'clube acima da referência' : 'clubes acima da referência',
        texto: todosBeneficiados.length ? lista3(todosBeneficiados) + '.' : 'Nenhum clube recebe mais do que a receita de referência.',
        detalhe: todosBeneficiados.length > 3 ? `Ganho agregado de ${eur(ganho)}; os três maiores ganhos correspondem a ${pct(100 * somar(todosBeneficiados.slice(0, 3), r => r.variacao) / ganho)} desse total.` : (todosBeneficiados.length ? `Ganho agregado de ${eur(ganho)}.` : '')
      },
      prej: {
        tipo: 'negativo', titulo: 'Maiores prejudicados', numero: String(todosPrejudicados.length), legenda: todosPrejudicados.length === 1 ? 'clube abaixo da referência' : 'clubes abaixo da referência',
        texto: todosPrejudicados.length ? lista3(todosPrejudicados) + '.' : 'Nenhum clube recebe menos do que a receita de referência.',
        detalhe: todosPrejudicados.length > 3 ? `Perda agregada de ${eur(perda)}; as três maiores perdas correspondem a ${pct(100 * Math.abs(somar(todosPrejudicados.slice(0, 3), r => r.variacao)) / perda)} desse total.` : (todosPrejudicados.length ? `Perda agregada de ${eur(perda)}.` : '')
      },
      quotaGrandes: {
        tipo: 'neutro', titulo: 'Quota TV dos três grandes', numero: pct(quota), legenda: 'da receita simulada',
        texto: `${eur(receita)} da receita simulada; na referência, ${pct(quotaRefGrandes)} (${eur(refGrandes)}): ${pp(quota - quotaRefGrandes)} face à referência.`,
        detalhe: grandes.map(r => `${r.nome}: ${pct(r.quotaTV)} (${sinal(r.variacao)} M€)`).join(' · ')
      },
      difGrandes: {
        tipo: 'neutro', titulo: 'Diferença TV–IES dos três grandes', numero: pp(quota - quotaIES), legenda: `IPT agregado: ${euro(quota / quotaIES)}`,
        texto: `O IES dos três grandes é ${pct(quotaIES)} e a Quota TV simulada, ${pct(quota)}: ${quota >= quotaIES ? 'a chave atribui-lhes mais receita televisiva do que o seu peso relativo junto dos adeptos' : 'a chave atribui-lhes menos receita televisiva do que o seu peso relativo junto dos adeptos'} (IPT acima de 1 = Quota TV superior ao IES).`,
        detalhe: `Maior diferença entre os três: ${maiorGrande.nome} (${pp(maiorGrande.difIES)}).`
      },
      concentracao: {
        tipo: 'neutro', titulo: 'Concentração face aos restantes clubes', numero: euro(mediaGrandes / mediaRestantes) + '×', legenda: 'receita média de um grande face à de um dos restantes',
        texto: `Cada um dos três grandes recebe em média ${eur(mediaGrandes)}; cada um dos outros ${restantes.length} clubes, ${eur(mediaRestantes)}. Os restantes ficam com ${pct(quotaRestantes)} da receita, contra ${pct(iesRestantes)} de IES.`,
        detalhe: ''
      },
      acimaAbaixo: {
        tipo: 'neutro', titulo: 'Clubes acima e abaixo do IES', numero: `${acima.length} / ${abaixo.length}`, legenda: 'com Quota TV acima / abaixo do IES',
        texto: `Maior diferença positiva: ${porDif[0].nome} (${pp(porDif[0].difIES)}); maior diferença negativa: ${porDif[porDif.length - 1].nome} (${pp(porDif[porDif.length - 1].difIES)}).`,
        detalhe: 'Diferença TV–IES = Quota TV simulada − IES, em pontos percentuais.'
      },
      alinhamento: {
        tipo: 'destaque', titulo: 'Alinhamento TV–IES', numero: indInd === null || indCen === null ? 'N/D' : `${euro(indInd)} → ${euro(indCen)}`, legenda: 'Índice de Alinhamento (0–100)',
        texto: indInd === null || indCen === null ? 'O Índice de Alinhamento não é calculável neste cenário.'
          : `Com a receita de referência o índice é ${euro(indInd)} (modelo individual); com a Quota TV simulada é ${euro(indCen)} (${sinal(indCen - indInd)} pontos). Mede a proximidade entre as duas distribuições e o IES (100 = coincidentes).`,
        detalhe: 'Detalhe e comparação europeia no passo 2 · Comparação Europeia TV–IES.'
      },
      total: {
        tipo: 'destaque', titulo: 'Efeito do total de receitas', numero: sinal(variacaoBolo) + '%', legenda: 'total simulado face ao de referência',
        texto: `O total de receitas televisivas introduzido é ${sinal(variacaoBolo)}% face ao total de referência (${eur(totalReferencia)}). Com as quotas de referência, os três grandes receberiam ${eur(mantendoQuotas)}; com a chave simulada recebem ${eur(receita)} (${sinal(receita - mantendoQuotas)} M€).`,
        detalhe: `Saldo agregado das variações: ${sinal(estado.bolo - totalReferencia)} M€ (ganhos de ${eur(ganho)} e perdas de ${eur(perda)}).`
      },
      chave: {
        tipo: 'destaque', titulo: 'Efeito da chave de distribuição', numero: eur(transferencia), legenda: `redistribuídos (${pct(100 * transferencia / estado.bolo)} do total)`,
        texto: `Se cada clube mantivesse a sua quota de referência, a distribuição só acompanharia o total. A chave simulada desloca ${eur(transferencia)} entre clubes face a essas quotas; para os três grandes, ${sinal(receita - mantendoQuotas)} M€.`,
        detalhe: ''
      },
      classificacao: {
        tipo: 'destaque', titulo: 'Efeito da classificação e dos pontos simulados', numero: iguais ? '0,00 M€' : sinal(receita - baseGrandes) + ' M€', legenda: 'três grandes face à classificação inicial',
        texto: iguais
          ? 'A classificação e os pontos simulados coincidem com os iniciais: não há efeito sobre as receitas.'
          : `Com a classificação e os pontos iniciais, os três grandes receberiam ${eur(baseGrandes)}; com a simulada recebem ${eur(receita)} (${sinal(receita - baseGrandes)} M€).`,
        detalhe: iguais ? '' : `Clube mais afetado: ${maisAfetado.nome} (${sinal(maisAfetado.d)} M€).`
      },
      leitura: {
        tipo: 'nota', titulo: 'Como ler estes resultados', largo: true,
        itens: [
          'Cenário ilustrativo: o total de receitas e a classificação são definidos pelo utilizador; o resultado não é uma previsão nem a distribuição oficial.',
          'O IES mede o peso relativo de cada clube junto dos adeptos (operacionalização própria deste projeto); não é uma percentagem de adeptos. Diferenças em pontos percentuais não são diferenças percentuais.',
          'A receita de referência dos três grandes é a reportada nos Relatórios e Contas das SAD (Benfica ajustado à publicidade estática); a dos restantes clubes mistura valores publicados e estimativas, incluindo valores hipotéticos para os dois promovidos, pelo que as suas variações devem ser lidas com essa cautela.',
          'Maior alinhamento entre Quota TV e IES não significa maior justiça: o indicador serve para explorar o efeito da chave.'
        ]
      }
    };
    const grupos = [
      ['Quem ganha e quem perde', ['benef', 'prej']],
      ['Os três grandes', ['quotaGrandes', 'difGrandes', 'concentracao']],
      ['Os clubes face ao IES', ['acimaAbaixo', 'alinhamento']],
      ['O que explica a variação', ['total', 'chave', 'classificacao']],
      ['Cautelas de leitura', ['leitura']]
    ];

    const caixa = $('simInterp');
    caixa.replaceChildren();
    const sentido = receita >= mantendoQuotas ? 'ganham' : 'perdem';
    caixa.append(el('p', 'interp-sintese', `Neste cenário, ${clubes(todosBeneficiados.length)} ${todosBeneficiados.length === 1 ? 'recebe' : 'recebem'} mais do que a receita de referência e ${clubes(todosPrejudicados.length)} ${todosPrejudicados.length === 1 ? 'recebe' : 'recebem'} menos. A chave desloca ${eur(transferencia)} (${pct(100 * transferencia / estado.bolo)} do total) entre clubes e os três grandes ${sentido} ${eur(Math.abs(receita - mantendoQuotas))} face às quotas de referência.`));
    grupos.forEach(([titulo, ids]) => {
      const g = el('section', 'interp-grupo');
      g.append(el('h3', 'interp-grupo-titulo', titulo));
      const grelha = el('div', 'interp-grelha');
      ids.forEach(id => {
        const d = blocos[id];
        const b = el('article', 'interp-bloco interp-' + d.tipo + (d.largo ? ' interp-largo' : ''));
        if (d.numero) b.append(el('b', 'interp-num', d.numero), el('small', 'interp-leg', d.legenda));
        b.append(el('strong', '', d.titulo));
        if (d.texto) b.append(el('p', '', d.texto));
        if (d.itens) b.append(lista(d.itens));
        if (d.detalhe) b.append(el('p', 'interp-detalhe', d.detalhe));
        grelha.append(b);
      });
      g.append(grelha);
      caixa.append(g);
    });
  }

  const secaoAlinhamento = criarSecaoAlinhamento($('simAlinhamento'), contexto);
  const metodologiaAl = metodologiaAlinhamento(contexto);

  // Mesmos 18 clubes e mesmo IES nos dois modelos; as quotas são relativas, pelo que o total de receitas não altera o índice.
  function renderizarAlinhamento(res) {
    const por = campo => Object.fromEntries(res.map(r => [r.nome, r[campo]]));
    const pt = alinhamentoPortugal(por('referencia'), por('quotaTV'), por('ies'));
    secaoAlinhamento.atualizar(pt);
    metodologiaAl.atualizar(pt);
  }

  function atualizar() {
    const res = resultados();
    renderizarMetricas(res);
    renderizarGrandes(res);
    renderizarTabela(res);
    renderizarGraficos(res);
    renderizarAlinhamento(res);
    renderizarInterpretacao(res);
  }

  // Tabelas de referência (classificações históricas e UEFA): usadas na janela de pressupostos e na metodologia.
  const tabelaHistorico = () => tabela(['Clube', ...dados.historico.epocas.map(e => e.epoca + ' (' + pct(100 * e.peso) + ')'), 'Quota'],
    (() => { const h = pontuacaoHistorica(nomes, dados.historico, 18); return nomes.map((n, i) => [n, ...dados.historico.epocas.map(e => e.posicoes[n] ? e.posicoes[n] + '.º' : '—'), pct(100 * h.quotas[i])]); })());
  const tabelaUEFA = () => tabela(['Clube', ...dados.uefa.epocas.map(e => e.epoca), 'Quota'],
    (() => { const u = contribuicoesUEFA(nomes, dados.uefa); return nomes.map((n, i) => [n, ...dados.uefa.epocas.map(e => e.pontos[n] === undefined ? '0' : euro(e.pontos[n])), pct(100 * u.quotas[i])]); })());
  const tabelaReconciliacao = () => tabela(['Época', 'Clubes PT', 'Soma dos clubes', 'Total da federação', 'Diferença'],
    dados.uefa.epocas.map(e => { const s = somar(Object.values(e.pontos)) + somar(Object.values(e.foraDoUniverso)); return [e.epoca, String(e.clubesFederacao), euro(s), euro(e.pontosFederacao), euro(e.pontosFederacao - s)]; }));
  const TITULO_HISTORICO = 'Dados históricos: classificações 2021/22 a 2025/26';
  const TITULO_UEFA = 'Dados UEFA: contribuição de cada clube para o coeficiente da federação (2021/22 a 2025/26)';
  const detalheHistorico = () => detalhe(TITULO_HISTORICO, false, tabelaHistorico(), paragrafo(dados.historico.fonte));
  const detalheUEFA = () => detalhe(TITULO_UEFA, false, tabelaUEFA(), paragrafo(dados.uefa.nota), tabelaReconciliacao(), paragrafo(dados.uefa.fonte));

  function construirMetodologia() {
    const pesosTab = tabela(['Critério', 'Peso', 'Componente', 'Natureza'], dados.pesos.map(p => [
      p.rotulo, pct(100 * p.peso), p.dinamica ? 'Dinâmica' : 'Fixa',
      { posicao: '🔵 Calculado', pontos: '🔵 Calculado', uefa: '🟢 Dados públicos · 🔵 Calculado', historica: '🟢 Dados públicos · 🔵 Calculado', igualitaria: '🔵 Calculado', social: '🔵 Calculado (IES do dashboard)', audiovisual: '🟠 Pressuposto', infraestruturas: '🟠 Pressuposto' }[p.id]
    ]));
    const pts = tabela(['Posição', 'Pontos de referência'], dados.pontosReferencia.map((p, i) => [String(i + 1), String(p)]));

    const guia = lista([
      'Definição do universo: 18 clubes da Primeira Liga 2026/27 (16 que se mantêm e 2 promovidos, por pressuposto).',
      'Configuração do cenário: total de receitas televisivas a distribuir, classificação simulada e pontos por posição.',
      'Índice de Expressividade Social (IES) de cada clube, obtido na análise da Liga Portugal com os Pressupostos do Modelo ativos.',
      'Aplicação da chave: quota final = Σ (peso × componente); componentes fixas (UEFA, histórica, igualitária) e dinâmicas (posição, pontos, Expressividade Social, produto audiovisual e infraestruturas), alteráveis pelo utilizador.',
      'Comparação dos indicadores: variação face à receita de referência, diferença em pontos percentuais entre a Quota TV e o IES, e IPT.',
      'Interpretação: leitura dos beneficiados, prejudicados e da concentração nos três grandes, sempre indicando o cenário ativo.'
    ]);
    const alvo = $('simMetodologia');
    alvo.replaceChildren(
      detalhe('Como foi construída esta simulação?', false, guia, paragrafo('Todos os cálculos são executados no navegador, com os valores ativos no momento da simulação.')),
      detalhe('Terminologia dos indicadores', false, listaTerminologia(), paragrafo('A Expressividade Económica de um clube é medida pela sua Quota TV; a Expressividade Social, pelo IES.')),
      detalhe('Chave de distribuição aprovada e natureza dos dados', false, pesosTab, paragrafo('Os pesos são fixos e não editáveis. 🟢 Dados públicos · 🔵 Valores calculados · 🟠 Pressupostos.')),
      detalheHistorico(),
      detalheUEFA(),
      detalhe('Pontuações de produto audiovisual e infraestruturas (pressupostos)', false, paragrafo('Pressupostos metodológicos do exercício, não avaliações oficiais. Cada componente é normalizada separadamente entre os 18 clubes. As pontuações de referência por clube e os valores utilizados constam de «Pressupostos do Simulador», onde podem ser alteradas.')),
      detalhe('Pontos de referência por posição', false, pts, paragrafo('Pontos de 2025/26 associados à posição; ao mover um clube, os pontos passam a corresponder à nova posição. Os pontos podem ser editados no simulador; a sugestão é a aqui indicada.')),
      detalhe('Classificação inicial e receita de referência', false, paragrafo(dados.classificacaoInicial.criterio), paragrafo('A receita de referência é a do separador Liga Portugal (total indicativo, não oficial; os dois promovidos têm valores hipotéticos). Para o Benfica, o FC Porto e o Sporting usam-se os dados reportados nos Relatórios e Contas 2025/26 das SAD (no Benfica, 52,45 M€, após deduzir publicidade estática aos 55,7 M€ reportados); os três não são integralmente homogéneos. O IES provém da análise da Liga Portugal (fonte única) e reflete os Pressupostos do Modelo ativos nessa página; no modelo de referência, as ponderações são 40/30/15/15.')),
      ...metodologiaAl.nos,
      detalhe('Fontes', false, lista([
        'Wikipédia (en): Primeira Liga 2021/22, 2022/23, 2023/24, 2024/25 e 2025/26 — classificações finais.',
        'Kassiesa.net (método 5): pontos de coeficiente por clube e coeficiente das federações (UEFA), épocas 2021/22 a 2025/26.',
        'Chave de pesos aprovada e matriz de pontuações fixas: definidas pelo utilizador para este exercício.',
        'IES e receitas de referência: separador Liga Portugal (ver «Metodologia e Fontes» desse separador).'
      ]))
    );
  }

  // «Como funciona o simulador»: integrado na janela «Pressupostos do Simulador» (a chave e a editabilidade constam da tabela das variáveis).
  function construirComoFunciona() {
    const caixa = el('div', 'pr-como');
    const sec = (t, ...filhos) => { const d = el('div'); d.append(el('strong', '', t), ...filhos); return d; };
    caixa.append(
      el('h3', 'pr-sub', 'Como funciona o simulador'),
      sec('🟢 Dados públicos utilizados', paragrafo('Classificações finais da Primeira Liga de 2021/22 a 2025/26 e contribuição de cada clube português para o coeficiente UEFA da federação nas mesmas épocas (a soma reconcilia com o total da federação).')),
      sec('🔵 Fórmulas de cálculo', lista([
        'Posição: Q = (19 − P) / 171. Pontos: Q = pontos da posição / soma dos pontos.',
        'UEFA: pontos do clube em cada época ÷ clubes portugueses, somados nas cinco épocas e normalizados. Histórica: 18 pontos ao 1.º … 1 ao último, ponderados por 30/25/20/15/10 %, normalizados.',
        'Igualitária: Q = 1/18. Social: Q = IES / 100 (IES da análise da Liga Portugal, com os Pressupostos do Modelo ativos). Audiovisual e Infraestruturas: pontuação normalizada (pontuações por clube editáveis nesta janela).',
        'Quota final: Q = Σ (peso × componente). Receita: R = total de receitas × Q; a soma das receitas é igual ao total de receitas introduzido.'
      ])),
      sec('🟠 Pressupostos metodológicos', lista([
        'Total inicial de receitas televisivas de 225 M€ (ilustrativo); pontuações de produto audiovisual e infraestruturas; classificação inicial dos promovidos.',
        'As quotas de cada componente são normalizadas entre os 18 clubes do universo 2026/27.'
      ])),
      sec('Interpretação dos resultados', paragrafo('A variação compara a receita simulada com a receita de referência do separador Liga Portugal. A Diferença TV–IES é a Quota TV simulada menos o IES, em pontos percentuais. O Índice de Proporcionalidade Televisiva (IPT) é a razão entre as duas quotas (1 = proporcional).')),
      el('div', 'note', 'Este simulador utiliza os pesos da chave aprovada para a centralização dos direitos televisivos da Liga Portugal. As fórmulas operacionais e determinadas pontuações constituem opções metodológicas do exercício, não correspondendo necessariamente à metodologia oficial de cálculo.')
    );
    return caixa;
  }

  function reporCenario() {
    estado.ordem = [...dados.classificacaoInicial.ordem];
    estado.pontos = [...dados.pontosReferencia];
    estado.bolo = dados.boloInicial;
    $('simBolo').value = estado.bolo;
    $('simBoloMsg').textContent = '';
    renderizarClassificacao();
    invalidar();
  }

  $('simBolo').value = estado.bolo;
  $('simBolo').addEventListener('input', () => {
    const v = Number($('simBolo').value);
    if ($('simBolo').value.trim() === '' || !Number.isFinite(v) || v <= 0) {
      $('simBoloMsg').textContent = 'Introduza um valor positivo. Mantém-se o último valor válido (' + eur(estado.bolo) + ').';
      return;
    }
    $('simBoloMsg').textContent = '';
    estado.bolo = v;
    invalidar();
  });
  $('simBolo').addEventListener('change', () => { $('simBolo').value = estado.bolo; $('simBoloMsg').textContent = ''; });
  $('simReset').addEventListener('click', reporCenario);
  $('simResetClass').addEventListener('click', () => { estado.ordem = [...dados.classificacaoInicial.ordem]; estado.pontos = [...dados.pontosReferencia]; renderizarClassificacao(); invalidar(); });
  $('simRun').addEventListener('click', () => {
    if (!(estado.bolo > 0) || !(somar(estado.pontos) > 0) || document.querySelector('#simClass .sim-pts.invalido, #simBolo:invalid')) {
      $('simRunMsg').textContent = 'Corrija os dados de entrada: o total de receitas deve ser positivo e os pontos números não negativos com soma superior a zero.';
      return;
    }
    $('simRunMsg').textContent = '';
    estado.simulado = true;
    atualizar();
    $('simResultados').hidden = false;
    $('simMetricas').hidden = false;
    // Cada simulação reinicia o percurso no passo 1 (Resumo); o ecrã desloca-se para os resultados.
    vistos.clear();
    passos.mostrar('simPainelResumo');
    irParaResultados();
  });
  const vistos = new Set();
  const botoesPasso = [...$('simTabs').querySelectorAll('[data-painel]')];
  function marcarVisto(id) {
    vistos.add(id);
    botoesPasso.forEach(b => b.classList.toggle('visto', vistos.has(b.dataset.painel)));
  }
  function irParaResultados() {
    const reduzir = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    $('simResultados').scrollIntoView({ behavior: reduzir ? 'auto' : 'smooth', block: 'start' });
  }
  // Posiciona a barra das 3 etapas no seu lugar natural (logo abaixo do menu fixo do site), com o início do passo imediatamente a seguir.
  function irParaPasso(idPainel) {
    const reduzir = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const nav = document.querySelector('#simResultados .sim-nav');
    const cs = getComputedStyle(nav);
    const menu = document.querySelector('.site-nav');
    const alturaMenu = menu ? menu.getBoundingClientRect().height : 0;
    // A barra pode estar fixa (sticky): calcula-se a sua posição natural a partir do painel, que está no fluxo normal.
    const topoPainel = $(idPainel).getBoundingClientRect().top + window.scrollY;
    const topoBarra = topoPainel - parseFloat(cs.marginBottom) - nav.offsetHeight;
    window.scrollTo({ top: Math.max(0, topoBarra - alturaMenu - parseFloat(cs.marginTop)), behavior: reduzir ? 'auto' : 'smooth' });
  }
  const passos = ativarSeparadores($('simTabs'), { aoMudar: marcarVisto });
  ativarSeparadores($('simSubTabs'));
  // Botões «Anterior»/«Seguinte» no fim de cada passo: conduzem o utilizador pela sequência 1 → 2 → 3.
  $('simResultados').querySelectorAll('[data-ir]').forEach(b => b.addEventListener('click', () => { passos.mostrar(b.dataset.ir); irParaPasso(b.dataset.ir); }));
  $('simNovo').addEventListener('click', () => {
    const reduzir = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    document.querySelector('#simulador .sim-config').scrollIntoView({ behavior: reduzir ? 'auto' : 'smooth', block: 'start' });
  });
  $('simVoltarPT').addEventListener('click', () => { location.hash = '#/analise/portugal'; });

  // Valores de referência por clube: componentes fixas, IES ativo e receita de referência (consulta).
  function criarFixos() {
    const caixa = el('div', 'pr-resumo');
    caixa.append(el('h3', 'pr-sub', 'Valores de referência por clube'));
    caixa.append(el('p', 'muted', 'Dados de referência usados pelo simulador: podem ser consultados, mas não alterados nesta janela. As quotas são as de cada componente da chave, normalizadas entre os 18 clubes.'));
    const scroll = el('div', 'scroll');
    const tabela = el('table', 'tab-fixos');
    const tr = el('tr');
    ['Clube', 'Contribuição UEFA', 'Classificação histórica', 'Distribuição igualitária', 'IES (%)', 'Receitas TV de referência (M€)'].forEach(t => tr.append(el('th', null, t)));
    const cab = el('thead');
    cab.append(tr);
    const corpo = el('tbody');
    const rodape = el('tfoot');
    tabela.append(cab, corpo, rodape);
    scroll.append(tabela);
    caixa.append(scroll);
    caixa.append(el('p', 'muted', 'A Expressividade Social acompanha os Pressupostos de Expressividade Social ativos (botão «Alterar Pressupostos de Expressividade Social»). A receita TV de referência (2025/26) é a da análise da Liga Portugal e não é editável; nos três grandes, são os dados reportados nos Relatórios e Contas das SAD (Benfica ajustado à publicidade estática).'));
    caixa.append(detalheUEFA(), detalheHistorico());
    caixa.append(el('h4', 'pr-sub2', 'Critérios fixos'), lista(meta.fixos), construirComoFunciona());
    const atualizar = () => {
      corpo.replaceChildren();
      nomes.forEach(nome => {
        const linha = el('tr');
        const primeira = el('td');
        primeira.append(rotuloClube(porNome[nome]));
        linha.append(primeira);
        [fixas.uefa[nome] * 100, fixas.historica[nome] * 100, fixas.igualitaria[nome] * 100, ies[nome]].forEach(v => linha.append(el('td', null, pct(v))));
        linha.append(el('td', null, euro(referencia[nome])));
        corpo.append(linha);
      });
      const soma = el('tr');
      soma.append(el('td', 'forte', 'Total'));
      [fixas.uefa, fixas.historica, fixas.igualitaria].forEach(c => soma.append(el('td', null, pct(100 * somar(nomes, n => c[n])))));
      soma.append(el('td', null, pct(somar(nomes, n => ies[n]))), el('td', null, euro(totalReferencia)));
      rodape.replaceChildren(soma);
    };
    atualizar();
    return { caixa, atualizar };
  }
  const fixosSim = criarFixos();

  // Variáveis da chave: ponderação, natureza (fixa/dinâmica) e atalho para o local onde cada variável dinâmica se altera.
  function abrirPressupostosES() {
    modelos.pedirAbertura(MODELO_PORTUGAL, 'simulador');
    location.hash = '#/analise/portugal';
  }
  function irParaClassificacao(alvo) {
    if (barra) barra.fechar();
    requestAnimationFrame(() => {
      const reduzir = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
      const cartao = document.querySelector('#simulador .sim-classificacao');
      const menu = document.querySelector('.site-nav');
      const topo = cartao.getBoundingClientRect().top + window.scrollY - (menu ? menu.getBoundingClientRect().height : 0) - 12;
      window.scrollTo({ top: Math.max(0, topo), behavior: reduzir ? 'auto' : 'smooth' });
      const foco = alvo === 'pontos' ? document.querySelector('#simClass .sim-pts') : cartao.querySelector('h2');
      if (foco) {
        if (!foco.matches('input, button')) foco.tabIndex = -1;
        foco.focus({ preventScroll: true });
      }
    });
  }
  function irParaPontuacoes(coluna) {
    const entrada = document.getElementById(painel.raiz.id + '-0-' + coluna);
    if (!entrada) return;
    const reduzir = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    entrada.closest('.scroll').scrollIntoView({ behavior: reduzir ? 'auto' : 'smooth', block: 'start' });
    entrada.focus({ preventScroll: true });
  }
  function criarResumo() {
    const atalhos = {
      posicao: ['Classificação (passo 2)', () => irParaClassificacao('posicao')],
      pontos: ['Pontos (passo 2)', () => irParaClassificacao('pontos')],
      social: ['Pressupostos de Expressividade Social', abrirPressupostosES],
      audiovisual: ['Pontuações por clube ↓', () => irParaPontuacoes('audiovisual')],
      infraestruturas: ['Pontuações por clube ↓', () => irParaPontuacoes('infraestruturas')]
    };
    const raiz = el('div', 'pr-chave');
    raiz.append(el('h3', 'pr-sub', 'Variáveis da chave de distribuição'));
    raiz.append(el('p', 'muted', meta.legendaChave));
    const wrap = el('div', 'scroll');
    const t = el('table', 'tab-pressupostos tab-chave-sim');
    const cab = el('thead');
    const trh = el('tr');
    ['Variável', 'Ponderação', 'Natureza', 'Alterar', 'Nota'].forEach(c => trh.append(el('th', '', c)));
    cab.append(trh);
    const corpo = el('tbody');
    dados.pesos.forEach(p => {
      const tr = el('tr');
      const natureza = el('td', '');
      natureza.append(el('span', 'pr-natureza ' + (p.dinamica ? 'dinamica' : 'fixa'), p.dinamica ? 'Dinâmica' : 'Fixa'));
      const acao = el('td', '');
      if (p.dinamica && atalhos[p.id]) {
        const [texto, ir] = atalhos[p.id];
        const b = el('button', 'mini-btn', texto);
        b.type = 'button';
        b.dataset.variavel = p.id;
        b.setAttribute('aria-label', 'Alterar ' + p.rotulo + ': ' + texto.replace(' ↓', ''));
        b.addEventListener('click', ir);
        acao.append(b);
      } else acao.textContent = '—';
      tr.append(el('td', 'forte', p.rotulo), el('td', '', pct(100 * p.peso)), natureza, acao, el('td', 'nota-var', (meta.notasChave || {})[p.id] || ''));
      corpo.append(tr);
    });
    t.append(cab, corpo);
    wrap.append(t);
    raiz.append(wrap, el('p', 'muted', meta.receitaNota));
    return raiz;
  }
  const painel = criarPainelPressupostos({
    modelo: MODELO_SIMULADOR,
    titulo: meta.titulo,
    explicacao: meta.explicacao,
    variaveis: meta.variaveis,
    resumo: criarResumo(),
    tituloEditaveis: 'Variáveis editáveis: detalhe',
    subtitulo: 'Pontuações por clube',
    semMetadados: true,
    rotuloRepor: 'Repor Pressupostos do Simulador',
    rotuloLinha: nome => rotuloClube(porNome[nome]),
    extra: fixosSim.caixa
  });
  // Botões dos pressupostos fora do hero (zona de ações do simulador), com o estilo discreto dessa zona.
  const botaoIES = el('button', 'reset', 'Alterar Pressupostos de Expressividade Social');
  botaoIES.type = 'button';
  botaoIES.id = 'simAlterarIES';
  botaoIES.addEventListener('click', abrirPressupostosES);
  const cenario = () => {
    const detalhes = [];
    if (modelos.personalizado(MODELO_PORTUGAL)) detalhes.push('Pressupostos de Expressividade Social alterados');
    if (modelos.personalizado(MODELO_SIMULADOR)) detalhes.push('Pressupostos do Simulador alterados');
    if (estado.bolo !== dados.boloInicial) detalhes.push('total de receitas alterado');
    const iguais = estado.ordem.every((n, i) => n === dados.classificacaoInicial.ordem[i]) && estado.pontos.every((p, i) => p === dados.pontosReferencia[i]);
    if (!iguais) detalhes.push('classificação ou pontos alterados');
    return { personalizado: detalhes.length > 0, detalhes };
  };
  barra = criarControlosModelo({ modelo: MODELO_SIMULADOR, painel, rota: '/simulador', rotuloAbrir: 'Pressupostos do Simulador', extras: [botaoIES], cenario, observar: [MODELO_PORTUGAL] });
  barra.botoes[0].className = 'reset';
  // Alterações aos pressupostos recalculam os resultados já apresentados, sem mexer no bolo nem na classificação.
  const aoMudarPressupostos = () => { recalcularBase(); fixosSim.atualizar(); if (estado.simulado) atualizar(); };
  modelos.assinar(MODELO_PORTUGAL, aoMudarPressupostos);
  modelos.assinar(MODELO_SIMULADOR, aoMudarPressupostos);
  // O IES das ligas editáveis também altera o gráfico europeu.
  contexto.ligas.filter(l => l.editavel).forEach(l => modelos.assinar(l.id, () => { if (estado.simulado) atualizar(); }));

  construirMetodologia();
  renderizarClassificacao();
  return barra;
}
