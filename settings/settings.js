// Copyright 2025 Robert Kooima
//
// This file is licensed under the MIT License; see LICENSE for details.

import { Note } from "../modules/note.js";
import { Storage } from "../modules/storage.js";

Note.parser = new DOMParser();

const storage = new Storage();

function add(name) {
  globalThis.fetch(name)
    .then((response) => response.text())
    .then((html) => storage.put(new Note(html)));
}

function generateTestData() {
  [0, 1, 2].forEach((i) => {
    [0, 1, 2].forEach((j) => {
      [0, 1, 2].forEach((k) => {
        if (i + j + k > 0) {
          storage.put(generateNote([i, j, k]));
        }
      });
    });
  });

  add("../etc/constitution.html");
  add("../etc/gatsby.html");
  add("../etc/test.html");
}

function factoryReset() {
  storage.delete();
  location.reload();
}

document.querySelector("#generateTestData").addEventListener(
  "click",
  generateTestData,
);

document.querySelector("#factoryReset").addEventListener(
  "click",
  factoryReset,
);

function generateNote(counts) {
  const html = document.createElement("html");
  const body = document.createElement("body");
  const main = document.createElement("main");
  const h1 = document.createElement("h1");
  const ul = document.createElement("ul");
  const li = document.createElement("li");
  const p = document.createElement("p");

  const words = ["Kirk", "Spock", "McCoy"];

  const title = counts.map((n, i) => n > 0 ? `${n} ${words[i]}` : ``);
  const text = counts.map((n, i) => Array(n * 10).fill(words[i])).flat();

  shuffle(text);

  h1.append(title.join(" ").trim());
  p.append(text.join(" ").trim());

  html.append(body);
  body.append(main);
  main.append(h1);
  main.append(ul);
  ul.append(li);
  li.append(p);

  p.setAttribute("contenteditable", "plaintext-only");

  return new Note(html.outerHTML);
}

function shuffle(a) {
  let i = a.length;
  while (i != 0) {
    let j = Math.floor(Math.random() * i);
    i--;
    [a[i], a[j]] = [a[j], a[i]];
  }
}
