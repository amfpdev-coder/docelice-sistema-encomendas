/**
 * Caixa de confirmação da Docelice, no lugar da janela padrão do navegador.
 * Devolve true se a cliente confirmar e false se cancelar, apertar Esc ou tocar fora.
 */
import { elemento, escapar } from './dom';

interface OpcoesConfirmacao {
    confirmar?: string;
    cancelar?: string;
}

export function confirmar(
    texto: string,
    { confirmar = 'Confirmar', cancelar = 'Cancelar' }: OpcoesConfirmacao = {},
): Promise<boolean> {
    const caixa = elemento<HTMLDialogElement>('#confirmacao');

    caixa.innerHTML = `
        <form method="dialog" class="confirmacao__corpo">
            <p id="confirmacao-texto">${escapar(texto)}</p>
            <div class="confirmacao__botoes">
                <button type="submit" class="botao botao--contorno" value="nao">${escapar(cancelar)}</button>
                <button type="submit" class="botao" value="sim">${escapar(confirmar)}</button>
            </div>
        </form>`;

    // Tocar no fundo escuro, fora da caixa, também cancela
    caixa.onclick = (evento) => {
        if (evento.target === caixa) caixa.close('nao');
    };

    return new Promise((responder) => {
        caixa.addEventListener('close', () => responder(caixa.returnValue === 'sim'), {
            once: true,
        });
        caixa.returnValue = '';
        caixa.showModal();
        // O foco começa no "Cancelar", para ninguém apagar nada sem querer
        caixa.querySelector<HTMLButtonElement>('[value="nao"]')?.focus();
    });
}
