// Copyright 2025 Robert Kooima
//
// This file is licensed under the MIT License; see LICENSE for details.

import { beforeEach, describe, it } from "@std/testing/bdd";
import { expect } from "@std/expect";
import { Storage } from "./storage.js";
import { Note } from "./note.js";
import { DOMParser } from "@b-fuze/deno-dom";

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
    return MockIDBIndex;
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

function openDBEvent() {
  return { target: { result: MockIDBDatabase } };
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

  it("put get", () => {
    const html = "<h1>Title</h1><p>Text</p>";
    const key = "Title";

    let got;
    storage.put(Note.of(html), () => {
      storage.get(key, (value) => {
        got = value;
      });
    });

    MockIDBFactory.openDBRequest.onupgradeneeded(openDBEvent());
    MockIDBFactory.openDBRequest.onsuccess(openDBEvent());
    MockIDBTransaction.oncomplete();
    MockIDBTransaction.oncomplete();

    expect(got).not.toBe(undefined);
    expect(got.key).toEqual(key);
    expect(got.html).toEqual(html);
  });

  it("search", () => {
    const note1 = Note.of("<h1>1</h1><p>alpha</p>");
    const note2 = Note.of("<h1>2</h1><p>alpha alpha</p>");

    let got;
    storage.put(note1, () => {
      storage.put(note2, () => {
        storage.search("alpha", (results) => {
          got = results;
        });
      });
    });

    MockIDBFactory.openDBRequest.onupgradeneeded(openDBEvent());
    MockIDBFactory.openDBRequest.onsuccess(openDBEvent());
    MockIDBTransaction.oncomplete();
    MockIDBTransaction.oncomplete();
    MockIDBIndex.cursorRequest.onsuccess(cursorEvent(note1));
    MockIDBIndex.cursorRequest.onsuccess(cursorEvent(note2));
    MockIDBTransaction.oncomplete();

    expect(got.length).toBe(2);
    expect(got[0].key).toBe("1");
    expect(got[1].key).toBe("2");
    expect(got[1].score).toBeGreaterThan(got[0].score);
  });

  it("error at get", () => {
    storage.put(Note.of("<p>ABC</p>"), () => {
      storage.get("ABC", (_) => {
      });
    });
    MockIDBFactory.openDBRequest.onupgradeneeded(openDBEvent());
    MockIDBFactory.openDBRequest.onsuccess(openDBEvent());
    MockIDBTransaction.oncomplete();
    MockIDBTransaction.oncomplete();

    expect(() => MockIDBObjectStore.getRequest.onerror({ message: "sorry" }))
      .toThrow(/Failed to get.*ABC.*sorry/);
  });

  it("error at put", () => {
    storage.put(Note.of("<p>ABC</p>"), () => {
      storage.get("ABC", (_) => {
      });
    });
    MockIDBFactory.openDBRequest.onupgradeneeded(openDBEvent());
    MockIDBFactory.openDBRequest.onsuccess(openDBEvent());

    expect(() => MockIDBObjectStore.putRequest.onerror({ message: "sorry" }))
      .toThrow(/Failed to put.*ABC.*sorry/);
  });

  it("error at open", () => {
    storage.put(Note.of("<p>ABC</p>"), () => {
      storage.get("ABC", (_) => {
      });
    });

    expect(() => MockIDBFactory.openDBRequest.onerror({ message: "sorry" }))
      .toThrow(/Failed to open.*sorry/);
  });
});
