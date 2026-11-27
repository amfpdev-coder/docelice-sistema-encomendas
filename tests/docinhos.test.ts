import { describe, expect, it } from 'vitest';
import dados from '../public/cardapio.json';
import { validarCardapio } from '../src/dominio/cardapio';
import {
    acrescimoCentavos,
    montarItemDocinhos,
    pendenciaDocinhos,
    totalUnidades,
    valorDocinhosCentavos,
    valorSaboresCentavos,
    type EscolhaDocinhos,
} from '../src/dominio/docinhos';

const { docinhos } = validarCardapio(dados);

// Ordem dos sabores no cardapio.json: 0 Brigadeiro (R$ 1,90), 1 Beijinho (R$ 1,70),
// 2 Dois amores (R$ 1,70), 3 Ninho (R$ 1,70), ...
function escolha(
    quantidades: number[],
    opcionais: string[] = [],
    observacao = '',
): EscolhaDocinhos {
    return { quantidades, opcionais, observacao };
}

describe('docinhos', () => {
    it('soma as unidades', () => {
        expect(totalUnidades([50, 25, 0])).toBe(75);
    });

    it('cobra cada sabor pelo seu preço (25 × R$ 1,90 + 25 × R$ 1,70 = R$ 90,00)', () => {
        expect(valorSaboresCentavos(docinhos, [25, 25])).toBe(9000);
    });

    it('forminha colorida: R$ 2,50 a cada 25 docinhos', () => {
        expect(acrescimoCentavos(2.5, 50, 25)).toBe(500);
        expect(acrescimoCentavos(2.5, 75, 25)).toBe(750);
        expect(acrescimoCentavos(2.5, 100, 25)).toBe(1000);
    });

    it('carimbo temático: valor único, seja qual for a quantidade', () => {
        expect(acrescimoCentavos(15, 50, null)).toBe(1500);
        expect(acrescimoCentavos(15, 200, null)).toBe(1500);
    });

    it('soma sabores e opcionais (50 brigadeiro + 50 ninho + forminha + carimbo = R$ 205,00)', () => {
        // R$ 95 + R$ 85 + R$ 10 da forminha (100 docinhos ÷ 25 × R$ 2,50) + R$ 15 do carimbo
        const pedido = escolha([50, 0, 0, 50], ['Forminha colorida', 'Carimbo temático']);
        expect(valorDocinhosCentavos(docinhos, pedido)).toBe(20500);
    });

    it('docinho colorido não tem acréscimo', () => {
        const pedido = escolha([50], ['Docinho colorido']);
        expect(valorDocinhosCentavos(docinhos, pedido)).toBe(9500);
    });

    it('avisa quanto falta para o mínimo de 50', () => {
        expect(pendenciaDocinhos(docinhos, escolha([25]))).toBe(
            'Faltam 25 docinhos para o mínimo de 50',
        );
    });

    it('fica pronto com o mínimo, sem precisar escolher cor', () => {
        expect(pendenciaDocinhos(docinhos, escolha([25, 25]))).toBeNull();
    });

    it('monta o item com sabores, opcionais e observação', () => {
        const item = montarItemDocinhos(
            docinhos,
            escolha([50, 0, 0, 25], ['Forminha colorida'], '  tema safari, verde e bege  '),
            'id-1',
        );
        expect(item).toEqual({
            id: 'id-1',
            titulo: 'Docinhos · 75 unid.',
            detalhes: [
                '50 Brigadeiro',
                '25 Ninho',
                'Opcionais: Forminha colorida',
                'Obs.: tema safari, verde e bege',
            ],
            // 50 × R$ 1,90 + 25 × R$ 1,70 + R$ 7,50 da forminha = R$ 145,00
            valorCentavos: 14500,
        });
    });

    it('sem opcionais, não coloca a linha de opcionais', () => {
        const item = montarItemDocinhos(docinhos, escolha([50]), 'id-2');
        expect(item.detalhes).toEqual(['50 Brigadeiro']);
    });

    it('não deixa montar um item incompleto', () => {
        expect(() => montarItemDocinhos(docinhos, escolha([25]), 'x')).toThrow();
    });
});
