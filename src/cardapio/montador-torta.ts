/**
 * Montador de tortas, direto na aba: quantas de cada aro ("− 0 +"), acabamento, massa, 2 recheios,
 * observação e opcionais. Acabamento, massa, recheios e opcionais valem para todas.
 */
import type { Carrinho } from '../dominio/carrinho';
import type { Cardapio } from '../dominio/cardapio';
import { centavos, formatarReais } from '../dominio/dinheiro';
import { totalUnidades } from '../dominio/docinhos';
import { juntarComE } from '../dominio/texto';
import {
    acabamentoDisponivel,
    acabamentoDoAro,
    arosEscolhidos,
    montarItensTorta,
    pendenciasTorta,
    precoMinimoTortas,
    precoTortasCentavos,
    temOpcionalACombinar,
    type EscolhaTorta,
} from '../dominio/tortas';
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

const reais = (valor: number) => formatarReais(centavos(valor));

/** Uma linha de escolha: texto à esquerda, preço (se tiver) e o marcador à direita. */
function linhaOpcao(
    tipo: 'radio' | 'checkbox',
    nome: string,
    valor: string,
    rotulo: string,
    { detalhe = '', precoHtml = '' } = {},
) {
    const caixa = tipo === 'checkbox' ? ' marcador--caixa' : '';
    return `
        <label class="opcao">
            <span class="opcao__texto">
                <span>${escapar(rotulo)}</span>
                <small data-detalhe>${detalhe}</small>
            </span>
            ${precoHtml ? `<span class="opcao__preco">${precoHtml}</span>` : ''}
            <input type="${tipo}" class="marcador${caixa}" name="${nome}" value="${escapar(valor)}" />
        </label>`;
}

export function mostrarMontadorTorta(
    area: HTMLElement,
    cardapio: Cardapio,
    carrinho: Carrinho,
): void {
    const tortas = cardapio.tortas;
    const maxRecheios = tortas.quantidadeRecheios;
    const quantidades = tortas.tamanhos.map(() => 0);

    const acrescimos = tortas.tamanhos.map((t) => t.acrescimoRecheio);
    const faixaAcrescimo = `+ ${reais(Math.min(...acrescimos))} a ${reais(Math.max(...acrescimos))}, conforme o aro`;

    // Cada aro com o seu "− 0 +", como os sabores dos docinhos
    const linhasTamanho = tortas.tamanhos
        .map(
            (t, i) => `
            <div class="opcao" data-linha="${i}">
                <span class="opcao__texto">
                    <span id="torta-aro-${i}">${escapar(t.nome)}</span>
                    <small>${reais(t.preco)} · Serve até ${t.serveAte} pessoas</small>
                </span>
                <div class="stepper stepper--vazio" role="group" aria-labelledby="torta-aro-${i}">
                    <button type="button" class="stepper__btn" data-menos="${i}" aria-label="Uma torta ${escapar(t.nome)} a menos">${ICONE_MENOS}</button>
                    <output class="stepper__valor" id="torta-qtd-${i}">0</output>
                    <button type="button" class="stepper__btn stepper__btn--mais" data-mais="${i}" aria-label="Uma torta ${escapar(t.nome)} a mais">${ICONE_MAIS}</button>
                </div>
            </div>`,
        )
        .join('');

    const linhasAcabamento = tortas.acabamentos
        .map((a) =>
            linhaOpcao('radio', 'acabamento', a.nome, a.nome, {
                precoHtml: a.acrescimo > 0 ? `+ ${reais(a.acrescimo)}` : '',
            }),
        )
        .join('');

    const linhasMassa = tortas.massas.map((m) => linhaOpcao('radio', 'massa', m, m)).join('');

    const linhasRecheio = tortas.recheios
        .map((r) => linhaOpcao('checkbox', 'recheio', r.nome, r.nome))
        .join('');

    const linhasOpcional = tortas.opcionais
        .map((o) =>
            linhaOpcao('checkbox', 'opcional', o.nome, o.nome, {
                detalhe: o.preco === null ? 'Valor a combinar' : '',
                precoHtml: o.preco === null ? '' : `+ ${reais(o.preco)}`,
            }),
        )
        .join('');

    area.innerHTML = `
        <div class="pagina-produto">
            ${topoProduto(
                tortas.nome,
                tortas.descricao,
                `<small>A partir de</small> ${reais(precoMinimoTortas(tortas))}`,
                tortas.imagem,
                'titulo-torta',
            )}

            <section class="grupo" aria-labelledby="torta-tamanho">
                ${cabecaGrupo('torta-tamanho', 'Tamanho', 'Escolha quantas quiser de cada aro', 'Obrigatório')}
                ${linhasTamanho}
            </section>

            <section class="grupo" role="radiogroup" aria-labelledby="torta-acabamento" aria-required="true">
                ${cabecaGrupo('torta-acabamento', 'Acabamento', 'Escolha 1 opção', 'Obrigatório')}
                ${linhasAcabamento}
            </section>

            <section class="grupo" role="radiogroup" aria-labelledby="torta-massa" aria-required="true">
                ${cabecaGrupo('torta-massa', 'Massa', 'Escolha 1 opção', 'Obrigatório')}
                ${linhasMassa}
            </section>

            <section class="grupo" role="group" aria-labelledby="torta-recheios">
                ${cabecaGrupo('torta-recheios', 'Recheios', `Escolha ${maxRecheios}`, `0/${maxRecheios}`)}
                ${linhasRecheio}
            </section>

            ${grupoObservacao('Ex.: festa de 1 aninho, tema safári, tons de verde', 'torta-obs')}

            <section class="grupo" role="group" aria-labelledby="torta-opcionais">
                ${cabecaGrupo('torta-opcionais', 'Opcionais', 'Escolha quantos quiser', 'Opcional')}
                ${linhasOpcional}
            </section>
        </div>
        ${rodapeProduto()}`;

    const lerObservacao = ligarObservacao(area);
    const botaoAdicionar = area.querySelector<HTMLButtonElement>('[data-adicionar]')!;
    const caixas = (nome: string) =>
        Array.from(area.querySelectorAll<HTMLInputElement>(`input[name="${nome}"]`));
    const radiosAcabamento = caixas('acabamento');
    const caixasRecheio = caixas('recheio');
    const caixasOpcional = caixas('opcional');

    const marcado = (nome: string) =>
        area.querySelector<HTMLInputElement>(`input[name="${nome}"]:checked`)?.value ?? null;
    const detalheDe = (caixa: HTMLInputElement) =>
        caixa.closest('.opcao')!.querySelector<HTMLElement>('[data-detalhe]')!;

    const escolhaAtual = (): EscolhaTorta => ({
        quantidades,
        acabamento: marcado('acabamento'),
        massa: marcado('massa'),
        recheios: caixasRecheio.filter((c) => c.checked).map((c) => c.value),
        opcionais: caixasOpcional.filter((c) => c.checked).map((c) => c.value),
        observacao: lerObservacao(),
    });

    function atualizar(): void {
        const aros = arosEscolhidos(tortas, quantidades);
        const total = totalUnidades(quantidades);

        quantidades.forEach((quantidade, i) => {
            area.querySelector(`#torta-qtd-${i}`)!.textContent = String(quantidade);
            area.querySelector(`[data-linha="${i}"] .stepper`)?.classList.toggle(
                'stepper--vazio',
                quantidade === 0,
            );
        });

        // Acabamento: bloqueado se nenhum aro escolhido aceita; avisa quando algum aro troca
        for (const radio of radiosAcabamento) {
            const disponivel = acabamentoDisponivel(tortas, radio.value, quantidades);
            radio.disabled = !disponivel;
            if (!disponivel) radio.checked = false;

            const trocam = aros.filter(
                ({ tamanho }) =>
                    acabamentoDoAro(tortas, radio.value, tamanho)?.nome !== radio.value,
            );
            const nomes = juntarComE(trocam.map(({ tamanho }) => tamanho.nome));
            const outro =
                trocam[0] && acabamentoDoAro(tortas, radio.value, trocam[0].tamanho)?.nome;
            detalheDe(radio).textContent =
                trocam.length === 0
                    ? ''
                    : disponivel
                      ? `O ${nomes} sai com ${outro ?? 'outro acabamento'}`
                      : `Não disponível no ${nomes}`;
        }

        // Recheios com acréscimo: mostra o valor de cada aro escolhido, sem chamar de "especial"
        const textoAcrescimo =
            aros.length === 0
                ? faixaAcrescimo
                : aros
                      .map(
                          ({ tamanho }) =>
                              `+ ${reais(tamanho.acrescimoRecheio)} no ${tamanho.nome}`,
                      )
                      .join(' · ');
        for (const caixa of caixasRecheio) {
            const recheio = tortas.recheios.find((r) => r.nome === caixa.value);
            detalheDe(caixa).textContent = recheio?.adicional ? textoAcrescimo : '';
        }

        const escolha = escolhaAtual();
        const recheiosCompletos = escolha.recheios.length >= maxRecheios;
        // Com os 2 recheios marcados, os outros ficam bloqueados
        for (const caixa of caixasRecheio) caixa.disabled = recheiosCompletos && !caixa.checked;

        marcarSelo(area, 'torta-tamanho', total > 0, 'Obrigatório');
        marcarSelo(area, 'torta-acabamento', escolha.acabamento !== null, 'Obrigatório');
        marcarSelo(area, 'torta-massa', escolha.massa !== null, 'Obrigatório');
        marcarSelo(
            area,
            'torta-recheios',
            recheiosCompletos,
            `${escolha.recheios.length}/${maxRecheios}`,
        );

        const falta = pendenciasTorta(tortas, escolha);
        area.querySelector('[data-status]')!.textContent =
            falta.length > 0
                ? `Falta escolher: ${falta.join(', ')}`
                : temOpcionalACombinar(tortas, escolha)
                  ? 'O valor dos opcionais é combinado pelo WhatsApp'
                  : '';

        area.querySelector('[data-total]')!.textContent =
            total > 0 ? formatarReais(precoTortasCentavos(tortas, escolha)) : '';
        botaoAdicionar.disabled = falta.length > 0;
    }

    area.querySelector('.pagina-produto')!.addEventListener('change', atualizar);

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
        for (const item of montarItensTorta(tortas, escolhaAtual(), novoId)) {
            carrinho.adicionar(item);
        }
        const total = totalUnidades(quantidades);
        // Desenha de novo, com tudo zerado
        mostrarMontadorTorta(area, cardapio, carrinho);
        avisar(total > 1 ? `${total} tortas adicionadas ao pedido` : 'Adicionado ao pedido');
    });

    atualizar();
}
