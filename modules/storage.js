// Copyright 2025 Robert Kooima
//
// This file is licensed under the MIT License; see LICENSE for details.

export class Storage {
  constructor() {
    this.name = "notStorage";
    this.store = "notes";
    this.version = 1;
    this.database = null;
  }

  withDatabase(func) {
    if (this.database) {
      func();
    } else {
      const request = globalThis.indexedDB.open(this.name, this.version);

      request.onerror = (event) => {
        throw new Error(`Failed to open DB ${this.name}: ${event.message}`);
      };
      request.onupgradeneeded = (event) => {
        event.target.result
          .createObjectStore(this.store, { keyPath: "key" })
          .createIndex("words", "words", { multiEntry: true });
      };
      request.onsuccess = (event) => {
        this.database = event.target.result;
        func();
      };
    }
  }

  withStore(type, func, oncomplete) {
    this.withDatabase(() => {
      const transaction = this.database.transaction(this.store, type);
      if (oncomplete) {
        transaction.oncomplete = oncomplete;
      }
      func(transaction.objectStore(this.store));
    });
  }

  put(value, oncomplete) {
    let request;
    this.withStore("readwrite", (store) => {
      request = store.put(value);
      request.onerror = (event) => {
        throw new Error(`Failed to put value ${value}: ${event.message}`);
      };
    }, () => {
      if (oncomplete) {
        oncomplete();
      }
    });
  }

  get(key, oncomplete) {
    let request;
    this.withStore("readonly", (store) => {
      request = store.get(key);
      request.onerror = (event) => {
        throw new Error(`Failed to get value ${key}: ${event.message}`);
      };
    }, () => {
      if (oncomplete) {
        oncomplete(request.result);
      }
    });
  }

  search(word, oncomplete) {
    const results = [];
    let request;

    this.withStore("readonly", (store) => {
      const index = store.index("words");

      request = index.openKeyCursor(IDBKeyRange.only(word));
      request.onsuccess = (event) => {
        if (event.target.result) {
          results.push(event.target.result.primaryKey);
          event.target.result.continue();
        }
      };
    }, () => {
      if (oncomplete) {
        oncomplete(results);
      }
    });
  }

  score(word, oncomplete) {
    const results = [];
    let request;

    this.withStore("readonly", (store) => {
      const index = store.index("words");

      request = index.openCursor(IDBKeyRange.only(word));
      request.onsuccess = (event) => {
        if (event.target.result) {
          const note = event.target.result.value;

          results.push({ score: note.score.get(word), key: note.key });
          event.target.result.continue();
        }
      };
    }, () => {
      if (oncomplete) {
        oncomplete(results);
      }
    });
  }
}
