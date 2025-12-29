// Copyright 2025 Robert Kooima
//
// This file is licensed under the MIT License; see LICENSE for details.

import { beforeEach, describe, it } from "@std/testing/bdd";
import { DOMParser } from "@b-fuze/deno-dom";
import { expect } from "@std/expect";
import { Note } from "./note.js";
import { Storage } from "./storage.js";
import {
  cursorEvent,
  dbEvent,
  errorEvent,
  MockIDBDatabase,
  MockIDBFactory,
  MockIDBIndex,
  MockIDBKeyRange,
} from "./indexeddb.mock.js";

describe("Storage", () => {
  globalThis.indexedDB = MockIDBFactory;
  globalThis.IDBKeyRange = MockIDBKeyRange;
  Note.parser = new DOMParser();

  let storage;
  let db;

  beforeEach(() => {
    db = new MockIDBDatabase();
    storage = new Storage();
  });

  it("error", () => {
    storage.put(Note.of("<p>ABC</p>"));

    MockIDBFactory.openDBRequest.onupgradeneeded(dbEvent(db));
    MockIDBFactory.openDBRequest.onsuccess(dbEvent(db));

    expect(() => db.onerror(errorEvent("sorry")))
      .toThrow(/error.*sorry/);
  });

  it("versionchange", () => {
    storage.put(Note.of("<p>ABC</p>"));

    MockIDBFactory.openDBRequest.onupgradeneeded(dbEvent(db));
    MockIDBFactory.openDBRequest.onsuccess(dbEvent(db));

    expect(storage.db).toBeTruthy();
    db.onversionchange();
    expect(storage.db).toBeFalsy();
  });

  it("purge", () => {
    storage.put(Note.of("<p>ABC</p>"));

    MockIDBFactory.openDBRequest.onupgradeneeded(dbEvent(db));
    MockIDBFactory.openDBRequest.onsuccess(dbEvent(db));

    expect(storage.db).toBeTruthy();
    storage.purge();
    expect(storage.db).toBeFalsy();
  });

  it("put", () => {
    const html = "<body><h1>Title</h1><p>Text</p></body>";
    const key = "Title";

    let got;
    storage.put(Note.of(html), (result) => {
      got = result;
    });

    MockIDBFactory.openDBRequest.onupgradeneeded(dbEvent(db));
    MockIDBFactory.openDBRequest.onsuccess(dbEvent(db));
    db.transactions[0].oncomplete();

    expect(got).toEqual(key);
    expect(db.transactions[0].objectStore().get(key).result.html).toEqual(html);
  });

  it("get", () => {
    const html = "<body><h1>Title</h1><p>Text</p></body>";
    const key = "Title";

    storage.onupgrade(db);
    storage.onsuccess(db);
    db.objectStores.get("notes").put(Note.of(html));

    let got;
    storage.get(key, (result) => {
      got = result;
    });

    db.transactions[0].oncomplete();

    expect(got.key).toEqual(key);
    expect(got.html).toEqual(html);
  });

  it("delete", () => {
    const html = "<body><h1>Title</h1><p>Text</p></body>";
    const key = "Title";

    storage.onupgrade(db);
    storage.onsuccess(db);
    db.objectStores.get("notes").put(Note.of(html));

    let got;
    storage.delete(key, (result) => {
      got = result;
    });

    db.transactions[0].oncomplete();

    expect(got).toBeUndefined();
    expect(db.transactions[0].objectStore().objects.size).toBe(0);
  });

  it("search", () => {
    const note1 = Note.of("<h1>1</h1><p>alpha</p>");
    const note2 = Note.of("<h1>2</h1><p>alpha alpha</p>");

    storage.onupgrade(db);
    storage.onsuccess(db);
    db.objectStores.get("notes").put(note1);
    db.objectStores.get("notes").put(note2);

    let got;
    storage.search("alpha", (results) => {
      got = results;
    });

    MockIDBIndex.cursorRequest.onsuccess(cursorEvent(note1));
    MockIDBIndex.cursorRequest.onsuccess(cursorEvent(note2));
    db.transactions[0].oncomplete();

    expect(got.length).toBe(2);
    expect(got[0].key).toBe("1");
    expect(got[1].key).toBe("2");
    expect(got[1].score).toBeGreaterThan(got[0].score);
  });

  it("get not present", () => {
    const key = "Title";

    storage.onupgrade(db);
    storage.onsuccess(db);

    let got;
    storage.get(key, (result) => {
      got = result;
    });

    db.transactions[0].oncomplete();

    expect(got).toBeUndefined(key);
  });

  it("putAsync", async () => {
    const html = "<body><h1>Title</h1><p>Text</p></body>";
    const key = "Title";

    storage.onupgrade(db);
    storage.onsuccess(db);

    const promise = storage.putAsync(Note.of(html));
    db.transactions[0].oncomplete();

    const got = await promise;
    expect(got).toEqual(key);
    expect(db.transactions[0].objectStore().get(key).result.html).toEqual(html);
  });

  it("getAsync", async () => {
    const html = "<body><h1>Title</h1><p>Text</p></body>";
    const key = "Title";

    storage.onupgrade(db);
    storage.onsuccess(db);
    db.objectStores.get("notes").put(Note.of(html));

    const promise = storage.getAsync(key);
    db.transactions[0].oncomplete();

    const got = await promise;
    expect(got.key).toEqual(key);
    expect(got.html).toEqual(html);
  });

  it("deleteAsync", async () => {
    const html = "<body><h1>Title</h1><p>Text</p></body>";
    const key = "Title";

    storage.onupgrade(db);
    storage.onsuccess(db);
    db.objectStores.get("notes").put(Note.of(html));

    const promise = storage.deleteAsync(key);
    db.transactions[0].oncomplete();

    const got = await promise;
    expect(got).toBeUndefined();
    expect(db.transactions[0].objectStore().objects.size).toBe(0);
  });

  it("searchAsync", async () => {
    const note1 = Note.of("<h1>1</h1><p>alpha</p>");
    const note2 = Note.of("<h1>2</h1><p>alpha alpha</p>");

    storage.onupgrade(db);
    storage.onsuccess(db);
    db.objectStores.get("notes").put(note1);
    db.objectStores.get("notes").put(note2);

    const promise = storage.searchAsync("alpha");

    MockIDBIndex.cursorRequest.onsuccess(cursorEvent(note1));
    MockIDBIndex.cursorRequest.onsuccess(cursorEvent(note2));
    db.transactions[0].oncomplete();

    const got = await promise;
    expect(got.length).toBe(2);
    expect(got[0].key).toBe("1");
    expect(got[1].key).toBe("2");
    expect(got[1].score).toBeGreaterThan(got[0].score);
  });
});
