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

    this.bothNames = [this.metaName, this.dataName];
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

  getTX(db, storeNames, mode, onfailure, onsuccess) {
    const tx = db.transaction(storeNames, mode);

    tx.onabort = () => onfailure(tx.error);
    tx.onerror = () => onfailure(tx.error);
    tx.oncomplete = onsuccess;

    return tx;
  }

  #get(db, storeName, key) {
    return new Promise((resolve, reject) => {
      let result;

      const tx = this.getTX(db, storeName, "readonly", reject, () => {
        if (result) {
          resolve(result);
        } else {
          reject(new Error(`key ${key} was not found`));
        }
      });

      const store = tx.objectStore(storeName);
      const request = store.get(key);

      request.onsuccess = (ev) => {
        result = ev.target.result;
      };
    });
  }

  async getMeta(key) {
    const db = await this.getDB();
    return this.#get(db, this.metaName, key);
  }

  async getData(key) {
    const db = await this.getDB();
    return this.#get(db, this.dataName, key);
  }

  async putMeta(meta, srcKey) {
    const db = await this.getDB();

    return new Promise((resolve, reject) => {
      let dstKey;

      const tx = this.getTX(db, this.metaName, "readwrite", reject, () => {
        resolve(dstKey);
      });

      const metaStore = tx.objectStore(this.metaName);
      const metaRequest = metaStore.put(meta, srcKey);

      metaRequest.onsuccess = (ev) => {
        dstKey = ev.target.result;
      };
    });
  }

  async putBoth(meta, data, srcKey) {
    const db = await this.getDB();

    return new Promise((resolve, reject) => {
      let dstKey;

      const tx = this.getTX(db, this.bothNames, "readwrite", reject, () => {
        resolve(dstKey);
      });

      const metaStore = tx.objectStore(this.metaName);
      const metaRequest = metaStore.put(meta, srcKey);

      metaRequest.onsuccess = (ev) => {
        dstKey = ev.target.result;

        tx.objectStore(this.dataName).put(data, dstKey);
      };
    });
  }

  async put(meta, data, srcKey) {
    try {
      const dstKey = await this.findHash(meta.hash);
      return this.putMeta(meta, dstKey);
    } catch (_) {
      return this.putBoth(meta, data, srcKey);
    }
  }

  async delete(key) {
    const db = await this.getDB();

    return new Promise((resolve, reject) => {
      const tx = this.getTX(db, this.bothNames, "readwrite", reject, () => {
        resolve(key);
      });

      tx.objectStore(this.metaName).delete(key);
      tx.objectStore(this.dataName).delete(key);
    });
  }

  async search(word) {
    const db = await this.getDB();

    return new Promise((resolve, reject) => {
      const results = [];

      const tx = this.getTX(db, this.metaName, "readonly", reject, () => {
        if (results.length > 0) {
          resolve(results);
        } else {
          reject(new Error(`keyword ${word} was not found`));
        }
      });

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

  async findHash(hash) {
    const db = await this.getDB();

    return new Promise((resolve, reject) => {
      let key;

      const tx = this.getTX(db, this.metaName, "readonly", reject, () => {
        if (key) {
          resolve(key);
        } else {
          reject(new Error(`hash ${hash} was not found`));
        }
      });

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

  async findLast() {
    const db = await this.getDB();

    return new Promise((resolve, reject) => {
      let key;

      const tx = this.getTX(db, this.metaName, "readonly", reject, () => {
        if (key) {
          resolve(key);
        } else {
          reject(new Error(`no last entry`));
        }
      });

      const store = tx.objectStore(this.metaName);
      const index = store.index("date");
      const request = index.openCursor(null, "prev");

      request.onsuccess = (ev) => {
        if (ev.target.result) {
          key = ev.target.result.primaryKey;
        }
      };
    });
  }
}
