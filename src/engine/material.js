// RNCWEB | OrigamiSite
import { Color, DoubleSide, ShaderMaterial, UniformsLib, UniformsUtils } from 'three';

const vertexShader = /* glsl */ `
    attribute vec3 aBarycentric;
    attribute vec3 aCrease;
    attribute float aTone;
    varying vec3 vNormal;
    varying vec3 vBarycentric;
    varying vec3 vCrease;
    varying vec2 vPaperUv;
    varying float vTone;
    #include <common>
    #ifdef PAPER_SHADOWS
        #include <shadowmap_pars_vertex>
    #endif

    void main() {
        vNormal = normal;
        vBarycentric = aBarycentric;
        vCrease = aCrease;
        vPaperUv = uv;
        vTone = aTone;
        vec4 worldPosition = modelMatrix * vec4(position, 1.0);
        vec4 mvPosition = viewMatrix * worldPosition;
        gl_Position = projectionMatrix * mvPosition;
        #ifdef PAPER_SHADOWS
            vec3 transformedNormal = normalMatrix * normal;
            #include <shadowmap_vertex>
        #endif
    }
`;

const fragmentShader = /* glsl */ `
    uniform vec3 uFront;
    uniform vec3 uBack;
    uniform vec3 uShadow;
    uniform vec3 uCrease;
    uniform vec3 uWarm;
    uniform vec3 uDeep;
    uniform float uRelief;
    uniform float uFibers;
    uniform float uFormacao;
    varying vec3 vNormal;
    varying vec3 vBarycentric;
    varying vec3 vCrease;
    varying vec2 vPaperUv;
    varying float vTone;
    uniform bool receiveShadow;
    #include <common>
    #ifdef PAPER_SHADOWS
        #include <packing>
        #include <shadowmap_pars_fragment>
        #include <shadowmask_pars_fragment>
    #endif

    float noise(vec2 p) {
        vec3 p3 = fract(vec3(p.xyx) * 0.1031);
        p3 += dot(p3, p3.yzx + 33.33);
        return fract((p3.x + p3.y) * p3.z);
    }

    void main() {
        vec3 normal = normalize(gl_FrontFacing ? vNormal : -vNormal);
        float day = dot(normal, normalize(vec3(-0.55, 0.74, 0.77)));
        float fill = dot(normal, normalize(vec3(0.69, -0.38, 0.63)));
        float shade = clamp(0.61 + day * 0.31 + vTone * 0.21 * uFormacao + min(0.0, fill) * 0.15, 0.0, 1.0);
        vec3 margin = max(fwidth(vBarycentric) * 0.82, vec3(0.0035));
        vec3 lineShape = 1.0 - smoothstep(vec3(0.0), margin, vBarycentric);
        vec3 valley = pow(max(vec3(0.0), 1.0 - vBarycentric * 5.0), vec3(3.0));
        float line = dot(lineShape, vCrease);
        float relief = dot(valley, vCrease);
        float contact = 0.0;
        float fibers = 0.0;
        #ifdef PAPER_SHADOWS
            contact = 1.0 - getShadowMask();
            fibers = (noise(floor(vPaperUv * vec2(2240.0, 3120.0))) - 0.5) * 0.022 * uFibers;
        #endif
        vec3 paper = mix(uShadow, uFront, mix(0.85, shade, uRelief));
        paper = mix(paper, uWarm, max(0.0, fill) * 0.067 * uRelief);
        paper = mix(paper, uCrease, clamp(line * 0.66 + relief * 0.31 + contact * 0.23, 0.0, 0.65) * uRelief);
        vec3 verso = mix(uDeep, uBack, shade * 0.76 + 0.23);
        vec3 color = mix(uFront, gl_FrontFacing ? paper : verso, uFormacao);
        gl_FragColor = vec4(color + vec3(fibers), 1.0);
        #include <colorspace_fragment>
    }
`;

export function createPaperMaterial(theme, shadows) {
    return new ShaderMaterial({
        uniforms: UniformsUtils.merge([
            shadows ? UniformsLib.lights : {},
            {
                uFront: { value: new Color(theme.paperFront) },
                uBack: { value: new Color(theme.paperShadow) },
                uShadow: { value: new Color(theme.paperShadow) },
                uCrease: { value: new Color(theme.paperCrease) },
                uWarm: { value: new Color(theme.warmLight) },
                uDeep: { value: new Color(theme.paperCrease) },
                uRelief: { value: 1 },
                uFibers: { value: 1 },
                uFormacao: { value: 0 },
            },
        ]),
        defines: shadows ? { PAPER_SHADOWS: 1 } : {},
        lights: shadows,
        side: DoubleSide,
        vertexShader,
        fragmentShader,
    });
}
