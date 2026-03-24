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

const DEFAULT_TITLE = "Untitled";

export class Data {
  static confirm;

  constructor(document, storage, confirm) {
    this.document = document;
    this.storage = storage;
    this.confirm = confirm;
    this.refresh = undefined;
    this.key = undefined;
  }

  static async create(document, storage, confirm) {
    const data = new Data(document, storage, confirm);

    try {
      await data.luckyAsync(DEFAULT_TITLE);
    } catch (_) {
      await data.createAsync(DEFAULT_TITLE);
    }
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

  // Promises to search the database for every word in `text` and load the
  // highest ranking result.
  async luckyAsync(text) {
    const results = await this.searchAsync(text);
    await this.loadAsync(results[0]);
  }

  // Promises to create a new Note with the given heading.
  async createAsync(heading) {
    const data = emptyHTML(heading);
    const meta = await Metadata.of(data);

    const key = await this.storage.put(meta, data);
    await this.loadAsync(key);
  }

  async loadAsync(key) {
    if (key !== this.key) {
      const data = await this.storage.getData(key);
      const meta = await Metadata.of(data);

      // Apply the loaded data to the DOM.
      replaceDocument(this.document, parseDocument(data));

      this.key = key;
      this.refresh?.();
      this.#updateTitle();

      // Refresh the date of the given key.
      await this.storage.putMeta(meta, key);
    }
  }

  async storeAsync() {
    const data = this.document.querySelector(rootSelector).outerHTML;
    const meta = await Metadata.of(data);

    this.#updateTitle();

    return this.storage.put(meta, data, this.key);
  }

  // Promises to delete the Note in respons to a deletion of the root item.
  // TODO:
  // - Deal with the block selection reset.
  async deleteAsync() {
    try {
      await this.#confirmDeleteAsync();
      await this.storage.delete(this.key);

      try {
        const key = await this.storage.findLast();
        await this.loadAsync(key);
      } catch (_) {
        await this.createAsync(DEFAULT_TITLE);
      }
    } catch (_) {
      /* beep */
    }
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

  importAsync(_html) {
    // const document = Note.getDocument(html);
    // const notes = Array
    //   .from(document.querySelectorAll(rootSelector))
    //   .map((root) => Note.of(root.outerHTML));

    // return this.storage.putAllAsync(notes);
  }

  // Confirms a deletion. Resolves to true on ok, rejects on cancel.
  #confirmDeleteAsync() {
    return new Promise((resolve, reject) => {
      const ok = this.confirm([
        `Deleting the title will delete this Note ‼️`,
        `This cannot be undone.`,
        `Proceed?`,
      ].join("\n"));

      if (ok) {
        resolve(true);
      } else {
        reject(new Error("Cancelled"));
      }
    });
  }

  #updateTitle() {
    const top = this.document.querySelector(editableSelector);
    if (top) {
      this.document.title = top.textContent;
    }
  }
}
