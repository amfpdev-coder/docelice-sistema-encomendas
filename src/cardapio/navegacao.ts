/**
 * Abas do cardápio: cada aba mostra uma categoria por vez, e as outras ficam escondidas.
 * A barra de abas desliza sozinha para a aba escolhida ficar à vista, como no iFood.
 */
import { movimentoReduzido } from '../servicos/navegador';
import { elemento } from './dom';

export function configurarNavegacao(): void {
    const barraAbas = elemento('.abas');
    const abas = Array.from(barraAbas.querySelectorAll<HTMLAnchorElement>('.aba'));
    const comoRolar = (): ScrollBehavior => (movimentoReduzido() ? 'auto' : 'smooth');

    function abrir(aba: HTMLAnchorElement): void {
        for (const outra of abas) {
            const ativa = outra === aba;
            outra.classList.toggle('ativa', ativa);
            outra.setAttribute('aria-selected', String(ativa));
            // Só a aba aberta entra no Tab do teclado; as outras são alcançadas pelas setas
            outra.tabIndex = ativa ? 0 : -1;
            const secao = document.querySelector<HTMLElement>(outra.hash);
            if (secao) secao.hidden = !ativa;
        }

        // A barra desliza para a aba ficar no meio da tela
        barraAbas.scrollTo({
            left: aba.offsetLeft - (barraAbas.clientWidth - aba.offsetWidth) / 2,
            behavior: comoRolar(),
        });

        // Se a página já tinha descido, volta para o começo da categoria, logo abaixo das abas
        const comecoCategoria =
            elemento('.conteudo').getBoundingClientRect().top +
            window.scrollY -
            barraAbas.offsetHeight;
        if (window.scrollY > comecoCategoria) {
            window.scrollTo({ top: comecoCategoria, behavior: comoRolar() });
        }
    }

    abas.forEach((aba, i) => {
        aba.addEventListener('click', (evento) => {
            evento.preventDefault(); // não pula até a seção: só troca a categoria
            abrir(aba);
            history.replaceState(null, '', aba.hash);
        });

        // Setas ← e → passam de uma aba para outra (padrão de abas para teclado)
        aba.addEventListener('keydown', (evento) => {
            const passo = evento.key === 'ArrowRight' ? 1 : evento.key === 'ArrowLeft' ? -1 : 0;
            if (passo === 0) return;
            evento.preventDefault();
            const proxima = abas[(i + passo + abas.length) % abas.length]!;
            abrir(proxima);
            proxima.focus();
            history.replaceState(null, '', proxima.hash);
        });
    });

    // Link com #secao-... no endereço (ex.: #secao-infos) já abre na categoria certa
    const inicial = abas.find((aba) => aba.hash === location.hash) ?? abas[0];
    if (inicial) abrir(inicial);
}
