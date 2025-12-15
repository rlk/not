// Copyright 2025 Robert Kooima
//
// This file is licensed under the MIT License; see LICENSE for details.

import { describe, it } from "@std/testing/bdd";
import { expect } from "@std/expect";
import { Storage } from "./storage.js";
import { Note } from "./note.js";
import { DOMParser } from "@b-fuze/deno-dom";

class MockIDBObjectStore {
  static objects = new Map();
  static putRequest = {};
  static getRequest = {};

  static createIndex() {}
  static put(value) {
    this.objects.set(value.title, value);
    return this.putRequest;
  }
  static get(key) {
    this.getRequest = { result: this.objects.get(key) };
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
    return MockIDBObjectStore;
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

  Note.parser = new DOMParser();

  const openDBEvent = { target: { result: MockIDBDatabase } };

  it("put get", () => {
    const storage = new Storage();
    const key = `Title`;
    const html = `<h1>${key}</h1><p>Text</p>`;
    const value = new Note(html);

    let got;

    storage.put(value, () => {
      storage.get(key, (value) => {
        got = value;
        console.log(value);
      });
    });

    MockIDBFactory.openDBRequest.onupgradeneeded(openDBEvent);
    MockIDBFactory.openDBRequest.onsuccess(openDBEvent);
    MockIDBTransaction.oncomplete();
    MockIDBTransaction.oncomplete();

    expect(got).not.toBe(undefined);
    expect(got.title).toEqual(key);
    expect(got.html).toEqual(html);
  });

  // it("put put get get", () => {
  //   const storage = new Storage();
  //   let gotValue1;
  //   let gotValue2;

  //   storage.put("JAN", 31, () => {
  //     storage.put("FEB", 28, () => {
  //       storage.get("JAN", (value1) => {
  //         storage.get("FEB", (value2) => {
  //           gotValue1 = value1;
  //           gotValue2 = value2;
  //         });
  //       });
  //     });
  //   });
  //   MockIDBFactory.openDBRequest.onupgradeneeded(openDBEvent);
  //   MockIDBFactory.openDBRequest.onsuccess(openDBEvent);
  //   MockIDBTransaction.oncomplete();
  //   MockIDBTransaction.oncomplete();
  //   MockIDBTransaction.oncomplete();
  //   MockIDBTransaction.oncomplete();

  //   expect(gotValue1).toBe(31);
  //   expect(gotValue2).toBe(28);
  // });

  // it("error at get", () => {
  //   const storage = new Storage();

  //   storage.put("JAN", 31, () => {
  //     storage.get("JAN", (_) => {
  //     });
  //   });
  //   MockIDBFactory.openDBRequest.onupgradeneeded(openDBEvent);
  //   MockIDBFactory.openDBRequest.onsuccess(openDBEvent);
  //   MockIDBTransaction.oncomplete();
  //   MockIDBTransaction.oncomplete();

  //   expect(() => MockIDBObjectStore.getRequest.onerror({ message: "sorry" }))
  //     .toThrow(/Failed to get.*JAN.*sorry/);
  // });

  // it("error at put", () => {
  //   const storage = new Storage();

  //   storage.put("JAN", 31, () => {
  //     storage.get("JAN", (_) => {
  //     });
  //   });
  //   MockIDBFactory.openDBRequest.onupgradeneeded(openDBEvent);
  //   MockIDBFactory.openDBRequest.onsuccess(openDBEvent);

  //   expect(() => MockIDBObjectStore.putRequest.onerror({ message: "sorry" }))
  //     .toThrow(/Failed to put.*JAN.*sorry/);
  // });

  // it("error at open", () => {
  //   const storage = new Storage();

  //   storage.put("JAN", 31, () => {
  //     storage.get("JAN", (_) => {
  //     });
  //   });

  //   expect(() => MockIDBFactory.openDBRequest.onerror({ message: "sorry" }))
  //     .toThrow(/Failed to open.*sorry/);
  // });
});
