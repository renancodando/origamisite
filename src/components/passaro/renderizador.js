// RNCWEB | Renderização do grou de papel
import {
    AmbientLight,
    BufferGeometry,
    Color,
    DirectionalLight,
    DoubleSide,
    Float32BufferAttribute,
    Group,
    Mesh,
    MeshStandardMaterial,
    OrthographicCamera,
    PCFShadowMap,
    PlaneGeometry,
    Scene,
    ShaderMaterial,
    ShadowMaterial,
    WebGLRenderer,
} from 'three';
import modelo from '../../assets/geometry/passaro-modelo.json';

const PAPEIS = {
    marfim: '#f0e5d3',
    seda: '#fbf6eb',
    dourado: '#e4bc83',
    vinco: '#ab896d',
    borda: '#f7dfbc',
    olho: '#342a25',
};

const SEDIMENTO = {
    transparent: true,
    depthWrite: false,
    side: DoubleSide,
    uniforms: { densidade: { value: 0.2 } },
    vertexShader: `
        varying vec2 papel;
        void main() {
            papel = uv * 2.0 - 1.0;
            gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
        }`,
    fragmentShader: `
        varying vec2 papel;
        uniform float densidade;
        void main() {
            float raio = dot(papel, papel);
            float sombra = (1.0 - smoothstep(0.04, 1.0, raio)) * densidade;
            gl_FragColor = vec4(0.32, 0.20, 0.12, sombra);
        }`,
};

function geometriaDaPeca(superficies) {
    const vertices = [];
    const cores = [];
    for (const [nome, pontos] of Object.entries(superficies)) {
        const cor = new Color(PAPEIS[nome]);
        for (let i = 0; i < pontos.length; i += 3) {
            vertices.push(pontos[i], pontos[i + 1], pontos[i + 2]);
            cores.push(cor.r, cor.g, cor.b);
        }
    }
    const geometria = new BufferGeometry();
    geometria.setAttribute('position', new Float32BufferAttribute(vertices, 3));
    geometria.setAttribute('color', new Float32BufferAttribute(cores, 3));
    geometria.computeVertexNormals();
    geometria.computeBoundingSphere();
    return geometria;
}

function adicionarFibra(material) {
    material.onBeforeCompile = (shader) => {
        shader.vertexShader = shader.vertexShader
            .replace('#include <common>', '#include <common>\nvarying vec3 posicaoMaterial;')
            .replace(
                '#include <begin_vertex>',
                '#include <begin_vertex>\nposicaoMaterial = position;',
            );
        shader.fragmentShader = shader.fragmentShader
            .replace('#include <common>', '#include <common>\nvarying vec3 posicaoMaterial;')
            .replace(
                '#include <color_fragment>',
                `#include <color_fragment>
            vec3 p = posicaoMaterial * vec3(45.0, 125.0, 62.0);
            float ondulacao = sin(p.x * 1.75 + p.y * 1.15 + p.z * 4.3)
                * sin(p.y * 4.1 - p.z * 1.35);
            float suporte = 1.0 - smoothstep(0.3, 3.0, max(fwidth(p.x), fwidth(p.y)));
            diffuseColor.rgb *= 1.0 + ondulacao * suporte * 0.047;`,
            );
    };
    material.customProgramCacheKey = () => 'rncweb-fibra-grou';
}

export function criarRenderizadorPassaro(canvas) {
    const contexto = canvas.getContext('webgl2', {
        alpha: true,
        antialias: true,
        powerPreference: 'low-power',
        depth: true,
    });
    if (!contexto) return null;
    const gpuInfo = contexto.getExtension('WEBGL_debug_renderer_info');
    const dispositivo = gpuInfo ? contexto.getParameter(gpuInfo.UNMASKED_RENDERER_WEBGL) : '';
    const software = /swiftshader|llvmpipe|software rasterizer/i.test(dispositivo);
    const limitado = software || (navigator.deviceMemory ?? 4) < 4 || innerWidth < 610;
    const renderer = new WebGLRenderer({ canvas, context: contexto, alpha: true, antialias: true });
    const cena = new Scene();
    const camera = new OrthographicCamera(-1.48, 1.48, 1.48, -1.48, 0.1, 12);
    camera.position.set(0.09, 1.24, 4.0);
    camera.lookAt(0, 0, 0);
    camera.updateProjectionMatrix();

    const chave = new DirectionalLight('#fff0d9', 2.15);
    chave.position.set(-2, 3.8, 2.4);
    chave.castShadow = !limitado;
    chave.shadow.mapSize.set(256, 256);
    chave.shadow.camera.left = chave.shadow.camera.bottom = -1.9;
    chave.shadow.camera.right = chave.shadow.camera.top = 1.9;
    chave.shadow.camera.far = 8;
    chave.shadow.normalBias = 0.02;
    chave.shadow.bias = -0.0004;
    const parede = new AmbientLight('#e5e6ee', 1.65);
    renderer.shadowMap.enabled = !limitado;
    renderer.shadowMap.type = PCFShadowMap;
    cena.add(chave, parede);

    const papel = new MeshStandardMaterial({
        roughness: 0.97,
        metalness: 0,
        vertexColors: true,
        side: DoubleSide,
    });
    if (!limitado) adicionarFibra(papel);

    const escultura = new Group();
    // guinada, arfagem e rolagem nessa ordem: a rolagem gira em torno do eixo do próprio corpo
    escultura.rotation.order = 'YZX';
    const ossos = new Map();
    const recursos = [];
    for (const peca of modelo) {
        const osso = new Group();
        osso.name = peca.id;
        osso.position.fromArray(peca.pivot);
        const geometria = geometriaDaPeca(peca.surfaces);
        recursos.push(geometria);
        const mesh = new Mesh(geometria, papel);
        mesh.castShadow = !limitado;
        mesh.receiveShadow = !limitado;
        osso.add(mesh);
        (ossos.get(peca.parent) ?? escultura).add(osso);
        ossos.set(peca.id, osso);
    }
    const lider = ossos.get('corpo');
    const pescoco = ossos.get('pescoco');
    const cabeca = ossos.get('cabeca');
    const cauda = ossos.get('cauda');
    const asas = ['direita', 'esquerda'].map((lado) => ({
        raiz: ossos.get(`asa-${lado}`),
        ponta: ossos.get(`ponta-${lado}`),
    }));

    const piso = new PlaneGeometry(1, 1);
    const sombraMaterial = new ShaderMaterial(SEDIMENTO);
    const sombra = new Mesh(piso, sombraMaterial);
    sombra.renderOrder = -1;
    sombra.rotation.x = -Math.PI / 2;
    const sombraRealMaterial = new ShadowMaterial({ opacity: 0.24, color: '#765840' });
    const sombraReal = new Mesh(piso, sombraRealMaterial);
    sombraReal.visible = !limitado;
    sombraReal.rotation.x = -Math.PI / 2;
    sombraReal.position.y = -0.209;
    sombraReal.scale.setScalar(3.25);
    sombraReal.receiveShadow = true;
    cena.add(sombra, sombraReal, escultura);

    let tamanho = 0;
    let densidade = 0;
    let perdeu = false;
    let desenhos = 0;
    const perder = (evento) => {
        evento.preventDefault();
        perdeu = true;
    };
    const recuperar = () => {
        perdeu = false;
        tamanho = 0;
    };
    canvas.addEventListener('webglcontextlost', perder);
    canvas.addEventListener('webglcontextrestored', recuperar);

    return {
        intervalo: software ? 30 : limitado ? 22 : 15,
        pintar(pose, largura) {
            if (perdeu) return false;
            const lado = largura * 1.82;
            const base = Math.min(innerWidth, innerHeight) <= 540 ? 128 : 224;
            const dpr = Math.min(devicePixelRatio || 1, limitado ? 1 : 1.55, 275 / base);
            if (base !== tamanho || dpr !== densidade) {
                tamanho = base;
                densidade = dpr;
                renderer.setPixelRatio(dpr);
                renderer.setSize(base, base, false);
                canvas.style.width = `${base}px`;
                canvas.style.height = `${base}px`;
            }
            canvas.style.transform = `translate(${pose.x - lado / 2}px,${pose.y - lado / 2 + largura * 0.112}px) scale(${lado / tamanho})`;
            escultura.rotation.set(pose.inclinacao, -pose.rumo, -pose.arfagem, 'YZX');
            lider.position.y = -pose.corpo;
            pescoco.rotation.z = -pose.pescoco;
            pescoco.rotation.y = pose.cabeca * 0.29;
            // a cabeça segura o horizonte: desfaz parte da rolagem e da arfagem do corpo
            cabeca.rotation.y = pose.cabeca * 0.82;
            cabeca.rotation.z = pose.pescoco * 0.45 + pose.arfagem * 0.35;
            cabeca.rotation.x = -pose.inclinacao * 0.7;
            cauda.rotation.z = -pose.cauda;
            cauda.rotation.y = pose.inclinacao * 0.35;
            cauda.rotation.x = pose.inclinacao * 0.4;
            for (let i = 0; i < asas.length; i += 1) {
                const { raiz, ponta } = asas[i];
                const sinal = i === 0 ? 1 : -1;
                raiz.rotation.x = -sinal * (0.7 + pose.asa + sinal * (pose.assimetria ?? 0));
                raiz.rotation.y = sinal * (0.07 + (pose.varredura ?? 0));
                ponta.rotation.x = sinal * (0.31 + pose.ponta);
                ponta.rotation.y = sinal * (pose.varredura ?? 0) * 0.5;
            }
            // no apoio a sombra é de contato; no ar quem faz sombra é a camada, na própria página
            const ligado = Boolean(pose.pouso) || pose.arredondando;
            const luz = ligado ? (1 - pose.z) ** 2 : 0;
            sombra.position.set(0.12, -0.216, 0);
            sombra.scale.set(1.6, 0.82, 1);
            sombraMaterial.uniforms.densidade.value = luz * 0.26;
            sombraRealMaterial.opacity = luz * 0.24;
            renderer.render(cena, camera);
            desenhos += 1;
            return true;
        },
        metricas: () => ({
            desenhos,
            chamadas: renderer.info.render.calls,
            triangulos: renderer.info.render.triangles,
            geometrias: renderer.info.memory.geometries,
            px: canvas.width,
            qualidade: software ? 'software' : limitado ? 'reduzida' : 'alta',
        }),
        dispose() {
            canvas.removeEventListener('webglcontextlost', perder);
            canvas.removeEventListener('webglcontextrestored', recuperar);
            for (const recurso of recursos) recurso.dispose();
            piso.dispose();
            papel.dispose();
            sombraMaterial.dispose();
            sombraRealMaterial.dispose();
            chave.shadow.dispose();
            renderer.dispose();
            renderer.forceContextLoss();
        },
    };
}
