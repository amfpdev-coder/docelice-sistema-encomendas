/**
 * Montador de docinhos, direto na aba da categoria: sabores de 25 em 25
 * (cada um com seu preço), mínimo de 50 e opcionais.
 */
import type { Carrinho } from '../dominio/carrinho';
import type { Cardapio } from '../dominio/cardapio';
import { centavos, formatarReais } from '../dominio/dinheiro';
import {
    montarItemDocinhos,
    pendenciaDocinhos,
    totalUnidades,
    valorDocinhosCentavos,
    type EscolhaDocinhos,
} from '../dominio/docinhos';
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

/** "Sem acréscimo", "+ R$ 2,50 a cada 25" ou "+ R$ 15,00 valor único" */
function textoAcrescimo(acrescimo: number, aCada: number | null): string {
    if (acrescimo === 0) return 'Sem acréscimo';
    const valor = `+ ${formatarReais(centavos(acrescimo))}`;
    return aCada === null ? `${valor} valor único` : `${valor} a cada ${aCada}`;
}

export function mostrarMontadorDocinho(
    area: HTMLElement,
    cardapio: Cardapio,
    carrinho: Carrinho,
): void {
    const regras = cardapio.docinhos;
    const quantidades = regras.sabores.map(() => 0);
    let opcionais: string[] = [];

    const linhasSabores = regras.sabores
        .map(
            (sabor, i) => `
            <div class="opcao" data-linha="${i}">
                <span class="opcao__texto">
                    <span id="doc-sabor-${i}">${escapar(sabor.nome)}</span>
                    <small>${formatarReais(centavos(sabor.preco))} a unidade</small>
                </span>
                <div class="stepper stepper--vazio" role="group" aria-labelledby="doc-sabor-${i}">
                    <button type="button" class="stepper__btn" data-menos="${i}" aria-label="Menos ${regras.passo} de ${escapar(sabor.nome)}">${ICONE_MENOS}</button>
                    <output class="stepper__valor" id="doc-qtd-${i}">0</output>
                    <button type="button" class="stepper__btn stepper__btn--mais" data-mais="${i}" aria-label="Mais ${regras.passo} de ${escapar(sabor.nome)}">${ICONE_MAIS}</button>
                </div>
            </div>`,
        )
        .join('');

    const linhasOpcionais = regras.opcionais
        .map(
            (opcional) => `
            <label class="opcao">
                <span class="opcao__texto">
                    <span>${escapar(opcional.nome)}</span>
                    <small>${textoAcrescimo(opcional.acrescimo, opcional.aCada)}</small>
                </span>
                <input type="checkbox" class="marcador marcador--caixa" name="opcional" value="${escapar(opcional.nome)}" />
            </label>`,
        )
        .join('');

    area.innerHTML = `
        <div class="pagina-produto">
            ${topoProduto(regras.nome, regras.descricao, '', regras.imagem, 'titulo-docinhos')}

            <section class="grupo" aria-labelledby="doc-sabores">
                ${cabecaGrupo(
                    'doc-sabores',
                    'Escolha os sabores',
                    `De ${regras.passo} em ${regras.passo} · mínimo de ${regras.minimoTotal} no total`,
                    `0/${regras.minimoTotal}`,
                )}
                ${linhasSabores}
            </section>

            <section class="grupo" role="group" aria-labelledby="doc-opcionais">
                ${cabecaGrupo(
                    'doc-opcionais',
                    'Opcionais',
                    'Sem opcional, vai na forminha padrão rosa e marrom',
                    'Opcional',
                )}
                ${linhasOpcionais}
            </section>

            ${grupoObservacao(regras.sugestaoObservacao ?? 'Alguma preferência?', 'doc-obs')}
        </div>
        ${rodapeProduto()}`;

    const lerObservacao = ligarObservacao(area);
    const botaoAdicionar = area.querySelector<HTMLButtonElement>('[data-adicionar]')!;
    const caixasOpcionais = Array.from(
        area.querySelectorAll<HTMLInputElement>('input[name="opcional"]'),
    );

    const escolhaAtual = (): EscolhaDocinhos => ({
        quantidades,
        opcionais,
        observacao: lerObservacao(),
    });

    function atualizar(): void {
        const total = totalUnidades(quantidades);

        quantidades.forEach((quantidade, i) => {
            area.querySelector(`#doc-qtd-${i}`)!.textContent = String(quantidade);
            area.querySelector(`[data-linha="${i}"] .stepper`)?.classList.toggle(
                'stepper--vazio',
                quantidade === 0,
            );
        });

        marcarSelo(
            area,
            'doc-sabores',
            total >= regras.minimoTotal,
            `${total}/${regras.minimoTotal}`,
        );

        const pendencia = pendenciaDocinhos(regras, escolhaAtual());
        let status = pendencia ?? '';
        if (!pendencia && opcionais.length > 0) {
            status = 'Escreva o tema e as cores da festa na observação';
        }
        area.querySelector('[data-status]')!.textContent = status;
        area.querySelector('[data-total]')!.textContent = total
            ? formatarReais(valorDocinhosCentavos(regras, escolhaAtual()))
            : '';
        botaoAdicionar.disabled = pendencia !== null;
    }

    area.querySelectorAll<HTMLButtonElement>('[data-mais]').forEach((botao) => {
        botao.addEventListener('click', () => {
            const i = Number(botao.dataset.mais);
            quantidades[i] = (quantidades[i] ?? 0) + regras.passo;
            atualizar();
        });
    });

    area.querySelectorAll<HTMLButtonElement>('[data-menos]').forEach((botao) => {
        botao.addEventListener('click', () => {
            const i = Number(botao.dataset.menos);
            quantidades[i] = Math.max(0, (quantidades[i] ?? 0) - regras.passo);
            atualizar();
            // Se zerou, o "−" some: o foco volta para o "+"
            if (quantidades[i] === 0)
                area.querySelector<HTMLElement>(`[data-mais="${i}"]`)?.focus();
        });
    });

    for (const caixa of caixasOpcionais) {
        caixa.addEventListener('change', () => {
            // Mantém os opcionais na ordem do cardápio
            opcionais = caixasOpcionais.filter((c) => c.checked).map((c) => c.value);
            atualizar();
        });
    }

    botaoAdicionar.addEventListener('click', () => {
        carrinho.adicionar(montarItemDocinhos(regras, escolhaAtual(), novoId()));
        // Desenha de novo, com tudo zerado, pronto para outro pedido
        mostrarMontadorDocinho(area, cardapio, carrinho);
        avisar('Adicionado ao pedido');
    });

    atualizar();
}
