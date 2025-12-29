// Copyright 2025 Robert Kooima
//
// This file is licensed under the MIT License; see LICENSE for details.

import {
  editableTagSelector,
  headingSelector,
  normalizeNode,
} from "./document.js";

export class Note {
  static regex = /[\p{L}\p{N}]+/gu;
  static parser;

  constructor(html) {
    const document = normalizeNode(
      Note.parser.parseFromString(html, "text/html"),
      true,
    );

    this.key = Note.getKey(document);
    this.words = Note.getWords(document);
    this.score = Note.getScore(document);
    this.html = document.body.outerHTML;

    Object.freeze(this);
  }

  static of(html) {
    return new Note(html);
  }

  static newEmpty(key) {
    return new Note(
      `<html><body><main><h1>${key}</h1><ul><li><p>` +
        `</p></li></ul></main></body></html>`,
    );
  }

  // Returns the key text of `document`.
  static getKey(document) {
    const main = document.body.querySelector("main");
    if (main?.firstChild?.textContent?.length > 0) {
      return main.firstChild.textContent;
    }
    const heading = document.body.querySelector(headingSelector);
    if (heading?.firstChild?.textContent?.length > 0) {
      return heading.textContent;
    }
    const editable = document.body.querySelector(editableTagSelector);
    if (editable?.firstChild?.textContent?.length > 0) {
      return editable.textContent;
    }
    throw new Error("The document has no content, so the Note has no key.")
  }

  // Returns a sanitized and sorted list of all unique words in `document`.
  // This is the keyspace of a secondary index used to perform keyword search.
  static getWords(document) {
    const set = new Set();
    document.querySelectorAll(editableTagSelector)?.forEach((element) => {
      element.textContent.match(this.regex)?.forEach((word) => {
        set.add(word.toLowerCase());
      });
    });
    return [...set].sort();
  }

  // Returns a map giving the score of `document` relative to each word in it.
  // Each word appearance counts as 1 with higher scores in larger headings.
  // This is used to sort the results of a keyword search by relevance.
  static getScore(document) {
    const map = new Map();
    document.querySelectorAll(editableTagSelector)?.forEach((element) => {
      const values = {
        "H1": 9,
        "H2": 6,
        "H3": 3,
      };
      element.textContent.match(this.regex)?.forEach((word) => {
        const key = word.toLowerCase();
        const score = map.get(key);
        map.set(key, (score || 0) + (values[element.nodeName] || 1));
      });
    });
    return map;
  }

  static load(document, note) {
    const loaded = normalizeNode(
      Note.parser.parseFromString(note.html, "text/html"),
    );
    const dst = document.querySelector("main");
    const src = loaded.querySelector("main");

    if (dst && src) {
      dst.replaceWith(src);
    }
  }
}
