export const euro = n => n.toLocaleString('pt-PT', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
export const pct = n => euro(n) + '%';
export const sinal = d => (d >= 0 ? '+' : '') + euro(d);
