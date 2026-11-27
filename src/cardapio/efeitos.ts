/**
 * Etapa 10.6: efeitos visuais.
 * - inclinação 3D das fotos, acompanhando o mouse ou o giroscópio do celular
 * - itens entrando com movimento conforme a página rola
 * Tudo é desligado para quem pediu ao celular para reduzir movimento.
 */
import { movimentoReduzido } from '../servicos/navegador';

// ===== Inclinação 3D =====

function inclinar(el: HTMLElement, x: number, y: number): void {
    // x e y vão de -1 a 1
    const MAX = 10; // graus
    el.style.setProperty('--rx', `${(-y * MAX).toFixed(2)}deg`);
    el.style.setProperty('--ry', `${(x * MAX).toFixed(2)}deg`);
    el.style.setProperty('--tx', `${(x * -12).toFixed(1)}px`);
    el.style.setProperty('--ty', `${(y * -12).toFixed(1)}px`);
    el.style.setProperty('--bx', `${(50 + x * 40).toFixed(1)}%`);
    el.style.setProperty('--by', `${(50 + y * 40).toFixed(1)}%`);
}

export function ativarInclinacao3D(): void {
    if (movimentoReduzido()) return;

    // PC: acompanha o mouse (funciona também nos montadores, criados depois)
    document.addEventListener('pointermove', (evento) => {
        if (evento.pointerType !== 'mouse') return;
        const el = (evento.target as HTMLElement).closest<HTMLElement>('[data-tilt]');
        if (!el) return;
        const caixa = el.getBoundingClientRect();
        inclinar(
            el,
            ((evento.clientX - caixa.left) / caixa.width) * 2 - 1,
            ((evento.clientY - caixa.top) / caixa.height) * 2 - 1,
        );
    });
    document.addEventListener('pointerout', (evento) => {
        const el = (evento.target as HTMLElement).closest?.<HTMLElement>('[data-tilt]');
        if (el && !el.contains(evento.relatedTarget as Node | null)) inclinar(el, 0, 0);
    });

    // Celular: acompanha a inclinação do aparelho (Android; no iPhone fica a flutuação suave)
    let quadroPedido = false;
    let ultimo = { x: 0, y: 0 };
    window.addEventListener('deviceorientation', (evento) => {
        if (evento.gamma === null || evento.beta === null) return;
        ultimo = {
            x: Math.max(-1, Math.min(1, evento.gamma / 25)),
            y: Math.max(-1, Math.min(1, (evento.beta - 45) / 25)),
        };
        if (quadroPedido) return;
        quadroPedido = true;
        requestAnimationFrame(() => {
            quadroPedido = false;
            document
                .querySelectorAll<HTMLElement>('[data-tilt]')
                .forEach((el) => inclinar(el, ultimo.x, ultimo.y));
        });
    });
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
