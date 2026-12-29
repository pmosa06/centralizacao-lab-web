import { el } from '../core/dom.js';

// Ajuda contextual: definições num único módulo e um só componente (ícone «i» + balão).
// Os rótulos (cabeçalhos, Big Numbers, legendas, títulos de gráficos) são reconhecidos pelo texto,
// por isso funcionam também nos conteúdos desenhados dinamicamente.

export const DEFINICOES = {
  ies: {
    nome: 'Índice de Expressividade Social (IES)',
    curta: 'Indicador composto que representa o peso relativo de cada clube, considerando diferentes dimensões de popularidade e envolvimento.',
    tecnica: 'Indicador composto que representa o peso relativo de cada clube a partir de variáveis como sondagens, sócios, assistências e presença digital, normalizadas e ponderadas. É uma estimativa: não corresponde a uma percentagem observada de adeptos.'
  },
  quotaTV: {
    nome: 'Quota TV (%)',
    curta: 'Percentagem do total das receitas televisivas da liga atribuída ao clube.',
    tecnica: 'Participação percentual de cada clube no total das receitas televisivas consideradas na análise (Quota de Receitas Televisivas). É a medida utilizada para a Expressividade Económica do clube. Não identifica montantes em euros.'
  },
  difTVIES: {
    nome: 'Diferença TV–IES (p.p.)',
    curta: 'Diferença, em pontos percentuais, entre a Quota TV e o IES do clube. Positivo: recebe uma quota maior do que o seu peso social.',
    tecnica: 'Quota TV menos IES, em pontos percentuais (não é uma diferença percentual). Não permite, por si só, inferir justiça, mérito ou causalidade.'
  },
  ipt: {
    nome: 'Índice de Proporcionalidade Televisiva (IPT)',
    curta: 'Quota TV ÷ IES. Igual a 1: quota proporcional ao IES; acima de 1: o clube recebe mais do que o seu peso social.',
    tecnica: 'IPT = Quota TV ÷ IES, apenas quando ambos são positivos e a comparação é defensável.'
  },
  receitasTV: {
    nome: 'Receitas TV (M€)',
    curta: 'Montante financeiro de receitas televisivas, em milhões de euros. Não confundir com a Quota TV, que é uma percentagem.'
  },
  receitaSimulada: {
    nome: 'Receita simulada (M€)',
    curta: 'Montante que o clube receberia no cenário de centralização atualmente definido, em milhões de euros.'
  },
  receitaReferencia: {
    nome: 'Receita de referência',
    curta: 'Receita televisiva de 2025/26 usada como referência, em milhões de euros. Benfica, FC Porto e Sporting: dados reportados nos Relatórios e Contas das SAD (Benfica ajustado à publicidade estática). Restantes clubes: ver a natureza de cada valor no separador Liga Portugal.'
  },
  variacao: { nome: 'Variação (M€)', curta: 'Receita simulada menos receita de referência, em milhões de euros.' },
  variacaoPct: { nome: 'Variação (%)', curta: 'Variação face à receita de referência, em percentagem dessa receita.' },
  totalReceitas: {
    nome: 'Total de receitas televisivas',
    curta: 'Montante total de receitas televisivas a repartir pelos clubes, em milhões de euros (M€).'
  },
  uefa: {
    nome: 'Contribuição UEFA',
    curta: 'Pontos atribuídos ao desempenho europeu do clube para efeitos do coeficiente da federação portuguesa, segundo as regras aplicáveis.'
  },
  alinhamento: {
    nome: 'Índice de Alinhamento TV–IES',
    curta: 'Mede a proximidade entre a distribuição das receitas televisivas e o IES dos clubes. Quanto maior o valor, maior a correspondência entre as duas distribuições.',
    tecnica: '100 menos metade da soma das diferenças absolutas entre a Quota TV e o IES de cada clube, com as duas distribuições normalizadas a 100%.'
  },
  grafico: {
    nome: 'Comparação entre IES e Quota TV',
    curta: 'Compara, para cada clube, o IES (%) com a Quota TV (%). Quando as barras diferem, o clube recebe mais ou menos receitas televisivas do que o seu peso social.'
  },
  criterioPosicao: { nome: 'Posição na tabela', curta: 'Parte da chave que depende da classificação final simulada: quanto melhor a posição, maior a quota.' },
  criterioPontos: { nome: 'Pontos na tabela', curta: 'Parte da chave que depende dos pontos atribuídos a cada posição (editáveis no simulador).' },
  criterioHistorica: { nome: 'Classificação histórica', curta: 'Posições finais nas últimas cinco épocas, com mais peso nas mais recentes.' },
  criterioIgualitaria: { nome: 'Distribuição igualitária', curta: 'Parte repartida em partes iguais pelos 18 clubes.' },
  criterioSocial: { nome: 'Expressividade Social', curta: 'Parte da chave proporcional ao IES de cada clube.' },
  criterioAudiovisual: { nome: 'Produto audiovisual', curta: 'Pontuação-pressuposto do exercício (não oficial) para o contributo audiovisual de cada clube.' },
  criterioInfra: { nome: 'Infraestruturas', curta: 'Pontuação-pressuposto do exercício (não oficial) para as infraestruturas de cada clube.' }
};

// Reconhecimento pelo texto do rótulo (já sem espaços a mais).
const REGRAS = [
  [/^IES( \(%\))?( recalculado| de referência)?$/, 'ies'],
  [/^IES dos /, 'ies'],
  [/^Índice de Expressividade Social( \(IES\))?$/, 'ies'],
  [/^Quota TV( \(%\))?$|^Quota TV (simulada|dos|da) /, 'quotaTV'],
  [/^Diferença TV–IES|^Diferença entre Quota TV e IES/, 'difTVIES'],
  [/^IPT$/, 'ipt'],
  [/^Índice de Proporcionalidade Televisiva/, 'ipt'],
  [/^Receita simulada( \(M€\))?$/, 'receitaSimulada'],
  [/^Receita de referência|^Receita referência/, 'receitaReferencia'],
  [/^Variação \(M€\)$|^Variação absoluta$/, 'variacao'],
  [/^Variação \(%\)$|^Variação percentual$/, 'variacaoPct'],
  [/^Receitas? TV( de referência)? \(M€\)$|^Receitas TV$/, 'receitasTV'],
  [/^Total de Receitas Televisivas/, 'totalReceitas'],
  [/^Contribuição UEFA$/, 'uefa'],
  [/^Índice de Alinhamento TV–IES/, 'alinhamento'],
  [/^Posição na tabela$/, 'criterioPosicao'],
  [/^Pontos na tabela$/, 'criterioPontos'],
  [/^Classificação histórica$/, 'criterioHistorica'],
  [/^Distribuição igualitária$/, 'criterioIgualitaria'],
  [/^Produto audiovisual$/, 'criterioAudiovisual'],
  [/^Infraestruturas$/, 'criterioInfra']
];
const REGRAS_GRAFICO = [[/\bvs\. .*(Quota|receitas|Receitas)|Quota TV simulada vs\./, 'grafico']];
const REGRAS_COMPARACAO = [[/^Diferença( \(p\.p\.\))?$/, 'difTVIES'], [/^IES( \(%\))?$/, 'ies'], [/^Quota TV( \(%\))?$/, 'quotaTV']];

const ALVOS = 'th, td:first-child, .metric small, .legend span, .compare-labels span, .pl-compare-head span, .big3-line > span, h3, .al-titulo-grafico';
const ICONE = 'M12 10.5v6M12 7.5h.01';

let balao = null;
let ativo = null;
let fixo = false;
let contador = 0;

function criarBotao(chave) {
  const def = DEFINICOES[chave];
  const b = el('button', 'info-btn', null, { type: 'button', 'aria-label': 'O que significa: ' + def.nome, 'aria-expanded': 'false', 'data-ajuda': chave });
  b.innerHTML = '<svg viewBox="0 0 24 24" width="14" height="14" aria-hidden="true" focusable="false"><circle cx="12" cy="12" r="9.5" fill="none" stroke="currentColor" stroke-width="2"/><path d="' + ICONE + '" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"/></svg>';
  return b;
}

// Botão pronto a inserir, para código que desenha os rótulos (ex.: cabeçalhos ordenáveis).
export const botaoAjuda = chave => criarBotao(chave);

function posicionar() {
  if (!ativo || !balao) return;
  const r = ativo.getBoundingClientRect();
  const largura = Math.min(300, window.innerWidth - 16);
  balao.style.maxWidth = largura + 'px';
  const alt = balao.offsetHeight;
  let x = Math.max(8, Math.min(r.left + r.width / 2 - largura / 2, window.innerWidth - largura - 8));
  let y = r.bottom + 8;
  if (y + alt > window.innerHeight - 8 && r.top - alt - 8 > 8) y = r.top - alt - 8;
  balao.style.left = x + 'px';
  balao.style.top = y + 'px';
}

function abrir(btn) {
  if (!balao) {
    balao = el('div', 'info-balao', null, { role: 'tooltip', id: 'infoBalao' });
    balao.hidden = true;
    document.body.append(balao);
  }
  // Num <dialog> modal (Pressupostos), o balão tem de estar dentro do diálogo para ficar na camada superior.
  const hospedeiro = btn.closest('dialog[open]') || document.body;
  if (balao.parentNode !== hospedeiro) hospedeiro.append(balao);
  if (ativo && ativo !== btn) ativo.setAttribute('aria-expanded', 'false');
  ativo = btn;
  const def = DEFINICOES[btn.dataset.ajuda];
  balao.replaceChildren(el('strong', null, def.nome), el('span', null, def.curta));
  balao.hidden = false;
  btn.setAttribute('aria-expanded', 'true');
  btn.setAttribute('aria-describedby', 'infoBalao');
  posicionar();
}

function fechar() {
  if (ativo) { ativo.setAttribute('aria-expanded', 'false'); ativo.removeAttribute('aria-describedby'); }
  if (balao) balao.hidden = true;
  ativo = null;
  fixo = false;
}

function ligarEventos() {
  document.addEventListener('click', e => {
    const b = e.target.closest('.info-btn');
    if (b) {
      e.preventDefault();
      e.stopPropagation();
      if (ativo === b && fixo) fechar(); else { abrir(b); fixo = true; }
    } else if (!e.target.closest('.info-balao')) fechar();
  }, true);
  document.addEventListener('mouseover', e => {
    const b = e.target.closest && e.target.closest('.info-btn');
    if (b && !fixo) abrir(b);
  });
  document.addEventListener('mouseout', e => {
    const b = e.target.closest && e.target.closest('.info-btn');
    if (b && !fixo && ativo === b) fechar();
  });
  document.addEventListener('focusin', e => {
    const b = e.target.closest && e.target.closest('.info-btn');
    if (b && !fixo) abrir(b);
  });
  document.addEventListener('focusout', e => {
    const b = e.target.closest && e.target.closest('.info-btn');
    if (b && !fixo && ativo === b) fechar();
  });
  document.addEventListener('keydown', e => {
    if (e.key !== 'Escape' || !ativo) return;
    const b = ativo;
    fechar();
    b.focus();
  });
  window.addEventListener('resize', () => { if (ativo) posicionar(); });
  window.addEventListener('scroll', () => { if (ativo) posicionar(); }, true);
}

function chaveDoRotulo(e) {
  const texto = e.textContent.replace(/\s+/g, ' ').replace(/ [▲▼]$/, '').trim();
  if (!texto || texto.length > 110) return null;
  const regras = e.matches('.compare-labels span, .pl-compare-head span') ? REGRAS_COMPARACAO
    : e.matches('h3, .al-titulo-grafico') ? REGRAS_GRAFICO.concat(REGRAS) : REGRAS;
  const r = regras.find(([re]) => re.test(texto));
  return r ? r[1] : null;
}

function decorar(raiz) {
  raiz.querySelectorAll(ALVOS).forEach(e => {
    if (e.dataset.ajudaOk || e.closest('button, summary, .info-balao')) return;
    e.dataset.ajudaOk = '1';
    const chave = chaveDoRotulo(e);
    if (!chave) return;
    const b = criarBotao(chave);
    b.dataset.n = String(++contador);
    e.append(b);
  });
}

// Reconhece os rótulos presentes e os que forem desenhados depois.
export function iniciarAjuda(raiz = document.body) {
  ligarEventos();
  decorar(raiz);
  let agendado = false;
  new MutationObserver(() => {
    if (agendado) return;
    agendado = true;
    requestAnimationFrame(() => { agendado = false; decorar(raiz); });
  }).observe(raiz, { childList: true, subtree: true });
}

// Lista de terminologia para a Metodologia e Fontes (usa as mesmas definições, com a versão técnica).
export function listaTerminologia(chaves = ['ies', 'quotaTV', 'difTVIES', 'ipt', 'receitaSimulada', 'alinhamento']) {
  const dl = el('dl', 'terminologia');
  chaves.forEach(k => {
    const d = DEFINICOES[k];
    dl.append(el('dt', null, d.nome), el('dd', null, d.tecnica || d.curta));
  });
  return dl;
}
