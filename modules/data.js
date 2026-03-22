// Copyright 2025 Robert Kooima
//
// This file is licensed under the MIT License; see LICENSE for details.

import { Metadata } from "./metadata.js";
import {
  editableSelector,
  emptyHTML,
  parseDocument,
  replaceDocument,
  rootSelector,
} from "./document.js";

const LAST_USED_KEY_ITEM = "notStorageLastKey";

export class Data {
  static confirm;

  constructor(document, storage, confirm) {
    this.document = document;
    this.storage = storage;
    this.confirm = confirm;
    this.refresh = undefined;

    this.backKeys = [];
    this.foreKeys = [];
  }

  static async create(document, storage, confirm) {
    const data = new Data(document, storage, confirm);

    await data.loadAsync(+localStorage.getItem(LAST_USED_KEY_ITEM) || 0)
      .catch(() => data.luckyAsync("Untitled"))
      .catch(() => data.createAsync("Untitled"));

    return data;
  }

  #startSpinner() {
    this.document.getElementById("spinner")?.classList?.add("spinning");
  }

  #stopSpinner() {
    this.document.getElementById("spinner")?.classList?.remove("spinning");
  }

  // Promises to search the database for every word in `text`. Combines the
  // results and returns them sorted by descending score. If no results are
  // found, the promise rejects.
  searchAsync(text) {
    const words = text.split(/\s+/);
    this.#startSpinner();

    return Promise.all(
      words.map((word) => this.storage.search(word.toLowerCase())),
    ).then((values) => {
      const scores = new Map();
      values.forEach((results) => {
        results.forEach((result) => {
          scores.set(result.key, result.score + (scores.get(result.key) ?? 0));
        });
      });
      return [...scores].sort((x, y) => y[1] - x[1]).map((x) => x[0]);
    })
      .finally(() => this.#stopSpinner());
  }

  // Promises to search the database for every word in `text` and supply the
  // ranked results by calling the given function.
  // searchAsync(text, func) {
  //   if (text?.length > 0) {
  //     return this.searchAndRankAsync(text)
  //       .then((results) => func(results))
  //       .catch(() => func([]));
  //   }
  //   return Promise.resolve();
  // }

  // Promises to search the database for every word in `text` and load the
  // highest ranking result.
  luckyAsync(text) {
    return this.searchAndRankAsync(text)
      .then((results) => this.loadAsync(results[0]));
  }

  // Promises to create a new Note with the given heading.
  createAsync(heading) {
    const data = emptyHTML(heading);
    return Metadata.of(data)
      .then((meta) => this.storage.put(meta, data))
      .then((key) => this.loadAsync(key));
  }

  // Promises to pop the back stack, load, and return the note given there.
  // If the stack is empty, go to the Untitled Note.
  goBackAsync() {
    if (this.backKeys.length > 0) {
      return this.loadAsync(this.backKeys.pop());
    } else {
      return this.luckyAsync("Untitled")
        .catch(() => this.createAsync("Untitled"));
    }
  }

  // Promises to load the Note with the given key (if it's not already loaded).
  loadAsync(key) {
    if (this.backKeys.at(-1) === key) {
      Promise.resolve();
    } else {
      return this.storage.getData(key).then((data) => {
        this.backKeys.push(key);
        replaceDocument(this.document, parseDocument(data));
        this.refresh?.();
        this.#updateTitle();
        localStorage.setItem(LAST_USED_KEY_ITEM, key);
      });
    }
  }

  // Promises to store the current Note.
  storeAsync() {
    const key = this.backKeys.at(-1);
    const data = this.document.body.outerHTML;
    this.#updateTitle();
    return Metadata.of(data).then((meta) => this.storage.put(meta, data, key));
  }

  // Promises to delete the Note in respons to a deletion of the root item.
  deleteAsync() {
    return this.#confirmDeleteAsync()
      .then((ok) => {
        if (ok) {
          const root = this.document.querySelector(rootSelector);
          while (root.hasChildNodes()) {
            root.removeChild(root.lastChild);
          }

          if (this.backKeys.length > 0) {
            const key = this.backKeys.pop();
            return this.storage.delete(key)
              .then(() => this.#purgeHistory(key))
              .then(() => this.goBackAsync());
          }
        }
        return Promise.resolve();
      });
  }

  exportAsync() {
    // return this.storage.getAllAsync().then((results) => {
    //   const html = this.document.createElement("html");
    //   const body = this.document.createElement("body");
    //   const main = this.document.createElement("main");

    //   html.append(body);
    //   body.append(main);

    //   results.forEach((note) => {
    //     main.append(Note.getRoot(Note.getDocument(note.html)));
    //   });

    //   return html.outerHTML;
    // });
  }

  importAsync(html) {
    // const document = Note.getDocument(html);
    // const notes = Array
    //   .from(document.querySelectorAll(rootSelector))
    //   .map((root) => Note.of(root.outerHTML));

    // return this.storage.putAllAsync(notes);
  }

  // Confirms a deletion.
  #confirmDeleteAsync() {
    return new Promise((resolve) => {
      resolve(this.confirm([
        `Deleting the title will delete this Note ‼️`,
        `This cannot be undone.`,
        `Proceed?`,
      ].join("\n")));
    });
  }

  // Removes all instances of `key` from the history and eleminates repeats.
  #purgeHistory(key) {
    let a = this.backKeys;
    a = a.filter((x) => x !== key);
    a = a.filter((x, i) => i === 0 || x !== a[i - 1]);
    this.backKeys = a;
  }

  #updateTitle() {
    const top = this.document.querySelector(editableSelector);
    if (top) {
      this.document.title = top.textContent;
    }
  }
}
