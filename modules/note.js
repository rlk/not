// Copyright 2025 Robert Kooima
//
// This file is licensed under the MIT License; see LICENSE for details.

import {
  editableSelector,
  headingSelector,
  normalizeNode,
} from "./document.js";

export class Note {
  static parser;

  constructor(html) {
    const document = normalizeNode(
      Note.parser.parseFromString(html, "text/html"),
    );

    this.title = Note.getTitle(document);
    this.words = Note.getWords(document);
    this.html = html;
  }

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

  static getWords(document) {
    const set = new Set();
    document.querySelectorAll(editableSelector).forEach((element) => {
      element.textContent.match(/[\p{L}\p{N}]+/gu).forEach((word) => {
        set.add(word.toLowerCase());
      });
    });
    return [...set].sort();
  }
}
