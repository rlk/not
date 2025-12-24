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
        add(`../etc/note-K${i}-S${j}-M${k}.html`);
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
