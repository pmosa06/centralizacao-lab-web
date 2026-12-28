import { $ } from '../core/dom.js';
import { euro, pct } from '../core/formato.js';
import { somar, quotasIES, quotaTV, concentracaoTV, concentracaoIES } from '../core/calculos.js';
import { linhaBarra, linhaComparacao } from '../components/graficos.js';
import { linhaTabela, limpar } from '../components/tabelas.js';
import { definirTextos } from '../components/metricas.js';
import { ligarChave, ligarAlerta } from '../components/chave.js';

// Linhas TV normalizadas: [nome, ...partes] -> { name, partes, valor }
const normalizarTV = linhas => linhas.map(([name, ...partes]) => ({ name, partes, valor: somar(partes) }));

// Renderizador comum às ligas com direitos televisivos por clube (todas exceto Portugal e Jupiler).
export function renderizarLiga(cfg, dados) {
  const { ids, cores } = cfg;
  const divisor = cfg.divisor(dados);
  const linhas = normalizarTV(dados.tv.linhas);
  const total = somar(linhas, r => r.valor);
  const ordenadas = [...linhas].sort((a, b) => b.valor - a.valor);
  const maxTV = 100 * ordenadas[0].valor / total;
  if (ids.total) definirTextos({ [ids.total]: euro(total / divisor) + ' M€' });

  limpar(ids.linhasTV, ids.tabelaTV);
  ordenadas.forEach(r => {
    const quota = quotaTV(r.valor, total);
    const milhoes = r.valor / divisor;
    linhaBarra($(ids.linhasTV), { name: r.name, color: cores.tv }, quota, maxTV, cores.tv, pct(quota) + ' · ' + euro(milhoes) + ' M€');
    const colunas = r.partes.length > 1 ? [...r.partes, r.valor] : [r.valor];
    linhaTabela($(ids.tabelaTV), [r.name, ...colunas.map(v => euro(v / divisor)), pct(quota)]);
  });

  const social = quotasIES(dados.ies.clubes, dados.ies.quotas);
  limpar(ids.linhasSocial);
  social.forEach(c => linhaBarra($(ids.linhasSocial), { name: c.name, color: cores.ies }, c.share, social[0].share, cores.ies));

  const emDestaque = cfg.destaque;
  const tvTop = concentracaoTV(emDestaque ? linhas.filter(r => emDestaque.includes(r.name)) : ordenadas.slice(0, 3), total);
  const socialTop = concentracaoIES(emDestaque ? social.filter(r => emDestaque.includes(r.name)) : social.slice(0, 3));
  definirTextos({ [ids.topTV]: pct(tvTop), [ids.topSocial]: pct(socialTop), [ids.destaque]: cfg.texto(tvTop, socialTop) });

  const alias = cfg.alias || {};
  const chaveTV = n => alias[n] || n;
  const mapa = new Map(linhas.map(r => [r.name, 100 * r.valor / total]));
  const comuns = social.filter(c => mapa.has(chaveTV(c.name)));
  const max = Math.max(...comuns.flatMap(c => [c.share, mapa.get(chaveTV(c.name))]));
  limpar(ids.comparacao);
  comuns.forEach(c => {
    const tv = mapa.get(chaveTV(c.name));
    linhaComparacao($(ids.comparacao), {
      clube: { name: c.name, color: cores.comparacao }, ies: c.share, tv, delta: tv - c.share, max,
      classe: cfg.classeComparacao, colunas: cfg.colunasComparacao, cores: [cores.ies, cores.tv]
    });
  });
}

// Liga os botões expansíveis (chave de distribuição) e alertas do painel.
export function ligarPainel(cfg, dados) {
  if (dados.chave) ligarChave({ atributo: cfg.chave.atributo, caixa: cfg.chave.caixa, info: dados.chave });
  if (cfg.alerta) ligarAlerta(cfg.alerta[0], cfg.alerta[1]);
}
