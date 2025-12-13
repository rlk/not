// Copyright 2025 Robert Kooima
//
// This file is licensed under the MIT License; see LICENSE for details.

// import { indexedDB } from "@b-fuze/deno-dom";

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
        console.error("Failed to open database", event.target.errorCode);
      };
      request.onupgradeneeded = (event) => {
        event.target.result.createObjectStore(this.store);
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

  put(key, value, oncomplete) {
    this.withStore("readwrite", (store) => {
      const request = store.put(value, key);
      request.onerror = (event) => {
        console.error("Failed to put item", event.target.errorCode);
      };
    }, oncomplete);
  }

  get(key, oncomplete) {
    let request;
    this.withStore("readonly", (store) => {
      request = store.get(key);
      request.onerror = (event) => {
        console.error("Failed to get item", event.target.errorCode);
      };
    }, () => {
      oncomplete(request.result);
    });
  }
}
