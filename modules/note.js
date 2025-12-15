// Copyright 2025 Robert Kooima
//
// This file is licensed under the MIT License; see LICENSE for details.

import {
  editableSelector,
  headingSelector,
  headingTags,
  normalizeNode,
} from "./document.js";

export class Note {
  static regex = /[\p{L}\p{N}]+/gu;
  static parser;

  constructor(html) {
    const document = normalizeNode(
      Note.parser.parseFromString(html, "text/html"),
    );

    this.title = Note.getTitle(document);
    this.words = Note.getWords(document);
    this.score = Note.getScore(document);
    this.html = html;
  }

  // Returns the title of `document` to be used as the primary key.
  static getTitle(document) {
    const heading = document.body.querySelector(headingSelector);
    if (heading) {
      return heading.textContent;
    }
    const title = document.head.querySelector("title");
    if (title) {
      return title.textContent;
    }
    return null;
  }

  // Returns a sanitized and sorted list of all unique words in `document`.
  // This is the keyspace of a secondary index used to perform keyword search.
  static getWords(document) {
    const set = new Set();
    document.querySelectorAll(editableSelector).forEach((element) => {
      element.textContent.match(this.regex).forEach((word) => {
        set.add(word.toLowerCase());
      });
    });
    return [...set].sort();
  }

  // Returns a map giving the score of `document` relative to each word in it.
  // Each word appearance counts as 1 and each heading appearance counts as 3.
  // This is used to sort the results of a keyword search by relevance.
  static getScore(document) {
    const map = new Map();
    document.querySelectorAll(editableSelector).forEach((element) => {
      const value = headingTags.has(element.nodeName) ? 3 : 1;
      element.textContent.match(this.regex).forEach((word) => {
        const key = word.toLowerCase();
        const score = map.get(key);
        map.set(key, value + (score || 0));
      });
    });
    return map;
  }
}
