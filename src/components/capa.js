import { faixa, suaveSaida } from '../animations/timeline.js';

const RAD = Math.PI / 180;
// a carta herda a inclinação da folha flutuante; a luz é a mesma do motor, só que no eixo y da tela
const INCLINACAO = 9 * RAD;
const COMPRIMENTO_DA_LUZ = Math.hypot(0.55, 0.74, 0.77);
const LUZ_Y = -0.74 / COMPRIMENTO_DA_LUZ;
const LUZ_Z = 0.77 / COMPRIMENTO_DA_LUZ;
// papel recebe muita luz rebatida: no escuro total a aba cairia num cinza que papel não tem
const AMBIENTE = 0.8;
const DIFUSA = (1 - AMBIENTE) / (Math.sin(INCLINACAO) * -LUZ_Y + Math.cos(INCLINACAO) * LUZ_Z);
// a aba de fora (com a marca) abre primeiro; a de dentro só sai depois que a outra passou da vertical
const JANELAS = { topo: [0, 0.6], base: [0.45, 1] };
// camadas empilhadas: a de dentro fica a uma espessura do miolo, a de fora a duas
const ESPESSURA = { topo: 2, base: 1 };

const brilho = (ny, nz) => AMBIENTE + DIFUSA * Math.max(0, ny * LUZ_Y + nz * LUZ_Z);

function tom(b) {
    if (b < 0.997) return `rgb(92 70 48 / ${((1 - b) * 1.6).toFixed(3)})`;
    if (b > 1.003) return `rgb(255 252 246 / ${Math.min(0.42, (b - 1) * 1.7).toFixed(3)})`;
    return 'transparent';
}

// RNCWEB · carta de abertura
export function criarCapa(pin) {
    const capa = pin?.querySelector('.capa');
    if (!capa) return { pintar() {} };
    const abas = Object.fromEntries(
        [...capa.querySelectorAll('.capa-aba')].map((aba) => [
            aba.dataset.aba,
            { aba, lados: aba.querySelectorAll('.capa-lado') },
        ]),
    );
    const sombra = capa.querySelector('.capa-sombra');
    let proporcao;
    let ultimo = -1;

    function medirProporcao() {
        const estilo = getComputedStyle(capa);
        proporcao = {
            topo: parseFloat(estilo.getPropertyValue('--topo')) / 100 || 0.335,
            base: parseFloat(estilo.getPropertyValue('--base')) / 100 || 0.31,
        };
    }

    function dobrar(nome, giro, normal) {
        const { aba, lados } = abas[nome];
        const meio = Math.sin((giro * RAD) / 2);
        aba.style.setProperty('--giro', giro.toFixed(3));
        aba.style.setProperty('--alto', `${(ESPESSURA[nome] * meio * meio).toFixed(3)}px`);
        aba.style.setProperty('--curva', (meio * meio).toFixed(3));
        // frente e verso recebem a luz pela própria normal; o navegador mostra o lado que encara a câmera
        lados[0].style.setProperty('--tom', tom(brilho(normal[0], normal[1])));
        lados[1].style.setProperty('--tom', tom(brilho(-normal[0], -normal[1])));
    }

    function pintar(cobertura) {
        if (cobertura === ultimo) return;
        ultimo = cobertura;
        pin.dataset.capa = cobertura >= 1 ? 'aberta' : cobertura > 0 ? 'abrindo' : 'fechada';
        if (cobertura >= 1) return;
        if (!proporcao) medirProporcao();
        const { topo, base } = proporcao;
        const giroTopo = 180 * (1 - suaveSaida(faixa(cobertura, ...JANELAS.topo)));
        const giroBase = 180 * (1 - suaveSaida(faixa(cobertura, ...JANELAS.base)));
        const t = giroTopo * RAD;
        const b = giroBase * RAD;
        dobrar('topo', giroTopo, [Math.sin(t - INCLINACAO), Math.cos(t - INCLINACAO)]);
        dobrar('base', giroBase, [-Math.sin(b + INCLINACAO), Math.cos(b + INCLINACAO)]);

        // contorno no chão: a fração da aba que passa da dobradiça para fora do miolo também faz sombra
        const alemTopo = giroTopo < 90 ? Math.cos(t) : 0;
        const alemBase = giroBase < 90 ? Math.cos(b) : 0;
        capa.style.setProperty('--chao-topo', `${(topo * (1 - alemTopo) * 100).toFixed(3)}%`);
        capa.style.setProperty('--chao-base', `${(base * (1 - alemBase) * 100).toFixed(3)}%`);

        // a luz vem de cima: só a aba de cima projeta sombra sobre o miolo, a de baixo cai fora da carta
        const queda = topo * (Math.sin(t) * (-LUZ_Y / LUZ_Z) - Math.cos(t));
        const limite = 1 - topo - base * (giroBase < 90 ? 1 - Math.cos(b) : 1);
        sombra.style.setProperty(
            '--sombra-alt',
            `${(Math.min(Math.max(queda, 0), Math.max(limite, 0)) * 100).toFixed(3)}%`,
        );
        sombra.style.setProperty('--sombra-a', (0.26 * Math.sin(t)).toFixed(3));
    }

    return {
        pintar,
        medir() {
            proporcao = undefined;
            ultimo = -1;
        },
    };
}
