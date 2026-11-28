/** Montador dos produtos vendidos de 1 em 1 (bolo vulcão, palha italiana): sabores com "+/−". */
import type { Carrinho } from '../dominio/carrinho';
import type { ProdutoPorUnidade } from '../dominio/cardapio';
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
    abrirPainel,
    cabecaGrupo,
    grupoObservacao,
    ligarObservacao,
    marcarSelo,
    rodapeProduto,
    topoProduto,
} from './montador-comum';

export function abrirMontadorPorUnidade(
    painel: HTMLDialogElement,
    produto: ProdutoPorUnidade,
    carrinho: Carrinho,
): void {
    const quantidades = produto.sabores.map(() => 0);
    const umSabor = produto.sabores.length === 1;

    const linhasSabores = produto.sabores
        .map((sabor, i) => {
            const preco = `${formatarReais(centavos(sabor.preco))} cada`;
            // Ex.: "Massa de chocolate · R$ 45,00 cada" ou só "R$ 7,00 cada"
            const linhaPequena = sabor.detalhe ? `${escapar(sabor.detalhe)} · ${preco}` : preco;
            return `
            <div class="opcao" data-linha="${i}">
                <span class="opcao__texto">
                    <span id="sabor-${i}">${escapar(sabor.nome)}</span>
                    <small>${linhaPequena}</small>
                </span>
                <div class="stepper stepper--vazio" role="group" aria-labelledby="sabor-${i}">
                    <button type="button" class="stepper__btn" data-menos="${i}" aria-label="Menos 1 de ${escapar(sabor.nome)}">${ICONE_MENOS}</button>
                    <output class="stepper__valor" id="qtd-${i}">0</output>
                    <button type="button" class="stepper__btn stepper__btn--mais" data-mais="${i}" aria-label="Mais 1 de ${escapar(sabor.nome)}">${ICONE_MAIS}</button>
                </div>
            </div>`;
        })
        .join('');

    painel.innerHTML = `
        <div class="sheet__corpo">
            ${topoProduto(produto.nome, produto.descricao, '', produto.imagem)}

            <section class="grupo" aria-labelledby="g-sabores">
                ${cabecaGrupo(
                    'g-sabores',
                    umSabor ? 'Quantidade' : 'Escolha os sabores',
                    produto.minimo > 1
                        ? `Mínimo de ${produto.minimo} no total`
                        : 'Escolha quantos quiser',
                    'Obrigatório',
                )}
                ${linhasSabores}
            </section>

            ${grupoObservacao('Alguma preferência?')}
        </div>
        ${rodapeProduto()}`;

    const lerObservacao = ligarObservacao(painel);
    const botaoAdicionar = painel.querySelector<HTMLButtonElement>('[data-adicionar]')!;

    const escolhaAtual = (): EscolhaPorUnidade => ({
        quantidades,
        observacao: lerObservacao(),
    });

    function atualizar(): void {
        const total = totalUnidades(quantidades);

        quantidades.forEach((quantidade, i) => {
            painel.querySelector(`#qtd-${i}`)!.textContent = String(quantidade);
            painel
                .querySelector(`[data-linha="${i}"] .stepper`)
                ?.classList.toggle('stepper--vazio', quantidade === 0);
        });

        const pendencia = pendenciaPorUnidade(produto, escolhaAtual());
        marcarSelo(
            painel,
            'g-sabores',
            pendencia === null,
            total > 0 ? `${total} unid.` : 'Obrigatório',
        );
        painel.querySelector('[data-status]')!.textContent = total > 0 ? (pendencia ?? '') : '';
        painel.querySelector('[data-total]')!.textContent = total
            ? formatarReais(valorPorUnidadeCentavos(produto, quantidades))
            : '';
        botaoAdicionar.disabled = pendencia !== null;
    }

    painel.querySelectorAll<HTMLButtonElement>('[data-mais]').forEach((botao) => {
        botao.addEventListener('click', () => {
            const i = Number(botao.dataset.mais);
            quantidades[i] = (quantidades[i] ?? 0) + 1;
            atualizar();
        });
    });

    painel.querySelectorAll<HTMLButtonElement>('[data-menos]').forEach((botao) => {
        botao.addEventListener('click', () => {
            const i = Number(botao.dataset.menos);
            quantidades[i] = Math.max(0, (quantidades[i] ?? 0) - 1);
            atualizar();
            // Se zerou, o "−" some: o foco volta para o "+"
            if (quantidades[i] === 0)
                painel.querySelector<HTMLElement>(`[data-mais="${i}"]`)?.focus();
        });
    });

    botaoAdicionar.addEventListener('click', () => {
        carrinho.adicionar(montarItemPorUnidade(produto, escolhaAtual(), novoId()));
        painel.close();
        avisar('Adicionado ao pedido');
    });

    atualizar();
    abrirPainel(painel);
}
