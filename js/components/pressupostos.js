import { el } from '../core/dom.js';
import * as estado from '../core/estado.js';
import { MSG_PESOS } from '../core/validacao.js';

// Indicador do cenário ativo (componente único das páginas de análise e do simulador).
export function criarIndicador() {
  const raiz = el('span', 'cenario', null, { role: 'status', 'data-cenario': 'referencia' });
  const ponto = el('i', 'cenario-ponto', null, { 'aria-hidden': 'true' });
  const texto = el('b', null, 'Modelo de referência');
  const detalhe = el('small', 'cenario-detalhe', '');
  raiz.append(ponto, texto, detalhe);
  return {
    elemento: raiz,
    atualizar(personalizado, detalhes = []) {
      raiz.dataset.cenario = personalizado ? 'personalizado' : 'referencia';
      texto.textContent = personalizado ? 'Cenário personalizado' : 'Modelo de referência';
      detalhe.textContent = personalizado && detalhes.length ? detalhes.join(' · ') : '';
      raiz.title = personalizado ? 'Os resultados refletem valores alterados pelo utilizador: ' + detalhes.join('; ') + '.' : 'Os resultados refletem os dados e as ponderações de referência.';
    }
  };
}

const numero = v => v.toLocaleString('pt-PT', { maximumFractionDigits: 6 });
const textoEditavel = v => String(Math.round(v * 1e6) / 1e6).replace('.', ',');
const unidadeSimbolo = tipo => (tipo === 'quota' || tipo === 'percentagem' ? '%' : '');

let contador = 0;

// Painel «Pressupostos» reutilizável: tabela de valores por clube (referência visível e valor utilizado editável),
// ponderações (editáveis ou apenas informativas), validação junto dos campos e reposição do modelo.
// opcoes: { modelo, titulo, explicacao[], variaveis[], rotuloLinha(nome), colunaLinha, extra, nota, botaoAbrir, botaoRepor,
//           semMetadados (só a coluna Unidade na tabela de variáveis), textoPesos, aoAlterar, resumo (nó inserido após a explicação), tituloEditaveis (título do detalhe editável) }
export function criarPainelPressupostos(opcoes) {
  const { modelo } = opcoes;
  const def = estado.definicao(modelo);
  const uid = 'pr' + (++contador);
  const campos = new Map();
  const colunasPorId = Object.fromEntries(def.colunas.map(c => [c.id, c]));
  const meta = Object.fromEntries(opcoes.variaveis.map(v => [v.id, v]));

  const raiz = el('div', 'pressupostos', null, { id: uid });
  const cabeca = el('div', 'pressupostos-cab');
  const titulo = el('h2', null, opcoes.titulo || 'Pressupostos do Modelo', { tabindex: '-1', id: uid + '-titulo' });
  cabeca.append(titulo);
  raiz.append(cabeca);
  (opcoes.explicacao || []).forEach(t => raiz.append(el('p', 'muted', t)));
  if (opcoes.resumo) raiz.append(opcoes.resumo);
  if (opcoes.tituloEditaveis) raiz.append(el('h3', 'pr-sub', opcoes.tituloEditaveis));

  // Ponderações e descrição das variáveis
  const blocoVar = el('div', 'scroll');
  const tv = el('table', 'tab-pressupostos tab-variaveis');
  const trh = el('tr');
  const metadados = opcoes.semMetadados ? ['unidade'] : ['unidade', 'epoca', 'natureza', 'nota'];
  ['Variável', 'Ponderação', ...(def.pesosRef ? ['Ponderação utilizada'] : []), ...metadados.map(k => ({ unidade: 'Unidade', epoca: 'Época', natureza: 'Natureza', nota: 'Nota' }[k]))].forEach(t => trh.append(el('th', null, t)));
  const thv = el('thead');
  thv.append(trh);
  tv.append(thv);
  const tbv = el('tbody');
  opcoes.variaveis.forEach(v => {
    const tr = el('tr');
    tr.append(el('td', 'forte', v.designacao));
    tr.append(el('td', null, def.pesosRef ? numero(def.pesosRef[v.id]) + '%' : v.ponderacao));
    if (def.pesosRef) {
      const td = el('td', 'celula-edit');
      const entrada = el('input', 'campo-pr', null, { type: 'text', inputmode: 'decimal', autocomplete: 'off', id: uid + '-peso-' + v.id, 'aria-label': 'Ponderação utilizada: ' + v.designacao + ' (%)' });
      entrada.value = textoEditavel(def.pesosRef[v.id]);
      const msg = el('small', 'erro-campo', '', { id: uid + '-peso-' + v.id + '-msg' });
      const marca = el('small', 'marca-alt', 'Alterado');
      marca.hidden = true;
      entrada.setAttribute('aria-describedby', msg.id);
      entrada.addEventListener('input', () => estado.editarPeso(modelo, v.id, entrada.value));
      td.append(entrada, el('span', 'unid', '%'), msg, marca);
      tr.append(td);
      campos.set('peso:' + v.id, { entrada, msg, marca, ref: def.pesosRef[v.id], tipo: 'peso' });
    }
    metadados.forEach(k => tr.append(el('td', k === 'nota' ? 'nota-var' : null, v[k] ?? '—')));
    tbv.append(tr);
  });
  tv.append(tbv);
  blocoVar.append(tv);
  raiz.append(blocoVar);
  const somaPesos = el('p', 'soma-pesos', '', { 'aria-live': 'polite' });
  if (def.pesosRef) raiz.append(somaPesos);
  else if (opcoes.textoPesos) raiz.append(el('p', 'muted', opcoes.textoPesos));

  // Valores por clube
  raiz.append(el('h3', 'pr-sub', opcoes.subtitulo || 'Valores por clube'));
  const blocoTab = el('div', 'scroll');
  const tabela = el('table', 'tab-pressupostos tab-valores');
  const h1 = el('tr');
  const h2 = el('tr');
  h1.append(el('th', null, opcoes.colunaLinha || 'Clube', { rowspan: '2' }));
  def.colunas.forEach(c => {
    const m = meta[c.id];
    const th = el('th', 'grupo', null, { colspan: '2' });
    th.append(el('span', null, m.designacao), el('small', null, m.unidade));
    h1.append(th);
    h2.append(el('th', null, 'Referência'), el('th', null, 'Utilizado'));
  });
  tabela.append(el('thead'));
  tabela.firstChild.append(h1, h2);
  const tb = el('tbody');
  def.linhas.forEach((linha, i) => {
    const tr = el('tr');
    const primeira = el('td');
    primeira.append(opcoes.rotuloLinha ? opcoes.rotuloLinha(linha) : document.createTextNode(linha));
    tr.append(primeira);
    def.colunas.forEach(c => {
      const ref = def.ref[linha][c.id];
      tr.append(el('td', 'ref-pr', numero(ref) + (unidadeSimbolo(c.tipo) ? '%' : '')));
      const td = el('td', 'celula-edit');
      const idCampo = `${uid}-${i}-${c.id}`;
      const entrada = el('input', 'campo-pr', null, { type: 'text', inputmode: 'decimal', autocomplete: 'off', id: idCampo, 'aria-label': `${meta[c.id].designacao}: ${linha} (valor utilizado)` });
      entrada.value = textoEditavel(ref);
      const msg = el('small', 'erro-campo', '', { id: idCampo + '-msg' });
      const marca = el('small', 'marca-alt', 'Alterado');
      marca.hidden = true;
      entrada.setAttribute('aria-describedby', msg.id);
      entrada.addEventListener('input', () => estado.editarCelula(modelo, linha, c.id, entrada.value));
      td.append(entrada, msg, marca);
      tr.append(td);
      campos.set(linha + '\u0000' + c.id, { entrada, msg, marca, ref, tipo: 'celula', linha, coluna: c.id });
    });
    tb.append(tr);
  });
  const tf = el('tfoot');
  const trf = el('tr');
  trf.append(el('td', 'forte', 'Total'));
  const somas = {};
  def.colunas.forEach(c => {
    const refSoma = def.linhas.reduce((s, l) => s + def.ref[l][c.id], 0);
    trf.append(el('td', 'ref-pr', numero(refSoma) + (unidadeSimbolo(c.tipo) ? '%' : '')));
    somas[c.id] = el('td', 'soma-col', '');
    trf.append(somas[c.id]);
  });
  tf.append(trf);
  tabela.append(tb, tf);
  blocoTab.append(tabela);
  raiz.append(blocoTab);

  const mensagens = el('div', 'pr-mensagens', null, { 'aria-live': 'polite' });
  raiz.append(mensagens);
  if (opcoes.extra) raiz.append(opcoes.extra);
  if (opcoes.nota) raiz.append(el('p', 'muted', opcoes.nota));
  const rodape = el('div', 'pressupostos-rodape');
  const repor = el('button', 'reset', opcoes.rotuloRepor || 'Repor Pressupostos', { type: 'button' });
  repor.addEventListener('click', () => estado.repor(modelo));
  rodape.append(repor);
  raiz.append(rodape);

  function sincronizar() {
    const a = estado.avaliacao(modelo);
    const r = estado.rascunho(modelo);
    campos.forEach((c, chave) => {
      const texto = c.tipo === 'peso' ? r.pesos[chave.slice(5)] : r.valores[c.linha]?.[c.coluna];
      if (document.activeElement !== c.entrada) c.entrada.value = texto !== undefined ? texto : textoEditavel(c.ref);
      const erro = c.tipo === 'peso' ? a.pesosErros[chave.slice(5)] : a.celulas[c.linha]?.[c.coluna];
      c.msg.textContent = erro || '';
      c.entrada.classList.toggle('invalido', Boolean(erro));
      c.entrada.setAttribute('aria-invalid', String(Boolean(erro)));
      c.entrada.classList.toggle('alterado', texto !== undefined);
      c.marca.hidden = texto === undefined;
    });
    mensagens.replaceChildren();
    def.colunas.forEach(c => {
      const info = a.colunas[c.id];
      const alvo = somas[c.id];
      alvo.className = 'soma-col' + (info.erro ? ' soma-erro' : info.aviso ? ' soma-aviso' : '');
      alvo.textContent = info.soma === null ? '—' : numero(info.soma) + (unidadeSimbolo(c.tipo) ? '%' : '');
      const texto = info.erro && info.soma !== null ? meta[c.id].designacao + ': ' + info.erro : info.aviso ? meta[c.id].designacao + ': ' + info.aviso : '';
      if (texto) mensagens.append(el('p', info.erro ? 'msg-erro' : 'msg-aviso', texto));
    });
    if (def.pesosRef) {
      somaPesos.className = 'soma-pesos' + (a.pesosMsg ? ' msg-erro' : '');
      somaPesos.textContent = a.somaPesos === null
        ? 'Soma das ponderações: —. ' + (a.pesosMsg || '')
        : 'Soma das ponderações: ' + numero(a.somaPesos) + '%' + (a.pesosMsg ? '. ' + MSG_PESOS : ' ✓');
    }
    if (!a.valido) mensagens.append(el('p', 'msg-erro', 'Existem valores inválidos. Mantém-se o último resultado válido nos gráficos e indicadores.'));
    if (opcoes.aoAlterar) opcoes.aoAlterar();
  }
  estado.assinar(modelo, sincronizar);
  sincronizar();

  return { raiz, titulo, rodape, sincronizar };
}

// Controlos do modelo: botão no cabeçalho da página, indicador de cenário e janela (pop-up) com o painel de pressupostos.
// opcoes: { modelo, painel, rota, rotuloAbrir, extras[], voltar: { href, texto }, cenario, detalhesCenario, observar[] }
// A janela é um <dialog> modal: abre e fecha por botão, Esc ou clique fora, e fecha se a página deixar de ser a ativa.
export function criarControlosModelo({ modelo, painel, rota, rotuloAbrir = 'Pressupostos do Modelo', extras = [], voltar: voltarOpc, detalhesCenario, cenario, observar = [] }) {
  const indicador = criarIndicador();
  const indicadorJanela = criarIndicador();
  const abrir = el('button', 'btn btn-claro', rotuloAbrir, { type: 'button', id: 'abrir-' + modelo, 'aria-haspopup': 'dialog', 'aria-expanded': 'false' });

  const dialogo = el('dialog', 'dlg-pr', null, { 'aria-labelledby': painel.titulo.id, 'data-modelo': modelo });
  const barra = el('div', 'dlg-pr-barra');
  const fechar = el('button', 'dlg-pr-fechar', '×', { type: 'button', 'aria-label': 'Fechar janela' });
  barra.append(indicadorJanela.elemento, fechar);
  const corpo = el('div', 'dlg-pr-corpo');
  corpo.append(painel.raiz);
  dialogo.append(barra, corpo);

  const voltar = voltarOpc ? el('a', 'reset btn-voltar', voltarOpc.texto, { href: voltarOpc.href }) : null;
  if (voltar) { voltar.hidden = true; painel.rodape.prepend(voltar); }
  const fecharRodape = el('button', 'reset', 'Fechar', { type: 'button' });
  painel.rodape.append(fecharRodape);

  const fecharJanela = () => { if (dialogo.open) dialogo.close(); abrir.setAttribute('aria-expanded', 'false'); };
  const abrirJanela = origem => {
    if (voltar) voltar.hidden = origem !== 'simulador';
    if (!dialogo.open) dialogo.showModal();
    abrir.setAttribute('aria-expanded', 'true');
    painel.titulo.focus({ preventScroll: true });
    dialogo.scrollTop = 0;
  };
  abrir.addEventListener('click', () => abrirJanela());
  fechar.addEventListener('click', fecharJanela);
  fecharRodape.addEventListener('click', fecharJanela);
  dialogo.addEventListener('click', e => { if (e.target === dialogo) fecharJanela(); });
  dialogo.addEventListener('close', () => { abrir.setAttribute('aria-expanded', 'false'); if (voltar) voltar.hidden = true; });
  window.addEventListener('hashchange', () => { if (dialogo.open && !location.hash.startsWith('#' + rota)) fecharJanela(); });
  document.body.append(dialogo);

  // Por omissão o indicador reflete as alterações ativas do próprio modelo; `cenario` permite combinar fontes (simulador).
  const atualizar = () => {
    let personalizado;
    let detalhes;
    if (cenario) ({ personalizado, detalhes } = cenario());
    else {
      const alt = estado.alteracoes(modelo);
      personalizado = alt.length > 0;
      detalhes = personalizado ? [detalhesCenario ? detalhesCenario(alt) : alt.length + (alt.length === 1 ? ' valor alterado' : ' valores alterados')] : [];
      if (estado.pendente(modelo)) detalhes.push('valores inválidos por corrigir');
    }
    indicador.atualizar(personalizado, detalhes);
    indicadorJanela.atualizar(personalizado, detalhes);
  };
  [modelo, ...observar].forEach(id => estado.assinar(id, atualizar));
  atualizar();

  estado.aoPedirAbertura((id, origem) => { if (id === modelo) abrirJanela(origem); });

  return { indicador, botoes: [abrir, ...extras], dialogo, atualizar, abrir: abrirJanela, fechar: fecharJanela };
}