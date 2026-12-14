// Regras puras que transformam o nome de um arquivo ou pasta no nome exibido no explorador.
// Não dependem do Obsidian, para serem testadas com node --test.

export interface DisplaySettings {
  /** A data no início do nome vira uma cápsula à direita. */
  dateCapsule: boolean;
  /** O trecho do início do nome que repete o nome de uma pasta acima é omitido. */
  stripAncestorNames: boolean;
  /** Uma pasta chamada "AAAA-MM-DD a AAAA-MM-DD" aparece como "07 a 13 dez". */
  dateRangeFolders: boolean;
  /** Prefixo que identifica a nota-índice. Vazio desliga a regra. */
  indexPrefix: string;
  /** Nome exibido para a nota-índice. */
  indexLabel: string;
  /** Separador entre as partes do nome. */
  separator: string;
}

export interface DisplayName {
  /** Nome exibido no lugar do original. */
  title: string;
  /** Texto da cápsula de data, quando houver. */
  date: string | null;
  /** A nota é a nota-índice da pasta. */
  isIndex: boolean;
}

export interface DateContext {
  /** Nomes curtos dos meses, de janeiro a dezembro. */
  months: readonly string[];
  /** Ano corrente: datas dele aparecem sem o ano. */
  currentYear: number;
}

const ISO_DATE = /^(\d{4})-(\d{2})-(\d{2})/;
const DATE_RANGE = /^(\d{4})-(\d{2})-(\d{2})(\s+\S+\s+)(\d{4})-(\d{2})-(\d{2})$/;

interface ParsedDate {
  year: number;
  month: number;
  day: number;
}

function toDate(year: string, month: string, day: string): ParsedDate | null {
  const parsed = { year: Number(year), month: Number(month), day: Number(day) };
  // Confere a data no calendário: 2026-02-31 e 2025-02-29 não existem.
  const check = new Date(Date.UTC(parsed.year, parsed.month - 1, parsed.day));
  const valid =
    check.getUTCFullYear() === parsed.year && check.getUTCMonth() === parsed.month - 1 && check.getUTCDate() === parsed.day;
  return valid ? parsed : null;
}

function monthName(date: ParsedDate, context: DateContext): string {
  return context.months[date.month - 1] ?? String(date.month).padStart(2, "0");
}

function dayText(date: ParsedDate): string {
  return String(date.day).padStart(2, "0");
}

function yearSuffix(date: ParsedDate, context: DateContext): string {
  return date.year === context.currentYear ? "" : ` ${String(date.year).slice(-2)}`;
}

/** "14 dez" no ano corrente, "14 dez 25" nos demais. */
export function formatDate(date: ParsedDate, context: DateContext): string {
  return `${dayText(date)} ${monthName(date, context)}${yearSuffix(date, context)}`;
}

/** "07 a 13 dez", "28 nov a 04 dez" ou "28 dez 25 a 03 jan". O conector do nome original é mantido. */
function formatRange(start: ParsedDate, connector: string, end: ParsedDate, context: DateContext): string {
  const sameMonth = start.year === end.year && start.month === end.month;
  const startText = sameMonth
    ? dayText(start)
    : start.year === end.year
      ? `${dayText(start)} ${monthName(start, context)}`
      : formatDate(start, context);
  return `${startText}${connector}${formatDate(end, context)}`;
}

function stripAncestor(rest: string, ancestors: readonly string[], separator: string): string {
  for (const ancestor of ancestors) {
    const prefix = `${ancestor}${separator}`;
    if (ancestor !== "" && rest.startsWith(prefix) && rest.length > prefix.length) {
      return rest.slice(prefix.length);
    }
  }
  return rest;
}

/**
 * Calcula o nome exibido.
 * @param name nome sem extensão (basename do arquivo ou nome da pasta)
 * @param ancestors nomes das pastas acima, da mais próxima para a raiz
 */
export function displayName(
  name: string,
  isFolder: boolean,
  ancestors: readonly string[],
  settings: DisplaySettings,
  context: DateContext,
): DisplayName {
  const unchanged: DisplayName = { title: name, date: null, isIndex: false };
  const separator = settings.separator;

  if (
    !isFolder &&
    settings.indexPrefix !== "" &&
    (name === settings.indexPrefix || name.startsWith(`${settings.indexPrefix}${separator}`))
  ) {
    return { title: settings.indexLabel || name, date: null, isIndex: true };
  }

  if (isFolder && settings.dateRangeFolders) {
    const range = DATE_RANGE.exec(name);
    if (range) {
      const start = toDate(range[1] ?? "", range[2] ?? "", range[3] ?? "");
      const end = toDate(range[5] ?? "", range[6] ?? "", range[7] ?? "");
      if (start && end) {
        return { title: formatRange(start, range[4] ?? " ", end, context), date: null, isIndex: false };
      }
    }
  }

  let rest = name;
  let date: string | null = null;

  if (settings.dateCapsule && separator !== "") {
    const match = ISO_DATE.exec(name);
    const afterDate = match ? name.slice(match[0].length) : "";
    if (match && afterDate.startsWith(separator) && afterDate.length > separator.length) {
      const parsed = toDate(match[1] ?? "", match[2] ?? "", match[3] ?? "");
      if (parsed) {
        date = formatDate(parsed, context);
        rest = afterDate.slice(separator.length);
      }
    }
  }

  if (settings.stripAncestorNames && separator !== "") {
    rest = stripAncestor(rest, ancestors, separator);
  }

  if (rest === name && date === null) return unchanged;
  return { title: rest, date, isIndex: false };
}
