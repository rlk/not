// Copyright 2025 Robert Kooima
//
// This file is licensed under the MIT License; see LICENSE for details.

export class Storage {
  constructor() {
    this.db = null;
    this.dbName = "notStorage";
    this.dbVersion = 1;
    this.storeName = "notes";
  }

  onupgrade(db) {
    db.createObjectStore(this.storeName, { autoIncrement: true })
      .createIndex("words", "words", { multiEntry: true });
  }

  onsuccess(db, func) {
    this.db = db;
    this.db.onerror = (event) => {
      throw new Error(`DB error: ${event.target.error?.message}`);
    };
    this.db.onversionchange = () => {
      this.db.close();
      this.db = null;
    };
    func?.();
  }

  #withDatabase(func) {
    if (this.db) {
      func?.();
    } else {
      const request = globalThis.indexedDB.open(this.dbName, this.dbVersion);
      request.onupgradeneeded = (event) => this.onupgrade(event.target.result);
      request.onsuccess = (event) => this.onsuccess(event.target.result, func);
    }
  }

  #withObjectStore(type, func, oncomplete) {
    this.#withDatabase(() => {
      const transaction = this.db.transaction(this.storeName, type);
      if (oncomplete) {
        transaction.oncomplete = oncomplete;
      }
      func(transaction.objectStore(this.storeName));
    });
  }

  purge() {
    globalThis.indexedDB.deleteDatabase(this.dbName);
    this.db = null;
  }

  get(key, then) {
    let request;
    this.#withObjectStore("readonly", (objectStore) => {
      request = objectStore.get(key);
    }, () => then?.(request.result));
  }

  getAll(then) {
    let request;
    this.#withObjectStore("readonly", (objectStore) => {
      request = objectStore.getAll();
    }, () => then?.(request.result));
  }

  put(value, key, then) {
    let request;
    this.#withObjectStore("readwrite", (objectStore) => {
      request = objectStore.put(value, key);
    }, () => then?.(request.result));
  }

  putAll(values, then) {
    this.#withObjectStore("readwrite", (objectStore) => {
      values.forEach((value) => objectStore.put(value));
    }, () => then?.(true));
  }

  delete(key, then) {
    let request;
    this.#withObjectStore("readwrite", (objectStore) => {
      request = objectStore.delete(key);
    }, () => then?.(request.result));
  }

  search(word, then) {
    const results = [];
    let request;

    this.#withObjectStore("readonly", (objectStore) => {
      const index = objectStore.index("words");

      request = index.openCursor(IDBKeyRange.only(word));
      request.onsuccess = (event) => {
        if (event.target.result) {
          const key = event.target.result.primaryKey;
          const value = event.target.result.value;

          results.push({ score: value.score.get(word), key: key });
          event.target.result.continue();
        }
      };
    }, () => {
      if (then) {
        then(results);
      }
    });
  }

  putAsync(value, key) {
    return new Promise((resolve, _) => {
      this.put(value, key, (result) => {
        resolve(result);
      });
    });
  }

  getAsync(key) {
    return new Promise((resolve, reject) => {
      this.get(key, (result) => {
        if (result) {
          resolve(result);
        } else {
          reject();
        }
      });
    });
  }

  deleteAsync(key) {
    return new Promise((resolve, _) => {
      this.delete(key, (result) => {
        resolve(result);
      });
    });
  }

  searchAsync(word) {
    return new Promise((resolve, reject) => {
      this.search(word, (result) => {
        if (result.length > 0) {
          resolve(result);
        } else {
          reject();
        }
      });
    });
  }

  getAllAsync() {
    return new Promise((resolve, _) => {
      this.getAll((result) => {
        resolve(result);
      });
    });
  }

  putAllAsync(values) {
    return new Promise((resolve, _) => {
      this.putAll(values, (result) => {
        resolve(result);
      });
    });
  }
}
