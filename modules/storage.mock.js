// Copyright 2025 Robert Kooima
//
// This file is licensed under the MIT License; see LICENSE for details.

export class MockStorage {
  meta = new Map();
  data = new Map();
  key = 1;

  getKey(key) {
    return key ?? this.key++;
  }

  // getMeta resolves to the keyed metadata or rejects if missing.
  getMeta(key) {
    return new Promise((resolve, reject) => {
      if (this.meta.has(key)) {
        resolve(this.meta.get(key));
      } else {
        reject(new Error(`key ${key} was not found`));
      }
    });
  }

  // getData resolves to the keyed data or rejects if missing.
  getData(key) {
    return new Promise((resolve, reject) => {
      if (this.data.has(key)) {
        resolve(this.data.get(key));
      } else {
        reject(new Error(`key ${key} was not found`));
      }
    });
  }

  // getKeys resolves to the set of all metadata keys.
  getKeys() {
    return new Promise((resolve) => {
      resolve(this.data.keys());
    });
  }

  // putMeta generates a key if not given one.
  putMeta(meta, key) {
    key = this.getKey(key);
    return new Promise((resolve, _) => {
      this.meta.set(key, meta);
      resolve(key);
    });
  }

  // putBoth generates a key if not given one.
  putBoth(meta, data, key) {
    key = this.getKey(key);
    return new Promise((resolve, _) => {
      this.meta.set(key, meta);
      this.data.set(key, data);
      resolve(key);
    });
  }

  // put just calls putBoth regardless of whether the data is present.
  put(meta, data, key) {
    return this.putBoth(meta, data, key);
  }

  // delete always succeeds and resolves to undefined.
  delete(key) {
    return new Promise((resolve, _) => {
      this.meta.delete(key);
      this.data.delete(key);
      resolve();
    });
  }

  // Search takes one word. Resolves to hits containing it, or rejects if none.
  search(word) {
    return new Promise((resolve, reject) => {
      const hits = Array.from(
        this.meta.entries()
          .filter(([_, meta]) => meta.score.has(word))
          .map(([key, meta]) => ({ key: key, score: meta.score.get(word) })),
      );

      if (hits.length > 0) {
        resolve(hits);
      } else {
        reject(new Error(`keyword ${word} was not found`));
      }
    });
  }

  findMeta(func) {
    return new Promise((resolve, reject) => {
      if (this.meta.size > 0) {
        resolve(func([...this.meta]));
      } else {
        reject(new Error("Can't find anything in empty storage"));
      }
    });
  }

  findHash(hash) {
    return this.findMeta((l) => l.find((x) => x.hash === hash));
  }

  findLast() {
    return this.findMeta((l) =>
      l.reduce((x, a) => a[1].date > x[1].date ? a : x)[0]
    );
  }
}
