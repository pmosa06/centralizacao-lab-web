import { el } from '../core/dom.js';
import { euro, sinal } from '../core/formato.js';
import { alinhamentoLiga } from '../core/alinhamento.js';

const ND = 'N/D';
const COR = { pt: '#8a94a6', cen: '#21a366', liga: '#4b84c3' };
const fmt = v => (v === null || v === undefined ? ND : euro(v));
const fmtPct = v => euro(v) + '%';

// Linhas do gráfico: Portugal (dois cenários) e as restantes ligas, ordenadas por índice (N/D no fim).
export function linhasEuropa(contexto, pt) {
  const ligas = contexto.ligas.map(l => {
    const r = alinhamentoLiga(l.id, l.dados, l.alias);
    return { id: l.id, nome: l.nome, tipo: 'liga', cor: COR.liga, ...r, epocaTV: l.epocaTV, epocaIES: l.epocaIES, nd: r.indice === null };
  });
  const por = (id, nome, tipo, r) => ({ id, nome, tipo, cor: COR[tipo === 'pt-cen' ? 'cen' : 'pt'], ...r, epocaTV: contexto.portugal.epocaTV, epocaIES: contexto.portugal.epocaIES, nd: r.indice === null });
  const todas = [...ligas, por('pt-ind', 'Portugal | individual', 'pt-ind', pt.individual), por('pt-cen', 'Portugal | centralizado', 'pt-cen', pt.centralizado)];
  return todas.sort((a, b) => (a.nd - b.nd) || (b.indice - a.indice));
}

// Interpretação dinâmica: aumenta/diminui, dimensão e posicionamento europeu.
function interpretacao(pt, linhas) {
  const { individual: ind, centralizado: cen } = pt;
  if (pt.variacao === null) return ['Não foi possível calcular o índice de Portugal com os dados atuais.'];
  const d = pt.variacao;
  const arredondado = Math.round(d * 100) / 100;
  const texto = [];
  if (arredondado === 0) texto.push(`Com o cenário simulado, o Índice de Alinhamento de Portugal mantém-se praticamente inalterado: ${fmt(ind.indice)} no modelo individual e ${fmt(cen.indice)} no centralizado (${sinal(d)} pontos).`);
  else if (d > 0) texto.push(`A centralização aumenta o alinhamento entre receitas televisivas e Expressividade Social: o índice passa de ${fmt(ind.indice)} para ${fmt(cen.indice)} (${sinal(d)} pontos).`);
  else texto.push(`A centralização diminui o alinhamento entre receitas televisivas e Expressividade Social: o índice passa de ${fmt(ind.indice)} para ${fmt(cen.indice)} (${sinal(d)} pontos).`);
  texto.push(`A variação corresponde a ${fmtPct(Math.abs(100 * d / ind.indice))} do valor do modelo individual, numa escala de 0 a 100.`);
  const ligas = linhas.filter(l => l.tipo === 'liga' && !l.nd);
  if (ligas.length) {
    const posicao = v => 1 + ligas.filter(l => l.indice > v).length;
    const proxima = [...ligas].sort((a, b) => Math.abs(a.indice - cen.indice) - Math.abs(b.indice - cen.indice))[0];
    texto.push(`Entre as ${ligas.length + 1} ligas com índice calculável, Portugal ocupa a ${posicao(ind.indice)}.ª posição no modelo individual e a ${posicao(cen.indice)}.ª no centralizado. A liga europeia com valor mais próximo do cenário centralizado é ${proxima.nome} (${fmt(proxima.indice)}; diferença de ${euro(Math.abs(proxima.indice - cen.indice))} pontos).`);
  } else texto.push('Não há outras ligas com índice calculável para posicionar Portugal.');
  texto.push('As comparações entre ligas são exploratórias: épocas, universos de clubes e âmbito das receitas diferem.');
  return texto;
}

// Logótipo da liga numa chapa com a cor institucional do tema (os ficheiros são as variantes para fundo escuro).
function chapaLogo(contexto, linha) {
  const tema = contexto.temas && contexto.temas.ligas[linha.tipo === 'liga' ? linha.id : 'portugal'];
  const caixa = el('span', 'al-logo');
  if (!tema || !tema.logo) return caixa;
  caixa.style.background = tema.logo.chapa ? '#fff' : tema.cores.fundo;
  caixa.append(el('img', 'al-logo-img', null, { src: tema.logo.src, alt: '', decoding: 'async', loading: 'lazy' }));
  return caixa;
}

function medidor(indice, cor) {
  const m = el('span', 'al-medidor');
  const f = el('span', 'al-medidor-fill');
  f.style.width = (indice === null ? 0 : indice) + '%';
  f.style.background = cor;
  m.append(f);
  return m;
}

// Cartão do índice de um modelo (individual ou centralizado), com medidor 0–100.
function cartaoModelo(titulo, nota, indice, cor, classe) {
  const c = el('article', 'al-cartao ' + classe);
  c.append(el('small', null, titulo), el('strong', null, fmt(indice)), medidor(indice, cor), el('span', null, nota));
  return c;
}

// Secção do simulador. 1) Portugal: comercialização individual → centralizada; 2) Portugal no contexto europeu.
export function criarSecaoAlinhamento(raiz, contexto) {
  let selecionada = 'pt-cen';
  let ultimo = null;
  raiz.replaceChildren();
  const cartoes = el('div', 'al-cartoes');
  const conclusao = el('p', 'al-conclusao', null, { 'aria-live': 'polite' });
  const grafico = el('div', 'al-grafico', null, { role: 'group', 'aria-label': 'Índice de Alinhamento TV–IES por liga' });
  const detalhe = el('div', 'al-detalhe', null, { 'aria-live': 'polite' });
  const interp = el('div', 'al-interp', null, { 'aria-live': 'polite' });
  const alerta = el('p', 'al-alerta', null, { role: 'status', hidden: '' });
  const leitura = el('details', 'al-leitura');
  leitura.append(el('summary', null, 'Leitura detalhada do alinhamento'), interp);
  raiz.append(
    el('div', 'eyebrow', 'IMPACTO DA CENTRALIZAÇÃO'),
    el('h2', null, 'Comparação Europeia TV–IES'),
    el('p', 'muted al-explica', 'A centralização aproxima as receitas televisivas da Expressividade Social? O Índice de Alinhamento TV–IES mede a correspondência entre a distribuição das receitas televisivas e a Expressividade Social dos clubes (0 a 100): quanto maior o valor, maior a proximidade entre as duas distribuições.'),
    cartoes,
    conclusao,
    alerta,
    el('p', 'muted al-cautela', 'Um índice mais alto indica maior proximidade com a Expressividade Social; não significa, por si só, uma distribuição mais justa.'),
    el('h3', 'al-titulo-grafico', 'Portugal no contexto europeu'),
    el('p', 'muted al-explica', 'Correspondência entre Expressividade Social e receitas televisivas nas ligas europeias com dados comparáveis. Selecione uma liga para ver a cobertura e as épocas.'),
    grafico, detalhe,
    el('div', 'al-notas', null, {}),
    leitura
  );
  const notas = raiz.querySelector('.al-notas');
  notas.append(el('p', 'muted', 'Eredivisie: sem direitos internacionais; os valores são parciais.'), el('p', 'muted', 'Jupiler Pro League: sem receitas individuais por clube; o índice não é calculável (N/D).'));

  function desenhar() {
    if (!ultimo) return;
    const { pt, linhas } = ultimo;
    const sobe = pt.variacao !== null && pt.variacao > 0;
    const desce = pt.variacao !== null && pt.variacao < 0;
    const variacao = el('article', 'al-cartao al-cartao-destaque' + (sobe ? ' sobe' : desce ? ' desce' : ''));
    variacao.append(el('small', null, 'Variação do alinhamento'), el('strong', null, pt.variacao === null ? ND : (sobe ? '▲ ' : desce ? '▼ ' : '') + sinal(pt.variacao) + ' pontos'), el('span', null, 'Centralizado menos individual'));
    cartoes.replaceChildren(
      cartaoModelo('Índice de Alinhamento TV–IES · Comercialização individual', 'Receitas de referência 2025/26', pt.individual.indice, COR.pt, 'al-ind'),
      el('span', 'al-seta', '→', { 'aria-hidden': 'true' }),
      cartaoModelo('Índice de Alinhamento TV–IES · Comercialização centralizada', 'Receitas simuladas', pt.centralizado.indice, COR.cen, 'al-cen'),
      variacao
    );
    const texto = interpretacao(pt, linhas);
    conclusao.replaceChildren(el('strong', null, 'Conclusão: '), document.createTextNode(texto[0]));
    const outras = linhas.filter(l => l.tipo === 'liga' && !l.nd);
    const cenI = pt.centralizado.indice;
    const indI = pt.individual.indice;
    const menorCen = outras.length && cenI !== null && outras.every(l => l.indice > cenI);
    if (menorCen) {
      const prox = [...outras].sort((a, b) => a.indice - b.indice)[0];
      const jaEra = indI !== null && outras.every(l => l.indice > indI);
      alerta.hidden = false;
      alerta.replaceChildren(el('strong', null, jaEra ? 'A Liga Portugal continua a ser a liga europeia com o menor alinhamento TV–IES. ' : 'Com a centralização, a Liga Portugal passa a ser a liga europeia com o menor alinhamento TV–IES. '),
        document.createTextNode(`Entre as ${outras.length + 1} ligas analisadas, o índice de Portugal (${fmt(cenI)}) fica abaixo do da liga com o valor mais baixo, ${prox.nome} (${fmt(prox.indice)}).`));
    } else {
      alerta.hidden = true;
      alerta.replaceChildren();
    }
    grafico.replaceChildren();
    linhas.forEach(l => {
      const b = el('button', 'al-linha' + (l.tipo !== 'liga' ? ' al-pt' : '') + (l.nd ? ' al-nd' : '') + (l.id === selecionada ? ' sel' : ''), null, { type: 'button', 'aria-pressed': String(l.id === selecionada), 'data-liga': l.id });
      const pista = el('span', 'al-pista');
      const barra = el('span', 'al-barra');
      barra.style.height = l.nd ? '0%' : l.indice + '%';
      barra.style.background = l.cor;
      pista.append(barra);
      b.append(chapaLogo(contexto, l), el('span', 'al-nome', l.nome), pista, el('span', 'al-valor', fmt(l.indice)));
      b.addEventListener('click', () => { selecionada = l.id; desenhar(); });
      grafico.append(b);
    });
    const s = linhas.find(l => l.id === selecionada) || linhas[0];
    detalhe.replaceChildren(el('strong', null, s.nome + ': '), document.createTextNode(s.nd
      ? 'índice N/D' + (s.semReceitas ? ' (sem receitas individuais por clube).' : ' (sem clubes comuns entre receitas e IES).')
      : `índice ${fmt(s.indice)} · ${s.clubes} clubes comuns · receitas ${s.epocaTV} · IES ${s.epocaIES} · cobertura financeira ${fmtPct(s.coberturaTV)} · cobertura social ${fmtPct(s.coberturaIES)}.`));
    interp.replaceChildren(...texto.slice(1).map(t => el('p', null, t)));
  }

  return {
    atualizar(pt) {
      ultimo = { pt, linhas: linhasEuropa(contexto, pt) };
      desenhar();
      return ultimo;
    }
  };
}
const detalheExp = (titulo, ...filhos) => {
  const d = el('details');
  const corpo = el('div', 'details-body');
  corpo.append(...filhos);
  d.append(el('summary', null, titulo), corpo);
  return d;
};
const lista = itens => { const ul = el('ul', 'source-list'); itens.forEach(i => ul.append(el('li', null, i))); return ul; };

function tabela(cabecalho, linhas) {
  const wrap = el('div', 'scroll');
  const t = el('table');
  const tr = el('tr');
  cabecalho.forEach(c => tr.append(el('th', null, c)));
  const th = el('thead');
  th.append(tr);
  const tb = el('tbody');
  linhas.forEach(l => { const r = el('tr'); l.forEach(c => r.append(el('td', null, c))); tb.append(r); });
  t.append(th, tb);
  wrap.append(t);
  return wrap;
}

// Painéis A–E de «Metodologia e Fontes» (fechados por defeito); a tabela de coberturas acompanha os dados ativos.
export function metodologiaAlinhamento(contexto) {
  const coberturas = el('div');
  const nos = [
    detalheExp('Alinhamento TV–IES: como foi construído', lista([
      'Obtêm-se as receitas televisivas por clube de cada liga e o IES ativo de cada clube.',
      'Identificam-se os clubes presentes nas duas fontes (por identificador e aliases de nomes).',
      'Em cada liga, restringem-se as duas distribuições aos clubes comuns.',
      'Renormaliza-se cada distribuição para 100% dentro desse universo.',
      'Calcula-se a diferença absoluta entre as duas quotas de cada clube.',
      'Aplica-se a fórmula A = 100 − ½ Σ|TV − IES|.',
      'Em Portugal, repete-se o cálculo com as receitas de referência (modelo individual) e com as receitas simuladas (modelo centralizado), usando o mesmo IES.',
      'Compara-se Portugal com as restantes ligas e apresenta-se a cobertura de cada cálculo.'
    ])),
    detalheExp('Fórmula do índice', el('p', null, 'A = 100 − ½ · Σ |TV_i − IES_i|, onde TV_i e IES_i são as quotas (em %) do clube i, normalizadas a 100% no universo comum. O resultado está entre 0 (sem sobreposição) e 100 (distribuições idênticas) e é calculado com precisão total, arredondando apenas na apresentação. Não se atribuem rótulos de valor ao resultado.')),
    detalheExp('Comparabilidade entre ligas', lista([
      'As épocas das receitas televisivas e do IES diferem entre ligas (indicadas junto de cada resultado).',
      'Os universos de clubes das receitas e do IES não coincidem totalmente: usam-se apenas os clubes comuns e indica-se a cobertura financeira e social.',
      'Os âmbitos das receitas diferem (por exemplo, a Eredivisie não inclui direitos internacionais e a Jupiler Pro League não tem receitas individuais).',
      'Não se imputam receitas a clubes sem dados, nem se aplica um limiar de cobertura.'
    ]), coberturas),
    detalheExp('Fontes do índice', el('p', null, 'O índice usa exclusivamente as receitas televisivas e o IES já documentados nas secções «Metodologia e Fontes» de cada liga; não foram introduzidas novas fontes.')),
    detalheExp('Limitações', lista([
      'Medida descritiva: não avalia a adequação da distribuição, apenas a proximidade entre duas distribuições.',
      'Resultados sensíveis ao universo de clubes comuns e às épocas de referência.',
      'As receitas de Portugal 2025/26 são parcialmente estimadas e os valores simulados dependem dos pressupostos do exercício.'
    ]))
  ];
  return {
    nos,
    atualizar(pt) {
      const linhas = linhasEuropa(contexto, pt);
      coberturas.replaceChildren(tabela(['Liga', 'Época receitas', 'Época IES', 'Clubes comuns', 'Cobertura financeira', 'Cobertura social'],
        linhas.map(l => [l.nome, l.epocaTV || '—', l.epocaIES || '—', l.nd ? ND : String(l.clubes), l.nd ? ND : fmtPct(l.coberturaTV), l.nd ? ND : fmtPct(l.coberturaIES)])));
    }
  };
}

// Indicador discreto no cabeçalho de cada página de análise (mesma função, dados ativos).
export function indicadorLiga(id, contexto, calcular) {
  const caixa = document.querySelector('#cab-' + id + ' .page-head-texto');
  if (!caixa) return null;
  const e = el('p', 'al-mini', null, { id: 'alMini-' + id });
  caixa.append(e);
  return () => {
    const r = calcular();
    e.replaceChildren(el('b', null, 'Índice de Alinhamento TV–IES: '), document.createTextNode(r.indice === null
      ? 'N/D' + (r.semReceitas ? ' (sem receitas individuais por clube)' : '')
      : `${fmt(r.indice)} / 100 · ${r.clubes} clubes comuns` + (r.sufixo || '') + ' '));
    const a = el('a', null, 'Ver análise europeia', { href: '#/simulador' });
    e.append(a);
  };
}
