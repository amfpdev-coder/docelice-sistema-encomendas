/** Regras dos produtos vendidos de 1 em 1: bolo vulcão, palha italiana etc. */
import type { ProdutoPorUnidade } from './cardapio';
import { centavos } from './dinheiro';
import { totalUnidades } from './docinhos';
import type { ItemPedido } from './pedido';

/** O que a cliente escolheu. `quantidades` segue a ordem dos sabores do produto. */
export interface EscolhaPorUnidade {
    quantidades: readonly number[];
    observacao: string;
}

/** Valor em centavos: cada sabor pelo seu próprio preço. */
export function valorPorUnidadeCentavos(
    produto: ProdutoPorUnidade,
    quantidades: readonly number[],
): number {
    return produto.sabores.reduce(
        (soma, sabor, i) => soma + (quantidades[i] ?? 0) * centavos(sabor.preco),
        0,
    );
}

/** O que falta para poder adicionar ao pedido. `null` quando está tudo certo. */
export function pendenciaPorUnidade(
    produto: ProdutoPorUnidade,
    escolha: EscolhaPorUnidade,
): string | null {
    const total = totalUnidades(escolha.quantidades);
    if (total === 0) return 'Escolha pelo menos 1';
    if (total < produto.minimo) {
        return `Faltam ${produto.minimo - total} para o mínimo de ${produto.minimo}`;
    }
    return null;
}

/** Monta o item do pedido. Só deve ser chamado quando não há pendência. */
export function montarItemPorUnidade(
    produto: ProdutoPorUnidade,
    escolha: EscolhaPorUnidade,
    id: string,
): ItemPedido {
    const pendencia = pendenciaPorUnidade(produto, escolha);
    if (pendencia) throw new Error(pendencia);

    // Com um sabor só (ex.: palha italiana), o título já diz tudo
    const detalhes =
        produto.sabores.length === 1
            ? []
            : produto.sabores
                  .map((sabor, i) => ({ sabor, quantidade: escolha.quantidades[i] ?? 0 }))
                  .filter(({ quantidade }) => quantidade > 0)
                  .map(({ sabor, quantidade }) =>
                      sabor.detalhe
                          ? `${quantidade} ${sabor.nome} (${sabor.detalhe.toLowerCase()})`
                          : `${quantidade} ${sabor.nome}`,
                  );

    const observacao = escolha.observacao.trim();
    if (observacao) detalhes.push(`Obs.: ${observacao}`);

    return {
        id,
        titulo: `${produto.nome} · ${totalUnidades(escolha.quantidades)} unid.`,
        detalhes,
        valorCentavos: valorPorUnidadeCentavos(produto, escolha.quantidades),
    };
}
