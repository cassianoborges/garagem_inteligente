// Quilometragem: separador de milhar, sem casas decimais (ex: 45.000)
export function maskKm(value: string): string {
  const digits = value.replace(/\D/g, '');
  if (!digits) return '';
  return Number(digits).toLocaleString('pt-BR');
}

export function unmaskKm(value: string): string {
  return value.replace(/\D/g, '');
}

// Valor: máscara monetária BR digitada da direita pra esquerda (últimos 2 dígitos = centavos)
export function maskCurrencyInput(value: string): string {
  const digits = value.replace(/\D/g, '');
  if (!digits) return '';
  const cents = parseInt(digits, 10);
  return `R$ ${(cents / 100).toLocaleString('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
}

// Formata um valor numérico já existente (ex: vindo do backend) no mesmo formato de exibição
export function formatCurrencyValue(value: number | string): string {
  const num = typeof value === 'string' ? parseFloat(value) : value;
  if (Number.isNaN(num)) return '';
  return `R$ ${num.toLocaleString('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
}

export function unmaskCurrency(value: string): string {
  const digits = value.replace(/\D/g, '');
  if (!digits) return '';
  return (parseInt(digits, 10) / 100).toFixed(2);
}
