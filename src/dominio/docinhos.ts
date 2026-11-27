/** Regras do montador de docinhos: cada sabor com seu preço e opcionais com acréscimo proporcional. */
import type { Cardapio } from './cardapio';
import { centavos } from './dinheiro';
import type { ItemPedido } from './pedido';
import { juntarComE } from './texto';

type RegrasDocinhos = Cardapio['docinhos'];

/** O que a cliente escolheu no montador. `quantidades` segue a ordem dos sabores do cardápio. */
export interface EscolhaDocinhos {
    quantidades: readonly number[];
    /** Nomes dos opcionais marcados, ex.: ["Forminha colorida"] */
    opcionais: readonly string[];
    observacao: string;
}

export function totalUnidades(quantidades: readonly number[]): number {
    return quantidades.reduce((soma, quantidade) => soma + quantidade, 0);
}

/** Valor dos sabores, em centavos: cada sabor pelo seu próprio preço. */
export function valorSaboresCentavos(
    regras: RegrasDocinhos,
    quantidades: readonly number[],
): number {
    return regras.sabores.reduce(
        (soma, sabor, i) => soma + (quantidades[i] ?? 0) * centavos(sabor.preco),
        0,
    );
}

/**
 * Acréscimo de um opcional, em centavos.
 * - `aCada` com número: proporcional. Ex.: R$ 2,50 a cada 25 → 75 docinhos = R$ 7,50.
 * - `aCada` null: valor único, seja qual for a quantidade. Ex.: carimbo = R$ 15.
 */
export function acrescimoCentavos(acrescimo: number, total: number, aCada: number | null): number {
    if (aCada === null) return centavos(acrescimo);
    return Math.round((centavos(acrescimo) * total) / aCada);
}

/** Soma dos acréscimos dos opcionais marcados, em centavos. */
export function valorOpcionaisCentavos(regras: RegrasDocinhos, escolha: EscolhaDocinhos): number {
    const total = totalUnidades(escolha.quantidades);
    return regras.opcionais
        .filter((opcional) => escolha.opcionais.includes(opcional.nome))
        .reduce(
            (soma, opcional) => soma + acrescimoCentavos(opcional.acrescimo, total, opcional.aCada),
            0,
        );
}

/** Valor do lote inteiro (sabores + opcionais), em centavos. */
export function valorDocinhosCentavos(regras: RegrasDocinhos, escolha: EscolhaDocinhos): number {
    return (
        valorSaboresCentavos(regras, escolha.quantidades) + valorOpcionaisCentavos(regras, escolha)
    );
}

/**
 * O que ainda falta para poder adicionar ao pedido, em linguagem de gente.
 * `null` quando está tudo certo.
 */
export function pendenciaDocinhos(regras: RegrasDocinhos, escolha: EscolhaDocinhos): string | null {
    const total = totalUnidades(escolha.quantidades);
    if (total < regras.minimoTotal) {
        return `Faltam ${regras.minimoTotal - total} docinhos para o mínimo de ${regras.minimoTotal}`;
    }
    return null;
}

/** Monta o item do pedido. Só deve ser chamado quando não há pendência. */
export function montarItemDocinhos(
    regras: RegrasDocinhos,
    escolha: EscolhaDocinhos,
    id: string,
): ItemPedido {
    const pendencia = pendenciaDocinhos(regras, escolha);
    if (pendencia) throw new Error(pendencia);

    const detalhes = regras.sabores
        .map((sabor, i) => ({ nome: sabor.nome, quantidade: escolha.quantidades[i] ?? 0 }))
        .filter(({ quantidade }) => quantidade > 0)
        .map(({ nome, quantidade }) => `${quantidade} ${nome}`);

    if (escolha.opcionais.length > 0) {
        detalhes.push(`Opcionais: ${juntarComE(escolha.opcionais)}`);
    }

    const observacao = escolha.observacao.trim();
    if (observacao) detalhes.push(`Obs.: ${observacao}`);

    return {
        id,
        titulo: `${regras.nome} · ${totalUnidades(escolha.quantidades)} unid.`,
        detalhes,
        valorCentavos: valorDocinhosCentavos(regras, escolha),
    };
}
