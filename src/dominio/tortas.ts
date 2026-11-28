/**
 * Regras das tortas.
 * Preço de uma torta = base do aro + acabamento + acréscimo de cada recheio adicional + opcionais.
 */
import type { Cardapio, TamanhoTorta } from './cardapio';
import { centavos } from './dinheiro';
import type { ItemPedido } from './pedido';
import { juntarComE } from './texto';

type Tortas = Cardapio['tortas'];

/** O que a cliente escolheu no montador de torta. */
export interface EscolhaTorta {
    tamanhoId: string | null;
    acabamento: string | null;
    massa: string | null;
    recheios: readonly string[];
    opcionais: readonly string[];
    observacao: string;
    /** Quantas tortas iguais (1 ou mais) */
    quantidade: number;
}

/** Menor preço base entre os aros: o "a partir de" do card, em reais. */
export function precoMinimoTortas(tortas: Tortas): number {
    return Math.min(...tortas.tamanhos.map((tamanho) => tamanho.preco));
}

export function buscarTamanho(tortas: Tortas, id: string | null): TamanhoTorta | undefined {
    return tortas.tamanhos.find((tamanho) => tamanho.id === id);
}

/** O acabamento pode ser escolhido neste aro? Sem aro escolhido, todos aparecem. */
export function acabamentoDisponivel(
    tortas: Tortas,
    nome: string,
    tamanhoId: string | null,
): boolean {
    const acabamento = tortas.acabamentos.find((a) => a.nome === nome);
    if (!acabamento) return false;
    return tamanhoId === null || !acabamento.bloqueadoEm.includes(tamanhoId);
}

/** O recheio soma o acréscimo do aro? */
export function recheioAdicional(tortas: Tortas, nome: string): boolean {
    return tortas.recheios.some((recheio) => recheio.nome === nome && recheio.adicional);
}

/**
 * Preço de UMA torta, em centavos. Opcionais ainda sem preço ("a combinar") não entram.
 * `null` enquanto não há aro escolhido.
 */
export function precoUnitarioCentavos(tortas: Tortas, escolha: EscolhaTorta): number | null {
    const tamanho = buscarTamanho(tortas, escolha.tamanhoId);
    if (!tamanho) return null;

    const acabamento = tortas.acabamentos.find((a) => a.nome === escolha.acabamento);
    const recheiosComAcrescimo = escolha.recheios.filter((r) => recheioAdicional(tortas, r)).length;
    const opcionais = tortas.opcionais
        .filter((opcional) => escolha.opcionais.includes(opcional.nome))
        .reduce(
            (soma, opcional) => soma + (opcional.preco === null ? 0 : centavos(opcional.preco)),
            0,
        );

    return (
        centavos(tamanho.preco) +
        centavos(acabamento?.acrescimo ?? 0) +
        recheiosComAcrescimo * centavos(tamanho.acrescimoRecheio) +
        opcionais
    );
}

/** Preço de todas as tortas iguais (preço de uma × quantidade), em centavos. */
export function precoTortaCentavos(tortas: Tortas, escolha: EscolhaTorta): number | null {
    const unitario = precoUnitarioCentavos(tortas, escolha);
    return unitario === null ? null : unitario * escolha.quantidade;
}

/** Algum opcional marcado ainda está sem preço? */
export function temOpcionalACombinar(tortas: Tortas, escolha: EscolhaTorta): boolean {
    return tortas.opcionais.some(
        (opcional) => opcional.preco === null && escolha.opcionais.includes(opcional.nome),
    );
}

/** O que ainda falta escolher, na ordem da tela. Vazio = pronto. */
export function pendenciasTorta(tortas: Tortas, escolha: EscolhaTorta): string[] {
    const falta: string[] = [];
    if (!escolha.tamanhoId) falta.push('tamanho');

    const acabamentoOk =
        escolha.acabamento !== null &&
        acabamentoDisponivel(tortas, escolha.acabamento, escolha.tamanhoId);
    if (!acabamentoOk) falta.push('acabamento');

    if (!escolha.massa) falta.push('massa');

    const restam = tortas.quantidadeRecheios - escolha.recheios.length;
    if (restam > 0) falta.push(restam === 1 ? '1 recheio' : `${restam} recheios`);
    return falta;
}

/** Monta o item do pedido. Só deve ser chamado quando não há pendências. */
export function montarItemTorta(tortas: Tortas, escolha: EscolhaTorta, id: string): ItemPedido {
    const falta = pendenciasTorta(tortas, escolha);
    const tamanho = buscarTamanho(tortas, escolha.tamanhoId);
    if (falta.length > 0 || !tamanho) {
        throw new Error(`Falta escolher: ${falta.join(', ')}`);
    }

    const detalhes = [
        `Serve até ${tamanho.serveAte} pessoas`,
        `Acabamento: ${escolha.acabamento ?? ''}`,
        `Massa: ${escolha.massa ?? ''}`,
        `Recheios: ${juntarComE(escolha.recheios)}`,
    ];

    const opcionais = tortas.opcionais
        .filter((opcional) => escolha.opcionais.includes(opcional.nome))
        .map((opcional) =>
            opcional.preco === null ? `${opcional.nome} (valor a combinar)` : opcional.nome,
        );
    if (opcionais.length > 0) detalhes.push(`Opcionais: ${juntarComE(opcionais)}`);

    const observacao = escolha.observacao.trim();
    if (observacao) detalhes.push(`Obs.: ${observacao}`);

    const nome = `${tortas.nome} ${tamanho.nome}`;
    return {
        id,
        titulo: escolha.quantidade > 1 ? `${escolha.quantidade}× ${nome}` : nome,
        detalhes,
        valorCentavos: precoTortaCentavos(tortas, escolha),
    };
}
