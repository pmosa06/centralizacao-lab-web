import { iniciarAjuda } from './components/ajuda.js';
import { $, carregar } from './core/dom.js';
import { iniciarPortugal } from './ligas/portugal.js';
import { registarIESPortugal } from './core/ies.js';
import { registarIESLiga } from './core/ies-ligas.js';
import { iniciarPressupostosLiga } from './ligas/pressupostos-liga.js';
import { iniciarSimulador } from './ligas/simulador.js';
import { configuracoes, jupiler } from './ligas/config.js';
import { aplicarCoresGraficos, aplicarTemas } from './components/temas.js';
import { renderizarLiga, ligarPainel } from './ligas/painel-liga.js';
import { renderizarJupiler, renderizarOutra } from './ligas/outras.js';
import { inserirCabecalhos, montarControlosModelo } from './components/cabecalho.js';
import { iniciarNavegacao } from './components/navegacao.js';
import { iniciarLanding, iniciarAnalise, iniciarLogosEuropa } from './pages/landing.js';
import { iniciarRouter } from './router.js';
import * as estado from './core/estado.js';
import { iesPortugal, MODELO_PORTUGAL } from './core/ies.js';
import { alinhamentoUniverso, epocasDoSubtitulo } from './core/alinhamento.js';
import { alinhamentoLiga } from './core/alinhamento.js';
import { indicadorLiga } from './components/alinhamento.js';

const PAINEIS = ['simulador', 'portugal', 'premierTV', 'laligaTV', 'franceTV', 'germanyTV', 'italyTV', 'netherlandsTV', 'belgiumTV', 'others', 'inicio', 'analise'];
// Painéis cujo ficheiro tem nome diferente do id.
const PARCIAIS = { inicio: 'landing' };

// Cada rota indica os elementos visíveis: o cabeçalho próprio da página e o painel.
function criarRotas(paginas) {
  const rotas = [
    { caminho: '/', paineis: ['inicio'], nav: 'inicio', titulo: 'Início' },
    { caminho: '/simulador', paineis: ['cab-simulador', 'simulador'], nav: 'simulador', titulo: paginas.paginas.simulador.titulo },
    { caminho: '/analise', paineis: ['analise'], nav: 'analise', titulo: 'Análise Detalhada' }
  ];
  paginas.ordemLigas.forEach(id => {
    const p = paginas.paginas[id];
    rotas.push({ caminho: '/analise/' + id, paineis: ['cab-' + id, p.painel, 'pager-' + id], nav: 'analise', titulo: p.nome });
  });
  return rotas;
}

// Indicador discreto do Índice de Alinhamento no cabeçalho de cada página de análise (mesma função do simulador).
function ligarIndicadores(portugal, contexto) {
  const calcularPT = () => {
    const ies = new Map(iesPortugal(portugal).pontuacoes.map(c => [c.name, c.fan]));
    return { ...alinhamentoUniverso(new Map(portugal.clubes.map(c => [c.name, c.tv])), ies), sufixo: ' (modelo individual)' };
  };
  const ligar = (id, calcular, modelo) => {
    const atualizar = indicadorLiga(id, contexto, calcular);
    if (!atualizar) return;
    atualizar();
    if (modelo) estado.assinar(modelo, atualizar);
  };
  ligar('portugal', calcularPT, MODELO_PORTUGAL);
  contexto.ligas.forEach(l => ligar(l.id, () => alinhamentoLiga(l.id, l.dados, l.alias), l.editavel ? l.id : null));
}

async function iniciar() {
  const [indice, portugal, simulador, paginas, landing, pressupostos, temas, ...partes] = await Promise.all([
    carregar('data/ligas.json'),
    carregar('data/ligas/portugal.json'),
    carregar('data/simulador.json'),
    carregar('data/paginas.json'),
    carregar('data/landing.json'),
    carregar('data/pressupostos.json'),
    carregar('data/temas.json'),
    ...PAINEIS.map(p => carregar('partials/' + (PARCIAIS[p] || p) + '.html', 'texto'))
  ]);
  PAINEIS.forEach((p, i) => { $(p).innerHTML = partes[i]; });
  const ordem = indice.ordem;
  const ligas = Object.fromEntries(await Promise.all(ordem.map(async l => [l.nome, await carregar('data/ligas/' + l.id + '.json')])));

  // Entradas do IES recuperadas e reconciliadas (só as ligas que as têm); as restantes mantêm as quotas de referência.
  const entradas = Object.fromEntries(await Promise.all(ordem.filter(l => l.entrada).map(async l => [l.id, await carregar(l.entrada)])));
  ordem.forEach(l => { if (entradas[l.id]) registarIESLiga(l.id, entradas[l.id]); });

  aplicarCoresGraficos(temas, configuracoes, jupiler);
  registarIESPortugal(portugal);
  const controlosPortugal = iniciarPortugal(portugal, pressupostos.portugal);
  const epocas = id => epocasDoSubtitulo(paginas.paginas[id].subtitulo);
  const contexto = {
    temas,
    portugal: { epocaTV: epocas('portugal').tv, epocaIES: epocas('portugal').ies },
    ligas: ordem.map(l => ({ id: l.id, nome: l.nome, dados: ligas[l.nome], alias: (configuracoes[l.id] || {}).alias || {}, editavel: !!entradas[l.id], epocaTV: epocas(l.id).tv, epocaIES: epocas(l.id).ies }))
  };
  const controlosSimulador = iniciarSimulador(portugal, simulador, pressupostos.simulador, contexto);

  // O painel «others» mantém-se oculto: preserva a funcionalidade original sem a mostrar.
  renderizarOutra(ordem[0].nome, ligas[ordem[0].nome]);
  const controlosLigas = {};
  ordem.forEach(l => {
    const cfg = configuracoes[l.id];
    if (!cfg) { renderizarJupiler(ligas[l.nome]); return; }
    if (entradas[l.id]) {
      // A janela de pressupostos desenha a página (e volta a desenhá-la a cada alteração válida).
      controlosLigas[l.id] = iniciarPressupostosLiga({ id: l.id, nome: l.nome, dados: ligas[l.nome], entrada: entradas[l.id], meta: pressupostos.ligas, aoAlterar: dados => renderizarLiga(cfg, dados) });
    } else renderizarLiga(cfg, ligas[l.nome]);
    ligarPainel(cfg, ligas[l.nome]);
  });

  inserirCabecalhos(paginas.paginas, paginas.marca, temas, paginas.ordemLigas);
  montarControlosModelo('portugal', controlosPortugal);
  montarControlosModelo('simulador', controlosSimulador, document.querySelector('#simulador .sim-actions'));
  Object.entries(controlosLigas).forEach(([id, c]) => montarControlosModelo(id, c));
  ligarIndicadores(portugal, contexto);
  iniciarLanding(landing, simulador);
  aplicarTemas(temas, paginas.paginas);
  iniciarAnalise(paginas, temas);
  iniciarLogosEuropa(paginas, temas);
  iniciarNavegacao(paginas);
  iniciarRouter(criarRotas(paginas));
  iniciarAjuda();
}

iniciar().catch(e => {
  const aviso = document.createElement('p');
  aviso.className = 'muted aviso-erro';
  aviso.textContent = 'Não foi possível carregar o Centralização Lab (' + e.message + '). Atualize a página; se o problema persistir, tente mais tarde.';
  document.querySelector('.wrap').prepend(aviso);
});
