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

Os cortes de kirigami ficam entre abas contíguas e na extremidade de algumas asas. Eles permitem explorar poses sem resolver ciclos durante a rolagem. Os vértices de lados opostos dos cortes possuem IDs distintos, mesmo quando ocupam a mesma posição em repouso. Assim, todos os vínculos registrados são juntas rígidas reais e o grafo de faces permanece conectado. As esculturas em SVG e relevos HTML são camadas autorais sincronizadas à mesma rolagem. A continuidade física mensurada abrange a malha WebGL.

## Poses e memória

A timeline lê a coordenada nativa de rolagem comparada aos marcos medidos do documento. A fase de entrada abre os vincos com atraso radial por coluna. Entre os capítulos, a matriz de cada face usa uma combinação da pose de saída, da conversão e da pose de chegada. A conversão sobe e retorna ao repouso em 35–60% do intervalo. As ações locais continuam com a própria interação de clique ou teclado.

Cada vinco guarda a intensidade máxima já renderizada, limitada ao ângulo de projeto de 117°. A memória afeta apenas o sombreamento associado ao UV e é zerada quando a cena é criada. A pose continua reversível. Nenhuma coordenada de usuário é armazenada. O quadro é redesenhado sob demanda e a cena reaproveita as matrizes, cores, texturas procedurais e buffers.

O material usa a paleta de `src/config/theme.js`, luz direcional ampla, sombras locais junto aos vincos e microfibras analíticas. O lado virado recebe as cores do verso pela orientação real da face. A geometria é desenhada em um lote de 286 triângulos. Telas largas com memória suficiente também recebem uma passagem de sombra direcional. O DPR é limitado pela largura e pela área do canvas. Ao perder o contexto WebGL, o canvas dá lugar à composição CSS/SVG subjacente e recupera a última pose quando o contexto estiver disponível. A preferência de movimento reduzido é tratada pelo controlador da página.

## Validação da malha

O passo geométrico foi verificado em 101 amostras de cada uma das oito transições. A abertura máxima entre as pontas correspondentes de uma dobradiça foi de `5,48 × 10⁻¹⁵` unidades. Ensaios em Chromium com WebGL por SwiftShader confirmaram retorno aos mesmos ângulos ao reverter, retenção da memória e recuperação após perda simulada do contexto. A inspeção do modo de sombras confirmou um lote principal e uma passagem de sombra. O modo de renderização por software usa um lote e resolução mais baixa. A verificação exclui contato global entre abas e geometria de esculturas analíticas.
