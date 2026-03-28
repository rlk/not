// Copyright 2025 Robert Kooima
//
// This file is licensed under the MIT License; see LICENSE for details.

import { Data } from "../modules/data.js";
import { setParser } from "../modules/document.js";
import { File } from "../modules/file.js";
import { Metadata } from "../modules/metadata.js";
import { Storage } from "../modules/storage.js";

setParser(new DOMParser());

const words = [
  "Alpha",
  "Bravo",
  "Charlie",
  "Delta",
  "Echo",
  "Foxtrot",
  "Golf",
  "Hotel",
  "India",
  "Juliett",
  "Kilo",
  "Lima",
  "Mike",
  "November",
  "Oscar",
  "Papa",
  "Quebec",
  "Romeo",
  "Sierra",
  "Tango",
  "Uniform",
  "Victor",
  "Whiskey",
  "X-ray",
  "Yankee",
  "Zulu",
];

const storage = new Storage();
const file = new File(globalThis.document);
const data = new Data(globalThis.document, storage, () => true);

function exportData() {
  data.exportAll().then((text) => file.write(text, File.name(new Date())));
}

function importData() {
  file.read().then((text) => data.importAll(text));
}

function random(a, b) {
  return a + Math.floor(Math.random() * (b - a));
}

function shuffle(a) {
  for (let i = 0; i < a.length - 1; i++) {
    const j = random(i, a.length);
    [a[i], a[j]] = [a[j], a[i]];
  }
}

function generate(itemCount, wordCounts) {
  const article = document.createElement("article");
  const h1 = document.createElement("h1");
  const ol = document.createElement("ol");

  const title = wordCounts
    .map((n, i) => n > 0 ? `${words[i]} ${n}` : ``)
    .filter((s) => s.length > 0)
    .join(" ");

  article.append(h1);
  article.append(ol);
  h1.append(title);

  for (let i = 0; i < itemCount; i++) {
    const li = document.createElement("li");
    const p = document.createElement("p");

    const text = wordCounts.map((n, i) => Array(n).fill(words[i])).flat();
    shuffle(text);

    ol.append(li);
    li.append(p);

    p.append(text.join(" ").trim());
  }

  return article;
}

async function generateAll(noteCount, itemCount) {
  for (let i = 0; i < noteCount; i++) {
    const wordCounts = Array(26)
      .fill(random(1, 10), 0, 1)
      .fill(random(1, 10), 1, 2)
      .fill(random(1, 10), 2, 3)
      .fill(0, 3);

    shuffle(wordCounts);

    const data = generate(itemCount, wordCounts).outerHTML;
    const meta = await Metadata.of(data, new Date(1000 * i));

    await storage.put(meta, data);
  }
}

async function fetchAndPut(name) {
  const response = await globalThis.fetch(name);
  const text = await response.text();

  return data.importAll(text);
}

function importExamples() {
  void fetchAndPut("../etc/constitution.html");
  void fetchAndPut("../etc/gatsby.html");
  void fetchAndPut("../etc/table.html");
  void fetchAndPut("../etc/test.html");
  void fetchAndPut("../etc/tree.html");
}

function factoryReset() {
  storage.purge();
  location.reload();
}

document.querySelector("#exportAll").addEventListener("click", exportData);
document.querySelector("#importAll").addEventListener("click", importData);

document.querySelector("#importExamples").addEventListener(
  "click",
  importExamples,
);

document.querySelector("#generateSmall").addEventListener(
  "click",
  () => generateAll(100, 10),
);
document.querySelector("#generateLarge").addEventListener(
  "click",
  () => generateAll(1000, 1000),
);

document.querySelector("#factoryReset").addEventListener(
  "click",
  factoryReset,
);
