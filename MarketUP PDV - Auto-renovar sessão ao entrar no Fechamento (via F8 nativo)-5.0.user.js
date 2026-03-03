// ==UserScript==
// @name         MarketUP PDV - Auto-renovar sessão ao entrar no Fechamento (via F8 nativo)
// @namespace    http://tampermonkey.net/
// @version      5.0
// @description  Quando entrar em /muppos/#/fechamento (normalmente via F8 na venda), vai pra home por 3s e volta pro fechamento
// @match        https://*.marketup.com/muppos*
// @match        https://*.marketup.com/index.html*
// @icon         https://www.google.com/s2/favicons?sz=64&domain=marketup.com
// @grant        none
// @run-at       document-end
// ==/UserScript==

(function() {
    'use strict';

    const HOME_URL     = location.origin + '/index.html#/home';
    const FECHAMENTO_HASH = '#/fechamento';
    const STORAGE_FLAG = 'muppos_auto_from_fechamento';  // flag temporária pra saber que veio do fechamento

    let lastHash = location.hash;

    // Função principal: detecta entrada na tela de fechamento
    function checkIfEnteredFechamento() {
        const currentHash = location.hash;

        // Detecta mudança → entrou no fechamento agora
        if (currentHash.includes(FECHAMENTO_HASH) && !lastHash.includes(FECHAMENTO_HASH)) {
            console.log('[PDV AutoRenew] Entrou no #/fechamento → indo pra home renovar sessão');

            // Marca que veio do fechamento (pra voltar só nesse caso)
            localStorage.setItem(STORAGE_FLAG, 'true');

            // Vai pra home imediatamente
            location.href = HOME_URL;
        }

        lastHash = currentHash;
    }

    // Monitora mudanças de hash (já que é SPA Vue/Angular-like)
    const observer = new MutationObserver(checkIfEnteredFechamento);
    observer.observe(document.body, { childList: true, subtree: true });

    // Também monitora via popstate / hashchange
    window.addEventListener('hashchange', checkIfEnteredFechamento);
    window.addEventListener('popstate', checkIfEnteredFechamento);

    // Quando carregar (ou recarregar) em qualquer página
    window.addEventListener('load', () => {
        // Se estamos na home E a flag está ativa → volta pro fechamento
        if ((location.pathname.includes('/index.html') || location.pathname === '/index.html') &&
            localStorage.getItem(STORAGE_FLAG) === 'true') {

            console.log('[PDV AutoRenew] Na home com flag ativa → voltando pro fechamento em 2.5s');

            setTimeout(() => {
                location.href = location.origin + '/muppos/' + FECHAMENTO_HASH;
                // Limpa a flag pra não repetir em acessos manuais futuros
                localStorage.removeItem(STORAGE_FLAG);
            }, 3000);  // 3 segundos pra sessão renovar com folga
        }
    });

    // Segurança: se ficar >8s na home com flag ativa → força volta
    setInterval(() => {
        if (localStorage.getItem(STORAGE_FLAG) === 'true' &&
            location.pathname.includes('/index.html') &&
            document.visibilityState === 'visible' &&
            performance.now() > 8000) {

            console.log('[PDV AutoRenew] Timeout segurança → voltando do index.html');
            localStorage.removeItem(STORAGE_FLAG);
            location.href = location.origin + '/muppos/' + FECHAMENTO_HASH;
        }
    }, 4000);

    console.log('[PDV AutoRenew v5] Ativo – ao entrar em #/fechamento via F8, renova sessão e volta');
})();