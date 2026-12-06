# OrigamiSite

OrigamiSite é uma demonstração RNCWEB de assistência técnica em português. A rolagem nativa articula uma folha persistente em WebGL2. A interface combina relevos desenhados em SVG, controles HTML e uma visão panorâmica acessível em `#transformacao`.

## Executar

Use Node.js 20.19+ na série 20 ou Node.js 22.13+ e npm compatível. O projeto foi verificado com Node.js 24.22.3 e npm 11.19.1.

```sh
npm ci
npm run dev
npm run lint
npm run format:check
npm run test
npm run test:e2e
npm run build
npm run preview
```

O Vite gera HTML semântico e os assets com hash em `dist/`. Sirva essa pasta em um host estático. O Canvas é inicializado depois que a navegação e as ações estão disponíveis. A preferência de movimento reduzido mantém o conteúdo e os controles sem o motor WebGL.

## Personalizar

- `src/config/brand.js` define nome, slogan, favicon e logotipo. Use `logoMode: 'procedural'` para o símbolo angular. Para um logotipo autorizado, configure `logoMode: 'file'`, `logoSrc`, `logoAlt` e a proporção. SVG, PNG e WebP funcionam como arquivos de imagem. Sirva o arquivo com tipo MIME de imagem e revise SVGs recebidos antes de publicá-los.
- `src/config/theme.js` define as cores do papel, marca, iluminação e foco para o DOM e o motor. `src/config/features.js` controla a loja, avaliações, FAQ e pré-diagnóstico.
- `src/config/business.js` guarda os dados reais do comércio. O campo `whatsapp` aceita o padrão E.164. Com o número ausente, os formulários só preparam texto local de demonstração. O domínio, quando cadastrado, gera canonical e sitemap no build.
- `src/data/` contém serviços, marcas, perguntas, avaliações e produtos. Cada produto aceita preço em centavos, variantes, disponibilidade e fotos opcionais. Use `images: []` para geometria em papel. Para fotos, configure `src`, `alt`, `width` e `height`. Arquivos locais podem ficar em `public/assets/products/`. Falhas de imagem retomam a geometria no mesmo espaço.
- `src/adapters/content-repository.js` define o contrato de dados. Um adaptador futuro pode usar a mesma interface em vez dos módulos locais. As ações de WhatsApp exigem confirmação explícita do visitante no link preparado.

Veja [Geometria e coreografia](docs/engine.md) e [Validação do OrigamiSite](docs/validacao.md).

Autoria RNCWEB.
