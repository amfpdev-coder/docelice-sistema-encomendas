import { describe, expect, it } from 'vitest';
import { gerarNumeroPedido } from '../src/dominio/numero-pedido';

/** Um "sorteio" previsível: devolve os valores da lista, um de cada vez. */
function sorteioFixo(valores: number[]): () => number {
    let i = 0;
    return () => valores[i++] ?? 0;
}

describe('número do pedido', () => {
    it('usa o mês e o dia do pedido + 3 caracteres sorteados', () => {
        const data = new Date(2026, 10, 28); // 28/11/2026 (no JavaScript, novembro é o mês 10)
        expect(gerarNumeroPedido(data, sorteioFixo([0, 0.5, 0.999]))).toBe('#DL-1128-AS9');
    });

    it('completa mês e dia com zero à esquerda', () => {
        const data = new Date(2026, 0, 5); // 05/01/2026
        expect(gerarNumeroPedido(data, () => 0)).toBe('#DL-0105-AAA');
    });

    it('com o sorteio de verdade, segue sempre o formato e não usa 0, O, 1, I nem L', () => {
        for (let i = 0; i < 200; i++) {
            expect(gerarNumeroPedido(new Date(2026, 10, 28))).toMatch(
                /^#DL-1128-[A-HJKMNP-Z2-9]{3}$/,
            );
        }
    });
});
