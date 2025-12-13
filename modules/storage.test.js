// Copyright 2025 Robert Kooima
//
// This file is licensed under the MIT License; see LICENSE for details.

import { describe, it } from "@std/testing/bdd";
import { expect } from "@std/expect";
import { Storage } from "./storage.js";

class MockIDBObjectStore {
  static objects = new Map();

  static put(value, key) {
    this.objects.set(key, value);
    return { };
  }
  static get(key) {
    return { result: this.objects.get(key) };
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

  it("put-get", () => {
    const storage = new Storage();
    let gotValue;

    storage.put("JAN", 31, () => {
      storage.get("JAN", (value) => { gotValue = value; });
    });

    MockIDBFactory.openDBRequest.onupgradeneeded(
      { target: { result: MockIDBDatabase } },
    );
    MockIDBFactory.openDBRequest.onsuccess(
      { target: { result: MockIDBDatabase } },
    );
    MockIDBTransaction.oncomplete();
    MockIDBTransaction.oncomplete();

    expect(gotValue).toBe(31);
  });

});
