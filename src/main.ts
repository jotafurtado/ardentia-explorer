import { App, Plugin, PluginSettingTab, Setting, debounce, getLanguage, setIcon, setTooltip } from "obsidian";
import { displayName } from "./display-name";
import type { DateContext, DisplaySettings } from "./display-name";

interface Labels {
  dateCapsuleName: string;
  dateCapsuleDesc: string;
  stripAncestorNamesName: string;
  stripAncestorNamesDesc: string;
  dateRangeFoldersName: string;
  dateRangeFoldersDesc: string;
  indexPrefixName: string;
  indexPrefixDesc: string;
  indexLabelName: string;
  indexLabelDesc: string;
  separatorName: string;
  separatorDesc: string;
}

const LABELS_PT: Labels = {
  dateCapsuleName: "Data em Cápsula",
  dateCapsuleDesc: "A data no início do nome (AAAA-MM-DD) sai do nome e aparece numa cápsula à direita.",
  stripAncestorNamesName: "Omitir Nome da Pasta",
  stripAncestorNamesDesc: "Omite o trecho do início do nome que repete o nome de uma pasta acima do arquivo.",
  dateRangeFoldersName: "Pastas de Intervalo",
  dateRangeFoldersDesc: "Uma pasta chamada \"2026-12-07 a 2026-12-13\" aparece como \"07 a 13 dez\".",
  indexPrefixName: "Prefixo da Nota-Índice",
  indexPrefixDesc: "A nota cujo nome é este prefixo, ou começa com ele seguido do separador, aparece com o nome abaixo e um ícone. Deixe vazio para desligar.",
  indexLabelName: "Nome da Nota-Índice",
  indexLabelDesc: "Nome exibido no lugar do nome da nota-índice.",
  separatorName: "Separador",
  separatorDesc: "Texto entre as partes do nome, como em \"2026-12-14 - Título\".",
};

const LABELS_EN: Labels = {
  dateCapsuleName: "Date capsule",
  dateCapsuleDesc: "A leading date (YYYY-MM-DD) leaves the name and shows in a capsule on the right.",
  stripAncestorNamesName: "Drop folder name",
  stripAncestorNamesDesc: "Drops the start of the name when it repeats the name of a folder above the file.",
  dateRangeFoldersName: "Date range folders",
  dateRangeFoldersDesc: "A folder named \"2026-12-07 to 2026-12-13\" shows as \"07 to 13 Dec\".",
  indexPrefixName: "Index note prefix",
  indexPrefixDesc: "A note named after this prefix, or starting with it followed by the separator, shows with the name below and an icon. Leave empty to turn it off.",
  indexLabelName: "Index note name",
  indexLabelDesc: "Name shown in place of the index note's name.",
  separatorName: "Separator",
  separatorDesc: "Text between the parts of a name, as in \"2026-12-14 - Title\".",
};

/** Marca o título decorado e guarda a chave da última decoração, para não refazer à toa. */
const DECORATED_ATTR = "data-ardentia-explorer";
const ITEM_CLASS = "ardentia-explorer-item";
const NAME_CLASS = "ardentia-explorer-name";
const DATE_CLASS = "ardentia-explorer-date";
const INDEX_ICON_CLASS = "ardentia-explorer-index-icon";
const INNER_SELECTOR = ":scope > .nav-file-title-content, :scope > .nav-folder-title-content";
const TITLE_SELECTOR = ".nav-file-title[data-path], .nav-folder-title[data-path]";

function isOwnElement(node: Node): boolean {
  return node.instanceOf(HTMLElement) && (node.hasClass(NAME_CLASS) || node.hasClass(DATE_CLASS));
}

/** Mutação causada pela própria decoração: inserir ou remover o nome e a cápsula. */
function isOwnMutation(record: MutationRecord): boolean {
  if (record.type !== "childList") return false;
  const nodes = [...Array.from(record.addedNodes), ...Array.from(record.removedNodes)];
  return nodes.length > 0 && nodes.every(isOwnElement);
}

function defaultSettings(portuguese: boolean): DisplaySettings {
  return {
    dateCapsule: true,
    stripAncestorNames: true,
    dateRangeFolders: true,
    indexPrefix: portuguese ? "00 - Índice" : "00 - Index",
    indexLabel: portuguese ? "Índice" : "Index",
    separator: " - ",
  };
}

/** Meses curtos no idioma do Obsidian, sem o ponto de abreviação ("dez.", "Dec."). */
function shortMonths(language: string): string[] {
  let format: Intl.DateTimeFormat;
  try {
    format = new Intl.DateTimeFormat(language, { month: "short" });
  } catch {
    format = new Intl.DateTimeFormat("en", { month: "short" });
  }
  return Array.from({ length: 12 }, (_, month) => format.format(new Date(2000, month, 15)).replace(/\.$/, ""));
}

export default class ArdentiaExplorerPlugin extends Plugin {
  override settings: DisplaySettings = defaultSettings(false);
  labels: Labels = LABELS_EN;
  private months: string[] = [];
  private settingTab: ArdentiaExplorerSettingTab | null = null;
  private readonly observers = new Map<HTMLElement, MutationObserver>();
  private readonly pending = new Set<HTMLElement>();
  private frame: number | null = null;
  /** Muda a cada alteração de configuração, para forçar a redecoração de tudo. */
  private generation = 0;

  override async onload(): Promise<void> {
    const language = getLanguage();
    const portuguese = language.startsWith("pt");
    this.labels = portuguese ? LABELS_PT : LABELS_EN;
    this.months = shortMonths(language);

    await this.loadSettings();

    this.settingTab = new ArdentiaExplorerSettingTab(this.app, this);
    this.addSettingTab(this.settingTab);

    const sync = debounce(() => this.syncContainers(), 100, true);
    this.registerEvent(this.app.workspace.on("layout-change", sync));
    this.registerEvent(this.app.vault.on("rename", () => this.refreshAll()));
    this.app.workspace.onLayoutReady(() => this.syncContainers());
  }

  override onunload(): void {
    if (this.frame !== null) window.cancelAnimationFrame(this.frame);
    this.pending.clear();
    // Cada contêiner pode estar numa janela diferente (pop-out): limpa um por um.
    for (const [container, observer] of this.observers) {
      observer.disconnect();
      container.querySelectorAll<HTMLElement>(`[${DECORATED_ATTR}]`).forEach((title) => this.undecorate(title));
    }
    this.observers.clear();
  }

  /** O data.json mudou fora do Obsidian, por exemplo pelo Sync: relê e redecora. */
  override async onExternalSettingsChange(): Promise<void> {
    await this.loadSettings();
    this.refreshAll();
    this.settingTab?.display();
  }

  private async loadSettings(): Promise<void> {
    const stored = (await this.loadData()) as Partial<DisplaySettings> | null;
    // Atualiza o mesmo objeto, para a aba de configurações aberta continuar apontando para ele.
    Object.assign(this.settings, defaultSettings(getLanguage().startsWith("pt")), stored);
  }

  async saveSettings(): Promise<void> {
    await this.saveData(this.settings);
    this.refreshAll();
  }

  /** Redecora todos os títulos, depois de mudar uma configuração ou renomear um arquivo. */
  refreshAll(): void {
    this.generation++;
    for (const container of this.observers.keys()) this.schedule(container);
  }

  // ----------------------------------------------------------- explorador

  /** Observa o contêiner de cada explorador de arquivos aberto e solta os que fecharam. */
  private syncContainers(): void {
    const containers = new Set<HTMLElement>();
    for (const leaf of this.app.workspace.getLeavesOfType("file-explorer")) {
      const container = leaf.view.containerEl.querySelector<HTMLElement>(".nav-files-container");
      if (container) containers.add(container);
    }

    for (const [container, observer] of this.observers) {
      if (containers.has(container)) continue;
      observer.disconnect();
      this.observers.delete(container);
      this.pending.delete(container);
    }

    for (const container of containers) {
      if (this.observers.has(container)) continue;
      // O explorador desenha os itens sob demanda, ao rolar e ao abrir pastas: cada mudança agenda uma passada.
      const observer = new MutationObserver((records) => {
        if (records.some((record) => !isOwnMutation(record))) this.schedule(container);
      });
      observer.observe(container, {
        childList: true,
        subtree: true,
        characterData: true,
        attributes: true,
        attributeFilter: ["data-path"],
      });
      this.observers.set(container, observer);
      this.schedule(container);
    }
  }

  private schedule(container: HTMLElement): void {
    this.pending.add(container);
    if (this.frame !== null) return;
    this.frame = window.requestAnimationFrame(() => {
      this.frame = null;
      const containers = [...this.pending];
      this.pending.clear();
      for (const target of containers) this.decorateContainer(target);
    });
  }

  private decorateContainer(container: HTMLElement): void {
    const context: DateContext = { months: this.months, currentYear: new Date().getFullYear() };
    container.querySelectorAll<HTMLElement>(TITLE_SELECTOR).forEach((title) => this.decorate(title, context));
  }

  private decorate(title: HTMLElement, context: DateContext): void {
    const path = title.getAttribute("data-path");
    const inner = title.querySelector<HTMLElement>(INNER_SELECTOR);
    if (!path || path === "/" || !inner) return;
    // Durante a renomeação o nome original fica visível e editável: não mexa nele.
    if (title.hasClass("is-being-renamed")) return;

    const raw = inner.textContent ?? "";
    const key = `${this.generation}|${context.currentYear}|${path}|${raw}`;
    if (title.getAttribute(DECORATED_ATTR) === key) return;

    const isFolder = title.classList.contains("nav-folder-title");
    const segments = path.split("/");
    const ancestors = segments.slice(0, -1).reverse();
    const shown = displayName(raw, isFolder, ancestors, this.settings, context);

    this.undecorate(title);
    title.setAttribute(DECORATED_ATTR, key);
    if (shown.title === raw && shown.date === null && !shown.isIndex) return;

    // O nome original continua no elemento do Obsidian, escondido, porque é ele que vira campo de edição ao renomear.
    title.addClass(ITEM_CLASS);
    const name = createDiv({ cls: `tree-item-inner ${NAME_CLASS}` });
    if (shown.isIndex) setIcon(name.createSpan({ cls: INDEX_ICON_CLASS }), "list");
    name.createSpan({ text: shown.title });
    inner.after(name);
    if (shown.date !== null) title.createDiv({ cls: DATE_CLASS, text: shown.date });

    const fullName = title.querySelector(".nav-file-tag") ? `${raw}.${path.split(".").pop() ?? ""}` : raw;
    setTooltip(title, fullName, { placement: "right" });
  }

  private undecorate(title: HTMLElement): void {
    title.removeAttribute(DECORATED_ATTR);
    if (!title.hasClass(ITEM_CLASS)) return;
    title.removeClass(ITEM_CLASS);
    title.querySelectorAll(`:scope > .${NAME_CLASS}, :scope > .${DATE_CLASS}`).forEach((el) => el.remove());
    title.removeAttribute("aria-label");
    title.removeAttribute("data-tooltip-position");
  }
}

class ArdentiaExplorerSettingTab extends PluginSettingTab {
  constructor(
    app: App,
    private readonly plugin: ArdentiaExplorerPlugin,
  ) {
    super(app, plugin);
  }

  override display(): void {
    const { containerEl } = this;
    const { labels, settings } = this.plugin;
    containerEl.empty();

    const toggle = (name: string, desc: string, key: "dateCapsule" | "stripAncestorNames" | "dateRangeFolders"): void => {
      new Setting(containerEl)
        .setName(name)
        .setDesc(desc)
        .addToggle((component) =>
          component.setValue(settings[key]).onChange(async (value) => {
            settings[key] = value;
            await this.plugin.saveSettings();
          }),
        );
    };

    const text = (name: string, desc: string, key: "indexPrefix" | "indexLabel" | "separator"): void => {
      new Setting(containerEl)
        .setName(name)
        .setDesc(desc)
        .addText((component) =>
          component.setValue(settings[key]).onChange(async (value) => {
            settings[key] = value;
            await this.plugin.saveSettings();
          }),
        );
    };

    toggle(labels.dateCapsuleName, labels.dateCapsuleDesc, "dateCapsule");
    toggle(labels.stripAncestorNamesName, labels.stripAncestorNamesDesc, "stripAncestorNames");
    toggle(labels.dateRangeFoldersName, labels.dateRangeFoldersDesc, "dateRangeFolders");
    text(labels.indexPrefixName, labels.indexPrefixDesc, "indexPrefix");
    text(labels.indexLabelName, labels.indexLabelDesc, "indexLabel");
    text(labels.separatorName, labels.separatorDesc, "separator");
  }
}
