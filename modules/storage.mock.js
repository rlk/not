// Copyright 2025 Robert Kooima
//
// This file is licensed under the MIT License; see LICENSE for details.

export class MockStorage {
  map = new Map();
  key = 1;

  getKey(key) {
    return key ?? this.key++;
  }

  // Put generates a key if not given one.
  putAsync(value, key) {
    key = this.getKey(key);
    return new Promise((resolve, _) => {
      this.map.set(key, value);
      resolve(key);
    });
  }

  // Get resolves to the keyed value or rejects if missing.
  getAsync(key) {
    return new Promise((resolve, reject) => {
      if (this.map.has(key)) {
        resolve(this.map.get(key));
      } else {
        reject();
      }
    });
  }

  // Delete always succeeds and resolves to undefined.
  deleteAsync(key) {
    return new Promise((resolve, _) => {
      this.map.delete(key);
      resolve();
    });
  }

  // Search takes one word. Resolves to notes containing it, or rejects if none.
  searchAsync(word) {
    return new Promise((resolve, reject) => {
      const hits = Array.from(
        this.map.entries()
          .filter(([_, note]) => note.score.has(word))
          .map(([key, note]) => ({ key: key, score: note.score.get(word) })),
      );

      if (hits.length > 0) {
        resolve(hits);
      } else {
        reject();
      }
    });
  }
}
