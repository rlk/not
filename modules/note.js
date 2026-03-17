// Copyright 2025 Robert Kooima
//
// This file is licensed under the MIT License; see LICENSE for details.

import { editableSelector, normalize, rootSelector } from "./document.js";

export class Note {
  static regex = /[\p{L}\p{N}]+/gu;
  static parser;

  constructor(html) {
    const document = normalize(Note.getDocument(html), true);

    this.blurb = Note.getBlurb(document);
    this.words = Note.getWords(document);
    this.score = Note.getScore(document);
    this.html = document.body.outerHTML;

    Object.freeze(this);
  }

  static of(html) {
    return new Note(html);
  }

  static newEmpty(heading) {
    return new Note(
      `<html><body><main><article><h1>${heading}</h1><ol><li><p>` +
        `</p></li></ol></article></main></body></html>`,
    );
  }

  static getDocument(html) {
    return Note.parser.parseFromString(html, "text/html");
  }

  // Returns a brief text identifying the content of the document.
  static getBlurb(document) {
    const root = document.querySelector(rootSelector);
    if (root && root.firstElementChild) {
      return root.firstElementChild.textContent.slice(0, 256);
    }
    const editable = document.querySelector(editableSelector);
    if (editable) {
      return editable.textContent.slice(0, 256);
    }
    return "";
  }

  // Returns a sanitized and sorted list of all unique words in `document`.
  // This is the keyspace of a secondary index used to perform keyword search.
  static getWords(document) {
    const set = new Set();
    document.querySelectorAll(editableSelector)?.forEach((element) => {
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
    document.querySelectorAll(editableSelector)?.forEach((element) => {
      const values = {
        "H1": 9,
        "H2": 6,
        "H3": 3,
      };
      element.textContent.match(this.regex)?.forEach((word) => {
        const lower = word.toLowerCase();
        const score = map.get(lower);
        map.set(lower, (score || 0) + (values[element.nodeName] || 1));
      });
    });
    return map;
  }

  // Returns the root content of `document`.
  static getRoot(document) {
    return document.querySelector(rootSelector);
  }

  // Returns a Promise bearing the SHA 256 hash of the given message.
  static getHash(message) {
    return crypto.subtle.digest("SHA-256", new TextEncoder().encode(message));
  }

  static load(document, note) {
    const loaded = normalize(Note.getDocument(note.html));
    const dst = document.querySelector(rootSelector);
    const src = loaded.querySelector(rootSelector);

    if (dst && src) {
      dst.replaceWith(src);
    }
  }
}
