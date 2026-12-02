/**
 * Montador dos produtos vendidos de 1 em 1 (bolo vulcão, palha italiana), direto na aba:
 * sabores com "− 0 +", total na hora e observação.
 */
import type { Carrinho } from '../dominio/carrinho';
import type { Cardapio, ProdutoPorUnidade } from '../dominio/cardapio';
import { centavos, formatarReais } from '../dominio/dinheiro';
import { totalUnidades } from '../dominio/docinhos';
import {
    montarItemPorUnidade,
    pendenciaPorUnidade,
    valorPorUnidadeCentavos,
    type EscolhaPorUnidade,
} from '../dominio/unidades';
import { novoId } from '../servicos/navegador';
import { avisar } from './aviso';
import { escapar } from './dom';
import { ICONE_MAIS, ICONE_MENOS } from './icones';
import {
    cabecaGrupo,
    grupoObservacao,
    ligarObservacao,
    marcarSelo,
    rodapeProduto,
    topoProduto,
} from './montador-comum';

/** Coloca cada produto por unidade na seção indicada em `secao` no cardapio.json. */
export function mostrarProdutosPorUnidade(cardapio: Cardapio, carrinho: Carrinho): void {
    for (const produto of cardapio.porUnidade) {
        const lista = document.querySelector<HTMLElement>(produto.secao);
        if (!lista) continue; // a seção ainda não existe na página

        const area = document.createElement('div');
        lista.append(area);
        mostrarMontadorPorUnidade(area, produto, carrinho);
    }
}

function mostrarMontadorPorUnidade(
    area: HTMLElement,
    produto: ProdutoPorUnidade,
    carrinho: Carrinho,
): void {
    const quantidades = produto.sabores.map(() => 0);
    const umSabor = produto.sabores.length === 1;
    // Começo dos ids deste produto, para não repetir com os outros da página
    const p = `un-${produto.id}`;

    const linhasSabores = produto.sabores
        .map((sabor, i) => {
            const preco = `${formatarReais(centavos(sabor.preco))} cada`;
            // Ex.: "Massa de chocolate · R$ 45,00 cada" ou só "R$ 7,00 cada"
            const linhaPequena = sabor.detalhe ? `${escapar(sabor.detalhe)} · ${preco}` : preco;
            return `
            <div class="opcao" data-linha="${i}">
                <span class="opcao__texto">
                    <span id="${p}-sabor-${i}">${escapar(sabor.nome)}</span>
                    <small>${linhaPequena}</small>
                </span>
                <div class="stepper stepper--vazio" role="group" aria-labelledby="${p}-sabor-${i}">
                    <button type="button" class="stepper__btn" data-menos="${i}" aria-label="Menos 1 de ${escapar(sabor.nome)}">${ICONE_MENOS}</button>
                    <output class="stepper__valor" id="${p}-qtd-${i}">0</output>
                    <button type="button" class="stepper__btn stepper__btn--mais" data-mais="${i}" aria-label="Mais 1 de ${escapar(sabor.nome)}">${ICONE_MAIS}</button>
                </div>
            </div>`;
        })
        .join('');

    area.innerHTML = `
        <div class="pagina-produto">
            ${topoProduto(produto.nome, produto.descricao, '', produto.imagem, `titulo-${produto.id}`)}

            <section class="grupo" aria-labelledby="${p}-sabores">
                ${cabecaGrupo(
                    `${p}-sabores`,
                    produto.tituloEscolha ?? (umSabor ? 'Quantidade' : 'Escolha os sabores'),
                    produto.minimo > 1
                        ? `Mínimo de ${produto.minimo} no total`
                        : 'Escolha quantos quiser',
                    'Obrigatório',
                )}
                ${linhasSabores}
            </section>

            ${grupoObservacao(produto.sugestaoObservacao ?? 'Alguma preferência?', `${p}-obs`)}
        </div>
        ${rodapeProduto()}`;

    const lerObservacao = ligarObservacao(area);
    const botaoAdicionar = area.querySelector<HTMLButtonElement>('[data-adicionar]')!;

    const escolhaAtual = (): EscolhaPorUnidade => ({
        quantidades,
        observacao: lerObservacao(),
    });

    function atualizar(): void {
        const total = totalUnidades(quantidades);

        quantidades.forEach((quantidade, i) => {
            area.querySelector(`#${p}-qtd-${i}`)!.textContent = String(quantidade);
            area.querySelector(`[data-linha="${i}"] .stepper`)?.classList.toggle(
                'stepper--vazio',
                quantidade === 0,
            );
        });

        const pendencia = pendenciaPorUnidade(produto, escolhaAtual());
        marcarSelo(
            area,
            `${p}-sabores`,
            pendencia === null,
            total > 0 ? `${total} unid.` : 'Obrigatório',
        );
        area.querySelector('[data-status]')!.textContent = total > 0 ? (pendencia ?? '') : '';
        area.querySelector('[data-total]')!.textContent = total
            ? formatarReais(valorPorUnidadeCentavos(produto, quantidades))
            : '';
        botaoAdicionar.disabled = pendencia !== null;
    }

    area.querySelectorAll<HTMLButtonElement>('[data-mais]').forEach((botao) => {
        botao.addEventListener('click', () => {
            const i = Number(botao.dataset.mais);
            quantidades[i] = (quantidades[i] ?? 0) + 1;
            atualizar();
        });
    });

    area.querySelectorAll<HTMLButtonElement>('[data-menos]').forEach((botao) => {
        botao.addEventListener('click', () => {
            const i = Number(botao.dataset.menos);
            quantidades[i] = Math.max(0, (quantidades[i] ?? 0) - 1);
            atualizar();
            // Se zerou, o "−" some: o foco volta para o "+"
            if (quantidades[i] === 0)
                area.querySelector<HTMLElement>(`[data-mais="${i}"]`)?.focus();
        });
    });

    botaoAdicionar.addEventListener('click', () => {
        carrinho.adicionar(montarItemPorUnidade(produto, escolhaAtual(), novoId()));
        // Desenha de novo, com tudo zerado
        mostrarMontadorPorUnidade(area, produto, carrinho);
        avisar('Adicionado ao pedido');
    });

    atualizar();
}
