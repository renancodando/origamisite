# Geometria e coreografia

RNCWEB | OrigamiSite

## Topologia da superfície

```mermaid
flowchart BT
    F[Face da lombada à esquerda] --- R[Face raiz da faixa central]
    R --- G[Face da lombada à direita]
    R --- T[Asa superior]
    R --- B[Asa inferior]
    T --- TL[Aba superior esquerda]
    T --- TR[Aba superior direita]
    TL --- ETL[Borda superior esquerda]
    TR --- ETR[Borda superior direita]
    B --- BL[Aba inferior esquerda]
    B --- BR[Aba inferior direita]
    BL --- EBL[Borda inferior esquerda]
    BR --- EBR[Borda inferior direita]
```

A faixa central tem onze faces. Cada uma articula duas asas de cinco faces. O cadastro possui 178 vértices materiais, 121 faces e 120 vincos. A ordem da árvore é a ordem de propagação das transformações. A cada pose, a matriz da face filha é a matriz da face pai multiplicada por uma rotação em torno da aresta em repouso. A resolução conserva comprimentos e áreas. Cada vértice material tem um ID e coordenadas UV de repouso.

Os cortes de kirigami ficam entre abas contíguas e na extremidade de algumas asas. Eles permitem explorar poses sem resolver ciclos durante a rolagem. Os vértices de lados opostos dos cortes possuem IDs distintos, mesmo quando ocupam a mesma posição em repouso. Assim, todos os vínculos registrados são juntas rígidas reais e o grafo de faces permanece conectado. As esculturas em SVG dobram faceta por faceta pelo núcleo descrito abaixo, na mesma rolagem.

## Poses e memória

A timeline lê a coordenada nativa de rolagem comparada aos marcos medidos do documento. A fase de entrada abre os vincos com atraso radial por coluna. Entre os capítulos, a matriz de cada face usa uma combinação da pose de saída, da conversão e da pose de chegada. A conversão sobe e retorna ao repouso em 35–60% do intervalo. As ações locais continuam com a própria interação de clique ou teclado.

Cada vinco guarda a intensidade máxima já renderizada, limitada ao ângulo de projeto de 117°. A memória afeta apenas o sombreamento associado ao UV e é zerada quando a cena é criada. A pose continua reversível. Nenhuma coordenada de usuário é armazenada. O quadro é redesenhado sob demanda e a cena reaproveita as matrizes, cores, texturas procedurais e buffers.

O material usa a paleta de `src/config/theme.js`, luz direcional ampla, sombras locais junto aos vincos e microfibras analíticas. O lado virado recebe as cores do verso pela orientação real da face. A geometria é desenhada em um lote de 286 triângulos. Telas largas com memória suficiente também recebem uma passagem de sombra direcional. O DPR é limitado pela largura e pela área do canvas. Ao perder o contexto WebGL, o canvas dá lugar à composição CSS/SVG subjacente e recupera a última pose quando o contexto estiver disponível. A preferência de movimento reduzido é tratada pelo controlador da página.

## Validação da malha

O passo geométrico foi verificado em 101 amostras de cada uma das oito transições. A abertura máxima entre as pontas correspondentes de uma dobradiça foi de `5,48 × 10⁻¹⁵` unidades. Ensaios em Chromium com WebGL por SwiftShader confirmaram retorno aos mesmos ângulos ao reverter, retenção da memória e recuperação após perda simulada do contexto. A inspeção do modo de sombras confirmou um lote principal e uma passagem de sombra. O modo de renderização por software usa um lote e resolução mais baixa. A verificação exclui contato global entre abas e geometria de esculturas analíticas.

## Capa RNCWEB

Em `y = 0` a página é uma carta dobrada em três. A marca RNCWEB está impressa no verso da aba de fora. A rolagem abre a aba de cima em `[0; 0,6]` e a de baixo em `[0,45; 1]` do trecho da capa. Cada aba gira no próprio vinco e fica afastada do miolo por `espessura × sin²(θ/2)`. Frente e verso recebem luz difusa pela normal real. O lombo do vinco escurece por dentro e clareia por fora. A aba de cima projeta sombra sobre o miolo pela direção da luz. A folha de baixo só aparece com a carta aberta. Fonte: `src/components/capa.js` e `src/styles/dobras.css`.

## Esculturas facetadas

`src/components/escultura.js` trata cada `[data-parte]` de um SVG como uma folha. Cada `path` ou `polygon` filho é uma aba rígida. As abas que dividem aresta viram uma árvore de vincos, montada em largura a partir da aba que contém a dobradiça da parte. Ilhas soltas se prendem pela aresta mais próxima.

- A raiz levanta de 90° a 0° nos primeiros 30% da janela da parte. Cada anel de filhas abre de 180° a 0° na própria janela, atrasada pela profundidade. Uma filha só abre depois que a mãe assentou.
- A rotação de Rodrigues gira cada aba em torno do vinco, e as matrizes se compõem pela árvore. A espessura `0,7/1536 × largura × sin²(θ/2)` separa as camadas. A projeção tem o olho no centro do `viewBox` e foco a 1,5625 × largura.
- A frente é tingida no próprio `fill`. Cores sólidas recebem o tom direto, e gradientes ganham um clone por aba. O verso usa a cor do papel vezes o brilho de Lambert. Decalques seguem a aba dona. A ordem de pintura segue a profundidade e move só os nós deslocados.
- Em repouso, os atributos e a ordem originais voltam exatos. O teste `tests/unit/papel.test.js` garante que a dobra nunca estica nem encolhe o papel.
- Na carga, cada parte só lê fase e dobradiça. Facetas, árvore e tintas são montadas no tempo ocioso, com a hero primeiro e depois a cena mais perto da tela, ou logo antes da primeira pose. Montar não escreve no DOM, então o estado em cada posição de rolagem não depende do relógio.

As ilustrações dos capítulos (`svg.origami-scene`) usam o mesmo núcleo:

- Cada objeto é uma parte `cena` com `data-fase` escalonada. A dobradiça fica na base da própria caixa.
- A sombra de contato (`[data-sombra]`) cresce à medida que a escultura levanta do chão.
- O `q` da cena é o menor entre o da face que a carrega e a faixa de visibilidade da própria cena.

## Faces do DOM e botões

Textos, cartões, ícones e controles (`[data-face]`) seguem três modelos físicos.
Nenhum deles usa `opacity: 0` para esconder papel fechado.

- **Sanfona** (`src/components/paineis.js`), para textos e cartões. A face vira
  uma tira dividida em painéis: dois, ou quatro quando o comprimento passa de
  240 px. A tira dobra no eixo declarado ou, se for muito comprida, no próprio
  comprimento. O painel 0 é a face real, recortada na própria faixa e nunca
  transformada. Os outros são cópias mudas da face (`inert`, `aria-hidden`, sem
  `id`, `name` nem ganchos `data-*` de JS), com `matrix3d` por painel. Os vincos
  se alternam entre vale e montanha, com 0,9 px de espessura por camada e
  ordem de pintura pela profundidade. Quando o verso encara a tela, entra um
  `dobra-verso` com o contorno do papel (o `clip-path` do `::before`).
- **Sombra projetada.** Um `dobra-sombra` projeta o painel que está subindo
  sobre a página. A projeção é paralela, na direção da mesma luz do brilho de
  Lambert: alta, de cima e um pouco da esquerda, como o drop-shadow dos
  cartões. Perto do papel a sombra é escura e dura. Subindo, a penumbra cresce
  e ela clareia.
- **Fechada** (`data-fechada`), a face é um pacote: a faixa do painel 0, os
  versos empilhados por cima e uma sombra de contato. O número de painéis é
  par, então a camada de cima é sempre o verso liso: azul (`--paper-back`) no
  papel creme e creme nos botões azuis. Texto com entrelinha apertada estica a
  pele até cobrir acentos e descendentes.
- **Aba**, para ícones SVG e partes de um controle. A aba gira 180° por trás do
  papel com `backface-visibility: hidden`: enquanto mostra o verso, o próprio
  papel a esconde.
- **Botão de papel.** O botão de orçamento tem dois painéis separados pelo
  vinco central. Fechado, é meio botão: o painel direito deitado sobre o
  esquerdo com o verso para cima. Ele vira de −180° a 0° ao longo da janela
  inteira. O link continua um `<a>` real, com destino e foco, e os painéis são
  `aria-hidden`.

Uma face filha só se move com a mãe em repouso, porque as cópias da mãe levam
a filha impressa e parada. Na hero, a janela da filha começa quando a da mãe
termina, e na desmontagem a filha fecha antes. No fluxo, a mãe cede parte da
janela perto do fim da página. As faces da hero e do cabeçalho só existem a
partir de `u = 0,16`, quando a folha 3D assenta. Antes disso, estão dentro do
papel dobrado. Nada recebe clique até `data-aberta`, e o foco forma o controle
antes do uso.

Com movimento reduzido, tudo é desenhado em repouso.

## Determinismo

A pose é função pura de `scrollY` e dos marcos medidos. Não há relógio, tween nem animação gravada. Os caches são de igualdade exata. Voltar a rolagem desfaz pelos mesmos ângulos. A suíte compara dez idas e voltas e verifica que nada muda com a página parada.
