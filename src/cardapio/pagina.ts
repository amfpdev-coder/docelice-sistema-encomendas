/**
 * Monta as partes fixas da página a partir dos dados: topo da loja e infos.
 * Os produtos ficam direto nas abas, desenhados pelos montadores.
 */
import type { Cardapio } from '../dominio/cardapio';
import { elemento, escapar } from './dom';
import { ICONE_PAGAMENTO, ICONE_RETIRADA, PETALAS } from './icones';

const ICONES_INFO = { pagamento: ICONE_PAGAMENTO, retirada: ICONE_RETIRADA };

export function mostrarLoja(cardapio: Cardapio): void {
    const { loja } = cardapio;

    elemento('#nome-loja').textContent = loja.nome;

    const insta = elemento<HTMLAnchorElement>('#link-instagram');
    insta.href = `https://instagram.com/${loja.instagram}`;
    elemento('#link-instagram span').textContent = `@${loja.instagram}`;
    const zap = elemento<HTMLAnchorElement>('#link-whatsapp');
    zap.href = `https://wa.me/${loja.whatsapp}`;
    elemento('#link-whatsapp span').textContent = loja.telefoneExibicao;
}

export function mostrarInfos(cardapio: Cardapio): void {
    const { infos, loja } = cardapio;

    elemento('#lista-infos').innerHTML = infos
        .map(
            (info) => `
            <li class="info" data-revelar>
                <span class="info__icone${info.icone ? ' info__icone--linha' : ''}" aria-hidden="true">${info.icone ? ICONES_INFO[info.icone] : PETALAS}</span>
                <div>
                    <h3>${escapar(info.titulo)}</h3>
                    <p>${escapar(info.texto)}</p>
                </div>
            </li>`,
        )
        .join('');

    elemento('#contatos').innerHTML = `
        <p class="contatos__titulo">Ficou com dúvida?</p>
        <p class="contatos__linha">Chama a gente nas nossas redes.</p>
        <div class="contatos__botoes">
            <a class="botao" href="https://wa.me/${escapar(loja.whatsapp)}" target="_blank" rel="noopener">WhatsApp</a>
            <a class="botao botao--contorno" href="https://instagram.com/${escapar(loja.instagram)}" target="_blank" rel="noopener">Instagram</a>
        </div>`;
}
