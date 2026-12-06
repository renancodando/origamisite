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
