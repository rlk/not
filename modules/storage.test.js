// Copyright 2025 Robert Kooima
//
// This file is licensed under the MIT License; see LICENSE for details.

import { describe, it } from "@std/testing/bdd";
import { Storage } from "./storage.js";

class MockIDBObjectStore {
  static putRequest = {};
  static getRequest = {};

  static put(key, value) {
    return this.putRequest;
  }
  static get(key) {
    return this.getRequest;
  }
}

class MockIDBTransaction {
  static currentObjectStore = MockIDBObjectStore;
  static objectStore() {
    return this.currentObjectStore;
  }
}

class MockIDBDatabase {
  static currentTransaction = MockIDBTransaction;
  static createObjectStore() {
  }
  static transaction() {
    return this.currentTransaction;
  }
}

class MockIDBFactory {
  static openDBRequest = {};
  static open() {
    return this.openDBRequest;
  }
}

describe("Storage", () => {
  globalThis.indexedDB = MockIDBFactory;

  it("do", () => {
    const storage = new Storage();
    // const database = new MockIDBDatabase();

    storage.put("JAN", 31, () => {
      storage.get("JAN", (value) => console.log("WOO"));
    });

    MockIDBFactory.openDBRequest.onupgradeneeded(
      { target: { result: MockIDBDatabase } },
    );
    MockIDBFactory.openDBRequest.onsuccess(
      { target: { result: MockIDBDatabase } },
    );
    MockIDBTransaction.oncomplete();
    MockIDBTransaction.oncomplete();

    // storage.put("FEB", 28, () => {
    //   storage.get("FEB", (value) => console.log(value));
    // });
  });
});
