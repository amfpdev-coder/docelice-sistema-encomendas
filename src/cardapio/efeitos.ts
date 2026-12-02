/**
 * Efeitos visuais:
 * - capa do topo que sobe e some ao rolar (ou ao tocar nela)
 * - itens entrando com movimento conforme a página rola
 * Os movimentos são desligados para quem pediu ao celular para reduzir movimento.
 * (A inclinação 3D das fotos foi tirada: as fotos ficam paradas.)
 */
import { movimentoReduzido } from '../servicos/navegador';

// ===== Capa do topo =====

export function ativarCapa(): void {
    const capa = document.querySelector<HTMLElement>('.loja__capa');
    const info = document.querySelector<HTMLElement>('.loja__info');
    if (!capa || !info) return;

    // Tocar na capa: a página sobe direto até o bloco branco com o logo
    capa.addEventListener('click', () => {
        window.scrollTo({
            top: info.getBoundingClientRect().top + window.scrollY,
            behavior: movimentoReduzido() ? 'auto' : 'smooth',
        });
    });

    if (movimentoReduzido()) return;

    // Ao rolar, passa a distância rolada para o CSS, que faz a capa descer devagar e sumir.
    // requestAnimationFrame: no máximo uma vez por quadro, sem pesar a rolagem
    let quadroPedido = false;
    window.addEventListener(
        'scroll',
        () => {
            if (quadroPedido) return;
            quadroPedido = true;
            requestAnimationFrame(() => {
                quadroPedido = false;
                const rolagem = Math.min(window.scrollY, capa.offsetHeight);
                capa.style.setProperty('--rolagem', String(rolagem));
            });
        },
        { passive: true },
    );
}

// ===== Entrada ao rolar =====

export function ativarRevelar(): void {
    const itens = document.querySelectorAll<HTMLElement>('[data-revelar]');
    if (movimentoReduzido() || !('IntersectionObserver' in window)) {
        itens.forEach((el) => el.classList.add('revelado'));
        return;
    }
    const observador = new IntersectionObserver(
        (entradas) => {
            for (const entrada of entradas) {
                if (!entrada.isIntersecting) continue;
                entrada.target.classList.add('revelado');
                observador.unobserve(entrada.target);
            }
        },
        { threshold: 0.12 },
    );
    itens.forEach((el) => observador.observe(el));
}
