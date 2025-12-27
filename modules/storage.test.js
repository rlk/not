// Copyright 2025 Robert Kooima
//
// This file is licensed under the MIT License; see LICENSE for details.

import { beforeEach, describe, it } from "@std/testing/bdd";
import { DOMParser } from "@b-fuze/deno-dom";
import { expect } from "@std/expect";
import { Note } from "./note.js";
import { Storage } from "./storage.js";

class MockIDBIndex {
  static cursorRequest = {};
  static openCursor() {
    return this.cursorRequest;
  }
}

class MockIDBKeyRange {
  static only() {}
}

class MockIDBObjectStore {
  objects = new Map();
  put(value) {
    this.objects.set(value.key, value);
    return { result: value.key };
  }
  get(key) {
    return { result: this.objects.get(key) };
  }
  index() {
    return MockIDBIndex;
  }
  createIndex() {}
}

class MockIDBTransaction {
  static stack = [];
  constructor(name, type, currentObjectStore) {
    this.name = name;
    this.type = type;
    this.currentObjectStore = currentObjectStore;
    MockIDBTransaction.stack.push(this);
  }
  objectStore() {
    return this.currentObjectStore;
  }
}

class MockIDBDatabase {
  objectStores = new Map();
  createObjectStore(name) {
    return this.objectStores.set(name, new MockIDBObjectStore()).get(name);
  }
  transaction(name, type) {
    return new MockIDBTransaction(name, type, this.objectStores.get(name));
  }
}

class MockIDBFactory {
  static openDBRequest = {};
  static open() {
    return this.openDBRequest;
  }
}

function dbEvent(db) {
  return { target: { result: db } };
}

function cursorEvent(value) {
  return { target: { result: { value: value, continue: () => undefined } } };
}

describe("Storage", () => {
  globalThis.indexedDB = MockIDBFactory;
  globalThis.IDBKeyRange = MockIDBKeyRange;
  Note.parser = new DOMParser();

  let storage;

  beforeEach(() => {
    storage = new Storage();
  });

  // it("put get", () => {
  //   const html = "<body><h1>Title</h1><p>Text</p></body>";
  //   const key = "Title";

  //   let got;
  //   storage.put(Note.of(html), () => {
  //     storage.get(key, (result) => {
  //       got = result;
  //     });
  //   });

  //   MockIDBFactory.openDBRequest.onupgradeneeded(dbEvent());
  //   MockIDBFactory.openDBRequest.onsuccess(dbEvent());
  //   MockIDBTransaction.oncomplete();
  //   MockIDBTransaction.oncomplete();

  //   expect(got).not.toBe(undefined);
  //   expect(got.key).toEqual(key);
  //   expect(got.html).toEqual(html);
  // });

  // it("putAsync", async () => {
  //   const html = "<body><h1>Title</h1><p>Text</p></body>";
  //   const key = "Title";

  //   const promise = storage.putAsync(Note.of(html));

  //   const db = new MockIDBDatabase(); // loft
  //   MockIDBFactory.openDBRequest.onupgradeneeded(dbEvent(db));
  //   MockIDBFactory.openDBRequest.onsuccess(dbEvent(db));
  //   console.log(MockIDBTransaction.stack);
  //   MockIDBTransaction.stack[0].oncomplete();

  //   const got = await promise;

  //   expect(got).not.toBe(undefined);
  //   expect(got).toEqual(key);
  // });

  it("putAsync getAsync", async () => {
    const html = "<body><h1>Title</h1><p>Text</p></body>";
    const key = "Title";

    // const promise = storage.putAsync(Note.of(html))
    //   .then((key) => storage.getAsync(key))
    //   .then((value) => console.log(value));

    const promise = storage.putAsync(Note.of(html))
      .then((key) => {
        console.log("THEN:", key);
        return storage.getAsync(key);
      })
      .then((value) => {
        console.log("AND THEN:", value);
      });

    const db = new MockIDBDatabase(); // loft
    MockIDBFactory.openDBRequest.onupgradeneeded(dbEvent(db));
    MockIDBFactory.openDBRequest.onsuccess(dbEvent(db));
    console.log("before:", MockIDBTransaction.stack);
    MockIDBTransaction.stack[0].oncomplete();

    const got = await promise;

    console.log("after:", MockIDBTransaction.stack);
    // MockIDBTransaction.stack[1].oncomplete();

    expect(got).not.toBe(undefined);
    expect(got.key).toEqual(key);
    expect(got.html).toEqual(html);
  });

  // it("search", () => {
  //   const note1 = Note.of("<h1>1</h1><p>alpha</p>");
  //   const note2 = Note.of("<h1>2</h1><p>alpha alpha</p>");

  //   let got;
  //   storage.put(note1, () => {
  //     storage.put(note2, () => {
  //       storage.search("alpha", (results) => {
  //         got = results;
  //       });
  //     });
  //   });

  //   MockIDBFactory.openDBRequest.onupgradeneeded(dbEvent());
  //   MockIDBFactory.openDBRequest.onsuccess(dbEvent());
  //   MockIDBTransaction.oncomplete();
  //   MockIDBTransaction.oncomplete();
  //   MockIDBIndex.cursorRequest.onsuccess(cursorEvent(note1));
  //   MockIDBIndex.cursorRequest.onsuccess(cursorEvent(note2));
  //   MockIDBTransaction.oncomplete();

  //   expect(got.length).toBe(2);
  //   expect(got[0].key).toBe("1");
  //   expect(got[1].key).toBe("2");
  //   expect(got[1].score).toBeGreaterThan(got[0].score);
  // });

  // it("error at open", () => {
  //   storage.put(Note.of("<p>ABC</p>"), () => {
  //     storage.get("ABC", (_) => {
  //     });
  //   });

  //   expect(() =>
  //     MockIDBDatabase.onerror({ target: { error: { message: "sorry" } } })
  //   )
  //     .toThrow(/error.*sorry/);
  // });
});
