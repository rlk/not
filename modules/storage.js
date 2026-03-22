// Copyright 2025 Robert Kooima
//
// This file is licensed under the MIT License; see LICENSE for details.

export class Storage {
  constructor() {
    this.db = null;
    this.dbName = "notStowage";
    this.dbVersion = 1;

    this.metaName = "meta";
    this.metaOpts = { autoIncrement: true };

    this.dataName = "data";
    this.dataOpts = undefined;
  }

  getDB() {
    return new Promise((resolve) => {
      if (this.db) {
        resolve(this.db);
      } else {
        const request = globalThis.indexedDB.open(this.dbName, this.dbVersion);

        request.onupgradeneeded = (ev) => {
          const db = ev.target.result;
          const metaStore = db.createObjectStore(this.metaName, this.metaOpts);

          metaStore.createIndex("words", "words", { multiEntry: true });
          metaStore.createIndex("hash", "hash");
          metaStore.createIndex("date", "date");

          db.createObjectStore(this.dataName, this.dataOpts);
        };

        request.onsuccess = (ev) => {
          this.db = ev.target.result;
          this.db.onerror = (ev) => {
            throw new Error(`DB error: ${ev.target.error?.message}`);
          };
          this.db.onversionchange = () => {
            this.db.close();
            this.db = null;
          };
          resolve(this.db);
        };
      }
    });
  }

  #get(db, storeName, key) {
    return new Promise((resolve, reject) => {
      let result;

      const tx = db.transaction(storeName, "readonly");

      tx.onabort = () => reject(tx.error);
      tx.onerror = () => reject(tx.error);
      tx.oncomplete = () => {
        if (result) {
          resolve(result);
        } else {
          reject(new Error(`key ${key} was not found`));
        }
      };

      const store = tx.objectStore(storeName);
      const request = store.get(key);

      request.onsuccess = (ev) => {
        result = ev.target.result;
      };
    });
  }

  #getMeta(db, key) {
    return this.#get(db, this.metaName, key);
  }

  #getData(db, key) {
    return this.#get(db, this.dataName, key);
  }

  #putMeta(db, meta, srcKey) {
    return new Promise((resolve, reject) => {
      let dstKey;

      const tx = db.transaction(this.metaName, "readwrite");

      tx.onabort = () => reject(tx.error);
      tx.onerror = () => reject(tx.error);
      tx.oncomplete = () => resolve(dstKey);

      const metaStore = tx.objectStore(this.metaName);
      const metaRequest = metaStore.put(meta, srcKey);

      metaRequest.onsuccess = (ev) => {
        dstKey = ev.target.result;
      };
    });
  }

  #put(db, meta, data, srcKey) {
    return new Promise((resolve, reject) => {
      let dstKey;

      const tx = db.transaction([this.metaName, this.dataName], "readwrite");

      tx.onabort = () => reject(tx.error);
      tx.onerror = () => reject(tx.error);
      tx.oncomplete = () => resolve(dstKey);

      const metaStore = tx.objectStore(this.metaName);
      const metaRequest = metaStore.put(meta, srcKey);

      metaRequest.onsuccess = (ev) => {
        dstKey = ev.target.result;

        const dataStore = tx.objectStore(this.dataName);
        const dataRequest = dataStore.put(data, dstKey);

        dataRequest.onerror = () => tx.abort();
      };
    });
  }

  #delete(db, key) {
    return new Promise((resolve) => {
      const tx = db.transaction([this.metaName, this.dataName], "readwrite");

      tx.onabort = () => reject(tx.error);
      tx.onerror = () => reject(tx.error);
      tx.oncomplete = () => resolve(key);

      tx.objectStore(this.metaName).delete(key);
      tx.objectStore(this.dataName).delete(key);
    });
  }

  #search(db, word) {
    return new Promise((resolve, reject) => {
      const results = [];

      const tx = db.transaction(this.metaName, "readonly");

      tx.onabort = () => reject(tx.error);
      tx.onerror = () => reject(tx.error);
      tx.oncomplete = () => {
        if (results.length > 0) {
          resolve(results);
        } else {
          reject(new Error(`keyword ${word} was not found`));
        }
      };

      const store = tx.objectStore(this.metaName);
      const index = store.index("words");
      const request = index.openCursor(IDBKeyRange.only(word));

      request.onsuccess = (ev) => {
        if (ev.target.result) {
          const key = ev.target.result.primaryKey;
          const val = ev.target.result.value;

          results.push({ score: val.score.get(word), key: key });

          ev.target.result.continue();
        }
      };
    });
  }

  #findHash(db, hash) {
    return new Promise((resolve, reject) => {
      let key;

      const tx = db.transaction(this.metaName, "readonly");

      tx.onabort = () => reject(tx.error);
      tx.onerror = () => reject(tx.error);
      tx.oncomplete = () => {
        if (key) {
          resolve(key);
        } else {
          reject(new Error(`hash ${hash} was not found`));
        }
      };

      const store = tx.objectStore(this.metaName);
      const index = store.index("hash");
      const request = index.openCursor(IDBKeyRange.only(hash));

      request.onsuccess = (ev) => {
        if (ev.target.result) {
          key = ev.target.result.primaryKey;
        }
      };
    });
  }

  #findLast(db) {
  }

  getMeta(key) {
    return this.getDB().then((db) => this.#getMeta(db, key));
  }

  getData(key) {
    return this.getDB().then((db) => this.#getData(db, key));
  }

  putMeta(meta, key) {
    return this.getDB().then((db) => this.#putMeta(db, meta, key));
  }

  putBoth(meta, data, key) {
    return this.getDB().then((db) => this.#put(db, meta, data, key));
  }

  put(meta, data, key) {
    return this.findHash(meta.hash)
      .then((k) => this.putMeta(meta, k))
      .catch(() => this.putBoth(meta, data, key));
  }

  delete(key) {
    return this.getDB().then((db) => this.#delete(db, key));
  }

  search(word) {
    return this.getDB().then((db) => this.#search(db, word));
  }

  findHash(hash) {
    return this.getDB().then((db) => this.#findHash(db, hash));
  }

  findLast() {
    return this.getDB().then((db) => this.#findLast(db));
  }
}
/*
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
*/