// Copyright 2025 Robert Kooima
//
// This file is licensed under the MIT License; see LICENSE for details.

import { editableSelector, normalizeNode } from "./document.js";

export class Note {
  static parser;

  constructor(html) {
    this.html = html;
    this.words = Note.getWords(html);
  }

  static getWords(html) {
    const document = normalizeNode(
      Note.parser.parseFromString(html, "text/html"),
    );

    const set = new Set();
    document.querySelectorAll(editableSelector).forEach((element) => {
      element.textContent.match(/\p{L}+/gu).forEach((word) => {
        set.add(word.toLowerCase());
      })
    });
    return [...set].sort();
  }
}
