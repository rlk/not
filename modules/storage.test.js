// Copyright 2025 Robert Kooima
//
// This file is licensed under the MIT License; see LICENSE for details.

import { beforeEach, describe, it } from "@std/testing/bdd";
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
    this.objects.set(value.key, value);
    return this.putRequest;
  }
  static get(key) {
    this.getRequest = { result: this.objects.get(key) };
    return this.getRequest;
  }
  static index() {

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
  let storage;

  beforeEach(() => {
    storage = new Storage();
  });

  it("put get", () => {
    const key = `Title`;
    const html = `<h1>${key}</h1><p>Text</p>`;

    let got;

    storage.put(Note.of(html), () => {
      storage.get(key, (value) => {
        got = value;
      });
    });

    MockIDBFactory.openDBRequest.onupgradeneeded(openDBEvent);
    MockIDBFactory.openDBRequest.onsuccess(openDBEvent);
    MockIDBTransaction.oncomplete();
    MockIDBTransaction.oncomplete();

    expect(got).not.toBe(undefined);
    expect(got.key).toEqual(key);
    expect(got.html).toEqual(html);
  });

  it("score", () => {
    const html1 = "<h1>1</h1><p>alpha</p>";
    const html2 = "<h1>2</h1><p>alpha alpha</p>";

    let got;

    storage.put(Note.of(html1), () => {
      storage.put(Note.of(html2), () => {
        storage.score("alpha", (results) => {
          got = results;
          console.log(got);
        });
      });
    });

    MockIDBFactory.openDBRequest.onupgradeneeded(openDBEvent);
    MockIDBFactory.openDBRequest.onsuccess(openDBEvent);
    MockIDBTransaction.oncomplete();
    MockIDBTransaction.oncomplete();

    // expect(got).not.toBe(undefined);
    // expect(got.key).toEqual(key);
    // expect(got.html).toEqual(html);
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
