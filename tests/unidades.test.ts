import { describe, expect, it } from 'vitest';
import dados from '../public/cardapio.json';
import { validarCardapio } from '../src/dominio/cardapio';
import {
    montarItemPorUnidade,
    pendenciaPorUnidade,
    valorPorUnidadeCentavos,
    type EscolhaPorUnidade,
} from '../src/dominio/unidades';

const { porUnidade } = validarCardapio(dados);
const bolo = porUnidade.find((p) => p.id === 'bolo-vulcao')!;
const sobremesas = porUnidade.find((p) => p.id === 'sobremesas')!;

// Ordem dos sabores do bolo no cardapio.json: 0 Brigadeiro (R$ 45), 1 Dois amores (R$ 45),
// 2 Ninho com Nutella (R$ 50), 3 Brigadeiro com morango (R$ 50), 4 Ninho com morango (R$ 50)
function escolha(quantidades: number[], observacao = ''): EscolhaPorUnidade {
    return { quantidades, observacao };
}

describe('produtos por unidade', () => {
    it('cobra cada sabor pelo seu preço (1 brigadeiro + 2 ninho com Nutella = R$ 145)', () => {
        expect(valorPorUnidadeCentavos(bolo, [1, 0, 2])).toBe(14500);
    });

    it('palha italiana: 3 × R$ 7,00 = R$ 21,00', () => {
        expect(valorPorUnidadeCentavos(sobremesas, [3])).toBe(2100);
    });

    it('pede pelo menos 1 unidade', () => {
        expect(pendenciaPorUnidade(bolo, escolha([0, 0, 0, 0, 0]))).toBe('Escolha pelo menos 1');
        expect(pendenciaPorUnidade(bolo, escolha([1]))).toBeNull();
    });

    it('respeita o mínimo do cardápio', () => {
        const comMinimo = { ...sobremesas, minimo: 10 };
        expect(pendenciaPorUnidade(comMinimo, escolha([4]))).toBe('Faltam 6 para o mínimo de 10');
    });

    it('monta o item do bolo com a massa de cada sabor', () => {
        const item = montarItemPorUnidade(
            bolo,
            escolha([1, 0, 0, 0, 1], '  escrever Feliz aniversário  '),
            'id-1',
        );
        expect(item).toEqual({
            id: 'id-1',
            titulo: 'Bolo Vulcão · 2 unid.',
            detalhes: [
                '1 Brigadeiro (massa de chocolate)',
                '1 Ninho com morango (massa de baunilha)',
                'Obs.: escrever Feliz aniversário',
            ],
            valorCentavos: 9500,
        });
    });

    it('sobremesas mostram o nome da sobremesa escolhida nos detalhes', () => {
        const item = montarItemPorUnidade(sobremesas, escolha([3]), 'id-2');
        expect(item.titulo).toBe('Sobremesas · 3 unid.');
        expect(item.detalhes).toEqual(['3 Palha Italiana']);
        expect(item.valorCentavos).toBe(2100);
    });

    it('não repete o nome quando o item tem o mesmo nome do produto', () => {
        const unico = {
            ...sobremesas,
            nome: 'Palha Italiana',
            sabores: [{ nome: 'Palha Italiana', detalhe: '', preco: 7 }],
        };
        expect(montarItemPorUnidade(unico, escolha([2]), 'id-3').detalhes).toEqual([]);
    });

    it('não deixa montar sem nada escolhido', () => {
        expect(() => montarItemPorUnidade(bolo, escolha([]), 'x')).toThrow();
    });
});
