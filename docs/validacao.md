# Validação do OrigamiSite

Autoria RNCWEB.

## Testes reproduzíveis

```sh
npm ci
npm run lint
npm run format:check
npm run test
npm run test:e2e
npm run build
```

O Playwright inicia um preview do build de produção na porta 4173. Para usar uma
instância já verificada, defina `ORIGAMI_BASE_URL`. O projeto Chromium usa
`/usr/bin/chromium` quando disponível. Defina `ORIGAMI_CHROMIUM` para apontar
para outro binário ou execute `npx playwright install chromium` para usar a
instalação gerenciada pela ferramenta.

```sh
npx playwright install firefox webkit
ORIGAMI_ALL_BROWSERS=1 npm run test:e2e
```

A suíte mede o overflow horizontal em 14 larguras, tanto nas âncoras quanto no
meio dos intervalos de rolagem. Cobre reversão sem deriva temporal, dez idas e
voltas na mesma folha, rotação da viewport, movimento reduzido e fallback sem
WebGL, além de navegação por teclado, serviços, triagem, loja, FAQ e contato.

## Evidência visual

Extraia a primeira imagem de 1536 × 864 do PDF para um diretório de trabalho
fora do repositório. Com o pacote Poppler, o comando é
`pdfimages -j -f 1 -l 1 caminho-do-pdf /tmp/origami-reference/golden`.

```sh
ORIGAMI_CAPTURE_DIR=/tmp/origami-evidencias npm run test:e2e -- visual.spec.js --project=chromium
python3 scripts/visual-compare.py \
    /tmp/origami-reference/golden-000.jpg \
    /tmp/origami-evidencias/desktop-1536x864.png \
    /tmp/origami-evidencias/comparacao
```

O comparador usa Python 3 com Pillow e NumPy. A captura foi projetada para DPR
1 e gera arquivos PNG de 1536 × 864, incluindo as poses de 0, 10, 25, 50, 75,
90 e 100% nos dois sentidos. O manifesto registra scroll e pose por arquivo
e inclui dados laboratoriais da Performance API. Com
`ORIGAMI_CAPTURE_TRANSITIONS=0`, o teste captura somente o panorama desktop e
a primeira viewport da visão final mobile.

Compare `overlay-50.png`, `diff-rgb.png` e os recortes a 100% e 200%. O arquivo
`metricas.json` registra SSIM de luminância com janela gaussiana e ΔE00 em
cada região. A porcentagem de pixels RGB diferentes considera qualquer
diferença de canal. Flutuações de fonte e captação JPEG podem influenciar esse
indicador. A avaliação de posição, silhueta, material e legibilidade deve
acompanhar as métricas.

## Comparação de 1536 × 864

O panorama foi capturado com DPR 1, fontes locais carregadas e a âncora
`#transformacao` em pose estável. A comparação integral chegou a **SSIM
0,43817**, erro absoluto médio de **38,013/255** e mediana global de
**ΔE00 8,524**. A meta de SSIM do PDF é 0,92. A mediana global de ΔE00 mede o
quadro inteiro. A meta do PDF se refere a regiões planas.

A composição reproduz as posições relativas do título, telefone, árvore,
pássaro, benefícios e faixas. O material tem menos granulação e oclusão que a
referência. Os vincos de fundo, o volume da fita e a planta da fachada têm
silhuetas e sombras diferentes. Foram ajustados a posição do menu, o tamanho
do título, o espaçamento dos benefícios, a iluminação do fundo e as
proporções dos painéis. O pacote de evidências contém a captura de desktop,
a primeira viewport mobile, a sobreposição a 50%, o diff RGB e recortes a
100% e 200%.

A captura preliminar de movimentos contém 112 quadros em sete posições de
cada uma das oito transições, nas duas direções, no build `ce631d3`. Alguns
quadros seguidos do hero exibem retenção de pixels no compositor SwiftShader
durante a captura. Uma captura estacionária do mesmo estado foi usada para
conferir a silhueta. O panorama foi recapturado depois do ajuste de duração do
hero e de rotação da marca.

O solver mede a continuidade da folha de WebGL nos vínculos físicos. As
esculturas e os controles são outras superfícies, com dobras sincronizadas
à malha de base. A metamorfose de um único pedaço de papel em todas as
esculturas e a ausência de contato global entre abas continuam sem validação.

## Transferência do build

| Recurso                          |  Tamanho |
| -------------------------------- | -------: |
| HTML e CSS, gzip                 |  51,0 kB |
| JavaScript de interface, gzip    |  14,4 kB |
| Inter latina, WOFF2              |  48,3 kB |
| Motor Three.js e geometria, gzip | 135,2 kB |
| Total aproximado com motor       |   249 kB |

A abertura prepara a interface com DOM, CSS e SVG. A rolagem aciona a
inicialização assíncrona do motor. O Vite sinaliza que o chunk de WebGL
minificado passa de 500 kB antes da compressão. Em renderização por software,
o motor reduz a resolução interna e emprega um shader de papel com vincos e
luz analítica. O modo com GPU usa sombras direcionais em telas compatíveis.

## Resultados funcionais e laboratoriais

Medições de 07/12/2026 no build de produção (`npm run build` + preview na porta 4173). Ambiente: Linux em contêiner e Chromium 1243 com WebGL por SwiftShader, sem GPU.

- **Testes.** Passaram 25 testes unitários e 21 testes funcionais no Chromium. O teste visual é ignorado sem `ORIGAMI_CAPTURE_DIR`. Lint e formatação estão limpos.
- **Lighthouse 13.** Nas duas configurações, acessibilidade e boas práticas marcaram 100 e SEO marcou 91, com a auditoria `crawlable-anchors` reprovada.

    | Perfil  | Desempenho |   LCP |       TBT | CLS |
    | ------- | ---------: | ----: | --------: | --: |
    | Mobile  |     98–100 | 1,1 s | 80–140 ms |   0 |
    | Desktop |        100 | 0,3 s |      0 ms |   0 |

    O TBT mobile era de 250 ms antes da montagem sob demanda das esculturas.

- **Rolagem da página inteira** (`scripts/scroll-trace.mjs`, ida e volta em 8 s, três execuções):

    | Perfil         | FPS médio |     p50 |     p95 | Tarefas longas |
    | -------------- | --------: | ------: | ------: | -------------: |
    | Desktop        | 53,3–54,9 | 16,7 ms | 33,3 ms |              2 |
    | Mobile, CPU 4× | 48,3–51,6 | 16,7 ms | 33,4 ms |            4–5 |

    Nenhum erro de página. O JavaScript da thread principal gasta cerca de 2,5 ms por quadro. O p95 de 33 ms vem da composição e rasterização por software do SwiftShader. Numa GPU real esse custo cai.

- **Sem medição.** Não houve ensaio em iOS ou Android físicos, GPU dedicada, leitor de tela real ou zoom nativo de 200%. O INP p75 exige dados de campo.

Com a prévia de produção rodando, os tempos de quadro podem ser coletados
com o mesmo script.

```sh
ORIGAMI_TRACE_DURATION_MS=6000 node scripts/scroll-trace.mjs \
    http://127.0.0.1:3000/ artifacts/scroll-trace.json
```

## Publicação

O código e os testes estão na branch `main` de `renancodando/origamisite`. A integração da Vercel publica cada commit da `main` e reporta o status no próprio commit.
