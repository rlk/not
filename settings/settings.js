// Copyright 2025 Robert Kooima
//
// This file is licensed under the MIT License; see LICENSE for details.

import { Data } from "../modules/data.js";
import { File } from "../modules/file.js";
import { Note } from "../modules/note.js";
import { Storage, Stowage } from "../modules/storage.js";
import { Metadata } from "../modules/metadata.js";

Note.parser = new DOMParser();

const storage = new Storage();
const file = new File(globalThis.document);
const data = new Data(globalThis.document, storage, () => true);

function exportData() {
  data.exportAsync().then((text) => file.write(text, File.name(new Date())));
}

function importData() {
  file.read().then((text) => data.importAsync(text));
}

function shuffle(a) {
  let i = a.length;
  while (i != 0) {
    let j = Math.floor(Math.random() * i);
    i--;
    [a[i], a[j]] = [a[j], a[i]];
  }
}

function generateNote(title, words, counts, items) {
  const html = document.createElement("html");
  const body = document.createElement("body");
  const main = document.createElement("main");
  const article = document.createElement("article");
  const h1 = document.createElement("h1");
  const ul = document.createElement("ul");

  html.append(body);
  body.append(main);
  main.append(article);
  article.append(h1);
  article.append(ul);
  h1.append(title);

  for (let i = 0; i < items; i++) {
    const li = document.createElement("li");
    const p = document.createElement("p");

    const text = counts.map((n, i) => Array(n).fill(words[i])).flat();
    shuffle(text);

    ul.append(li);
    li.append(p);

    p.append(text.join(" ").trim());
  }

  return new Note(html.outerHTML);
}

function fetchAndPutAsync(name) {
  return globalThis.fetch(name)
    .then((response) => response.text())
    .then((html) => storage.putAsync(new Note(html)));
}

function stressTest() {
  const words = [
    "alpha",
    "bravo",
    "charlie",
    "delta",
    "echo",
    "foxtrot",
    "golf",
    "hotel",
    "india",
    "juliett",
    "kilo",
    "lima",
    "mike",
    "november",
    "oscar",
    "papa",
    "quebec",
    "romeo",
    "sierra",
    "tango",
    "uniform",
    "victor",
    "whiskey",
    "x-ray",
    "yankee",
    "zulu",
  ];
  const wordCount = Array.from({ length: 26 }, (_, i) => i);
  const noteCount = 1000;
  const itemCount = 100;

  for (let i = 0; i < noteCount; i++) {
    const id = String(Math.round(Math.random() * 1e6)).padStart(6, "0");
    const title = `Test ${id}`;

    shuffle(wordCount);

    storage.putAsync(generateNote(title, words, wordCount, itemCount))
      .then(() => {
        navigator.storage.estimate().then((estimate) => {
          const usage = (estimate.usage / (1024 * 1024)).toFixed(2);
          console.log(`Generated ${title}. Total usage: ${usage} MB`);
        });
      });
  }
}

function generateTestData() {
  // const words = ["Kirk", "Spock", "McCoy"];

  // [0, 1, 2].forEach((i) => {
  //   [0, 1, 2].forEach((j) => {
  //     [0, 1, 2].forEach((k) => {
  //       if (i + j + k > 0) {
  //         const counts = [i * 10, j * 10, k * 10];
  //         const title = counts.map((n, i) => n > 0 ? `${n} ${words[i]}` : ``);

  //         storage.putAsync(
  //           generateNote(title.join(" ").trim(), words, counts, 1),
  //         );
  //       }
  //     });
  //   });
  // });

  fetchAndPutAsync("../etc/constitution.html");
  fetchAndPutAsync("../etc/gatsby.html");
  fetchAndPutAsync("../etc/table.html");
  fetchAndPutAsync("../etc/test.html");
  fetchAndPutAsync("../etc/tree.html");
}

function factoryReset() {
  storage.purge();
  location.reload();
}

document.querySelector("#export").addEventListener("click", exportData);
document.querySelector("#import").addEventListener("click", importData);

document.querySelector("#generateTestData").addEventListener(
  "click",
  generateTestData,
);

document.querySelector("#stressTest").addEventListener(
  "click",
  stressTest,
);

document.querySelector("#factoryReset").addEventListener(
  "click",
  factoryReset,
);


Metadata.parser = new DOMParser();

const stowage = new Stowage();

// const key = await Metadata.of("<p>BOO</p>").then((md) => stowage.putMeta(md));
// const val = await stowage.getMeta(key);

const text = "<p>BOO</p>";

const key = await Metadata.of(text).then((meta) => stowage.put(meta, text));
console.log(key);

const meta = await stowage.getMeta(key);
console.log(meta);

const key2 = await Metadata.of(text).then((meta) => stowage.put(meta, text, key));
console.log(key2);

const key3 = await stowage.findHash(meta.hash);
console.log(key3);
