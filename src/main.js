// RNCWEB | OrigamiSite
import './styles/base.css';
import './styles/chapters.css';
import './styles/store.css';
import './styles/overview.css';
import './styles/dobras.css';
import { mountJourney } from './components/journey.js';
import { mountSections } from './sections/index.js';

const menu = document.getElementById('site-menu');
const toggle = document.querySelector('.menu-toggle');

function showMenu(open) {
    menu.hidden = !open;
    toggle.setAttribute('aria-expanded', String(open));
    toggle.setAttribute('aria-label', open ? 'Fechar menu' : 'Abrir menu');
}

toggle.addEventListener('click', () => showMenu(menu.hidden));
menu.addEventListener('click', (event) => {
    if (event.target.closest('a')) showMenu(false);
});
document.addEventListener('keydown', (event) => {
    if (event.key === 'Escape' && !menu.hidden) {
        showMenu(false);
        toggle.focus();
    }
});

const site = document.querySelector('.site');
mountSections(site);
try {
    mountJourney(site);
} catch (erro) {
    document.documentElement.classList.remove('dobras');
    throw erro;
}
