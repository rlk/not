// Copyright 2026 Robert Kooima
//
// This file is licensed under the MIT License; see LICENSE for details.

import { editableSelector, parseDocument, rootSelector } from "./document.js";

export class Metadata {
  static regex = /[\p{L}\p{N}]+/gu;

  constructor(hash, date, blurb, words, score) {
    this.hash = hash;
    this.date = date;

    this.blurb = blurb;
    this.words = words;
    this.score = score;

    Object.freeze(this);
  }

  static async of(text, date = new Date()) {
    const document = parseDocument(text);
    const hash = await Metadata.getHash(text);
    return new Metadata(
      hash,
      date,
      Metadata.getBlurb(document),
      Metadata.getWords(document),
      Metadata.getScore(document),
    );
  }

  static async getHash(text) {
    const data = new TextEncoder().encode(text);
    const hash = await crypto.subtle.digest("SHA-256", data);

    return new Uint8Array(hash).toHex();
  }

  // Returns the contents of the root block (usually the title) if it exists.
  static getBlurb(document) {
    const root = document.querySelector(rootSelector);
    if (root && root.firstElementChild) {
      return root.firstElementChild.textContent.slice(0, 256);
    }
    return "⋯";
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
    const values = {
      "article > .heading": 9,
      "article > ol > li > .heading": 6,
      "article > ol > li > ol > li .heading": 3,
      "p:not(.heading)": 1,
    };
    const map = new Map();

    for (const [selector, value] of Object.entries(values)) {
      document.querySelectorAll(selector)?.forEach((element) => {
        element.textContent.match(this.regex)?.forEach((word) => {
          const lower = word.toLowerCase();
          const score = map.get(lower);
          map.set(lower, (score || 0) + value || 1);
        });
      });
    }
    return map;
  }
}
