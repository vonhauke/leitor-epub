# Leitor

Leitor de EPUB para Windows e macOS: biblioteca com capas, duas páginas lado a lado, três temas
(Branco, Sépia, Preto), tamanho de fonte, contagem de páginas e porcentagem, marcadores e destaques, busca de palavras no livro (Ctrl/Cmd+F) e quantas páginas faltam para o fim do capítulo.

O design está em `docs/superpowers/specs/2026-11-19-epub-reader-design.md` e o plano de
implementação em `docs/superpowers/plans/2026-11-19-epub-reader.md`.

## Desenvolvimento

```bash
npm install
npm run dev        # abre o app com recarga automática
npm test           # testes (Vitest)
npx tsc --noEmit -p .
```

Se o Electron reclamar que não está instalado, rode `node node_modules/electron/install.js`
(o npm pode bloquear o script de instalação dele).

## Gerar os instaladores

```bash
npm run dist:win   # Windows: dist/Leitor Setup <versão>.exe
npm run dist:mac   # macOS (precisa rodar num Mac): dist/Leitor-<versão>.dmg
```

O workflow `.github/workflows/build.yml` roda os testes e gera o `.dmg` (e o `.exe`) no GitHub
Actions, o que dispensa ter um Mac à mão.

## Primeira abertura no macOS

O app não é assinado nem notarizado pela Apple (isso exige uma conta de desenvolvedor paga),
então o macOS mostra um aviso na primeira vez. Para abrir: arraste o app para a pasta
Aplicativos, clique nele com o **botão direito → Abrir** e confirme em **Abrir**. Se ainda assim
bloquear, vá em **Ajustes do Sistema → Privacidade e Segurança** e clique em **Abrir mesmo assim**.
Isso só é necessário uma vez.

## Onde ficam seus dados

Na pasta de dados do app (no Windows `%APPDATA%\leitor-epub`, no Mac
`~/Library/Application Support/leitor-epub`): as cópias dos livros, as capas e o `data.json`
com posição de leitura, destaques e marcadores. O arquivo `.epub` original nunca é alterado.
