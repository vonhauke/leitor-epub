# Leitor de EPUB para desktop — Design

Data: 2026-11-19

## Intenção e motivo

Um aplicativo de desktop para ler EPUB, com visual limpo no estilo do Apple Books. É um projeto pessoal, feito pelo desafio de construí-lo e para uso próprio do autor. Não há público externo nem prazo. O que importa é ser agradável de usar todo dia e nunca perder os dados de leitura.

Plataformas: macOS (MacBook) e Windows. Formato: somente EPUB nesta versão.

## Objetivos

- Ler EPUB com a tela em duas páginas lado a lado.
- Ajustar o tamanho da fonte.
- Escolher o fundo entre três temas: Branco, Sépia e Preto (OLED).
- Mostrar contagem de páginas e porcentagem lida.
- Marcar páginas (marcadores).
- Destacar trechos com uma cor.
- Manter uma biblioteca de livros com lembrança de onde o leitor parou.

## Não objetivos (fora desta versão)

- Outros formatos (PDF, MOBI etc.).
- Notas escritas em destaques.
- Várias cores de destaque.
- Exportar destaques.
- Busca no texto, dicionário, tradução.
- Escolha de fonte (família tipográfica) e ajuste de margens ou espaçamento.
- Seção "Lendo agora" na biblioteca, coleções e etiquetas.
- Sincronização entre computadores, conta, nuvem.
- Versão para celular ou tablet.
- Livros com DRM.

## Anti-objetivos (seria um fracasso mesmo funcionando)

- Aparência de "programa": barras de ferramentas pesadas, painéis fixos, muitos botões à vista.
- Perder destaques, marcadores ou posição de leitura (por exemplo, ao fechar o app de forma abrupta ou ao trocar o tamanho da fonte).
- Alterar ou apagar o arquivo `.epub` original do usuário.

## Restrições

- Uma só base de código para macOS e Windows.
- O EPUB é reflowable: o número de páginas depende do tamanho da fonte e da janela. A contagem é calculada, não fixa.
- Tudo funciona offline e os dados ficam apenas no computador.

## Abordagens consideradas

1. **Electron + epub.js** (escolhida). Interface web em TypeScript, epub.js cuida de abrir, paginar, localizar posições e ancorar trechos. Madura e com muitos exemplos. Custo: instalador por volta de 100 MB e uso de RAM de 150 a 300 MB, aceitável para um leitor pessoal.
2. **Tauri + epub.js.** Mesma interface, casco em Rust. App bem menor e mais leve. Custo: exige aprender Rust e há mais atrito de configuração entre Windows e Mac.
3. **Motor de EPUB do zero.** Máximo aprendizado e controle. Custo: paginação de EPUB tem muitos casos difíceis (imagens, notas de rodapé, CSS do livro) e o app demoraria meses para ser usável.

Escolha do autor: **1**. O casco pode ser trocado por Tauri depois, porque a interface é a mesma.

## Decisões do autor

**Tela de leitura**
- Duas páginas lado a lado, como um livro aberto. Em janela estreita vira uma página só.
- Controles escondidos por padrão, aparecem ao mover o mouse. No topo: voltar para a biblioteca, tamanho da fonte (Aa), marcador, lista (destaques e marcadores). No rodapé: "Páginas 42–43 de 310 · 13%".

**Temas**
- Branco, Sépia, Preto (OLED).
- A escolha é sempre manual. O app não segue o modo claro/escuro do sistema.

**Destaque**
- Uma cor só (a cor se adapta a cada tema para continuar legível).
- O leitor seleciona o trecho com o mouse, aparece um botão "Destacar". Clicar num destaque existente oferece "Remover".
- Sem notas.

**Biblioteca**
- Tela inicial com grade de capas, como no Apple Books.
- Livros entram arrastando o `.epub` para a janela ou por um botão "Adicionar".
- O app guarda uma cópia do livro. Todos os livros adicionados ficam na biblioteca até serem removidos.
- Cada capa mostra o progresso (0% = não começou, 100% = terminado). Ordem padrão: aberto mais recentemente primeiro.
- O app lembra a posição de leitura de cada livro.
- Remover um livro apaga a cópia guardada e também seus destaques e marcadores, com confirmação antes. O arquivo original nunca é tocado.

## Decisões minhas (para o autor revisar)

- **Pilha técnica:** Electron, TypeScript, epub.js, Vite. React é opcional, a critério de quem construir.
- **Índice (sumário) do livro:** incluído, dentro do painel que abre por cima, junto com destaques e marcadores.
- **Navegação:** setas do teclado e clique nas bordas viram a página.
- **Armazenamento:** pasta de dados do app (userData), com cópias dos livros, capas e um arquivo de dados com posição, destaques e marcadores. Gravação segura (escrever em arquivo temporário e renomear) para evitar corrupção. Quem construir pode trocar por SQLite se achar melhor.
- **Âncoras:** posição, destaques e marcadores guardados como EPUB CFI, e não como número de página, para sobreviver a mudanças de fonte e janela.
- **Contagem de páginas:** calculada a partir das posições do epub.js e do tamanho de página renderizado. Pode ser aproximada e aparecer só depois de calculada, mas deve se atualizar ao mudar a fonte e ser coerente com a porcentagem.
- **Livro repetido:** ao adicionar um EPUB idêntico a um já existente (mesmo conteúdo), o app avisa e não duplica.
- **Marcador:** o botão alterna: marca a página (ou par de páginas) atual, e clicar de novo remove. Marcadores ficam na lista com o capítulo e a porcentagem.
- **Empacotamento:** Windows gerado nesta máquina. O build para macOS precisa de um Mac ou de CI (GitHub Actions). Sem assinatura paga da Apple, o Mac mostra aviso de segurança na primeira abertura, o que é aceitável para uso pessoal.

## O que fica para quem constrói

- Estrutura de pastas e organização do código.
- Detalhes visuais finos (espaçamentos, tipografia padrão, animação de virar página), seguindo o estilo limpo do Apple Books.
- Tratamento de EPUBs malformados ou muito grandes (mostrar erro claro, nunca travar).
- Tamanhos mínimo e máximo da fonte e passo de ajuste.
- Testes e forma de empacotar.
