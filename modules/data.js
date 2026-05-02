// Copyright 2025 Robert Kooima
//
// This file is licensed under the MIT License; see LICENSE for details.

import { Metadata } from "./metadata.js";
import {
  editableSelector,
  emptyArticle,
  normalizeHTML,
  normalizeNode,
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

  static async init(document, storage, confirm) {
    const data = new Data(document, storage, confirm);

    await data.last()
      .catch(() => data.lucky(DEFAULT_TITLE))
      .catch(() => data.create(DEFAULT_TITLE));

    return data;
  }

  async search(text) {
    const values = await Promise.all(
      text.split(/\s+/).map((word) => this.storage.search(word.toLowerCase())),
    );

    const scores = new Map();
    values.forEach((results) => {
      results.forEach((result) => {
        scores.set(result.key, result.score + (scores.get(result.key) ?? 0));
      });
    });
    const ranking = [...scores].sort((x, y) => y[1] - x[1]).map((x) => x[0]);

    return ranking;
  }

  async last() {
    const key = await this.storage.findLast();
    await this.load(key);
  }

  async lucky(text) {
    const results = await this.search(text);
    await this.load(results[0]);
  }

  async create(heading) {
    const data = emptyArticle(heading);
    const meta = await Metadata.of(data);

    const key = await this.storage.put(meta, data);
    await this.load(key);
  }

  async load(key) {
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

  async store() {
    const root = this.document.querySelector(rootSelector);
    const data = normalizeNode(root).outerHTML;
    const meta = await Metadata.of(data);

    this.#updateTitle();

    return this.storage.put(meta, data, this.key);
  }

  async delete() {
    try {
      await this.#confirmDelete();
      await this.storage.delete(this.key);

      try {
        const key = await this.storage.findLast();
        await this.load(key);
      } catch (_) {
        await this.create(DEFAULT_TITLE);
      }
    } catch (_) {
      /* beep */
    }
  }

  exportableText(...articles) {
    const html = this.document.createElement("html");
    const head = this.document.createElement("head");
    const body = this.document.createElement("body");
    const main = this.document.createElement("main");
    const meta = this.document.createElement("meta");
    const title = this.document.createElement("title");

    meta.setAttribute("charset", "UTF-8");

    title.textContent = `${articles.length} article${articles[1] ? "s" : ""}`;

    html.append(head);
    html.append(body);
    head.append(meta);
    head.append(title);
    body.append(main);
    main.append(...articles);

    return "<!DOCTYPE html>" + html.outerHTML;
  }

  async exportableArticle(key) {
    const meta = await this.storage.getMeta(key);
    const data = await this.storage.getData(key);

    const article = parseDocument(data).querySelector(rootSelector);

    article.dataset.date = meta.date.toISOString();

    return article;
  }

  async exportOne() {
    const article = await this.exportableArticle(this.key);
    return normalizeHTML(this.exportableText(article));
  }

  async exportAll() {
    const keys = await this.storage.getKeys();
    const promises = keys.map((key) => this.exportableArticle(key));
    const articles = await Promise.all(promises);

    return normalizeHTML(this.exportableText(...articles));
  }

  async importAll(html) {
    const document = parseDocument(html);

    for (const node of document.querySelectorAll(rootSelector)) {
      const date = node.dataset.date ? new Date(node.dataset.date) : new Date();

      delete node.dataset.date;

      const data = node.outerHTML;
      const meta = await Metadata.of(data, date);

      await this.storage.put(meta, data);
    }
  }

  // Confirms a deletion. Resolves to true on ok, rejects on cancel.
  #confirmDelete() {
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
