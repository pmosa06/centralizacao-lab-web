import { $ } from '../core/dom.js';
import { pct } from '../core/formato.js';
import { quotasIES, concentracaoIES } from '../core/calculos.js';
import { linhaBarra } from '../components/graficos.js';
import { limpar } from '../components/tabelas.js';
import { definirTextos } from '../components/metricas.js';
import { jupiler } from './config.js';

// Jupiler Pro League: só Expressividade Social.
export function renderizarJupiler(dados) {
  const lista = quotasIES(dados.ies.clubes, dados.ies.quotas);
  definirTextos({ [jupiler.ids.topSocial]: pct(concentracaoIES(lista.slice(0, 3))) });
  limpar(jupiler.ids.linhasSocial);
  lista.forEach(c => linhaBarra($(jupiler.ids.linhasSocial), { name: c.name, color: jupiler.cor }, c.share, lista[0].share, jupiler.cor));
}

// Vista genérica da liga selecionada (painel «others»).
export function renderizarOutra(nome, dados) {
  const lista = quotasIES(dados.ies.clubes, dados.ies.quotas);
  definirTextos({
    otherTitle: nome,
    otherMethod: 'Expressividade Social 2026/27 · ' + dados.ies.ponderacoes + ' · Quotas indicativas normalizadas entre os clubes.'
  });
  limpar('otherRows');
  lista.forEach(c => linhaBarra($('otherRows'), { name: c.name, color: '#6084b8' }, c.share, lista[0].share, '#6084b8'));
}
