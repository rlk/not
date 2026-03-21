// Copyright 2025 Robert Kooima
//
// This file is licensed under the MIT License; see LICENSE for details.

import { expect } from "@std/expect";
import { afterEach, beforeEach, describe, it } from "@std/testing/bdd";
import { MockDOMParser } from "./document.mock.js";
import { assertSpyCalls, spy } from "@std/testing/mock";
import {
  cursorEvent,
  errorEvent,
  MockIDBDatabase,
  MockIDBFactory,
  MockIDBIndex,
  MockIDBKeyRange,
  resultEvent,
} from "./indexeddb.mock.js";
import { Note } from "./note.js";
import { Metadata } from "./metadata.js";
import { Storage, Stowage } from "./storage.js";

function flush() {
  return new Promise((resolve) => setTimeout(resolve, 0));
}

describe("Stowage", () => {
  globalThis.indexedDB = MockIDBFactory;
  globalThis.IDBKeyRange = MockIDBKeyRange;

  Metadata.parser = new MockDOMParser();

  const indexedDB = MockIDBFactory;

  let storage;
  let meta;
  let data;
  let key;
  let db;

  beforeEach(async () => {
    storage = new Stowage();
    data = "<body><h1>Title</h1><p>Text</p></body>";
    meta = await Metadata.of(data);
    key = 9;

    const result = storage.getDB();
    const request = indexedDB.targets[0];

    request.onupgradeneeded(resultEvent(request.result));
    request.onsuccess(resultEvent(request.result));

    db = await result;
  });

  afterEach(() => {
    indexedDB.targets = [];
  });

  it("getData", async () => {
    db.objectStores.get("data").objects.set(key, data);

    const result = storage.getData(key);

    await flush();

    indexedDB.targets[2].onsuccess(resultEvent(indexedDB.targets[2].result));
    indexedDB.targets[1].oncomplete();

    await expect(result).resolves.toEqual(data);
  });

  it("getMeta", async () => {
    db.objectStores.get("meta").objects.set(key, meta);

    const result = storage.getMeta(key);

    await flush();

    indexedDB.targets[2].onsuccess(resultEvent(indexedDB.targets[2].result));
    indexedDB.targets[1].oncomplete();

    expect(result).resolves.toEqual(meta);
  });

  it("getMeta not present", async () => {
    const result = storage.getMeta(666);

    await flush();

    indexedDB.targets[2].onsuccess(resultEvent(indexedDB.targets[2].result));
    indexedDB.targets[1].oncomplete();

    await expect(result).rejects.toThrow(/666/);
  });

  it("putMeta", async () => {
    const result = storage.putMeta(meta);

    await flush();

    indexedDB.targets[2].onsuccess(resultEvent(indexedDB.targets[2].result));
    indexedDB.targets[1].oncomplete();

    const got = await result;

    expect(db.objectStores.get("meta").objects.get(got)).toEqual(meta);
  });

  it("putBoth", async () => {
    const result = storage.putBoth(meta, data);

    await flush();

    indexedDB.targets[2].onsuccess(resultEvent(indexedDB.targets[2].result));
    indexedDB.targets[1].oncomplete();

    const got = await result;

    expect(db.objectStores.get("meta").objects.get(got)).toEqual(meta);
    expect(db.objectStores.get("data").objects.get(got)).toEqual(data);
  });

  it("put and not present", async () => {
    using metaSpy = spy(storage, "putMeta");
    using bothSpy = spy(storage, "putBoth");

    const result = storage.put(meta, data);

    await flush();

    indexedDB.targets[2].onsuccess(resultEvent());
    indexedDB.targets[1].oncomplete();

    await flush();

    indexedDB.targets[4].onsuccess(resultEvent(indexedDB.targets[4].result));
    indexedDB.targets[3].oncomplete();

    const got = await result;

    assertSpyCalls(metaSpy, 0);
    assertSpyCalls(bothSpy, 1);

    expect(db.objectStores.get("meta").objects.get(got)).toEqual(meta);
    expect(db.objectStores.get("data").objects.get(got)).toEqual(data);
  });

  it("put and already present", async () => {
    using metaSpy = spy(storage, "putMeta");
    using bothSpy = spy(storage, "putBoth");

    db.objectStores.get("meta").objects.set(key, meta);
    db.objectStores.get("data").objects.set(key, data);

    const result = storage.put(meta, data);

    await flush();

    indexedDB.targets[2].onsuccess(cursorEvent(key, meta));
    indexedDB.targets[1].oncomplete();

    await flush();

    indexedDB.targets[4].onsuccess(resultEvent(indexedDB.targets[4].result));
    indexedDB.targets[3].oncomplete();

    const got = await result;

    assertSpyCalls(metaSpy, 1);
    assertSpyCalls(bothSpy, 0);

    expect(db.objectStores.get("meta").objects.get(got)).toEqual(meta);
    expect(db.objectStores.get("data").objects.get(got)).toEqual(data);
  });

  it("delete", async () => {
    db.objectStores.get("meta").objects.set(key, meta);
    db.objectStores.get("data").objects.set(key, data);

    const result = storage.delete(key);

    await flush();

    indexedDB.targets[1].oncomplete();

    const got = await result;

    expect(db.objectStores.get("meta").objects.get(got)).toBeUndefined();
    expect(db.objectStores.get("data").objects.get(got)).toBeUndefined();
  });

  it("search", async () => {
    const key1 = 1;
    const key2 = 2;
    const meta1 = await Metadata.of("<h1>1</h1><p>alpha</p>");
    const meta2 = await Metadata.of("<h1>2</h1><p>alpha alpha</p>");

    db.objectStores.get("meta").objects.set(key1, meta1);
    db.objectStores.get("meta").objects.set(key2, meta2);

    const result = storage.search("alpha");

    await flush();

    indexedDB.targets[2].onsuccess(cursorEvent(key1, meta1));
    indexedDB.targets[2].onsuccess(cursorEvent(key2, meta2));
    indexedDB.targets[1].oncomplete();

    const got = await result;

    expect(got.length).toBe(2);
    expect(got[0].key).toBe(key1);
    expect(got[1].key).toBe(key2);
    expect(got[1].score).toBeGreaterThan(got[0].score);
  });

  it("search and not present", async () => {
    const result = storage.search("spock");

    await flush();

    indexedDB.targets[1].oncomplete();

    await expect(result).rejects.toThrow(/spock/);
  });

  it("findHash", async () => {
    db.objectStores.get("meta").objects.set(key, meta);

    const result = storage.findHash(meta.hash);

    await flush();

    indexedDB.targets[2].onsuccess(cursorEvent(key, meta));
    indexedDB.targets[1].oncomplete();

    const got = await result;

    expect(got).toEqual(key);
  });

  it("findHash and not present", async () => {
    const result = storage.findHash("deadbeef");

    await flush();

    indexedDB.targets[1].oncomplete();

    await expect(result).rejects.toThrow(/deadbeef/);
  });

  it("resets on versionchange", () => {
    expect(storage.db).toBeTruthy();
    db.onversionchange();
    expect(storage.db).toBeFalsy();
  });

  it("throws on error", () => {
    expect(() => storage.db.onerror(errorEvent("sorry"))).toThrow(/sorry/);
  });
});

/*
describe("Storage", () => {
  globalThis.indexedDB = MockIDBFactory;
  globalThis.IDBKeyRange = MockIDBKeyRange;
  Note.parser = new MockDOMParser();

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

    let key;
    storage.put(Note.of(html), undefined, (result) => {
      key = result;
    });

    MockIDBFactory.openDBRequest.onupgradeneeded(dbEvent(db));
    MockIDBFactory.openDBRequest.onsuccess(dbEvent(db));
    db.transactions[0].oncomplete();

    expect(db.transactions[0].objectStore().get(key).result.html).toEqual(html);
  });

  it("put with key", () => {
    const html = "<body><h1>Title</h1><p>Text</p></body>";
    const key = 9;

    let got;
    storage.put(Note.of(html), key, (result) => {
      got = result;
    });

    MockIDBFactory.openDBRequest.onupgradeneeded(dbEvent(db));
    MockIDBFactory.openDBRequest.onsuccess(dbEvent(db));
    db.transactions[0].oncomplete();

    expect(got).toBe(key);
    expect(db.transactions[0].objectStore().get(key).result.html).toEqual(html);
  });

  it("get", () => {
    const html = "<body><h1>Title</h1><p>Text</p></body>";

    storage.onupgrade(db);
    storage.onsuccess(db);
    const key = db.objectStores.get("notes").put(Note.of(html)).result;

    let value;
    storage.get(key, (result) => {
      value = result;
    });

    db.transactions[0].oncomplete();

    expect(value.html).toEqual(html);
  });

  it("delete", () => {
    const html = "<body><h1>Title</h1><p>Text</p></body>";

    storage.onupgrade(db);
    storage.onsuccess(db);
    const key = db.objectStores.get("notes").put(Note.of(html)).result;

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
    const key1 = db.objectStores.get("notes").put(note1).result;
    const key2 = db.objectStores.get("notes").put(note2).result;

    let got;
    storage.search("alpha", (results) => {
      got = results;
    });

    MockIDBIndex.cursorRequest.onsuccess(cursorEvent(key1, note1));
    MockIDBIndex.cursorRequest.onsuccess(cursorEvent(key2, note2));
    db.transactions[0].oncomplete();

    expect(got.length).toBe(2);
    expect(got[0].key).toBe(key1);
    expect(got[1].key).toBe(key2);
    expect(got[1].score).toBeGreaterThan(got[0].score);
  });

  it("get not present", () => {
    const key = 99999;

    storage.onupgrade(db);
    storage.onsuccess(db);

    let got;
    storage.get(key, (result) => {
      got = result;
    });

    db.transactions[0].oncomplete();

    expect(got).toBeUndefined();
  });

  it("putAsync", async () => {
    const html = "<body><h1>Title</h1><p>Text</p></body>";

    storage.onupgrade(db);
    storage.onsuccess(db);

    const promise = storage.putAsync(Note.of(html));
    db.transactions[0].oncomplete();

    const got = await promise;
    expect(db.transactions[0].objectStore().get(got).result.html).toEqual(html);
  });

  it("putAsync with key", async () => {
    const html = "<body><h1>Title</h1><p>Text</p></body>";
    const key = 99;

    storage.onupgrade(db);
    storage.onsuccess(db);

    const promise = storage.putAsync(Note.of(html), key);
    db.transactions[0].oncomplete();

    const got = await promise;
    expect(got).toBe(key);
    expect(db.transactions[0].objectStore().get(key).result.html).toEqual(html);
  });

  it("getAsync", async () => {
    const html = "<body><h1>Title</h1><p>Text</p></body>";

    storage.onupgrade(db);
    storage.onsuccess(db);
    const key = db.objectStores.get("notes").put(Note.of(html)).result;

    const promise = storage.getAsync(key);
    db.transactions[0].oncomplete();

    const got = await promise;
    expect(got.html).toEqual(html);
  });

  it("getAsync not present", async () => {
    const key = 99999;

    storage.onupgrade(db);
    storage.onsuccess(db);

    const promise = storage.getAsync(key);
    db.transactions[0].oncomplete();

    try {
      await promise;
    } catch (error) {
      expect(error).toBeUndefined();
    }
  });

  it("deleteAsync", async () => {
    const html = "<body><h1>Title</h1><p>Text</p></body>";

    storage.onupgrade(db);
    storage.onsuccess(db);
    const key = db.objectStores.get("notes").put(Note.of(html)).result;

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
    const key1 = db.objectStores.get("notes").put(note1).result;
    const key2 = db.objectStores.get("notes").put(note2).result;

    const promise = storage.searchAsync("alpha");

    MockIDBIndex.cursorRequest.onsuccess(cursorEvent(key1, note1));
    MockIDBIndex.cursorRequest.onsuccess(cursorEvent(key2, note2));
    db.transactions[0].oncomplete();

    const got = await promise;
    expect(got.length).toBe(2);
    expect(got[0].key).toBe(key1);
    expect(got[1].key).toBe(key2);
    expect(got[1].score).toBeGreaterThan(got[0].score);
  });

  it("searchAsync not present", async () => {
    storage.onupgrade(db);
    storage.onsuccess(db);

    const promise = storage.searchAsync("alpha");
    db.transactions[0].oncomplete();

    try {
      await promise;
    } catch (error) {
      expect(error).toBeUndefined();
    }
  });
});
*/
