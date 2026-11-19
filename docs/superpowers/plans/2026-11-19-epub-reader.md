# Leitor de EPUB Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Aplicativo de desktop (Windows e macOS) para ler EPUB, com biblioteca, duas páginas lado a lado, três temas, fonte ajustável, contagem de páginas, porcentagem, marcadores e destaque de uma cor.

**Architecture:** Electron com dois lados. O processo principal (Node) cuida de arquivos: copia os EPUBs para a pasta de dados do app, extrai título, autor e capa, e grava um `data.json` com escrita atômica. O renderer (React + TypeScript) mostra a biblioteca e o leitor, usando epub.js para paginar e ancorar posições por EPUB CFI. Os dois lados conversam por IPC, com uma API tipada exposta pelo preload.

**Tech Stack:** Electron, electron-vite, React, TypeScript, epubjs, jszip, fast-xml-parser, Vitest, @testing-library/react, electron-builder.

**Spec:** `docs/superpowers/specs/2026-11-19-epub-reader-design.md`

## Global Constraints

- Plataformas: Windows e macOS, uma só base de código.
- Somente EPUB. Sem DRM.
- Tudo offline. Dados só no computador, na pasta `app.getPath('userData')`.
- Temas: exatamente três, `white` (Branco), `sepia` (Sépia), `black` (Preto OLED). Escolha sempre manual, nunca seguir o modo do sistema.
- Tela de leitura: duas páginas lado a lado; uma página só em janela estreita (breakpoint 900 px).
- Rodapé de leitura no formato: `Páginas 42–43 de 310 · 13%` (uma página: `Página 42 de 310 · 13%`).
- Destaque: uma cor só (adaptada a cada tema), sem notas.
- Posição, destaques e marcadores guardados como EPUB CFI, nunca como número de página.
- O arquivo `.epub` original nunca é alterado nem apagado.
- Remover um livro apaga a cópia, a capa, os destaques e os marcadores dele, após confirmação.
- Livro idêntico (mesmo SHA-256 do conteúdo) não é duplicado.
- Biblioteca ordenada por `lastOpenedAt` decrescente; livros nunca abertos ficam depois, por `addedAt` decrescente.
- Interface em português do Brasil.
- Controles da leitura escondidos por padrão; aparecem ao mover o mouse.

## Review Focus

1. Arquivo que não é EPUB válido (zip corrompido, sem `container.xml`) ao adicionar: erro claro, nada gravado, app não trava. (Task 3)
2. EPUB sem capa ou sem sumário: biblioteca mostra capa genérica, painel mostra "Sem índice", leitura funciona. (Tasks 2, 6, 9)
3. Mudar o tamanho da fonte com o livro aberto: a posição de leitura e os destaques continuam no mesmo trecho. (Tasks 7, 11)
4. Seleção de texto que cruza a divisão entre as duas páginas: destaque criado inteiro, sem erro. (Task 11)
5. `data.json` corrompido ou escrita interrompida (fechar o app de forma abrupta): o app abre usando a cópia anterior e não perde a biblioteca. (Task 1)

---

### Task 1: Projeto base e armazenamento seguro

**Files:**
- Create: `package.json`, `electron.vite.config.ts`, `tsconfig.json`, `.gitignore`, `vitest.config.ts`
- Create: `src/main/index.ts`, `src/preload/index.ts`, `src/renderer/index.html`, `src/renderer/main.tsx`, `src/renderer/App.tsx`
- Create: `src/shared/types.ts`, `src/main/jsonStore.ts`
- Test: `src/main/jsonStore.test.ts`

**Interfaces:**
- Produces: `src/shared/types.ts` exporta `Book`, `Highlight`, `Bookmark`, `Settings`, `Theme`, `AppData`:
  - `Theme = 'white' | 'sepia' | 'black'`
  - `Book { id: string; title: string; author: string; hasCover: boolean; addedAt: number; lastOpenedAt: number | null; progress: number; location: string | null }` (`id` = SHA-256 hex, `progress` de 0 a 1)
  - `Highlight { id: string; bookId: string; cfiRange: string; text: string; createdAt: number }`
  - `Bookmark { id: string; bookId: string; cfi: string; chapter: string; progress: number; createdAt: number }`
  - `Settings { theme: Theme; fontSize: number }`
  - `AppData { version: 1; books: Book[]; highlights: Highlight[]; bookmarks: Bookmark[]; settings: Settings }`
- Produces: `class JsonStore<T>` em `jsonStore.ts`: `constructor(filePath: string, defaults: T)`, `load(): T`, `save(data: T): void`. `save` escreve em `<arquivo>.tmp`, renomeia para o arquivo e mantém a versão anterior em `<arquivo>.bak`. `load` lê o arquivo; se faltar ou estiver inválido, lê o `.bak`; se também falhar, devolve `defaults`.

- [ ] **Step 1: Criar o projeto** com o template `react-ts` do electron-vite (`npm create @quick-start/electron`), instalar `epubjs jszip fast-xml-parser` e as dependências de teste (`vitest`, `@testing-library/react`, `jsdom`). `git init`. `.gitignore` com `node_modules`, `out`, `dist`, `.superpowers`. Script `npm test` roda `vitest run`.
- [ ] **Step 2: Escrever os testes** em `jsonStore.test.ts` (diretório temporário por teste):
  - `load devolve defaults quando o arquivo não existe`
  - `save e load fazem round trip`
  - `load usa o .bak quando o arquivo principal está corrompido` (escreva `{` no arquivo principal após dois `save`; esperado: o dado do primeiro `save`)
  - `load devolve defaults quando arquivo e .bak estão corrompidos`
  - `save não deixa .tmp para trás`
- [ ] **Step 3: Rodar** `npx vitest run src/main/jsonStore.test.ts`. Esperado: FALHA (módulo não existe).
- [ ] **Step 4: Implementar** `JsonStore` e `types.ts` conforme as Interfaces, com `fs` síncrono.
- [ ] **Step 5: Rodar** o mesmo comando. Esperado: PASSA (5 testes).
- [ ] **Step 6: Verificar** `npm run dev`: abre uma janela com "Leitor de EPUB" na tela.
- [ ] **Step 7: Commit** `git add -A && git commit -m "chore: scaffold electron app and atomic json store"`

### Task 2: Extração de metadados do EPUB

**Files:**
- Create: `src/main/epubMeta.ts`
- Test: `src/main/epubMeta.test.ts`, helper `src/main/testing/makeEpub.ts`

**Interfaces:**
- Produces: `extractMeta(buffer: Buffer): Promise<{ title: string; author: string; cover: Buffer | null }>`. Lança `Error('EPUB inválido')` se o zip estiver corrompido ou faltar `META-INF/container.xml` ou o OPF.
- Produces (teste): `makeEpub(opts: { title?: string; author?: string; cover?: boolean; toc?: boolean }): Promise<Buffer>` gera um EPUB mínimo válido com jszip.

- [ ] **Step 1: Escrever** `makeEpub` e os testes:
  - `lê título e autor do OPF`
  - `devolve a imagem da capa declarada via meta cover ou properties="cover-image"`
  - `devolve cover null quando o livro não tem capa`
  - `usa "Sem título" e "Autor desconhecido" quando faltam metadados`
  - `lança "EPUB inválido" para um buffer que não é zip`
  - `lança "EPUB inválido" quando falta container.xml`
- [ ] **Step 2: Rodar** `npx vitest run src/main/epubMeta.test.ts`. Esperado: FALHA.
- [ ] **Step 3: Implementar** `extractMeta`: jszip abre o buffer, fast-xml-parser lê `container.xml` para achar o OPF, depois `dc:title`, `dc:creator` e o item de capa do manifesto.
- [ ] **Step 4: Rodar** de novo. Esperado: PASSA (6 testes).
- [ ] **Step 5: Commit** `git commit -am "feat: extract epub metadata and cover"`

### Task 3: Serviço de biblioteca

**Files:**
- Create: `src/main/library.ts`
- Test: `src/main/library.test.ts`

**Interfaces:**
- Consumes: `JsonStore<AppData>`, `extractMeta`, `makeEpub`.
- Produces: `class Library` com `constructor(dataDir: string, store: JsonStore<AppData>)` e:
  - `list(): Book[]` (já na ordem da spec)
  - `add(filePath: string): Promise<{ status: 'added' | 'duplicate'; book: Book }>` (lança `Error` com mensagem em português para arquivo inválido)
  - `remove(bookId: string): void` (apaga cópia em `<dataDir>/books/<id>.epub`, capa em `<dataDir>/covers/<id>.jpg` e destaques e marcadores do livro)
  - `readBook(bookId: string): Buffer`
  - `readCover(bookId: string): Buffer | null`
  - `saveProgress(bookId: string, p: { location: string; progress: number }): void` (também atualiza `lastOpenedAt`)
  - `markOpened(bookId: string): void`

- [ ] **Step 1: Escrever os testes** (diretório temporário e EPUBs de `makeEpub`):
  - `add copia o livro e devolve status added com título e autor`
  - `add do mesmo conteúdo com outro nome devolve duplicate e não cria segundo registro`
  - `add de arquivo que não é epub lança erro e não grava nada em books/ nem em data`
  - `add não altera nem apaga o arquivo original`
  - `add de livro sem capa guarda hasCover false`
  - `remove apaga cópia, capa, destaques e marcadores do livro e mantém os de outros livros`
  - `list ordena por lastOpenedAt desc e põe nunca abertos depois por addedAt desc`
  - `saveProgress persiste location e progress e atualiza lastOpenedAt`
- [ ] **Step 2: Rodar** `npx vitest run src/main/library.test.ts`. Esperado: FALHA.
- [ ] **Step 3: Implementar** `Library` conforme as Interfaces; id = SHA-256 hex do conteúdo; gravar via `store.save` a cada mudança.
- [ ] **Step 4: Rodar** de novo. Esperado: PASSA (8 testes).
- [ ] **Step 5: Commit** `git commit -am "feat: library service with dedupe and safe remove"`

### Task 4: Destaques, marcadores, configurações e IPC

**Files:**
- Create: `src/main/userData.ts`, `src/main/ipc.ts`
- Modify: `src/main/index.ts`, `src/preload/index.ts`
- Create: `src/shared/api.ts`
- Test: `src/main/userData.test.ts`

**Interfaces:**
- Consumes: `JsonStore<AppData>`.
- Produces: `class UserData` com `constructor(store)` e: `listHighlights(bookId): Highlight[]`, `addHighlight(h: Omit<Highlight,'id'|'createdAt'>): Highlight`, `removeHighlight(id): void`, `listBookmarks(bookId): Bookmark[]`, `addBookmark(b: Omit<Bookmark,'id'|'createdAt'>): Bookmark`, `removeBookmark(id): void`, `getSettings(): Settings`, `setSettings(s: Partial<Settings>): Settings`. Padrão de `Settings`: `{ theme: 'white', fontSize: 100 }` (fontSize em porcentagem).
- Produces: `src/shared/api.ts` define `interface Api` com os métodos acima mais os de `Library` (`list`, `add`, `remove`, `readBook` como `ArrayBuffer`, `readCover` como `string | null` em data URL, `saveProgress`, `markOpened`) e `pickFiles(): Promise<string[]>` (diálogo nativo, filtro `.epub`) e `pathForFile(file: File): string`. O preload expõe `window.api: Api`. `ipc.ts` registra um handler `ipcMain.handle` por método.

- [ ] **Step 1: Escrever os testes** de `UserData`:
  - `addHighlight gera id e createdAt e listHighlights filtra por livro`
  - `removeHighlight remove só o destaque indicado`
  - `addBookmark e removeBookmark funcionam e listBookmarks filtra por livro`
  - `getSettings devolve o padrão white e 100`
  - `setSettings mescla e persiste parcialmente`
- [ ] **Step 2: Rodar** `npx vitest run src/main/userData.test.ts`. Esperado: FALHA.
- [ ] **Step 3: Implementar** `UserData`, `api.ts`, `ipc.ts` e o preload (`contextIsolation: true`, `nodeIntegration: false`).
- [ ] **Step 4: Rodar** os testes. Esperado: PASSA (5 testes).
- [ ] **Step 5: Verificar** `npm run dev`; no console do renderer `await window.api.list()` devolve `[]`.
- [ ] **Step 6: Commit** `git commit -am "feat: user data store and typed ipc api"`

### Task 5: Temas e tamanho de fonte

**Files:**
- Create: `src/renderer/theme/themes.ts`, `src/renderer/theme/ThemeProvider.tsx`, `src/renderer/theme/theme.css`
- Test: `src/renderer/theme/themes.test.ts`

**Interfaces:**
- Produces: `themes: Record<Theme, { bg: string; text: string; ui: string; highlight: string; highlightText: string }>` com Branco `#ffffff`, Sépia `#f4ecd8` e Preto `#000000` como `bg`; `clampFontSize(n: number): number` (limita a 70–200, passo de 10); `useSettings(): { settings: Settings; setTheme(t: Theme): void; setFontSize(n: number): void }` via `ThemeProvider`, que aplica variáveis CSS em `document.documentElement` e persiste com `window.api.setSettings`.

- [ ] **Step 1: Escrever os testes:** `clampFontSize limita em 70 e 200`, `clampFontSize arredonda para múltiplo de 10`, `os três temas têm contraste mínimo 4.5:1 entre bg e text` (função de contraste WCAG no teste), `o destaque de cada tema tem contraste mínimo 3:1 com bg`.
- [ ] **Step 2: Rodar** `npx vitest run src/renderer/theme`. Esperado: FALHA.
- [ ] **Step 3: Implementar** `themes.ts` (cores a critério de quem implementa, respeitando os testes), `ThemeProvider` e o CSS com variáveis.
- [ ] **Step 4: Rodar** de novo. Esperado: PASSA.
- [ ] **Step 5: Commit** `git commit -am "feat: three manual themes and font size settings"`

### Task 6: Tela da biblioteca

**Files:**
- Create: `src/renderer/library/LibraryScreen.tsx`, `BookCard.tsx`, `library.css`
- Modify: `src/renderer/App.tsx` (estado `view: { name: 'library' } | { name: 'reader'; bookId: string }`)
- Test: `src/renderer/library/LibraryScreen.test.tsx`

**Interfaces:**
- Consumes: `window.api` (mock nos testes), `useSettings`.
- Produces: `<LibraryScreen onOpen={(bookId: string) => void} />`.

- [ ] **Step 1: Escrever os testes** (api simulada):
  - `mostra estado vazio com "Arraste um arquivo .epub aqui ou clique em Adicionar" sem livros`
  - `mostra título, autor e porcentagem de cada livro`
  - `livro sem capa mostra capa genérica com o título`
  - `soltar um arquivo .epub chama api.add com o caminho`
  - `resultado duplicate mostra aviso "Este livro já está na biblioteca"`
  - `erro de add mostra a mensagem em vez de travar`
  - `remover pede confirmação e só chama api.remove depois de confirmar`
  - `clicar na capa chama onOpen com o id do livro`
- [ ] **Step 2: Rodar** `npx vitest run src/renderer/library`. Esperado: FALHA.
- [ ] **Step 3: Implementar** grade de capas, arrastar e soltar (usando `api.pathForFile`), botão "Adicionar" (`api.pickFiles`), menu de remoção com diálogo de confirmação, seletor dos três temas no canto.
- [ ] **Step 4: Rodar** de novo. Esperado: PASSA (8 testes).
- [ ] **Step 5: Verificar** `npm run dev`: arrastar um EPUB real faz a capa aparecer; reabrir o app mantém o livro.
- [ ] **Step 6: Commit** `git commit -am "feat: library screen"`

### Task 7: Leitor com duas páginas

**Files:**
- Create: `src/renderer/reader/ReaderScreen.tsx`, `useRendition.ts`, `reader.css`
- Modify: `src/renderer/App.tsx`

**Interfaces:**
- Consumes: `window.api.readBook`, `saveProgress`, `markOpened`, `useSettings`.
- Produces: `useRendition(bookId: string, container: RefObject<HTMLElement>): { book: Book; rendition: Rendition; ready: boolean; error: string | null }` (de epubjs). `<ReaderScreen bookId onClose />`. A rendition usa `flow: 'paginated'` e `spread: 'auto'` com `minSpreadWidth: 900`. Aplica o tema e o `fontSize` do `useSettings` ao conteúdo (`rendition.themes`).

- [ ] **Step 1: Implementar** a abertura do livro (bytes via `readBook`, restaurar `location`, chamar `markOpened`), virar página por setas do teclado e clique nas bordas, botão voltar, controles do topo que aparecem ao mover o mouse e somem após 2,5 s parado, e gravar a posição a cada mudança (`relocated`), com debounce de 500 ms.
- [ ] **Step 2: Tratar erros:** se o livro não abrir, mostrar mensagem e botão para voltar à biblioteca.
- [ ] **Step 3: Verificar manualmente** (`npm run dev`) com um EPUB real: duas páginas em janela larga; uma página ao estreitar abaixo de 900 px; fechar e reabrir volta ao mesmo ponto; trocar o tema muda o texto e o fundo; aumentar a fonte mantém o trecho na tela (Review Focus 3).
- [ ] **Step 4: Commit** `git commit -am "feat: two-page reader with persisted position"`

### Task 8: Contagem de páginas e porcentagem

**Files:**
- Create: `src/renderer/reader/pages.ts`, `src/renderer/reader/PageFooter.tsx`
- Modify: `src/renderer/reader/ReaderScreen.tsx`
- Test: `src/renderer/reader/pages.test.ts`

**Interfaces:**
- Produces: `computePageInfo(i: { progress: number; charsTotal: number; charsPerPage: number; spreadSize: 1 | 2 }): { firstPage: number; lastPage: number; totalPages: number; percent: number }` com `totalPages = ceil(charsTotal / charsPerPage)`, `firstPage = clamp(floor(progress * totalPages) + 1, 1, totalPages)`, `lastPage = min(firstPage + spreadSize - 1, totalPages)`, `percent = round(progress * 100)`. `formatFooter(info): string` no formato da spec.
- Produces: `useLocations(book: Book): { charsTotal: number | null }` gera as locations do epub.js em segundo plano sem travar a tela.

- [ ] **Step 1: Escrever os testes:** `percent arredonda progress para inteiro`, `totalPages sobe ao aumentar a fonte (charsPerPage menor)`, `lastPage nunca passa de totalPages`, `no começo do livro a página é 1 e a porcentagem 0`, `no fim do livro a página é a última e a porcentagem 100`, `formatFooter com duas páginas usa "Páginas 42–43 de 310 · 13%"`, `formatFooter com uma página usa "Página 42 de 310 · 13%"`.
- [ ] **Step 2: Rodar** `npx vitest run src/renderer/reader/pages.test.ts`. Esperado: FALHA.
- [ ] **Step 3: Implementar** `pages.ts`. Estimar `charsPerPage` pela quantidade de texto visível na tela atual (medida a cada mudança de fonte ou de tamanho da janela). Enquanto `charsTotal` não estiver calculado, o rodapé mostra só a porcentagem.
- [ ] **Step 4: Rodar** os testes. Esperado: PASSA (7 testes).
- [ ] **Step 5: Verificar manualmente:** o total de páginas muda ao mudar a fonte; a porcentagem não muda. Abrir um EPUB grande (50 MB ou mais) não congela a janela.
- [ ] **Step 6: Commit** `git commit -am "feat: page count and progress footer"`

### Task 9: Painel lateral e índice

**Files:**
- Create: `src/renderer/reader/SidePanel.tsx`, `TocList.tsx`
- Modify: `src/renderer/reader/ReaderScreen.tsx`
- Test: `src/renderer/reader/TocList.test.tsx`

**Interfaces:**
- Produces: `<SidePanel tabs="toc | highlights | bookmarks" />` que abre por cima do texto e fecha com Esc ou clique fora. `<TocList items={TocItem[]} onSelect={(href: string) => void} />`.

- [ ] **Step 1: Escrever os testes:** `lista os capítulos e chama onSelect com o href`, `mostra "Sem índice" quando items está vazio`, `capítulos aninhados aparecem indentados`.
- [ ] **Step 2: Rodar** `npx vitest run src/renderer/reader/TocList.test.tsx`. Esperado: FALHA.
- [ ] **Step 3: Implementar** o painel com três abas (Índice, Destaques, Marcadores; as duas últimas ficam vazias até as Tasks 10 e 11) e ligar o botão do topo.
- [ ] **Step 4: Rodar** de novo. Esperado: PASSA (3 testes).
- [ ] **Step 5: Commit** `git commit -am "feat: side panel with table of contents"`

### Task 10: Marcadores

**Files:**
- Create: `src/renderer/reader/BookmarksList.tsx`, `src/renderer/reader/bookmarks.ts`
- Modify: `ReaderScreen.tsx`, `SidePanel.tsx`
- Test: `src/renderer/reader/bookmarks.test.ts`

**Interfaces:**
- Consumes: `api.listBookmarks`, `api.addBookmark`, `api.removeBookmark`.
- Produces: `findBookmarkAt(bookmarks: Bookmark[], startCfi: string, endCfi: string, compare: (a: string, b: string) => number): Bookmark | undefined` (acha o marcador cujo `cfi` cai entre o início e o fim da tela atual).

- [ ] **Step 1: Escrever os testes:** `acha o marcador dentro da tela atual`, `não acha marcador fora da tela`, `devolve undefined sem marcadores`.
- [ ] **Step 2: Rodar** `npx vitest run src/renderer/reader/bookmarks.test.ts`. Esperado: FALHA.
- [ ] **Step 3: Implementar** `findBookmarkAt`, o botão de marcador no topo (preenchido quando a tela atual tem marcador; clicar alterna) e a lista de marcadores no painel com capítulo e porcentagem; clicar leva à posição.
- [ ] **Step 4: Rodar** os testes. Esperado: PASSA (3 testes).
- [ ] **Step 5: Verificar manualmente:** marcar, fechar o app, reabrir, o marcador continua; remover pela lista.
- [ ] **Step 6: Commit** `git commit -am "feat: bookmarks"`

### Task 11: Destaques

**Files:**
- Create: `src/renderer/reader/HighlightsList.tsx`, `src/renderer/reader/SelectionToolbar.tsx`, `src/renderer/reader/highlights.ts`
- Modify: `ReaderScreen.tsx`, `SidePanel.tsx`
- Test: `src/renderer/reader/highlights.test.ts`

**Interfaces:**
- Consumes: `api.listHighlights`, `api.addHighlight`, `api.removeHighlight`, `rendition.annotations.highlight`.
- Produces: `normalizeSelectionText(raw: string): string` (colapsa espaços e quebras de linha, corta nas pontas, limita a 300 caracteres com "…"); `applyHighlights(rendition: Rendition, items: Highlight[], style: { fill: string }): void` (reaplica todos ao abrir o livro e quando a fonte, o tema ou o tamanho da janela mudam).

- [ ] **Step 1: Escrever os testes:** `normalizeSelectionText colapsa espaços e quebras de linha`, `normalizeSelectionText limita a 300 caracteres e termina com "…"`, `normalizeSelectionText de texto vazio devolve string vazia`.
- [ ] **Step 2: Rodar** `npx vitest run src/renderer/reader/highlights.test.ts`. Esperado: FALHA.
- [ ] **Step 3: Implementar:** ao selecionar texto (evento `selected` do epub.js) aparece o botão "Destacar" perto da seleção; clicar salva com `api.addHighlight({ bookId, cfiRange, text })` e pinta com a cor do tema; clicar num destaque existente mostra "Remover". Seleção vazia não mostra o botão. A lista no painel mostra o texto e o capítulo, e clicar leva ao trecho.
- [ ] **Step 4: Rodar** os testes. Esperado: PASSA (3 testes).
- [ ] **Step 5: Verificar manualmente** (Review Focus 3 e 4): destacar um trecho que atravessa as duas páginas; mudar a fonte e trocar de tema; o destaque continua no mesmo trecho com a cor do tema; fechar e reabrir o app, o destaque continua.
- [ ] **Step 6: Commit** `git commit -am "feat: highlights"`

### Task 12: Empacotamento

**Files:**
- Create: `electron-builder.yml`, `.github/workflows/build.yml`, `README.md`

- [ ] **Step 1: Configurar** o electron-builder: alvo `nsis` para Windows e `dmg` para macOS, `appId` e nome do app "Leitor".
- [ ] **Step 2: Rodar** `npm run build && npx electron-builder --win`. Esperado: instalador em `dist/`.
- [ ] **Step 3: Instalar** o instalador numa pasta limpa e repetir o fluxo completo: adicionar livro, ler, mudar fonte e tema, marcar, destacar, fechar, reabrir, remover o livro.
- [ ] **Step 4: Workflow** do GitHub Actions que roda `npm test` e gera o `dmg` em runner macOS (sem assinatura). O README explica o aviso de segurança da Apple na primeira abertura (clicar com o botão direito em Abrir).
- [ ] **Step 5: Commit** `git add -A && git commit -m "build: windows installer and macOS ci build"`

---

## Self-Review (spec ↔ plano)

- Duas páginas e uma em janela estreita: Task 7. Temas manuais: Tasks 5 e 6. Fonte ajustável: Tasks 5 e 7. Contagem de páginas e porcentagem: Task 8. Marcador: Task 10. Destaque de uma cor sem notas: Task 11. Biblioteca (grade, arrastar, botão, duplicado, remover com confirmação, ordem, lembrar posição): Tasks 3 e 6. Índice, setas e clique nas bordas: Tasks 7 e 9. Armazenamento seguro: Task 1. Windows e Mac: Task 12.
- Tipos consistentes entre tarefas: `Book`, `Highlight`, `Bookmark`, `Settings` e `Api` definidos nas Tasks 1 e 4 e usados com os mesmos nomes depois.
- Verificações manuais ficam nas Tasks 7, 8, 10 e 11 porque dependem da renderização real do epub.js, que o ambiente de teste (jsdom) não reproduz.
