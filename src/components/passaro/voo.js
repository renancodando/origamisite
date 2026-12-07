// RNCWEB | Modelo comportamental do grou
export const limitar = (valor, min = 0, max = 1) => Math.max(min, Math.min(max, valor));
const mistura = (a, b, t) => a + (b - a) * t;
const passo = 1 / 60;
const angulo = (valor) => Math.atan2(Math.sin(valor), Math.cos(valor));
const distancia = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);
const suave = (t) => limitar(t) ** 2 * (3 - 2 * limitar(t));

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
                ['investigar', 0.33 + interno.interesse * 0.39],
                ['reagir', perto && ts > cursorAte ? 0.5 + (1 - interno.confianca) * 0.43 : -1],
                [
                    'pousar',
                    idade < 1.9
                        ? -1
                        : 0.1 + interno.descanso * 0.55 + interno.cansaco * 0.25 + idade * 0.087,
                ],
            ]);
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
            (!destino || (!pertoDePousar && distancia(corpo, destino) < ambiente.raio * 0.85)) &&
            corpo.tempo >= descuido
        ) {
            escolherDestino(ambiente, pertoDePousar);
            descuido = corpo.tempo + 0.4;
        }
        let alvo =
            pertoDePousar && indice >= percurso.length - 1
                ? destino
                : (percurso[indice] ?? destino);
        if (alvo && indice < percurso.length - 1 && distancia(corpo, alvo) < ambiente.raio * 0.75) {
            indice += 1;
            alvo = percurso[indice];
        }
        const dx = (alvo?.x ?? corpo.x) - corpo.x;
        const dy = (alvo?.y ?? corpo.y) - corpo.y;
        const restante = Math.hypot(dx, dy);
        const velocidade = limitar(Math.min(ambiente.largura, ambiente.altura) * 0.39, 83, 340);
        const acelerando =
            corpo.acao === 'acelerar' ? 1.25 : corpo.acao === 'desacelerar' ? 0.7 : 1;
        const chegada = pertoDePousar && indice >= percurso.length - 1;
        const desejada = Math.min(
            velocidade * (voltar ? 1.75 : acelerando),
            Math.sqrt(2 * velocidade * 2.8 * restante) * (chegada ? 0.48 : 1),
        );
        const inv = 1 / Math.max(1, restante);
        const desvio =
            Math.sin(corpo.tempo * 1.75 + ar) + Math.sin(corpo.tempo * 0.61 + ar * 1.7) * 0.5;
        const passeio = chegada ? 0 : desvio * velocidade * 0.11;
        // O pé pode alcançar o apoio sem que o campo de desvio o expulse na última batida.
        const apoioFinal = chegada && restante < ambiente.raio * 2.3 ? destino : voltar;
        ambiente.evitar(corpo.x, corpo.y, corpo.vx, corpo.vy, forca, apoioFinal);
        if (forca.id && !memoria.obstaculos.includes(forca.id)) {
            lembrar(memoria.obstaculos, forca.id, 16);
            interno.confianca = limitar(interno.confianca - 0.015);
        }
        const ativo = corpo.estado !== 'planando';
        const padrao = corpo.acao === 'subir' ? -16 : corpo.acao === 'descer' ? 15 : 0;
        const ax = (dx * inv * desejada - dy * inv * passeio - corpo.vx) * 3.8 + forca.x;
        const gravidade = 130;
        const velocidadeVertical =
            dy * inv * desejada + dx * inv * passeio + (chegada ? 0 : padrao);
        const sustentacao = limitar(
            gravidade + (corpo.vy - velocidadeVertical) * 4.1,
            -velocidade * 3,
            velocidade * 4,
        );
        const ay = gravidade - sustentacao + forca.y;
        const corrente = chegada ? 0 : Math.sin(corpo.tempo * 2.2 + ar) * (ativo ? 11 : 22);
        const resistencia = Math.exp(-dt * (chegada ? 0.64 : 0.15));
        corpo.vx = limitar(
            (corpo.vx + limitar(ax, -850, 850) * dt) * resistencia,
            -velocidade * 1.9,
            velocidade * 1.9,
        );
        corpo.vy = limitar(
            (corpo.vy + limitar(ay + corrente, -850, 850) * dt) * resistencia,
            -velocidade * 1.8,
            velocidade * 1.8,
        );
        corpo.x += corpo.vx * dt;
        corpo.y += corpo.vy * dt;
        const z = chegada ? Math.min(0.2, restante / 360) : 0.44 + 0.17 * desvio;
        corpo.vz = (corpo.vz + (z - corpo.z) * dt * 9) * Math.exp(-dt * 3.6);
        corpo.z = limitar(corpo.z + corpo.vz * dt, 0, 1);
        const velocidadeAtual = Math.hypot(corpo.vx, corpo.vy);
        if (velocidadeAtual > 12 || chegada) {
            let frente = velocidadeAtual < 6 ? corpo.rumo : Math.atan2(corpo.vy * 0.38, corpo.vx);
            if (chegada && Number.isFinite(destino?.rumo))
                frente +=
                    angulo(destino.rumo - frente) * (1 - suave(restante / (ambiente.raio * 2.7)));
            const curva = angulo(frente - corpo.rumo);
            corpo.rumo = angulo(corpo.rumo + limitar(curva * 4, -3.5, 3.5) * dt);
            corpo.inclinacao = mistura(
                corpo.inclinacao,
                limitar(curva * 0.5, -0.62, 0.62),
                dt * 4.4,
            );
        }
        corpo.arfagem = mistura(corpo.arfagem, limitar(corpo.vy / 250, -0.48, 0.39), dt * 4.3);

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
                corpo.vx = (destino.x > inicio.x ? 1 : -1) * 18;
                corpo.vy = -ambiente.raio * 1.6;
                corpo.vz = 0.16;
                corpo.pouso = null;
                trocar('decolando');
            }
        }
        if (corpo.estado === 'decolando' && idade > 0.83) trocar('voando');
        frequencia += (frequenciaAlvo - frequencia) * passo * 3.5;
        corpo.fase = (corpo.fase + passo * Math.PI * 2 * frequencia) % (Math.PI * 2);
        const n = corpo.tempo;
        const vigia = Math.sin(n * 1.83 + ar) * 0.022 + Math.sin(n * 0.54) * 0.034;
        const corrida = corpo.estado === 'preparando' ? suave(idade * 1.5) : 0;
        const planar = corpo.estado === 'planando';
        const aterrissa = corpo.estado === 'aproximando' || corpo.estado === 'recolhendo';
        const intensidade = emVoo ? (planar ? 0.12 : aterrissa ? 0.49 : 0.91) : 0.055;
        const batida = Math.sin(corpo.fase) * intensidade;
        corpo.asa = mistura(
            corpo.asa,
            emVoo ? 0.18 + batida : -0.36 + batida + corrida * 0.68,
            passo * 12,
        );
        corpo.ponta = mistura(
            corpo.ponta,
            Math.sin(corpo.fase - 1.05) * intensidade * 0.39,
            passo * 9,
        );
        corpo.cauda = mistura(
            corpo.cauda,
            -corpo.arfagem * 0.75 - corpo.inclinacao * 0.27 + vigia * 1.8,
            passo * 6,
        );
        corpo.cabeca = mistura(
            corpo.cabeca,
            alvoCabeca + vigia - corpo.inclinacao * 0.33,
            passo * 4,
        );
        corpo.pescoco = mistura(
            corpo.pescoco,
            -corpo.arfagem * 0.37 + vigia - corrida * 0.14,
            passo * 5,
        );
        corpo.impacto *= 0.9;
        corpo.corpo = vigia * 0.3 + corrida * 0.13 + corpo.impacto;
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
