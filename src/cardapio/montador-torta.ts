/** Montador de tortas: tamanho, acabamento, massa, 2 recheios, observação, opcionais e quantidade. */
import type { Carrinho } from '../dominio/carrinho';
import type { Cardapio } from '../dominio/cardapio';
import { centavos, formatarReais } from '../dominio/dinheiro';
import {
    acabamentoDisponivel,
    buscarTamanho,
    montarItemTorta,
    pendenciasTorta,
    precoMinimoTortas,
    precoTortaCentavos,
    temOpcionalACombinar,
    type EscolhaTorta,
} from '../dominio/tortas';
import { novoId } from '../servicos/navegador';
import { avisar } from './aviso';
import { escapar } from './dom';
import {
    abrirPainel,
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

export function abrirMontadorTorta(
    painel: HTMLDialogElement,
    cardapio: Cardapio,
    carrinho: Carrinho,
): void {
    const tortas = cardapio.tortas;
    const maxRecheios = tortas.quantidadeRecheios;
    let quantidade = 1;

    const acrescimos = tortas.tamanhos.map((t) => t.acrescimoRecheio);
    const faixaAcrescimo = `+ ${reais(Math.min(...acrescimos))} a ${reais(Math.max(...acrescimos))}, conforme o aro`;

    const linhasTamanho = tortas.tamanhos
        .map((t) =>
            linhaOpcao('radio', 'tamanho', t.id, t.nome, {
                detalhe: `Serve até ${t.serveAte} pessoas`,
                precoHtml: reais(t.preco),
            }),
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

    painel.innerHTML = `
        <div class="sheet__corpo">
            ${topoProduto(
                tortas.nome,
                tortas.descricao,
                `<small>A partir de</small> ${reais(precoMinimoTortas(tortas))}`,
                tortas.imagem,
            )}

            <section class="grupo" role="radiogroup" aria-labelledby="g-tamanho" aria-required="true">
                ${cabecaGrupo('g-tamanho', 'Tamanho', 'Escolha 1 opção', 'Obrigatório')}
                ${linhasTamanho}
            </section>

            <section class="grupo" role="radiogroup" aria-labelledby="g-acabamento" aria-required="true">
                ${cabecaGrupo('g-acabamento', 'Acabamento', 'Escolha 1 opção', 'Obrigatório')}
                ${linhasAcabamento}
            </section>

            <section class="grupo" role="radiogroup" aria-labelledby="g-massa" aria-required="true">
                ${cabecaGrupo('g-massa', 'Massa', 'Escolha 1 opção', 'Obrigatório')}
                ${linhasMassa}
            </section>

            <section class="grupo" role="group" aria-labelledby="g-recheios">
                ${cabecaGrupo('g-recheios', 'Recheios', `Escolha ${maxRecheios}`, `0/${maxRecheios}`)}
                ${linhasRecheio}
            </section>

            ${grupoObservacao('Ex.: escrever "Parabéns, Ana"')}

            <section class="grupo" role="group" aria-labelledby="g-opcionais">
                ${cabecaGrupo('g-opcionais', 'Opcionais', 'Escolha quantos quiser', 'Opcional')}
                ${linhasOpcional}
            </section>
        </div>
        ${rodapeProduto(true)}`;

    const lerObservacao = ligarObservacao(painel);
    const botaoAdicionar = painel.querySelector<HTMLButtonElement>('[data-adicionar]')!;
    const botaoMenos = painel.querySelector<HTMLButtonElement>('[data-qtd-menos]')!;
    const caixas = (nome: string) =>
        Array.from(painel.querySelectorAll<HTMLInputElement>(`input[name="${nome}"]`));
    const radiosAcabamento = caixas('acabamento');
    const caixasRecheio = caixas('recheio');
    const caixasOpcional = caixas('opcional');

    const marcado = (nome: string) =>
        painel.querySelector<HTMLInputElement>(`input[name="${nome}"]:checked`)?.value ?? null;
    const detalheDe = (caixa: HTMLInputElement) =>
        caixa.closest('.opcao')!.querySelector<HTMLElement>('[data-detalhe]')!;

    const escolhaAtual = (): EscolhaTorta => ({
        tamanhoId: marcado('tamanho'),
        acabamento: marcado('acabamento'),
        massa: marcado('massa'),
        recheios: caixasRecheio.filter((c) => c.checked).map((c) => c.value),
        opcionais: caixasOpcional.filter((c) => c.checked).map((c) => c.value),
        observacao: lerObservacao(),
        quantidade,
    });

    function atualizar(): void {
        const tamanhoId = marcado('tamanho');
        const tamanho = buscarTamanho(tortas, tamanhoId);

        // Acabamento bloqueado neste aro (ex.: Chantininho no Aro 14): fica apagado e desmarcado
        for (const radio of radiosAcabamento) {
            const disponivel = acabamentoDisponivel(tortas, radio.value, tamanhoId);
            radio.disabled = !disponivel;
            if (!disponivel) radio.checked = false;
            detalheDe(radio).textContent =
                disponivel || !tamanho ? '' : `Não disponível no ${tamanho.nome}`;
        }

        // Recheios com acréscimo: mostra o valor do aro escolhido, sem chamar de "especial"
        for (const caixa of caixasRecheio) {
            const recheio = tortas.recheios.find((r) => r.nome === caixa.value);
            detalheDe(caixa).textContent = !recheio?.adicional
                ? ''
                : tamanho
                  ? `+ ${reais(tamanho.acrescimoRecheio)} no ${tamanho.nome}`
                  : faixaAcrescimo;
        }

        const escolha = escolhaAtual();
        const recheiosCompletos = escolha.recheios.length >= maxRecheios;
        // Com os 2 recheios marcados, os outros ficam bloqueados
        for (const caixa of caixasRecheio) caixa.disabled = recheiosCompletos && !caixa.checked;

        marcarSelo(painel, 'g-tamanho', escolha.tamanhoId !== null, 'Obrigatório');
        marcarSelo(painel, 'g-acabamento', escolha.acabamento !== null, 'Obrigatório');
        marcarSelo(painel, 'g-massa', escolha.massa !== null, 'Obrigatório');
        marcarSelo(
            painel,
            'g-recheios',
            recheiosCompletos,
            `${escolha.recheios.length}/${maxRecheios}`,
        );

        const falta = pendenciasTorta(tortas, escolha);
        painel.querySelector('[data-status]')!.textContent =
            falta.length > 0
                ? `Falta escolher: ${falta.join(', ')}`
                : temOpcionalACombinar(tortas, escolha)
                  ? 'O valor dos opcionais é combinado pelo WhatsApp'
                  : '';

        const preco = precoTortaCentavos(tortas, escolha);
        painel.querySelector('[data-total]')!.textContent =
            preco === null ? '' : formatarReais(preco);
        painel.querySelector('[data-qtd]')!.textContent = String(quantidade);
        botaoMenos.disabled = quantidade <= 1;
        botaoAdicionar.disabled = falta.length > 0;
    }

    painel.querySelector('.sheet__corpo')!.addEventListener('change', atualizar);

    botaoMenos.addEventListener('click', () => {
        quantidade = Math.max(1, quantidade - 1);
        atualizar();
    });
    painel.querySelector('[data-qtd-mais]')!.addEventListener('click', () => {
        quantidade += 1;
        atualizar();
    });

    botaoAdicionar.addEventListener('click', () => {
        carrinho.adicionar(montarItemTorta(tortas, escolhaAtual(), novoId()));
        painel.close();
        avisar(
            quantidade > 1 ? `${quantidade} tortas adicionadas ao pedido` : 'Adicionado ao pedido',
        );
    });

    atualizar();
    abrirPainel(painel);
}
