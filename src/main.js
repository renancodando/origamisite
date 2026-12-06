// RNCWEB | OrigamiSite
import '@fontsource-variable/inter/wght.css';
import './styles/base.css';
import { mountJourney } from './components/journey.js';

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

mountJourney(document.querySelector('.site'));
