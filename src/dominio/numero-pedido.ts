/** Número do pedido: data do pedido + 3 caracteres sorteados. Ex.: "#DL-1128-K7Q". */

// Sem os caracteres que se confundem ao ler ou digitar: 0 e O, 1, I e L
const CARACTERES = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789';

/**
 * Gera o número do pedido.
 * `sortear` funciona como o Math.random (devolve um número de 0 até quase 1).
 * Nos testes, ele é trocado por um valor fixo, para o resultado ser sempre o mesmo.
 */
export function gerarNumeroPedido(data: Date, sortear: () => number = Math.random): string {
    const mes = String(data.getMonth() + 1).padStart(2, '0');
    const dia = String(data.getDate()).padStart(2, '0');

    let codigo = '';
    for (let i = 0; i < 3; i++) {
        codigo += CARACTERES.charAt(Math.floor(sortear() * CARACTERES.length));
    }

    return `#DL-${mes}${dia}-${codigo}`;
}
