# Grou autônomo

Autoria RNCWEB.

O grou nasce por vincos determinísticos na abertura. Depois de formada a cena,
ganha autonomia. O relógio da criatura compartilha o `requestAnimationFrame`
da jornada. Quando a coordenada de rolagem permanece estável, esse quadro
atualiza exclusivamente o pássaro.

## Superfície e articulações

O arquivo `scripts/passaro-modelo.py` é a fonte editável da malha. O Blender
triangula as faces e acrescenta a espessura do papel antes de exportar 236
triângulos distribuídos em dez peças. As coordenadas de cada peça são locais
à junta correspondente. O Three.js monta a hierarquia de asas em dois
segmentos, pescoço, cabeça, cauda e apoios em torno do corpo.

As faces usam material de papel com cor por vértice e rugosidade alta. O
perfil com mais recursos usa fibras analíticas e sombra direcional. Todos
os perfis utilizam sombra de contato procedural. A camada decorativa tem
um canvas transparente dimensionado em torno da criatura. Essa câmera
acompanha o pássaro também fora da hero, já que o canvas das dobras
acompanha o papel da hero. O motor de renderização dos dois usa o mesmo
módulo Three.js e o mesmo agendador.

O SVG articulado representa visualmente a formação e o retorno à dobra.
Também acompanha a simulação quando WebGL2 está indisponível. Se o navegador
perder o contexto, o pássaro preserva o estado do voo e reassume o 3D
quando houver restauração. Movimento reduzido mantém o grou estático
da cena. Uma aba invisível suspende os avanços e retorna com o relógio
reajustado. Sair da página descarta a geometria, os materiais e o renderer.

```sh
blender -b -t 1 --factory-startup --python scripts/passaro-modelo.py
npx prettier --write src/assets/geometry/passaro-modelo.json
```

## Comportamento e navegação

O módulo `voo.js` integra física a 60 passos lógicos por segundo e interpola
a amostra de apresentação. A Utility AI compara ações a intervalos
variáveis. Energia, curiosidade, atenção, confiança, fadiga, interesse,
necessidade de repouso, exploração e temperamento influenciam as escolhas.
Permanência mínima, penalização de recência e orçamento de energia
regulam alternância entre preparação, impulso, voo ativo, planeio,
aproximação, pouso e repouso.

Os destinos são escolhidos a partir das regiões percebidas e recebem notas
de novidade, distância, recência de trajetos, direções e experiência
recente. Obstáculos, pousos e abandonos ficam em listas de tamanho fixo.
A grade de visita perde peso com a passagem do tempo. Uma nova visita usa
entropia do navegador, e a memória da mesma visita sobrevive ao recolhimento
do grou.

`ambiente.js` lê faces formadas, regiões interativas, texto, escultura,
dobras em movimento, galhos e limites da tela. As medições são agrupadas.
A busca em grade seleciona caminhos livres, suaviza os pontos intermediários
e usa forças antecipadas de desvio, aproximação, chegada e contenção.
O recorte da camada protege textos e controles na passagem atrás deles,
inclusive durante saltos de rolagem. A camada decorativa deixa os eventos
de ponteiro passarem para o site.

Durante uma mudança de viewport, a posição é reprojetada no novo espaço
e a trajetória é reconsiderada. Ao navegar de volta para a formação,
a criatura recolhe as asas e retorna à pose determinística. Uma mudança
brusca de capítulo pode alterar os apoios enquanto ela está em rota.

## Testar e reproduzir

```sh
npm run lint
npm run format:check
npm test
npm run build
npm run test:e2e -- passaro.spec.js contrato.spec.js
npm run preview -- --port 3000
```

Com a prévia ativa em outra sessão, o comando abaixo mede dez minutos de
atualizações do grou em desktop, celular, paisagem e ultrawide. Na suíte,
uma semente controlada permite reproduzir trajetórias, pousos e regressões.

```sh
ORIGAMI_PASSARO_SEGUNDOS=600 node scripts/passaro-bancada.mjs
```

O modo padrão usa SwiftShader para reproduzir os ensaios por software. Para
medir em um computador com GPU física e a aceleração do Chromium habilitada,
execute um ensaio independente:

```sh
ORIGAMI_PASSARO_GPU=hardware ORIGAMI_PASSARO_SEGUNDOS=600 node scripts/passaro-bancada.mjs
```

No PowerShell do Windows:

```powershell
$env:ORIGAMI_PASSARO_GPU = 'hardware'
$env:ORIGAMI_PASSARO_SEGUNDOS = '600'
node scripts/passaro-bancada.mjs
```

A bancada rejeita renderizadores de software conhecidos no modo hardware.
Confirme também a identificação da GPU e o estado da aceleração no navegador.
O relatório JSON inclui duração observada, renderizador, apoios distintos,
intervalos e taxa de atualizações da posição, estados, triângulos, chamadas
de desenho, contagem de recursos, heap após coleta forçada e erros.
A taxa de atualização é um indicador da animação e não uma prova isolada de
quadros efetivamente apresentados. A meta de 60 FPS deve ser confirmada por
uma captura de desempenho do compositor em hardware real.

O JSON é gerado em `artifacts/passaro-bancada.json`, diretório ignorado pelo
Git. Os seis apoios observados nos primeiros seis minutos não constituem um
resultado final de dez minutos. Até recuperar o JSON completo ou repetir o
ensaio, a duração integral e a meta de 60 FPS permanecem não verificadas.

## Comparação fora da criatura

Comparei o build com a revisão anterior `94f32f7` no mesmo Chromium,
com a camada do pássaro ocultada nos dois lados. Foram quatro poses em
1280 × 720 e quatro em 390 × 844, cobrindo abertura, formação parcial,
hero aberta e processo. Todos os oito pares foram idênticos pixel a
pixel. O contrato de jornada também verifica a árvore, o telefone, as
faces, os alvos interativos e sua reversibilidade por dez ciclos.

## Validação nos navegadores

- Chromium completou os quatro testes específicos do grou, incluindo
  perda e recuperação do contexto WebGL. Firefox e WebKit passaram nos
  três cenários de comportamento e movimento reduzido, com a recuperação
  de contexto reservada ao Chromium.
- A suíte completa no Chromium terminou com 19 aprovações, duas falhas e
  uma captura visual opcional pulada. O teste geral de `PageDown` também
  falha ao rodar isoladamente no build anterior `94f32f7`. A matriz geral
  atingiu o limite de tempo. A checagem estrutural separada percorreu 16
  posições em cada um de 16 tamanhos, de 320 × 568 a 3440 × 1440, com
  excedente horizontal zero e eventos de ponteiro livres na camada do grou.
