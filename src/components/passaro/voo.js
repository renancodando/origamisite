// RNCWEB | Modelo comportamental do grou
export const limitar = (valor, min = 0, max = 1) => Math.max(min, Math.min(max, valor));
const mistura = (a, b, t) => a + (b - a) * t;
const passo = 1 / 60;
const angulo = (valor) => Math.atan2(Math.sin(valor), Math.cos(valor));
const distancia = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);
const suave = (t) => limitar(t) ** 2 * (3 - 2 * limitar(t));

// a escala do voo acompanha a tela: velocidade de cruzeiro, profundidade usável e gravidade
function escalaDoVoo(ambiente) {
    const lado = Math.min(ambiente.largura, ambiente.altura);
    const velocidade = limitar(lado * 0.39, 83, 340);
    return { velocidade, fundo: lado * 0.75, gravidade: velocidade * 1.25 };
}

export function sementeDaSessao() {
    return globalThis.crypto.getRandomValues(new Uint32Array(1))[0];
}

export function criarGerador(semente) {
    let s = semente >>> 0;
    return () => {
        s = (s + 0x6d2b79f5) >>> 0;
        let m = Math.imul(s ^ (s >>> 15), 1 | s);
        m ^= m + Math.imul(m ^ (m >>> 7), 61 | m);
        return ((m ^ (m >>> 14)) >>> 0) / 4294967296;
    };
}

function lembrar(lista, item, limite) {
    if (lista.length === limite) lista.shift();
    lista.push(item);
}

export function criarVoo({ semente = sementeDaSessao(), origem }) {
    const aleatorio = criarGerador(semente);
    const interno = {
        energia: 0.68 + aleatorio() * 0.26,
        curiosidade: 0.4 + aleatorio() * 0.43,
        atencao: 0.45,
        confianca: 0.44 + aleatorio() * 0.38,
        cansaco: 0.05,
        interesse: 0.56,
        descanso: 0.16,
        explorar: 0.47 + aleatorio() * 0.2,
        temperamento: aleatorio(),
    };
    const memoria = {
        regioes: new Uint16Array(48),
        pousos: [],
        caminhos: [],
        rumos: [],
        condutas: [],
        obstaculos: [],
        abandonos: [],
    };
    const corpo = {
        x: origem.x,
        y: origem.y,
        z: 0,
        vx: 0,
        vy: 0,
        vz: 0,
        rumo: origem.rumo ?? 0,
        inclinacao: 0,
        arfagem: 0,
        asa: 0,
        ponta: 0,
        cauda: 0,
        cabeca: 0,
        pescoco: 0,
        corpo: 0,
        varredura: 0,
        assimetria: 0,
        esforco: 0,
        arredondando: false,
        fase: aleatorio() * Math.PI * 2,
        pouso: origem,
        estado: 'repouso',
        acao: 'observar',
        impacto: 0,
        tempo: 0,
        autonomia: true,
    };
    const forca = { x: 0, y: 0 };
    let proxima = 0;
    let registrar = 0;
    let desde = 0;
    let proximaVirada = 0;
    let descuido = 0;
    let acumulado = 0;
    let inicio = origem;
    let destino = null;
    let percurso = [];
    let indice = 0;
    let revisao = -1;
    let cursorAte = 0;
    let alvoCabeca = 0;
    let noArDesde = 0;
    let frequencia = 2.4;
    let frequenciaAlvo = frequencia;
    let renovarMapa = 23;
    const ar = aleatorio() * 20;
    // três eixos: x e y da tela (y para baixo) e a profundidade z, da página (0) na direção de quem olha
    const especifica = { x: 0, y: 0, z: 0 };
    const fuga = { x: 0, y: 0 };
    const cursorVel = { x: 0, y: 0 };
    let cursorAntes = null;
    let sustoAte = -10;
    let circulo = null;
    let profundidade = 0.22 + aleatorio() * 0.34;
    let amplitude = 0;

    function trocar(estado) {
        if (corpo.estado === estado) return;
        if (estado === 'repouso') corpo.impacto = 0.08;
        if (estado === 'decolando' || (estado === 'voando' && corpo.estado === 'repouso'))
            noArDesde = corpo.tempo;
        corpo.estado = estado;
        desde = corpo.tempo;
        proxima = corpo.tempo + 0.38 + aleatorio() * 0.43;
    }

    function setor(p, ambiente) {
        return (
            limitar(Math.floor((p.x / ambiente.largura) * 8), 0, 7) +
            limitar(Math.floor((p.y / ambiente.altura) * 6), 0, 5) * 8
        );
    }

    function escolherDestino(ambiente, pousar = false, estimulo = null) {
        const opcoes = pousar ? ambiente.pousos : ambiente.alvos;
        const setorAtual = setor(corpo, ambiente);
        const limite = Math.min(ambiente.largura, ambiente.altura);
        const candidatas = [];
        for (const opcao of opcoes) {
            const d = distancia(corpo, opcao);
            if (d < limite * 0.13 || opcao.id === corpo.pouso?.id) continue;
            const s = setor(opcao, ambiente);
            const direcao = Math.round(
                (Math.atan2(opcao.y - corpo.y, opcao.x - corpo.x) * 4) / Math.PI,
            );
            const recente = memoria.caminhos.reduce(
                (soma, item) => soma + Number(item.de === setorAtual && item.para === s),
                0,
            );
            const rumoRecente = memoria.rumos.reduce(
                (soma, rumo) => soma + Number(rumo === direcao),
                0,
            );
            const repeticao =
                memoria.pousos.includes(opcao.id) * 0.8 +
                memoria.abandonos.includes(opcao.id) * 0.85 +
                recente * 0.2 +
                rumoRecente * 0.065;
            const novidade = 1 / (1 + memoria.regioes[s] * 0.42);
            const custo = d / limite;
            const distanciaAoCursor = estimulo ? distancia(opcao, estimulo) / limite : 0;
            const reacao = estimulo
                ? (interno.confianca > 0.65
                      ? 1 - Math.abs(distanciaAoCursor - 0.26)
                      : distanciaAoCursor) * 0.54
                : 0;
            const valor =
                novidade * (0.9 + interno.explorar) +
                (opcao.interesse ?? 0) * 0.4 -
                repeticao -
                custo * (pousar ? 0.55 : 0.22) +
                aleatorio() * 0.63 +
                reacao;
            if (candidatas.length === 12 && valor <= candidatas.at(-1).valor) continue;
            const i = candidatas.findIndex((c) => c.valor < valor);
            candidatas.splice(i < 0 ? candidatas.length : i, 0, { opcao, valor, s, direcao });
            if (candidatas.length > 12) candidatas.pop();
        }
        for (const { opcao, s, direcao } of candidatas) {
            const plano = ambiente.rota(corpo, opcao);
            if (!plano?.length) continue;
            lembrar(memoria.rumos, direcao, 12);
            lembrar(memoria.caminhos, { de: setorAtual, para: s }, 20);
            destino = opcao;
            percurso = plano;
            indice = 0;
            revisao = ambiente.revisao;
            return true;
        }
        return false;
    }

    // térmica: o grou gira na profundidade e sobe devagar, como quem aproveita o ar quente
    function iniciarCirculo(ambiente) {
        const { velocidade, fundo } = escalaDoVoo(ambiente);
        const raio = Math.min(ambiente.largura * 0.2, fundo * 0.42, velocidade * 0.95);
        const margem = raio + ambiente.raio * 1.5;
        if (ambiente.largura < margem * 2.2) return;
        const sentido = aleatorio() < 0.5 ? 1 : -1;
        circulo = {
            x: limitar(corpo.x + sentido * raio * 0.5, margem, ambiente.largura - margem),
            y: corpo.y,
            z: raio + fundo * 0.05,
            raio,
            sentido,
            ate: corpo.tempo + 4.5 + aleatorio() * 4.5,
        };
    }

    function utilidade(ambiente, cursor) {
        const ts = corpo.tempo;
        const noChao = corpo.estado === 'repouso';
        const perto = cursor && distancia(corpo, cursor) < ambiente.raio * 3;
        const recencia = (acao) => memoria.condutas.filter((item) => item === acao).length * 0.055;
        const idade = noChao ? ts - desde : ts - noArDesde;
        const decidir = (opcoes) => {
            let valor = -Infinity;
            let melhor = corpo.acao;
            for (const [acao, nota] of opcoes) {
                const total =
                    nota - recencia(acao) + (corpo.acao === acao ? 0.07 : 0) + aleatorio() * 0.13;
                if (total > valor) {
                    melhor = acao;
                    valor = total;
                }
            }
            if (melhor !== corpo.acao) lembrar(memoria.condutas, melhor, 12);
            corpo.acao = melhor;
        };
        if (noChao) {
            decidir([
                ['descansar', 0.38 + interno.descanso * 0.76 - idade * 0.037],
                ['observar', 0.42 + interno.atencao * 0.34 - idade * 0.034],
                ['ajustar asas', 0.28 + interno.cansaco * 0.4],
                ['reagir', perto && ts > cursorAte ? 0.69 + interno.atencao * 0.28 : -1],
                [
                    'decolar',
                    idade < 1.2
                        ? -1
                        : 0.1 +
                          interno.explorar * 0.42 +
                          interno.energia * 0.37 +
                          idade * 0.081 -
                          interno.descanso * 0.4,
                ],
            ]);
            if (corpo.acao === 'decolar' && escolherDestino(ambiente)) {
                inicio = corpo.pouso ?? { x: corpo.x, y: corpo.y };
                trocar('preparando');
            }
        } else if (corpo.estado === 'voando' || corpo.estado === 'planando') {
            decidir([
                ['explorar', 0.38 + interno.curiosidade * 0.45 - interno.cansaco * 0.28],
                ['planar', 0.43 + interno.cansaco * 0.48 + corpo.z * 0.2],
                ['acelerar', 0.2 + interno.energia * 0.44 + interno.temperamento * 0.15],
                ['desacelerar', 0.24 + interno.cansaco * 0.53],
                ['subir', 0.23 + interno.energia * 0.4 - corpo.z * 0.24],
                ['descer', 0.31 + corpo.z * 0.25 + interno.cansaco * 0.15],
                ['mudar direção', 0.22 + interno.explorar * 0.42 + idade * 0.013],
                [
                    'circular',
                    circulo
                        ? 0.5
                        : 0.12 +
                          interno.energia * 0.2 +
                          (1 - interno.cansaco) * 0.14 +
                          interno.temperamento * 0.12,
                ],
                ['investigar', 0.33 + interno.interesse * 0.39],
                ['reagir', perto && ts > cursorAte ? 0.5 + (1 - interno.confianca) * 0.43 : -1],
                [
                    'pousar',
                    idade < 1.9
                        ? -1
                        : 0.1 + interno.descanso * 0.55 + interno.cansaco * 0.25 + idade * 0.087,
                ],
            ]);
            if (corpo.acao === 'circular' && !circulo) iniciarCirculo(ambiente);
            if (corpo.acao !== 'circular') circulo = null;
            if (corpo.acao === 'explorar' || corpo.acao === 'mudar direção')
                profundidade = 0.12 + aleatorio() * 0.55;
            if (corpo.acao === 'pousar' && escolherDestino(ambiente, true)) trocar('aproximando');
            else if (ts - desde > 0.85) {
                if (corpo.acao === 'planar') trocar('planando');
                else if (corpo.estado === 'planando') trocar('voando');
            }
            if (corpo.acao === 'mudar direção' && ts > proximaVirada) {
                if (destino) lembrar(memoria.abandonos, destino.id, 12);
                escolherDestino(ambiente);
                proximaVirada = ts + 2.1 + aleatorio() * 2.7;
            }
        }
        if (corpo.acao === 'reagir' && perto && cursorAte < ts) {
            cursorAte = ts + 2.2 + aleatorio() * 4;
            alvoCabeca = limitar(
                angulo(Math.atan2(cursor.y - corpo.y, cursor.x - corpo.x) - corpo.rumo),
                -0.48,
                0.48,
            );
            interno.confianca = limitar(interno.confianca + (noChao ? 0.024 : -0.018));
            if (!noChao && aleatorio() < 0.52) escolherDestino(ambiente, false, cursor);
        } else {
            alvoCabeca = (aleatorio() - 0.5) * (0.22 + interno.atencao * 0.54);
        }
        frequenciaAlvo = 1.65 + aleatorio() * 0.95 + interno.energia * 1.1;
        proxima = ts + 0.45 + aleatorio() * 0.65;
    }

    // a sustentação aponta como a força específica (aceleração menos gravidade): dela saem rolagem e arfagem
    function orientar(ax, ay, az, { velocidade, gravidade, final, chegada, restante, raio, dt }) {
        const filtro = 1 - Math.exp(-dt / 0.2);
        especifica.x += (ax - especifica.x) * filtro;
        especifica.y += (gravidade - ay - especifica.y) * filtro;
        especifica.z += (az - especifica.z) * filtro;
        const v = Math.hypot(corpo.vx, corpo.vy, corpo.vz);
        if (v < 6) return;
        // mundo: x à direita, y para cima, z para quem olha
        const fX = corpo.vx / v;
        const fY = -corpo.vy / v;
        const fZ = corpo.vz / v;
        let rumo = Math.hypot(fX, fZ) > 0.2 ? Math.atan2(fZ, fX) : corpo.rumo;
        if (chegada && Number.isFinite(destino?.rumo))
            rumo += angulo(destino.rumo - rumo) * (1 - suave(restante / (raio * 2.7)));
        corpo.rumo = angulo(corpo.rumo + limitar(angulo(rumo - corpo.rumo), -dt * 4.2, dt * 4.2));
        // devagar o peito sobe para sustentar; no arredondamento sobe muito, como freio
        const lenta = limitar(1 - v / velocidade, 0, 1);
        const peito = Math.asin(limitar(fY, -1, 1)) * 0.8 + 0.05 + lenta * 0.35 + (final ? 0.4 : 0);
        const teto = final ? 1.1 : 0.9;
        corpo.arfagem += limitar(-limitar(peito, -0.85, teto) - corpo.arfagem, -dt * 3, dt * 3);
        const { x: sX, y: sY, z: sZ } = especifica;
        const sf = sX * fX + sY * fY + sZ * fZ;
        const uX = sX - sf * fX;
        const uY = sY - sf * fY;
        const uZ = sZ - sf * fZ;
        // referência sem rolagem: o "para cima" do mundo tirado da direção do corpo
        const lX = -fY * fX;
        const lY = 1 - fY * fY;
        const lZ = -fY * fZ;
        const rX = fY * lZ - fZ * lY;
        const rY = fZ * lX - fX * lZ;
        const rZ = fX * lY - fY * lX;
        // mergulho forçado deixaria a sustentação para baixo e a conta viraria o grou de costas: o piso segura
        const rolagem = Math.atan2(
            uX * rX + uY * rY + uZ * rZ,
            Math.max(uX * lX + uY * lY + uZ * lZ, gravidade * 0.45 * Math.hypot(lX, lY, lZ)),
        );
        corpo.inclinacao += limitar(
            limitar(rolagem, -0.98, 0.98) - corpo.inclinacao,
            -dt * 3.2,
            dt * 3.2,
        );
    }

    function navegar(ambiente, dt, voltar) {
        const pertoDePousar = corpo.estado === 'aproximando' || corpo.estado === 'recolhendo';
        if (voltar) {
            if (
                corpo.estado !== 'recolhendo' ||
                !destino ||
                distancia(destino, voltar) > ambiente.raio * 0.5 ||
                revisao !== ambiente.revisao
            ) {
                percurso = ambiente.rota(corpo, voltar) ?? [voltar];
                indice = 0;
                revisao = ambiente.revisao;
            }
            trocar('recolhendo');
            destino = voltar;
        } else if (destino?.apoio && pertoDePousar) {
            const movido = ambiente.apoio(destino.id);
            if (movido) destino = movido;
            else {
                lembrar(memoria.abandonos, destino.id, 12);
                destino = null;
                trocar('voando');
            }
        }
        const rejeitado = destino && revisao !== ambiente.revisao && !voltar;
        if (rejeitado) {
            percurso = ambiente.rota(corpo, destino) ?? [];
            indice = 0;
            revisao = ambiente.revisao;
            if (!percurso.length) {
                lembrar(memoria.abandonos, destino.id, 12);
                destino = null;
            }
        }
        if (
            (!destino || (!pertoDePousar && distancia(corpo, destino) < ambiente.raio * 1.8)) &&
            corpo.tempo >= descuido
        ) {
            escolherDestino(ambiente, pertoDePousar);
            descuido = corpo.tempo + 0.4;
        }
        let alvo =
            pertoDePousar && indice >= percurso.length - 1
                ? destino
                : (percurso[indice] ?? destino);
        if (alvo && indice < percurso.length - 1 && distancia(corpo, alvo) < ambiente.raio * 1.6) {
            indice += 1;
            alvo = percurso[indice];
        }
        const { velocidade, fundo, gravidade } = escalaDoVoo(ambiente);
        const dx = (alvo?.x ?? corpo.x) - corpo.x;
        const dy = (alvo?.y ?? corpo.y) - corpo.y;
        const restante = Math.hypot(dx, dy);
        const inv = 1 / Math.max(1, restante);
        const chegada = pertoDePousar && indice >= percurso.length - 1;
        const final = chegada && restante < ambiente.raio * 3.4;
        const decolando = corpo.estado === 'decolando';
        corpo.arredondando = final;
        if (circulo && (voltar || pertoDePousar || corpo.tempo > circulo.ate)) circulo = null;
        const ritmo = voltar
            ? 1.6
            : corpo.acao === 'acelerar'
              ? 1.25
              : corpo.acao === 'desacelerar'
                ? 0.78
                : 1;
        const desejada = chegada
            ? Math.min(velocidade * ritmo, Math.sqrt(2 * velocidade * 2.8 * restante) * 0.48)
            : velocidade * ritmo;
        // subir e descer mudam a trajetória de verdade; planar é descer devagar trocando altura por velocidade
        const vertical =
            chegada || voltar
                ? 0
                : corpo.acao === 'subir'
                  ? -0.34
                  : corpo.acao === 'descer'
                    ? 0.28
                    : corpo.estado === 'planando'
                      ? 0.2
                      : 0;
        let vdx = dx * inv * desejada;
        let vdy = dy * inv * desejada + vertical * velocidade;
        const pz = corpo.z * fundo;
        const zAlvo =
            chegada || voltar
                ? 0
                : limitar(profundidade + 0.16 * Math.sin(corpo.tempo * 0.31 + ar), 0.04, 0.9);
        let vdz = limitar(
            (zAlvo * fundo - pz) * (final ? 5 : chegada ? 2 : 0.9),
            -velocidade * 0.8,
            velocidade * 0.8,
        );
        // grou não sobe de elevador: passou de 45° a subida ganha componente lateral e vira zigue-zague
        const lateral = Math.hypot(vdx, vdz);
        if (!final && !decolando && restante > ambiente.raio * 2.5 && -vdy > lateral) {
            const atual = Math.hypot(corpo.vx, corpo.vz);
            const [hx, hz] =
                atual > 8 ? [corpo.vx / atual, corpo.vz / atual] : [Math.sign(dx) || 1, 0];
            const falta = -vdy - lateral;
            vdx += hx * falta;
            vdz += hz * falta;
        }
        if (circulo) {
            const rx = corpo.x - circulo.x;
            const rz = pz - circulo.z;
            const r = Math.hypot(rx, rz) || 1;
            const ajuste = limitar((circulo.raio - r) / circulo.raio, -1, 1) * 1.4;
            const giro = velocidade * 0.82;
            vdx = ((-rz / r) * circulo.sentido + (rx / r) * ajuste) * giro;
            vdz = ((rx / r) * circulo.sentido + (rz / r) * ajuste) * giro;
            circulo.y = Math.max(
                (ambiente.topo ?? 0) + ambiente.raio * 3,
                circulo.y - velocidade * 0.06 * dt,
            );
            vdy = limitar((circulo.y - corpo.y) * 1.2, -velocidade * 0.4, velocidade * 0.4);
        }
        if (corpo.tempo < sustoAte) {
            vdx += fuga.x * velocidade * 1.2;
            vdy += fuga.y * velocidade * 1.2 - velocidade * 0.45;
        }
        // O pé pode alcançar o apoio sem que o campo de desvio o expulse na última batida.
        const apoioFinal = chegada && restante < ambiente.raio * 2.3 ? destino : voltar;
        ambiente.evitar(corpo.x, corpo.y, corpo.vx, corpo.vy, forca, apoioFinal);
        if (forca.id && !memoria.obstaculos.includes(forca.id)) {
            lembrar(memoria.obstaculos, forca.id, 16);
            interno.confianca = limitar(interno.confianca - 0.015);
        }
        const v = Math.hypot(corpo.vx, corpo.vy, corpo.vz);
        const fx = v > 1 ? corpo.vx / v : Math.cos(corpo.rumo);
        const fy = v > 1 ? corpo.vy / v : 0;
        const fz = v > 1 ? corpo.vz / v : Math.sin(corpo.rumo);
        const rajada = chegada ? 0 : velocidade * 0.16;
        const ganho = final ? 6.5 : decolando ? 3.4 : 1.8;
        let ax =
            (vdx - corpo.vx) * ganho + forca.x + Math.sin(corpo.tempo * 1.3 + ar) * rajada * 0.5;
        let ay =
            (vdy - corpo.vy) * ganho + forca.y + Math.sin(corpo.tempo * 2.1 + ar * 1.7) * rajada;
        let az = (vdz - corpo.vz) * ganho;
        let esforcoAlvo = final ? 0.85 : 1;
        if (!final && !decolando) {
            // envelope de voo: a curva vem da sustentação inclinada, limitada; a velocidade, da batida e da gravidade
            const at = ax * fx + ay * fy + az * fz;
            let nx = ax - at * fx;
            let ny = ay - at * fy;
            let nz = az - at * fz;
            const desejo = Math.hypot(vdx, vdy, vdz);
            const contra = desejo > 1 ? (vdx * fx + vdy * fy + vdz * fz) / desejo : 1;
            if (contra < -0.1) {
                // meia-volta: o grou não para no ar, faz o arco inclinado passando pela profundidade
                const lado = pz < fundo * 0.5 ? 1 : -1;
                const hx = -fx * fz;
                const hy = -fy * fz;
                const hz = 1 - fz * fz;
                const h = Math.hypot(hx, hy, hz) || 1;
                const peso = gravidade * 1.6 * -contra * lado;
                nx += (hx / h) * peso;
                ny += (hy / h) * peso;
                nz += (hz / h) * peso;
            }
            const limite = gravidade * 1.35;
            const n = Math.hypot(nx, ny, nz);
            if (n > limite) {
                nx *= limite / n;
                ny *= limite / n;
                nz *= limite / n;
            }
            const arrasto = gravidade * 0.28 * (v / velocidade) ** 2;
            // subir custa velocidade e mergulhar devolve (y da tela cresce para baixo)
            const peso = gravidade * fy * 0.85;
            const empuxoMax = gravidade * (voltar ? 1.5 : 1.08);
            const pedido = at + arrasto - peso;
            const empuxo = limitar(pedido, 0, empuxoMax);
            const freio = limitar(-pedido, 0, gravidade * (chegada ? 1.2 : 0.3));
            const tangencial = empuxo - freio - arrasto + peso;
            esforcoAlvo = empuxo / empuxoMax;
            ax = tangencial * fx + nx + forca.x * 0.5;
            ay = tangencial * fy + ny + forca.y * 0.5;
            az = tangencial * fz + nz;
        }
        corpo.esforco = mistura(corpo.esforco, esforcoAlvo, dt * 4);
        corpo.vx += limitar(ax, -1600, 1600) * dt;
        corpo.vy += limitar(ay, -1600, 1600) * dt;
        corpo.vz += limitar(az, -1600, 1600) * dt;
        const veloc = Math.hypot(corpo.vx, corpo.vy, corpo.vz);
        // abaixo do mínimo a asa perde sustentação: só no pouso e na decolagem o grou anda devagar
        const minimo = chegada || decolando ? 0 : velocidade * 0.42;
        const maximo = velocidade * (voltar ? 1.9 : 1.75);
        const ajusteVel =
            veloc > maximo ? maximo / veloc : veloc < minimo && veloc > 0.01 ? minimo / veloc : 1;
        corpo.vx *= ajusteVel;
        corpo.vy *= ajusteVel;
        corpo.vz *= ajusteVel;
        corpo.x += corpo.vx * dt;
        corpo.y += corpo.vy * dt;
        let novoZ = pz + corpo.vz * dt;
        if (novoZ < 0) {
            novoZ = 0;
            corpo.vz = Math.max(0, corpo.vz);
        } else if (novoZ > fundo) {
            novoZ = fundo;
            corpo.vz = Math.min(0, corpo.vz);
        }
        // o apoio é rente à página: no arredondamento a profundidade some antes do pé tocar
        if (final) novoZ *= 1 - dt * 6;
        corpo.z = novoZ / fundo;
        orientar(ax, ay, az, {
            velocidade,
            gravidade,
            final,
            chegada,
            restante,
            raio: ambiente.raio,
            dt,
        });
        const velocidadeAtual = Math.hypot(corpo.vx, corpo.vy);

        if (
            chegada &&
            destino &&
            restante < limitar(ambiente.raio * 0.14, 1.7, 4) &&
            velocidadeAtual < 26
        ) {
            corpo.x = destino.x;
            corpo.y = destino.y;
            corpo.vx = corpo.vy = corpo.z = corpo.vz = 0;
            corpo.pouso = destino;
            if (voltar) corpo.autonomia = false;
            else lembrar(memoria.pousos, destino.id, 10);
            trocar('repouso');
        }
        if (
            !voltar &&
            corpo.estado === 'aproximando' &&
            corpo.tempo - desde > 5.5 + (destino ? distancia(corpo, destino) * 0.008 : 0)
        ) {
            if (destino) lembrar(memoria.abandonos, destino.id, 12);
            destino = null;
            percurso = [];
            indice = 0;
            escolherDestino(ambiente);
            trocar('voando');
        }
    }

    // reflexo antes de qualquer decisão: ponteiro vindo rápido assusta; perto e calmo, o grou olha para ele
    function reflexo(ambiente, cursor, voltar, noChao) {
        if (!cursor) {
            cursorAntes = null;
            return;
        }
        if (cursorAntes) {
            cursorVel.x += ((cursor.x - cursorAntes.x) / passo - cursorVel.x) * 0.25;
            cursorVel.y += ((cursor.y - cursorAntes.y) / passo - cursorVel.y) * 0.25;
        }
        cursorAntes = { x: cursor.x, y: cursor.y };
        const dx = corpo.x - cursor.x;
        const dy = corpo.y - cursor.y;
        const d = Math.hypot(dx, dy) || 1;
        const vindo = (cursorVel.x * dx + cursorVel.y * dy) / d;
        if (
            !voltar &&
            d < ambiente.raio * 5 &&
            vindo > ambiente.raio * 22 &&
            corpo.tempo > sustoAte + 1.5
        ) {
            sustoAte = corpo.tempo + 0.75;
            fuga.x = dx / d;
            fuga.y = dy / d;
            circulo = null;
            interno.confianca = limitar(interno.confianca - 0.06);
            if (escolherDestino(ambiente, false, cursor) && noChao) {
                const { velocidade } = escalaDoVoo(ambiente);
                inicio = corpo.pouso ?? { x: corpo.x, y: corpo.y };
                corpo.vx = fuga.x * velocidade * 0.45;
                corpo.vy = -velocidade * 0.6;
                corpo.vz = velocidade * 0.15;
                corpo.pouso = null;
                trocar('decolando');
            }
            return;
        }
        // atenção: com o ponteiro por perto e parado, a cabeça vira para quem está olhando
        if (d < ambiente.raio * 7 && Math.hypot(cursorVel.x, cursorVel.y) < ambiente.raio * 8)
            alvoCabeca = -0.55 * Math.sign(Math.cos(corpo.rumo) || 1);
    }

    function executar(ambiente, cursor, voltar) {
        corpo.tempo += passo;
        const noChao = corpo.estado === 'repouso' || corpo.estado === 'preparando';
        const emVoo = !noChao;
        const taxa = passo * (noChao ? 0.044 : -0.032);
        interno.energia = limitar(interno.energia + taxa);
        interno.cansaco = limitar(interno.cansaco - taxa * 1.14);
        interno.descanso = limitar(interno.cansaco * 0.71 + (1 - interno.energia) * 0.33);
        interno.explorar = limitar(interno.explorar + passo * (noChao ? 0.03 : -0.009));
        const novidade = 1 / (1 + memoria.regioes[setor(corpo, ambiente)] * 0.23);
        interno.interesse += (novidade - interno.interesse) * passo * 0.5;
        interno.curiosidade = limitar(interno.curiosidade + passo * (novidade - 0.5) * 0.04);
        interno.atencao +=
            ((cursor && distancia(corpo, cursor) < ambiente.raio * 4 ? 0.81 : 0.54) -
                interno.atencao) *
            passo;
        if (corpo.tempo >= renovarMapa) {
            for (let i = 0; i < memoria.regioes.length; i += 1)
                memoria.regioes[i] = Math.floor(memoria.regioes[i] * 0.78);
            renovarMapa = corpo.tempo + 23;
        }
        if (corpo.tempo >= registrar) {
            const area = setor(corpo, ambiente);
            memoria.regioes[area] = Math.min(600, memoria.regioes[area] + 1);
            registrar = corpo.tempo + 0.66;
        }
        reflexo(ambiente, cursor, voltar, noChao);
        if (!voltar && corpo.tempo >= proxima) utilidade(ambiente, cursor);
        const apoio = corpo.pouso && ambiente.apoio(corpo.pouso.id);
        const idade = corpo.tempo - desde;
        if (voltar || emVoo) {
            navegar(ambiente, passo, voltar);
        } else if (!apoio || distancia(corpo, apoio) > ambiente.raio * 1.5) {
            corpo.vy = -26;
            corpo.pouso = null;
            escolherDestino(ambiente);
            trocar('voando');
        } else {
            corpo.x = mistura(corpo.x, apoio.x, 0.34);
            corpo.y = mistura(corpo.y, apoio.y, 0.34);
            corpo.rumo += angulo((apoio.rumo ?? 0) - corpo.rumo) * passo * 2.9;
            corpo.inclinacao *= 0.94;
            corpo.arfagem *= 0.93;
            if (corpo.estado === 'preparando' && idade > 0.42 + interno.temperamento * 0.43) {
                // o salto: pernas empurram para cima e para o lado do destino, a primeira batida faz o resto
                const { velocidade } = escalaDoVoo(ambiente);
                corpo.vx = (destino.x > inicio.x ? 1 : -1) * velocidade * 0.2;
                corpo.vy = -velocidade * 0.55;
                corpo.vz = velocidade * 0.08;
                corpo.pouso = null;
                trocar('decolando');
            }
        }
        if (corpo.estado === 'decolando' && idade > 0.83) trocar('voando');
        const n = corpo.tempo;
        const vigia = Math.sin(n * 1.83 + ar) * 0.022 + Math.sin(n * 0.54) * 0.034;
        const corrida = corpo.estado === 'preparando' ? suave(idade * 1.5) : 0;
        const decolando = corpo.estado === 'decolando';
        const arredonda = emVoo && corpo.arredondando;
        // a física diz quanto a asa precisa empurrar: vira amplitude e frequência; sem pedido, o grou plana
        const planar =
            emVoo &&
            !decolando &&
            !arredonda &&
            (corpo.estado === 'planando' || corpo.esforco < 0.16);
        const mergulho = emVoo ? limitar((corpo.arfagem - 0.3) * 2) : 0;
        const amplitudeAlvo = !emVoo
            ? 0
            : decolando
              ? 1.05
              : arredonda
                ? 0.82
                : planar
                  ? 0.03
                  : 0.3 + corpo.esforco * 0.72;
        amplitude += (amplitudeAlvo - amplitude) * passo * (amplitudeAlvo > amplitude ? 5 : 2.2);
        const ritmo = decolando ? 1.3 : arredonda ? 1.45 : 0.8 + corpo.esforco * 0.45;
        frequencia += (frequenciaAlvo * ritmo - frequencia) * passo * 3.5;
        corpo.fase =
            (corpo.fase + passo * Math.PI * 2 * frequencia * (planar ? 0.3 : 1)) % (Math.PI * 2);
        // descida rápida e subida mais lenta; na volta a mão da asa dobra para cortar o ar
        const p = corpo.fase / (Math.PI * 2);
        const descida = p < 0.42;
        const curso = descida
            ? Math.cos((Math.PI * p) / 0.42)
            : -Math.cos((Math.PI * (p - 0.42)) / 0.58);
        const recolhe = descida ? 0 : Math.sin((Math.PI * (p - 0.42)) / 0.58);
        const base = emVoo
            ? (planar ? -0.56 : -0.64) + (arredonda ? 0.32 : 0) - mergulho * 0.2
            : -0.36 + corrida * 0.68;
        corpo.asa = mistura(
            corpo.asa,
            base + curso * (emVoo ? amplitude : 0.055 * Math.sin(corpo.fase)),
            passo * 14,
        );
        corpo.ponta = mistura(
            corpo.ponta,
            emVoo
                ? -0.31 + amplitude * (recolhe * 0.62 - (descida ? 0.1 : 0)) + mergulho * 0.55
                : Math.sin(corpo.fase - 1.05) * 0.02,
            passo * 12,
        );
        corpo.varredura = mistura(
            corpo.varredura,
            emVoo
                ? amplitude * (descida ? 0.16 : -0.12) - mergulho * 0.45 + (arredonda ? 0.34 : 0)
                : 0,
            passo * 8,
        );
        corpo.assimetria = mistura(
            corpo.assimetria,
            emVoo ? -corpo.inclinacao * 0.16 : 0,
            passo * 6,
        );
        // cauda é leme e freio: abaixa no arredondamento, torce junto com a rolagem
        corpo.cauda = mistura(
            corpo.cauda,
            emVoo
                ? corpo.arfagem * 0.45 - (arredonda ? 0.42 : 0) + vigia * 0.5
                : -corpo.arfagem * 0.75 - corpo.inclinacao * 0.27 + vigia * 1.8,
            passo * 6,
        );
        corpo.cabeca = mistura(
            corpo.cabeca,
            alvoCabeca + vigia - corpo.inclinacao * 0.33,
            passo * 4,
        );
        // grou voa com o pescoço esticado para a frente; a cabeça compensa o peito para manter o olhar
        corpo.pescoco = mistura(
            corpo.pescoco,
            emVoo
                ? 0.95 - corpo.arfagem * 0.4 - (arredonda ? 0.3 : 0) + vigia * 0.3
                : -corpo.arfagem * 0.37 + vigia - corrida * 0.14,
            passo * 5,
        );
        corpo.impacto *= 0.9;
        corpo.corpo = emVoo
            ? 0.03 * amplitude * curso
            : vigia * 0.3 + corrida * 0.13 + corpo.impacto;
    }

    const anterior = { ...corpo };
    const visual = { ...corpo };
    const canais = [
        'x',
        'y',
        'z',
        'arfagem',
        'inclinacao',
        'asa',
        'ponta',
        'cauda',
        'cabeca',
        'pescoco',
        'corpo',
        'varredura',
        'assimetria',
    ];
    const copiarCanais = (de, para) => {
        for (const canal of canais) para[canal] = de[canal];
        para.rumo = de.rumo;
    };

    return {
        corpo,
        interno,
        memoria,
        redimensionar(antes, ambiente) {
            const proporcaoX = ambiente.largura / Math.max(1, antes.largura);
            const proporcaoY =
                (ambiente.altura - ambiente.topo) / Math.max(1, antes.altura - antes.topo);
            corpo.x = limitar(
                corpo.x * proporcaoX,
                ambiente.raio,
                ambiente.largura - ambiente.raio,
            );
            corpo.y = limitar(
                ambiente.topo + (corpo.y - antes.topo) * proporcaoY,
                ambiente.topo + ambiente.raio,
                ambiente.altura - ambiente.raio,
            );
            corpo.vx *= proporcaoX;
            corpo.vy *= proporcaoY;
            corpo.pouso = null;
            destino = null;
            percurso = [];
            indice = 0;
            trocar('voando');
            copiarCanais(corpo, anterior);
        },
        retomar(apoio) {
            destino = null;
            percurso = [];
            indice = 0;
            inicio = apoio;
            desde = corpo.tempo;
            proxima = desde + 0.6 + aleatorio() * 0.75;
            acumulado = 0;
            Object.assign(corpo, {
                x: apoio.x,
                y: apoio.y,
                rumo: apoio.rumo ?? 0,
                vx: 0,
                vy: 0,
                vz: 0,
                z: 0,
                autonomia: true,
                pouso: apoio,
                estado: 'repouso',
                acao: 'observar',
            });
            copiarCanais(corpo, anterior);
        },
        avancar(dt, ambiente, cursor, voltar) {
            acumulado += limitar(dt, 0, 0.1);
            while (acumulado >= passo) {
                copiarCanais(corpo, anterior);
                executar(ambiente, cursor, voltar);
                acumulado -= passo;
            }
            Object.assign(visual, corpo);
            if (!corpo.pouso) {
                const t = acumulado / passo;
                for (const canal of canais)
                    visual[canal] = mistura(anterior[canal], corpo[canal], t);
                visual.rumo = anterior.rumo + angulo(corpo.rumo - anterior.rumo) * t;
            }
            return visual;
        },
    };
}
