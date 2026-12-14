import assert from "node:assert/strict";
import { test } from "node:test";
import { displayName } from "../src/display-name.ts";
import type { DateContext, DisplaySettings } from "../src/display-name.ts";

const settings: DisplaySettings = {
  dateCapsule: true,
  stripAncestorNames: true,
  dateRangeFolders: true,
  indexPrefix: "00 - Índice",
  indexLabel: "Índice",
  separator: " - ",
};

const context: DateContext = {
  months: ["jan", "fev", "mar", "abr", "mai", "jun", "jul", "ago", "set", "out", "nov", "dez"],
  currentYear: 2026,
};

const week = ["2026-12-07 a 2026-12-13", "Resumo Semanal", "Operações", "20 - Áreas"];

test("data vira cápsula e o nome da pasta acima some", () => {
  assert.deepEqual(
    displayName("2026-12-14 - Resumo Semanal - Enel Compartilha CE e RJ", false, week, settings, context),
    { title: "Enel Compartilha CE e RJ", date: "14 dez", isIndex: false },
  );
});

test("data de outro ano leva o ano com dois dígitos", () => {
  assert.equal(displayName("2025-03-02 - Plano", false, [], settings, context).date, "02 mar 25");
});

test("nota-índice vira Índice, com ou sem o nome da pasta", () => {
  for (const name of ["00 - Índice - Operações", "00 - Índice"]) {
    assert.deepEqual(displayName(name, false, week, settings, context), {
      title: "Índice",
      date: null,
      isIndex: true,
    });
  }
});

test("prefixo do índice exige o separador logo depois", () => {
  assert.equal(displayName("00 - Índice Geral", false, [], settings, context).isIndex, false);
});

test("pasta com nome igual ao prefixo do índice não vira índice", () => {
  assert.equal(displayName("00 - Índice - Velho", true, [], settings, context).isIndex, false);
});

test("pasta de intervalo no mesmo mês, entre meses e entre anos", () => {
  assert.equal(displayName("2026-12-07 a 2026-12-13", true, [], settings, context).title, "07 a 13 dez");
  assert.equal(displayName("2026-11-30 a 2026-12-06", true, [], settings, context).title, "30 nov a 06 dez");
  assert.equal(displayName("2025-12-29 a 2026-01-04", true, [], settings, context).title, "29 dez 25 a 04 jan");
});

test("nome que ficaria vazio é mantido", () => {
  assert.deepEqual(displayName("2026-12-14 - Resumo Semanal", false, ["Resumo Semanal"], settings, context), {
    title: "Resumo Semanal",
    date: "14 dez",
    isIndex: false,
  });
  assert.deepEqual(displayName("Resumo Semanal", false, ["Resumo Semanal"], settings, context), {
    title: "Resumo Semanal",
    date: null,
    isIndex: false,
  });
});

test("nota diária só com a data fica como está", () => {
  assert.deepEqual(displayName("2026-12-14", false, [], settings, context), {
    title: "2026-12-14",
    date: null,
    isIndex: false,
  });
});

test("data inválida e separador diferente não viram cápsula", () => {
  assert.equal(displayName("2026-13-40 - Nada", false, [], settings, context).date, null);
  assert.equal(displayName("2026-02-31 - Plano", false, [], settings, context).date, null);
  assert.equal(displayName("2025-02-29 - Plano", false, [], settings, context).date, null);
  assert.equal(displayName("2024-02-29 - Plano", false, [], settings, context).date, "29 fev 24");
  assert.equal(displayName("2026-02-27 a 2026-02-31", true, [], settings, context).title, "2026-02-27 a 2026-02-31");
  assert.equal(displayName("2026-12-14 1030 Reunião", false, [], settings, context).date, null);
});

test("regras desligadas devolvem o nome original", () => {
  const off: DisplaySettings = { ...settings, dateCapsule: false, stripAncestorNames: false, dateRangeFolders: false, indexPrefix: "" };
  for (const name of ["2026-12-14 - Resumo Semanal - Light", "00 - Índice - Operações"]) {
    assert.equal(displayName(name, false, week, off, context).title, name);
  }
  assert.equal(displayName("2026-12-07 a 2026-12-13", true, [], off, context).title, "2026-12-07 a 2026-12-13");
});

test("pasta com data também ganha cápsula", () => {
  assert.deepEqual(displayName("2026-11-09 - Projeto X", true, [], settings, context), {
    title: "Projeto X",
    date: "09 nov",
    isIndex: false,
  });
});
