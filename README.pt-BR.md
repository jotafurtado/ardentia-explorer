# Ardentia Explorador

<a href="README.md">English</a> · <b>Português</b>

Plugin para o Obsidian que deixa os nomes do explorador de arquivos mais fáceis de ler, sem renomear nada. Em cofre com nomes como `2026-12-14 - Resumo Semanal - Light.md` dentro da pasta `Resumo Semanal`, a árvore passa a mostrar só **Light**, com a data numa cápsula à direita.

Nasceu como companheiro do tema [Ardentia](https://github.com/jotafurtado/ardentia) e funciona com qualquer tema.

## O que faz

- **Data em cápsula.** A data no início do nome (`AAAA-MM-DD`, seguida do separador) sai do nome e aparece numa cápsula à direita: `14 dez` no ano corrente, `02 mar 25` nos demais.
- **Sem repetir a pasta.** O trecho do início do nome que repete o nome de uma pasta acima do arquivo é omitido. Se sobrar nada, o nome fica como está.
- **Nota-índice.** A nota cujo nome começa com o prefixo configurado seguido do separador (`00 - Índice - ...`, por padrão) aparece como **Índice**, com um ícone.
- **Pastas de intervalo.** Uma pasta chamada `2026-12-07 a 2026-12-13` aparece como `07 a 13 dez`.
- **Nome real à mão.** Passe o mouse sobre um item para ver o nome completo. Ao renomear (F2 ou menu), o campo de edição mostra e grava o nome verdadeiro.

Cada regra pode ser ligada e desligada em Configurações, Ardentia Explorador, onde também se ajustam o prefixo, o nome da nota-índice e o separador.

## Combina com

- O snippet [`ardentia-recuo-compacto`](https://github.com/jotafurtado/ardentia/blob/main/obsidian/snippets/ardentia-recuo-compacto.css), que reduz o recuo de cada nível de pasta de 22 px para 12 px.
- O plugin [Custom File Explorer Sorting](https://github.com/SebastianMC/obsidian-custom-sort), para pôr a nota-índice no topo de cada pasta:

  ```yaml
  sorting-spec: |
    target-folder: /*
    00 - Índice...
    /folders
     < a-z
    /:files
     < a-z
  ```

## Instalação

**À mão**, enquanto o plugin não está no diretório da comunidade:

1. Baixe `main.js`, `manifest.json` e `styles.css` do [release mais recente](https://github.com/jotafurtado/ardentia-explorer/releases/latest).
2. Coloque os três arquivos em `<seu cofre>/.obsidian/plugins/ardentia-explorer/`.
3. Reinicie o Obsidian e ative Ardentia Explorador em Configurações, Plugins da comunidade.

Requer o Obsidian 1.8.7 ou mais novo.

## Bom saber

- O plugin só muda o que aparece no explorador. Links, busca, abas e o nome do arquivo no disco continuam com o nome original.
- O explorador do Obsidian não tem API pública para isso: o plugin decora os itens pelo DOM, a partir do atributo `data-path`. Se uma versão nova do Obsidian mudar essa estrutura, a árvore só volta a mostrar os nomes originais.
- Os meses seguem o idioma do Obsidian. Os rótulos das configurações também: português quando ele está em português, inglês nos demais.

## Privacidade

O plugin não faz requisição de rede, não coleta telemetria e não lê nada fora do cofre.

## Desenvolvimento

```bash
npm install
npm test         # as regras de nome, com node --test
npm run dev      # gera o main.js a cada mudança
npm run build    # checa os tipos e gera o build de release
npm run lint     # as regras usadas na revisão do diretório da comunidade
```

Para testar a cópia de trabalho em um cofre, ao lado do plugin publicado:

```bash
npm run install:dev -- "/caminho/do/cofre"
```

Ele compila e instala o plugin como Ardentia Explorador (Dev), com o id `ardentia-explorer-dev`. Deixe só uma das duas versões ativa.

Uma tag no formato `x.y.z`, igual à `version` do `manifest.json`, dispara o workflow de release, que compila o plugin e anexa `main.js`, `manifest.json` e `styles.css` a um release do GitHub.

## Licença

[MIT](LICENSE)
