# Ardentia Explorador

<b>English</b> · <a href="README.pt-BR.md">Português</a>

Obsidian plugin that makes file explorer names easier to read, without renaming anything. In a vault with names like `2026-12-14 - Weekly Summary - Light.md` inside a `Weekly Summary` folder, the tree shows just **Light**, with the date in a capsule on the right.

Born as a companion to the [Ardentia](https://github.com/jotafurtado/ardentia) theme, it works with any theme.

## What it does

- **Date capsule.** A leading date (`YYYY-MM-DD`, followed by the separator) leaves the name and shows in a capsule on the right: `14 Dec` in the current year, `02 Mar 25` otherwise.
- **No repeated folder.** The start of the name that repeats the name of a folder above the file is dropped. If nothing would be left, the name stays as it is.
- **Index note.** A note whose name starts with the configured prefix followed by the separator (`00 - Index - ...` by default, `00 - Índice - ...` when Obsidian is in Portuguese) shows as **Index**, with an icon.
- **Date range folders.** A folder named `2026-12-07 to 2026-12-13` shows as `07 to 13 Dec`.
- **Real name at hand.** Hover an item to see its full name. When renaming (F2 or the menu), the edit field shows and saves the real name.

Each rule can be turned on and off in Settings, Ardentia Explorador, where the prefix, the index note name and the separator are set too.

## Pairs well with

- The [`ardentia-recuo-compacto`](https://github.com/jotafurtado/ardentia/blob/main/obsidian/snippets/ardentia-recuo-compacto.css) snippet, which cuts the indent of each folder level from 22 px to 12 px.
- The [Custom File Explorer Sorting](https://github.com/SebastianMC/obsidian-custom-sort) plugin, to put the index note at the top of every folder:

  ```yaml
  sorting-spec: |
    target-folder: /*
    00 - Index...
    /folders
     < a-z
    /:files
     < a-z
  ```

## Install

**By hand**, while the plugin is not in the community directory:

1. Download `main.js`, `manifest.json` and `styles.css` from the [latest release](https://github.com/jotafurtado/ardentia-explorer/releases/latest).
2. Put the three files in `<your vault>/.obsidian/plugins/ardentia-explorer/`.
3. Restart Obsidian and enable Ardentia Explorador in Settings, Community plugins.

Requires Obsidian 1.8.7 or newer.

## Good to know

- The plugin only changes what the explorer shows. Links, search, tabs and the file name on disk keep the original name.
- Obsidian's file explorer has no public API for this: the plugin decorates items through the DOM, from the `data-path` attribute. If a new Obsidian version changes that structure, the tree simply goes back to the original names.
- Month names follow Obsidian's language. So do the settings labels: Portuguese when Obsidian is in Portuguese, English otherwise.

## Privacy

The plugin makes no network requests, collects no telemetry and reads nothing outside the vault.

## Development

```bash
npm install
npm test         # the naming rules, with node --test
npm run dev      # rebuilds main.js on every change
npm run build    # type-checks and makes the release build
npm run lint     # the rules used by the community directory review
```

To try the working copy in a vault, next to the published plugin:

```bash
npm run install:dev -- "/path/to/vault"
```

It builds and installs the plugin as Ardentia Explorador (Dev), with the id `ardentia-explorer-dev`. Keep only one of the two enabled.

A tag in the `x.y.z` format, equal to the `version` in `manifest.json`, triggers the release workflow, which builds the plugin and attaches `main.js`, `manifest.json` and `styles.css` to a GitHub release.

## License

[MIT](LICENSE)
