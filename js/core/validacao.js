// Validação dos pressupostos editáveis. Funções puras, sem acesso ao DOM.
//
// Tipos de variável:
//   quota        percentagem que é uma quota entre os clubes: soma = 100 %
//   percentagem  percentagem de preferência declarada: cada valor ≤ 100 % e soma ≤ 100 %
//                (a diferença corresponde a clubes fora do universo ou sem preferência)
//   absoluto     valor absoluto ≥ 0, sem soma obrigatória
//   pontuacao    pontuação ≥ 0, com soma superior a zero

export const TOLERANCIA = 0.01;

export const MSG_PESOS = 'A soma das ponderações deve corresponder a 100%. Ajuste os valores para continuar.';

const FORMATO_NUMERO = /^[+-]?(\d+([.,]\d*)?|[.,]\d+)$/;

// Aceita vírgula ou ponto decimal. Rejeita vazio, texto, infinitos e negativos.
export function lerNumero(texto) {
  const t = String(texto ?? '').trim();
  if (t === '') return { ok: false, erro: 'Introduza um valor numérico.' };
  if (!FORMATO_NUMERO.test(t)) return { ok: false, erro: 'Valor não numérico.' };
  const n = Number(t.replace(',', '.'));
  if (!Number.isFinite(n)) return { ok: false, erro: 'Valor não numérico.' };
  if (n < 0) return { ok: false, erro: 'Não pode ser negativo.' };
  return { ok: true, valor: n };
}

const fmt = n => n.toLocaleString('pt-PT', { maximumFractionDigits: 2 });
const percentual = tipo => tipo === 'quota' || tipo === 'percentagem';

function validarColuna(col, valores) {
  const soma = valores.reduce((s, v) => s + v, 0);
  if (col.tipo === 'quota') {
    if (soma > 100 + TOLERANCIA) return { soma, erro: `As quotas somam ${fmt(soma)}%: excedem 100% em ${fmt(soma - 100)} p.p. Ajuste os valores para continuar.` };
    if (soma < 100 - TOLERANCIA) return { soma, erro: `As quotas somam ${fmt(soma)}%: faltam ${fmt(100 - soma)} p.p. para 100%. Ajuste os valores para continuar.` };
  } else if (col.tipo === 'percentagem') {
    if (soma > 100 + TOLERANCIA) return { soma, erro: `As percentagens somam ${fmt(soma)}%: excedem 100% em ${fmt(soma - 100)} p.p. Ajuste os valores para continuar.` };
    if (soma < 100 - TOLERANCIA) return { soma, aviso: `As percentagens somam ${fmt(soma)}%: os restantes ${fmt(100 - soma)} p.p. correspondem a clubes fora do universo ou sem preferência.` };
  } else if (soma <= 0) {
    return { soma, erro: 'A soma dos valores não pode ser zero (divisão por zero na normalização).' };
  }
  return { soma };
}

// def: { linhas, colunas: [{ id, tipo }], ref: { linha: { col: número } }, pesosRef?: { col: número } }
// rascunho: { valores: { linha: { col: texto } }, pesos: { col: texto } } — apenas células editadas.
export function validarModelo(def, rascunho = {}) {
  const celulas = {};
  const colunas = {};
  const valores = {};
  const marcar = (linha, col, msg) => { (celulas[linha] ||= {})[col] = msg; };
  def.linhas.forEach(l => { valores[l] = {}; });

  let valido = true;
  for (const col of def.colunas) {
    let colunaOk = true;
    const lidos = [];
    for (const linha of def.linhas) {
      const texto = rascunho.valores?.[linha]?.[col.id];
      let v = def.ref[linha][col.id];
      if (texto !== undefined) {
        const r = lerNumero(texto);
        if (!r.ok) { marcar(linha, col.id, r.erro); colunaOk = false; continue; }
        if (percentual(col.tipo) && r.valor > 100) { marcar(linha, col.id, 'Não pode exceder 100%.'); colunaOk = false; continue; }
        v = r.valor;
      }
      valores[linha][col.id] = v;
      lidos.push(v);
    }
    colunas[col.id] = colunaOk ? validarColuna(col, lidos) : { soma: null, erro: 'Corrija os valores assinalados.' };
    if (!colunaOk || colunas[col.id].erro) valido = false;
  }

  let pesos = null;
  const pesosErros = {};
  let pesosMsg = null;
  let somaPesos = null;
  if (def.pesosRef) {
    pesos = {};
    let pesosOk = true;
    for (const [id, ref] of Object.entries(def.pesosRef)) {
      const texto = rascunho.pesos?.[id];
      if (texto === undefined) { pesos[id] = ref; continue; }
      const r = lerNumero(texto);
      if (!r.ok) { pesosErros[id] = r.erro; pesosOk = false; continue; }
      if (r.valor > 100) { pesosErros[id] = 'Não pode exceder 100%.'; pesosOk = false; continue; }
      pesos[id] = r.valor;
    }
    if (pesosOk) {
      somaPesos = Object.values(pesos).reduce((s, v) => s + v, 0);
      if (Math.abs(somaPesos - 100) > TOLERANCIA) { pesosMsg = MSG_PESOS; pesosOk = false; }
    } else pesosMsg = 'Corrija os valores assinalados.';
    if (!pesosOk) valido = false;
  }

  return { valido, celulas, colunas, pesos, pesosErros, pesosMsg, somaPesos, ativo: valido ? { valores, pesos } : null };
}
