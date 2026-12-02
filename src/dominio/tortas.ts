/**
 * Regras das tortas.
 * A cliente escolhe quantas tortas quer de cada aro. Acabamento, massa, recheios e
 * opcionais valem para todas as tortas daquela vez.
 * Preço de uma torta = base do aro + acabamento + acréscimo de cada recheio adicional + opcionais.
 */

import type { Cardapio, TamanhoTorta } from './cardapio';
import { centavos } from './dinheiro';
import type { ItemPedido } from './pedido';
import { juntarComE } from './texto';

type Tortas = Cardapio['tortas'];
type Acabamento = Tortas['acabamentos'][number];

/** O que a cliente escolheu no montador de torta. */
export interface EscolhaTorta {
    /** Quantas tortas de cada aro, na ordem do cardápio. Ex.: [1, 2, 0, 0] */
    quantidades: readonly number[];
    acabamento: string | null;
    massa: string | null;
    recheios: readonly string[];
    opcionais: readonly string[];
    observacao: string;
}

/** Um aro com pelo menos 1 torta escolhida. */
export interface AroEscolhido {
    tamanho: TamanhoTorta;
    quantidade: number;
}

/** Menor preço base entre os aros: o "a partir de" do card, em reais. */
export function precoMinimoTortas(tortas: Tortas): number {
    return Math.min(...tortas.tamanhos.map((tamanho) => tamanho.preco));
}

/** Só os aros com pelo menos 1 torta. */
export function arosEscolhidos(tortas: Tortas, quantidades: readonly number[]): AroEscolhido[] {
    return tortas.tamanhos
        .map((tamanho, i) => ({ tamanho, quantidade: quantidades[i] ?? 0 }))
        .filter(({ quantidade }) => quantidade > 0);
}

function aroAceita(tamanho: TamanhoTorta, acabamento: Acabamento): boolean {
    return !acabamento.bloqueadoEm.includes(tamanho.id);
}

/**
 * O acabamento pode ser marcado?
 * Sem aro escolhido, pode. Com aros escolhidos, pelo menos um deles precisa aceitar.
 * Ex.: só Aro 14 → Chantininho bloqueado. Aro 14 + Aro 20 → Chantininho liberado.
 */
export function acabamentoDisponivel(
    tortas: Tortas,
    nome: string,
    quantidades: readonly number[],
): boolean {
    const acabamento = tortas.acabamentos.find((a) => a.nome === nome);
    if (!acabamento) return false;

    const aros = arosEscolhidos(tortas, quantidades);
    return aros.length === 0 || aros.some(({ tamanho }) => aroAceita(tamanho, acabamento));
}

/**
 * O acabamento com que a torta deste aro sai.
 * Se o aro não aceita o que foi marcado, usa o primeiro que ele aceita.
 * Ex.: Chantininho marcado → o Aro 14 sai com Acetato.
 */
export function acabamentoDoAro(
    tortas: Tortas,
    marcado: string | null,
    tamanho: TamanhoTorta,
): Acabamento | undefined {
    const acabamento = tortas.acabamentos.find((a) => a.nome === marcado);
    if (!acabamento || aroAceita(tamanho, acabamento)) return acabamento;
    return tortas.acabamentos.find((a) => aroAceita(tamanho, a));
}

/** O recheio soma o acréscimo do aro? */
export function recheioAdicional(tortas: Tortas, nome: string): boolean {
    return tortas.recheios.some((recheio) => recheio.nome === nome && recheio.adicional);
}

/** Preço de UMA torta deste aro, em centavos. Opcionais "a combinar" não entram. */
export function precoUnitarioCentavos(
    tortas: Tortas,
    escolha: EscolhaTorta,
    tamanho: TamanhoTorta,
): number {
    const acabamento = acabamentoDoAro(tortas, escolha.acabamento, tamanho);
    const recheiosComAcrescimo = escolha.recheios.filter((r) => recheioAdicional(tortas, r)).length;
    const opcionais = tortas.opcionais
        .filter((opcional) => escolha.opcionais.includes(opcional.nome))
        .reduce((soma, opcional) => soma + centavos(opcional.preco ?? 0), 0);

    return (
        centavos(tamanho.preco) +
        centavos(acabamento?.acrescimo ?? 0) +
        recheiosComAcrescimo * centavos(tamanho.acrescimoRecheio) +
        opcionais
    );
}

/** Preço de todas as tortas escolhidas, em centavos. Sem nenhuma torta, é 0. */
export function precoTortasCentavos(tortas: Tortas, escolha: EscolhaTorta): number {
    return arosEscolhidos(tortas, escolha.quantidades).reduce(
        (soma, { tamanho, quantidade }) =>
            soma + quantidade * precoUnitarioCentavos(tortas, escolha, tamanho),
        0,
    );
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
    if (arosEscolhidos(tortas, escolha.quantidades).length === 0) falta.push('tamanho');

    const acabamentoOk =
        escolha.acabamento !== null &&
        acabamentoDisponivel(tortas, escolha.acabamento, escolha.quantidades);
    if (!acabamentoOk) falta.push('acabamento');

    if (!escolha.massa) falta.push('massa');

    const restam = tortas.quantidadeRecheios - escolha.recheios.length;
    if (restam > 0) falta.push(restam === 1 ? '1 recheio' : `${restam} recheios`);
    return falta;
}

/**
 * Monta os itens do pedido: um para cada aro escolhido.
 * Só deve ser chamado quando não há pendências. `gerarId` cria um id novo para cada item.
 */
export function montarItensTorta(
    tortas: Tortas,
    escolha: EscolhaTorta,
    gerarId: () => string,
): ItemPedido[] {
    const falta = pendenciasTorta(tortas, escolha);
    if (falta.length > 0) throw new Error(`Falta escolher: ${falta.join(', ')}`);

    const opcionais = tortas.opcionais
        .filter((opcional) => escolha.opcionais.includes(opcional.nome))
        .map((opcional) =>
            opcional.preco === null ? `${opcional.nome} (valor a combinar)` : opcional.nome,
        );
    const observacao = escolha.observacao.trim();

    return arosEscolhidos(tortas, escolha.quantidades).map(({ tamanho, quantidade }) => {
        const acabamento = acabamentoDoAro(tortas, escolha.acabamento, tamanho);
        const nome = `${tortas.nome} ${tamanho.nome} · ${acabamento?.nome ?? ''}`;

        const detalhes = [
            `Serve até ${tamanho.serveAte} pessoas`,
            `Massa: ${escolha.massa ?? ''}`,
            `Recheios: ${juntarComE(escolha.recheios)}`,
        ];
        if (opcionais.length > 0) detalhes.push(`Opcionais: ${juntarComE(opcionais)}`);
        if (observacao) detalhes.push(`Obs.: ${observacao}`);

        return {
            id: gerarId(),
            titulo: quantidade > 1 ? `${quantidade}× ${nome}` : nome,
            detalhes,
            valorCentavos: quantidade * precoUnitarioCentavos(tortas, escolha, tamanho),
        };
    });
}
