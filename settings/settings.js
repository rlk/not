// Copyright 2025 Robert Kooima
//
// This file is licensed under the MIT License; see LICENSE for details.

import { Data } from "../modules/data.js";
import { setParser } from "../modules/document.js";
import { File } from "../modules/file.js";
import { generateArticles } from "../modules/generator.js";
import { Storage } from "../modules/storage.js";

setParser(new DOMParser());

const storage = new Storage();
const file = new File(globalThis.document);
const data = new Data(globalThis.document, storage, () => true);

async function logStorage() {
  const estimate = await navigator.storage.estimate();
  const mb = estimate.usage / 1024.0 / 1024.0;

  console.log(`NOT storage estimate: ${mb.toPrecision(4)} MB`);
}

async function importFetch(name) {
  const response = await globalThis.fetch(name);
  const text = await response.text();

  return data.importAll(text);
}

async function exportAll() {
  await data.exportAll()
    .then((all) => file.write(all, File.name(new Date())));
}

async function importAll() {
  await file.read()
    .then((all) => data.importAll(all));
}

async function importExamples() {
  await importFetch("../etc/constitution.html");
  await importFetch("../etc/gatsby.html");
  await importFetch("../etc/keys.html");
  await importFetch("../etc/table.html");
  await importFetch("../etc/test.html");
  await importFetch("../etc/tree.html");
}

async function generateSmall() {
  await generateArticles(storage, 100, 10).then(() => logStorage());
}

async function generateLarge() {
  await generateArticles(storage, 1000, 1000).then(() => logStorage());
}

async function factoryReset() {
  await storage.purge()
    .then(() => location.reload());
}

document.getElementById("exportAll")
  .addEventListener("click", exportAll);
document.getElementById("importAll")
  .addEventListener("click", importAll);
document.getElementById("importExamples")
  .addEventListener("click", importExamples);
document.getElementById("generateSmall")
  .addEventListener("click", generateSmall);
document.getElementById("generateLarge")
  .addEventListener("click", generateLarge);
document.getElementById("factoryReset")
  .addEventListener("click", factoryReset);
