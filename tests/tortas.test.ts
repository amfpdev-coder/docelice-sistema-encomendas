import { describe, expect, it } from 'vitest';
import dados from '../public/cardapio.json';
import { validarCardapio } from '../src/dominio/cardapio';
import {
    acabamentoDisponivel,
    montarItemTorta,
    pendenciasTorta,
    precoMinimoTortas,
    precoTortaCentavos,
    temOpcionalACombinar,
    type EscolhaTorta,
} from '../src/dominio/tortas';

const { tortas } = validarCardapio(dados);

function escolha(parcial: Partial<EscolhaTorta> = {}): EscolhaTorta {
    return {
        tamanhoId: null,
        acabamento: null,
        massa: null,
        recheios: [],
        opcionais: [],
        observacao: '',
        quantidade: 1,
        ...parcial,
    };
}

/** Uma torta Aro 20 pronta, para os exemplos de preço */
function aro20(acabamento: string, recheios: string[]): EscolhaTorta {
    return escolha({ tamanhoId: 'aro20', acabamento, massa: 'Chocolate', recheios });
}

describe('tortas', () => {
    it('o card mostra "a partir de" o menor aro (R$ 90)', () => {
        expect(precoMinimoTortas(tortas)).toBe(90);
    });

    it('Chantininho não aparece no Aro 14; Acetato aparece em todos', () => {
        expect(acabamentoDisponivel(tortas, 'Chantininho', 'aro14')).toBe(false);
        expect(acabamentoDisponivel(tortas, 'Chantininho', 'aro20')).toBe(true);
        expect(acabamentoDisponivel(tortas, 'Chantininho', null)).toBe(true);
        expect(acabamentoDisponivel(tortas, 'Acetato', 'aro14')).toBe(true);
    });

    it('exemplos do Aro 20 (base R$ 180)', () => {
        expect(precoTortaCentavos(tortas, aro20('Acetato', ['Brigadeiro', 'Ninho']))).toBe(18000);
        expect(
            precoTortaCentavos(
                tortas,
                aro20('Acetato', ['Brigadeiro', 'Mousse de ninho com morango']),
            ),
        ).toBe(19500);
        expect(
            precoTortaCentavos(
                tortas,
                aro20('Chantininho', ['Brigadeiro', 'Mousse de ninho com morango']),
            ),
        ).toBe(21000);
        // Os 2 recheios com acréscimo: cobra por recheio (a confirmar com a Helen)
        expect(
            precoTortaCentavos(tortas, aro20('Acetato', ['Maracujá', 'Ninho com Nutella'])),
        ).toBe(21000);
    });

    it('exemplos do Aro 14 (base R$ 90, + R$ 10 por recheio com acréscimo)', () => {
        const aro14 = (recheios: string[]) =>
            escolha({ tamanhoId: 'aro14', acabamento: 'Acetato', massa: 'Baunilha', recheios });
        expect(precoTortaCentavos(tortas, aro14(['Brigadeiro', 'Ninho']))).toBe(9000);
        expect(precoTortaCentavos(tortas, aro14(['Brigadeiro', 'Maracujá']))).toBe(10000);
        expect(precoTortaCentavos(tortas, aro14(['Maracujá', 'Ninho com Nutella']))).toBe(11000);
    });

    it('a quantidade multiplica o preço de uma torta', () => {
        const duas = {
            ...aro20('Chantininho', ['Brigadeiro', 'Mousse de ninho com morango']),
            quantidade: 2,
        };
        expect(precoTortaCentavos(tortas, duas)).toBe(42000);
    });

    it('opcional sem preço não entra na soma; com preço, entra', () => {
        const comVela = { ...aro20('Acetato', ['Brigadeiro', 'Ninho']), opcionais: ['Vela'] };
        expect(precoTortaCentavos(tortas, comVela)).toBe(18000);
        expect(temOpcionalACombinar(tortas, comVela)).toBe(true);

        const velaComPreco = {
            ...tortas,
            opcionais: tortas.opcionais.map((o) => (o.nome === 'Vela' ? { ...o, preco: 5 } : o)),
        };
        expect(precoTortaCentavos(velaComPreco, comVela)).toBe(18500);
        expect(temOpcionalACombinar(velaComPreco, comVela)).toBe(false);
    });

    it('sem aro escolhido, ainda não tem preço', () => {
        expect(precoTortaCentavos(tortas, escolha())).toBeNull();
    });

    it('lista o que falta, na ordem da tela', () => {
        expect(pendenciasTorta(tortas, escolha())).toEqual([
            'tamanho',
            'acabamento',
            'massa',
            '2 recheios',
        ]);
        expect(pendenciasTorta(tortas, aro20('Acetato', ['Brigadeiro']))).toEqual(['1 recheio']);
    });

    it('Chantininho marcado e trocou para o Aro 14: o acabamento volta a faltar', () => {
        const trocou = escolha({
            tamanhoId: 'aro14',
            acabamento: 'Chantininho',
            massa: 'Chocolate',
            recheios: ['Brigadeiro', 'Ninho'],
        });
        expect(pendenciasTorta(tortas, trocou)).toEqual(['acabamento']);
    });

    it('monta o item com tudo o que a Helen precisa saber', () => {
        const pedido = {
            ...aro20('Chantininho', ['Brigadeiro', 'Mousse de ninho com morango']),
            opcionais: ['Vela'],
            observacao: '  Parabéns, Ana  ',
            quantidade: 2,
        };
        expect(montarItemTorta(tortas, pedido, 'id-1')).toEqual({
            id: 'id-1',
            titulo: '2× Torta Aro 20',
            detalhes: [
                'Serve até 20 pessoas',
                'Acabamento: Chantininho',
                'Massa: Chocolate',
                'Recheios: Brigadeiro e Mousse de ninho com morango',
                'Opcionais: Vela (valor a combinar)',
                'Obs.: Parabéns, Ana',
            ],
            valorCentavos: 42000,
        });
    });

    it('não deixa montar uma torta incompleta', () => {
        expect(() => montarItemTorta(tortas, escolha({ tamanhoId: 'aro20' }), 'x')).toThrow(
            /Falta escolher/,
        );
    });

    it('o contrato recusa um aro que não existe no bloqueadoEm', () => {
        const copia = structuredClone(dados);
        (copia.tortas.acabamentos[1] as { bloqueadoEm: string[] }).bloqueadoEm = ['aro 14'];
        expect(() => validarCardapio(copia)).toThrow(/aro que não existe/);
    });
});
