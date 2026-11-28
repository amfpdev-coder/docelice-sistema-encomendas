/**
 * Ponto de entrada do cardápio: carrega os dados, desenha a página
 * e liga os montadores, o pedido e os efeitos.
 */
import './estilos/tokens.css';
import './estilos/base.css';
import './estilos/cardapio.css';
import './estilos/paineis.css';
import './estilos/efeitos.css';

import { ligarBarra } from './cardapio/barra';
import { elemento } from './cardapio/dom';
import { ativarInclinacao3D, ativarRevelar } from './cardapio/efeitos';
import { ativarReservaDeImagens } from './cardapio/imagens';
import { configurarFechamento } from './cardapio/montador-comum';
import { abrirMontadorDocinho } from './cardapio/montador-docinho';
import { abrirMontadorTorta } from './cardapio/montador-torta';
import { abrirMontadorPorUnidade } from './cardapio/montador-unidades';
import { configurarNavegacao } from './cardapio/navegacao';
import {
    mostrarDocinhos,
    mostrarInfos,
    mostrarLoja,
    mostrarPorUnidade,
    mostrarTortas,
} from './cardapio/pagina';
import { abrirSacola } from './cardapio/sacola';
import { Carrinho } from './dominio/carrinho';
import { carregarCardapio } from './servicos/carregar-cardapio';
import { armazenamentoDoNavegador } from './servicos/navegador';

ativarReservaDeImagens();
configurarNavegacao();

const montador = elemento<HTMLDialogElement>('#montador');
const sacola = elemento<HTMLDialogElement>('#carrinho');
configurarFechamento(montador);
configurarFechamento(sacola);

try {
    const cardapio = await carregarCardapio();
    const carrinho = new Carrinho(armazenamentoDoNavegador());

    mostrarLoja(cardapio);
    mostrarDocinhos(cardapio);
    mostrarTortas(cardapio);
    mostrarPorUnidade(cardapio);
    mostrarInfos(cardapio);
    ligarBarra(carrinho, cardapio);

    // Um único "ouvinte" na página: funciona para todos os botões, inclusive os criados depois
    document.addEventListener('click', (evento) => {
        const alvo = evento.target as HTMLElement;

        const produto = alvo.closest<HTMLElement>('[data-produto]')?.dataset.produto;
        if (produto === 'torta') abrirMontadorTorta(montador, cardapio, carrinho);
        else if (produto === 'docinhos') abrirMontadorDocinho(montador, cardapio, carrinho);
        else if (produto?.startsWith('unidade:')) {
            const item = cardapio.porUnidade.find((p) => `unidade:${p.id}` === produto);
            if (item) abrirMontadorPorUnidade(montador, item, carrinho);
        }

        if (alvo.closest('#barra-carrinho')) abrirSacola(sacola, cardapio, carrinho);
    });

    ativarInclinacao3D();
    ativarRevelar();
} catch (erro) {
    console.error(erro);
    elemento('#lista-docinhos').innerHTML =
        '<p class="erro">Não foi possível carregar o cardápio. Recarregue a página.</p>';
}
