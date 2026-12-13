/**
 * Total de uma linha de material, em centavos, arredondado como o banco
 * arredonda o total das linhas de serviço (meio centavo para cima).
 *
 * Somar `valor × quantidade` sem arredondar cada linha deixava o total da
 * tabela um centavo diferente da soma das linhas que o cliente lê, e do
 * valor das parcelas. A conta passa por `toFixed` porque 293,5 × 11,47 dá
 * 3366,4449999 em ponto flutuante, e o certo é 3.366,45.
 */
export function totalDaLinha(valor: number | null, quantidade: number | null): number {
  const bruto = (valor ?? 0) * (quantidade ?? 1);
  return Math.round(parseFloat((bruto * 100).toFixed(6))) / 100;
}
