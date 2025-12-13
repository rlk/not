// Copyright 2025 Robert Kooima
//
// This file is licensed under the MIT License; see LICENSE for details.

import { describe, it } from "@std/testing/bdd";
import { Storage } from "./storage.js";

class MockIDBFactory {
  static openDBRequest = {};

  static open() {
    return this.openDBRequest;
  }
}

class MockIDBDatabase {
  createObjectStore() {
    this.objectStore = new MockIDBObjectStore();
  }
  transaction() {
    return new MockIDBTransaction(this.objectStore);
  }
}

class MockIDBTransaction {
  constructor(objectStore) {
    this.currentObjectStore = objectStore;
  }
  objectStore() {
    return this.currentObjectStore;
  }
}

class MockIDBObjectStore {
  constructor() {
    this.putRequest = {};
    this.getRequest = {};
  }

  put(key, value) {
    console.log("put", key, value);
    return this.putRequest;
  }
  get(key) {
    console.log("get", key);
    return this.getRequest;
  }
}

describe("Storage", () => {
  globalThis.indexedDB = MockIDBFactory;

  it("do", () => {
    const storage = new Storage();
    const database = new MockIDBDatabase();

    storage.put("JAN", 31, () => {
      storage.get("JAN", (value) => console.log(value));
    });

    MockIDBFactory.openDBRequest.onupgradeneeded(
      { target: { result: database } },
    );
    MockIDBFactory.openDBRequest.onsuccess(
      { target: { result: database } },
    );
    MockIDBTransaction.onsuccess(
      { target: { result: database } },
    );

    // storage.put("FEB", 28, () => {
    //   storage.get("FEB", (value) => console.log(value));
    // });
  });
});
