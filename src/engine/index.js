// RNCWEB | OrigamiSite
import {
    DirectionalLight,
    Mesh,
    OrthographicCamera,
    PCFShadowMap,
    Scene,
    WebGLRenderer,
} from 'three';
import { createPaperMaterial } from './material.js';
import { createRenderGeometry } from './render-geometry.js';
import { createCreaseMemory, createFoldSolver, createSheet, fillPoseAngles } from './sheet.js';

export function createPaperEngine(canvas, { theme }) {
    const renderer = new WebGLRenderer({
        canvas,
        alpha: true,
        antialias: false,
        powerPreference: 'low-power',
    });
    const context = renderer.getContext();
    const debugRenderer = context.getExtension('WEBGL_debug_renderer_info');
    const device = debugRenderer ? context.getParameter(debugRenderer.UNMASKED_RENDERER_WEBGL) : '';
    const software = /swiftshader|llvmpipe|software rasterizer/i.test(device ?? '');
    const scene = new Scene();
    const camera = new OrthographicCamera(-7, 7, 3.7, -3.7, 0.1, 42);
    const sheet = createSheet();
    const solver = createFoldSolver(sheet);
    const angles = new Float64Array(sheet.creases.length);
    const history = createCreaseMemory(sheet);
    const paper = createPaperMaterial(theme, !software);
    const renderGeometry = createRenderGeometry(sheet);
    const mesh = new Mesh(renderGeometry.geometry, paper);
    const key = new DirectionalLight();
    key.position.set(-7.3, 9.8, 10.2);
    key.castShadow = true;
    key.shadow.camera.left = -12;
    key.shadow.camera.right = 12;
    key.shadow.camera.top = 9;
    key.shadow.camera.bottom = -9;
    key.shadow.camera.far = 30;
    key.shadow.normalBias = 0.035;
    key.shadow.bias = -0.001;
    key.shadow.radius = 2.5;
    mesh.frustumCulled = false;
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    scene.add(mesh, key);
    renderer.setClearColor(0, 0);
    renderer.shadowMap.enabled = !software;
    renderer.shadowMap.type = PCFShadowMap;

    let width = 0;
    let height = 0;
    let lost = false;
    let disposed = false;
    let lastPose;
    let lastOptions;
    let frames = 0;

    function resize(nextWidth, nextHeight) {
        if (disposed || !Number.isFinite(nextWidth) || !Number.isFinite(nextHeight)) {
            return;
        }
        width = Math.max(1, Math.round(nextWidth));
        height = Math.max(1, Math.round(nextHeight));
        const density = globalThis.devicePixelRatio || 1;
        const budget = Math.max(
            software ? 0.42 : 0.8,
            Math.sqrt((software ? 225000 : 1850000) / (width * height)),
        );
        const pixelRatio = Math.min(density, budget, width < 700 ? 1.3 : 1.65);
        paper.uniforms.uFibers.value = software ? 0.25 : width < 540 ? 0.45 : 1;
        const shadows = !software && width >= 680 && (globalThis.navigator.deviceMemory ?? 4) >= 4;
        key.castShadow = shadows;
        renderer.setPixelRatio(pixelRatio);
        renderer.setSize(width, height, false);
    }

    function render(pose, options = {}) {
        lastPose = pose;
        lastOptions = options;
        if (lost || disposed || !width || !height) {
            return;
        }
        fillPoseAngles(sheet, pose, angles);
        const entry = pose.from === 'entrada' && pose.to === 'inicio';
        const memory = options.memoria ?? (entry ? pose.t : pose.from === 'entrada' ? 0 : 1);
        renderGeometry.update(solver.solve(angles), angles, history.at(memory));
        paper.uniforms.uFormacao.value = options.formacao ?? 1;

        const ratio = width / height;
        const page =
            options.overview ?? (pose.from === 'transformacao' && pose.to === 'transformacao');
        const spread = page ? 9.05 : 8.2;
        const cameraHeight = Math.min(spread, 19.5 / ratio);
        const cameraWidth = cameraHeight * ratio;
        camera.left = -cameraWidth / 2;
        camera.right = cameraWidth / 2;
        camera.top = cameraHeight / 2;
        camera.bottom = -cameraHeight / 2;
        const progress = Math.min(1, Math.max(0, pose.progress ?? 0));
        const horizontal = width < 680 ? 0 : 0.31;
        const vertical = page ? 0 : Math.sin(progress * Math.PI) * 0.7;
        camera.position.set(horizontal, vertical + 0.22, 19);
        camera.lookAt(0, 0, 0);
        camera.updateProjectionMatrix();
        paper.uniforms.uRelief.value = page ? 0.9 : 1.04;
        renderer.render(scene, camera);
        frames += 1;
    }

    function onContextLost(event) {
        event.preventDefault();
        lost = true;
        canvas.style.visibility = 'hidden';
    }

    function onContextRestored() {
        lost = false;
        canvas.style.removeProperty('visibility');
        if (lastPose) {
            resize(width, height);
            render(lastPose, lastOptions);
        }
    }

    canvas.addEventListener('webglcontextlost', onContextLost);
    canvas.addEventListener('webglcontextrestored', onContextRestored);

    return {
        resize,
        render,
        getState() {
            return {
                faces: sheet.faces.length,
                vertices: sheet.vertices.length,
                creases: sheet.creases.length,
                triangles: renderGeometry.triangles,
                drawCalls: renderer.info.render.calls,
                hingeError: solver.hingeError(),
                frames,
                pose: [...angles],
                history: [...history.values],
            };
        },
        dispose() {
            if (disposed) {
                return;
            }
            disposed = true;
            canvas.removeEventListener('webglcontextlost', onContextLost);
            canvas.removeEventListener('webglcontextrestored', onContextRestored);
            renderGeometry.geometry.dispose();
            paper.dispose();
            key.shadow.dispose();
            renderer.dispose();
        },
    };
}
