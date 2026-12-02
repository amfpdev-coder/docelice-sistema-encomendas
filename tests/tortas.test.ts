import { describe, expect, it } from 'vitest';
import dados from '../public/cardapio.json';
import { validarCardapio } from '../src/dominio/cardapio';
import {
    acabamentoDisponivel,
    acabamentoDoAro,
    montarItensTorta,
    pendenciasTorta,
    precoMinimoTortas,
    precoTortasCentavos,
    temOpcionalACombinar,
    type EscolhaTorta,
} from '../src/dominio/tortas';

const { tortas } = validarCardapio(dados);
const [aro14, aro20] = tortas.tamanhos;

function escolha(parcial: Partial<EscolhaTorta> = {}): EscolhaTorta {
    return {
        quantidades: [],
        acabamento: null,
        massa: null,
        recheios: [],
        opcionais: [],
        observacao: '',
        ...parcial,
    };
}

/** Tortas prontas. `quantidades` na ordem: [Aro 14, Aro 20, Aro 25, Aro 30] */
function pedido(quantidades: number[], acabamento: string, recheios: string[]): EscolhaTorta {
    return escolha({ quantidades, acabamento, massa: 'Chocolate', recheios });
}

/** Gera "id-1", "id-2"... para conferir os itens */
function contador(): () => string {
    let n = 0;
    return () => `id-${++n}`;
}

describe('tortas', () => {
    it('o card mostra "a partir de" o menor aro (R$ 90)', () => {
        expect(precoMinimoTortas(tortas)).toBe(90);
    });

    it('Chantininho: bloqueado só com Aro 14; liberado se tiver outro aro junto', () => {
        expect(acabamentoDisponivel(tortas, 'Chantininho', [1, 0, 0, 0])).toBe(false);
        expect(acabamentoDisponivel(tortas, 'Chantininho', [1, 1, 0, 0])).toBe(true);
        expect(acabamentoDisponivel(tortas, 'Chantininho', [])).toBe(true);
        expect(acabamentoDisponivel(tortas, 'Acetato', [1, 0, 0, 0])).toBe(true);
    });

    it('com Chantininho marcado, o Aro 14 sai com Acetato', () => {
        expect(acabamentoDoAro(tortas, 'Chantininho', aro14!)?.nome).toBe('Acetato');
        expect(acabamentoDoAro(tortas, 'Chantininho', aro20!)?.nome).toBe('Chantininho');
        expect(acabamentoDoAro(tortas, null, aro20!)).toBeUndefined();
    });

    it('exemplos do Aro 20 confirmados pela Helen (base R$ 180)', () => {
        const aro20 = (acabamento: string, recheios: string[]) =>
            precoTortasCentavos(tortas, pedido([0, 1], acabamento, recheios));
        expect(aro20('Acetato', ['Brigadeiro', 'Ninho'])).toBe(18000);
        expect(aro20('Chantininho', ['Brigadeiro', 'Ninho'])).toBe(19500);
        expect(aro20('Acetato', ['Brigadeiro', 'Mousse de ninho com morango'])).toBe(19500);
        expect(aro20('Chantininho', ['Brigadeiro', 'Mousse de ninho com morango'])).toBe(21000);
        // Os 2 recheios com acréscimo: cobra em cada um (confirmado)
        expect(aro20('Acetato', ['Maracujá', 'Ninho com Nutella'])).toBe(21000);
    });

    it('exemplos do Aro 14 (base R$ 90, + R$ 10 por recheio com acréscimo)', () => {
        const aro14 = (recheios: string[]) =>
            precoTortasCentavos(tortas, pedido([1], 'Acetato', recheios));
        expect(aro14(['Brigadeiro', 'Ninho'])).toBe(9000);
        expect(aro14(['Brigadeiro', 'Maracujá'])).toBe(10000);
        expect(aro14(['Maracujá', 'Ninho com Nutella'])).toBe(11000);
    });

    it('vários aros juntos: o Aro 14 sai de Acetato e não paga o Chantininho', () => {
        // Aro 14: 90 + 10 (Maracujá) = 100 · 2× Aro 20: 2 × (180 + 15 + 15) = 420
        const misto = pedido([1, 2], 'Chantininho', ['Brigadeiro', 'Maracujá']);
        expect(precoTortasCentavos(tortas, misto)).toBe(52000);
    });

    it('a quantidade de um aro multiplica o preço de uma torta', () => {
        expect(
            precoTortasCentavos(tortas, pedido([0, 3], 'Acetato', ['Brigadeiro', 'Ninho'])),
        ).toBe(54000);
    });

    it('opcional sem preço não entra na soma; com preço, entra em cada torta', () => {
        const comVela = {
            ...pedido([0, 2], 'Acetato', ['Brigadeiro', 'Ninho']),
            opcionais: ['Vela'],
        };
        expect(precoTortasCentavos(tortas, comVela)).toBe(36000);
        expect(temOpcionalACombinar(tortas, comVela)).toBe(true);

        const velaComPreco = {
            ...tortas,
            opcionais: tortas.opcionais.map((o) => (o.nome === 'Vela' ? { ...o, preco: 5 } : o)),
        };
        expect(precoTortasCentavos(velaComPreco, comVela)).toBe(37000);
        expect(temOpcionalACombinar(velaComPreco, comVela)).toBe(false);
    });

    it('sem nenhuma torta escolhida, o preço é zero', () => {
        expect(precoTortasCentavos(tortas, escolha())).toBe(0);
    });

    it('lista o que falta, na ordem da tela', () => {
        expect(pendenciasTorta(tortas, escolha())).toEqual([
            'tamanho',
            'acabamento',
            'massa',
            '2 recheios',
        ]);
        expect(pendenciasTorta(tortas, pedido([0, 1], 'Acetato', ['Brigadeiro']))).toEqual([
            '1 recheio',
        ]);
    });

    it('só Aro 14 com Chantininho marcado: o acabamento volta a faltar', () => {
        const soAro14 = pedido([1], 'Chantininho', ['Brigadeiro', 'Ninho']);
        expect(pendenciasTorta(tortas, soAro14)).toEqual(['acabamento']);
    });

    it('monta um item por aro, com o acabamento de cada um no título', () => {
        const misto = {
            ...pedido([1, 2], 'Chantininho', ['Brigadeiro', 'Maracujá']),
            opcionais: ['Vela'],
            observacao: '  Parabéns, Ana  ',
        };
        expect(montarItensTorta(tortas, misto, contador())).toEqual([
            {
                id: 'id-1',
                titulo: 'Torta Aro 14 · Acetato',
                detalhes: [
                    'Serve até 10 pessoas',
                    'Massa: Chocolate',
                    'Recheios: Brigadeiro e Maracujá',
                    'Opcionais: Vela (valor a combinar)',
                    'Obs.: Parabéns, Ana',
                ],
                valorCentavos: 10000,
            },
            {
                id: 'id-2',
                titulo: '2× Torta Aro 20 · Chantininho',
                detalhes: [
                    'Serve até 20 pessoas',
                    'Massa: Chocolate',
                    'Recheios: Brigadeiro e Maracujá',
                    'Opcionais: Vela (valor a combinar)',
                    'Obs.: Parabéns, Ana',
                ],
                valorCentavos: 42000,
            },
        ]);
    });

    it('não deixa montar uma torta incompleta', () => {
        expect(() =>
            montarItensTorta(tortas, escolha({ quantidades: [0, 1] }), contador()),
        ).toThrow(/Falta escolher/);
    });

    it('o contrato recusa um aro que não existe no bloqueadoEm', () => {
        const copia = structuredClone(dados);
        (copia.tortas.acabamentos[1] as { bloqueadoEm: string[] }).bloqueadoEm = ['aro 14'];
        expect(() => validarCardapio(copia)).toThrow(/aro que não existe/);
    });
});
