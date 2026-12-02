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
import { ativarCapa, ativarRevelar } from './cardapio/efeitos';
import { ativarReservaDeImagens } from './cardapio/imagens';
import { configurarFechamento } from './cardapio/montador-comum';
import { mostrarMontadorDocinho } from './cardapio/montador-docinho';
import { mostrarMontadorTorta } from './cardapio/montador-torta';
import { mostrarProdutosPorUnidade } from './cardapio/montador-unidades';
import { configurarNavegacao } from './cardapio/navegacao';
import { mostrarInfos, mostrarLoja } from './cardapio/pagina';
import { abrirSacola } from './cardapio/sacola';
import { Carrinho } from './dominio/carrinho';
import { carregarCardapio } from './servicos/carregar-cardapio';
import { armazenamentoDoNavegador } from './servicos/navegador';

ativarReservaDeImagens();
ativarCapa();
configurarNavegacao();

const sacola = elemento<HTMLDialogElement>('#carrinho');
configurarFechamento(sacola);

try {
    const cardapio = await carregarCardapio();
    const carrinho = new Carrinho(armazenamentoDoNavegador());

    mostrarLoja(cardapio);
    mostrarMontadorDocinho(elemento('#lista-docinhos'), cardapio, carrinho);
    mostrarMontadorTorta(elemento('#lista-torta'), cardapio, carrinho);
    mostrarProdutosPorUnidade(cardapio, carrinho);
    mostrarInfos(cardapio);
    ligarBarra(carrinho, cardapio);

    // Barra "Ver pedido" abre a sacola
    document.addEventListener('click', (evento) => {
        const alvo = evento.target as HTMLElement;
        if (alvo.closest('#barra-carrinho')) abrirSacola(sacola, cardapio, carrinho);
    });

    ativarRevelar();
} catch (erro) {
    console.error(erro);
    elemento('#lista-docinhos').innerHTML =
        '<p class="erro">Não foi possível carregar o cardápio. Recarregue a página.</p>';
}
