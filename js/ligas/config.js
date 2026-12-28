import { euro, pct } from '../core/formato.js';

const umaUnidade = () => 1;

// Configuração específica de cada liga: identificadores do painel, cores, texto de destaque e particularidades.
export const configuracoes = {
  'premier-league': {
    ids: { linhasTV: 'premierTVRows', tabelaTV: 'premierTVTable', linhasSocial: 'premierSocialRows', topTV: 'plTopTV', topSocial: 'plTopSocial', destaque: 'plHeadline', comparacao: 'plCompareRows' },
    cores: { tv: '#587eae', ies: '#6084b8', comparacao: '#6084b8' },
    divisor: d => d.tv.divisorParaEuro,
    destaque: ['Manchester United', 'Liverpool', 'Arsenal', 'Manchester City', 'Chelsea', 'Tottenham'],
    alias: { 'Newcastle': 'Newcastle United' },
    classeComparacao: 'pl-compare-row',
    chave: { atributo: 'data-pl-detail', caixa: 'plKeyDetail' },
    texto: (tv, social) => 'Os Big Six concentram ' + pct(social) + ' da Expressividade Social estimada e ' + pct(tv) + ' das receitas televisivas: uma diferença de ' + euro(social - tv) + ' pontos percentuais, compatível com o peso da repartição igualitária no modelo centralizado.'
  },
  'la-liga': {
    ids: { linhasTV: 'esTVRows', tabelaTV: 'esTVTable', linhasSocial: 'esSocialRows', topTV: 'esTopTV', topSocial: 'esTopSocial', destaque: 'esHeadline', comparacao: 'esCompareRows' },
    cores: { tv: '#b86143', ies: '#b86143', comparacao: '#b86143' },
    divisor: umaUnidade,
    destaque: ['Real Madrid', 'FC Barcelona', 'Atlético de Madrid'],
    classeComparacao: 'pl-compare-row',
    chave: { atributo: 'data-es-detail', caixa: 'esKeyDetail' },
    texto: (tv, social) => 'Os três clubes com maior receita concentram ' + pct(tv) + ' dos direitos televisivos, face a ' + pct(social) + ' da Expressividade Social estimada. A repartição centralizada limita a concentração económica relativa.'
  },
  'ligue-1': {
    ids: { linhasTV: 'frRows', tabelaTV: 'frTable', linhasSocial: 'frSocialRows', topTV: 'frTopTV', topSocial: 'frTopSocial', destaque: 'frHeadline', comparacao: 'frCompareRows' },
    cores: { tv: '#5779a9', ies: '#6084b8', comparacao: '#5779a9' },
    divisor: umaUnidade,
    classeComparacao: 'pl-compare-row',
    colunasComparacao: 'minmax(145px,240px) minmax(100px,1fr) 80px 80px 86px',
    chave: { atributo: 'data-fr-detail', caixa: 'frKeyDetail' },
    alerta: ['frAlert', 'frAlertBody'],
    texto: (tv, social) => 'Os três clubes com maiores valores sem UEFA concentram ' + pct(tv) + ' do total individual apurado; os três clubes com maior Expressividade Social concentram ' + pct(social) + ' do IES. A ausência de reconciliação com o agregado sem UEFA impede interpretar esta diferença como desigualdade comprovada na distribuição doméstica.'
  },
  'bundesliga': {
    ids: { total: 'deTotal', linhasTV: 'deTVRows', tabelaTV: 'deTVTable', linhasSocial: 'deSocialRows', topTV: 'deTopTV', topSocial: 'deTopSocial', destaque: 'deHeadline', comparacao: 'deCompareRows' },
    cores: { tv: '#b65052', ies: '#b65052', comparacao: '#b65052' },
    divisor: () => 1e6,
    classeComparacao: 'pl-compare-row de-compare',
    chave: { atributo: 'data-de-detail', caixa: 'deKeyDetail' },
    texto: (tv, social) => 'Os três maiores beneficiários recebem ' + pct(tv) + ' das receitas TV, enquanto os três clubes com maior Expressividade Social concentram ' + pct(social) + ' do índice estimado. O modelo centralizado distribui as receitas por critérios adicionais à dimensão da base de apoio.'
  },
  'serie-a': {
    ids: { linhasTV: 'itTVRows', tabelaTV: 'itTVTable', linhasSocial: 'itSocialRows', topTV: 'itTopTV', topSocial: 'itTopSocial', destaque: 'itHeadline', comparacao: 'itCompareRows' },
    cores: { tv: '#4286aa', ies: '#4286aa', comparacao: '#4286aa' },
    divisor: umaUnidade,
    classeComparacao: 'pl-compare-row it-compare',
    chave: { atributo: 'data-it-detail', caixa: 'itKeyDetail' },
    texto: (tv, social) => 'Os três clubes com maiores receitas concentram ' + pct(tv) + ' do total de receitas televisivas, enquanto os três com maior Índice de Expressividade Social (IES) representam ' + pct(social) + ' do IES estimado. A distribuição centralizada reduz a concentração relativa das receitas.'
  },
  'eredivisie': {
    ids: { total: 'nlTotal', linhasTV: 'nlTVRows', tabelaTV: 'nlTVTable', linhasSocial: 'nlSocialRows', topTV: 'nlTopTV', topSocial: 'nlTopSocial', destaque: 'nlHeadline', comparacao: 'nlCompareRows' },
    cores: { tv: '#e47d31', ies: '#e47d31', comparacao: '#e47d31' },
    divisor: umaUnidade,
    alias: { 'PSV': 'PSV Eindhoven', 'SC Telstar': 'Telstar', 'Excelsior Rotterdam': 'Excelsior' },
    classeComparacao: 'pl-compare-row nl-compare',
    chave: { atributo: 'data-nl-detail', caixa: 'nlKeyDetail' },
    texto: (tv, social) => 'Os três maiores beneficiários concentram ' + pct(tv) + ' dos direitos nacionais identificados, enquanto os três clubes com maior Expressividade Social representam ' + pct(social) + ' do IES. A diferença reflete apenas a componente nacional conhecida.'
  }
};

// Jupiler Pro League: apenas Expressividade Social (sem receitas TV por clube).
export const jupiler = { ids: { linhasSocial: 'beSocialRows', topSocial: 'beTopSocial' }, cor: '#a3446b' };
