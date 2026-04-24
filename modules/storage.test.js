// Copyright 2025 Robert Kooima
//
// This file is licensed under the MIT License; see LICENSE for details.

import { expect } from "@std/expect";
import { afterEach, beforeEach, describe, it } from "@std/testing/bdd";
import { assertSpyCalls, spy } from "@std/testing/mock";
import { setParser } from "./document.js";
import { MockDOMParser } from "./document.mock.js";
import {
  cursorEvent,
  errorEvent,
  MockIDBFactory,
  MockIDBKeyRange,
  targetEvent,
} from "./indexeddb.mock.js";
import { Metadata } from "./metadata.js";
import { Storage } from "./storage.js";

setParser(new MockDOMParser());

function next(func) {
  return new Promise((resolve) => setTimeout(resolve, 0)).then(func);
}

describe("Storage", () => {
  globalThis.indexedDB = MockIDBFactory;
  globalThis.IDBKeyRange = MockIDBKeyRange;

  const indexedDB = MockIDBFactory;

  let storage;
  let meta;
  let data;
  let key;
  let db;

  beforeEach(async () => {
    storage = new Storage();
    data = "<body><h1>Title</h1><p>Text</p></body>";
    meta = await Metadata.of(data);
    key = 9;

    const result = storage.getDatabase();
    const request = indexedDB.targets[0];

    request.onupgradeneeded(targetEvent(request));
    request.onsuccess(targetEvent(request));

    db = await result;
  });

  afterEach(() => {
    indexedDB.targets = [];
  });

  it("getData", async () => {
    db.objectStores.get("data").objects.set(key, data);

    const result = storage.getData(key);

    next(() => {
      indexedDB.targets[2].onsuccess(targetEvent(indexedDB.targets[2]));
      indexedDB.targets[1].oncomplete();
    });

    await expect(result).resolves.toEqual(data);
  });

  it("getMeta", async () => {
    db.objectStores.get("meta").objects.set(key, meta);

    const result = storage.getMeta(key);

    next(() => {
      indexedDB.targets[2].onsuccess(targetEvent(indexedDB.targets[2]));
      indexedDB.targets[1].oncomplete();
    });

    await expect(result).resolves.toEqual(meta);
  });

  it("getMeta not present", async () => {
    const result = storage.getMeta(666);

    next(() => {
      indexedDB.targets[2].onsuccess(targetEvent(indexedDB.targets[2]));
      indexedDB.targets[1].oncomplete();
    });

    await expect(result).rejects.toThrow(/666/);
  });

  it("getKeys", async () => {
    db.objectStores.get("meta").objects.set(key, meta);

    const result = storage.getKeys(key);

    next(() => {
      indexedDB.targets[2].onsuccess(targetEvent(indexedDB.targets[2]));
      indexedDB.targets[1].oncomplete();
    });

    await expect(result).resolves.toEqual([key]);
  });

  it("putMeta", async () => {
    const result = storage.putMeta(meta);

    next(() => {
      indexedDB.targets[2].onsuccess(targetEvent(indexedDB.targets[2]));
      indexedDB.targets[1].oncomplete();
    });

    const got = await result;

    expect(db.objectStores.get("meta").objects.get(got)).toEqual(meta);
  });

  it("putBoth", async () => {
    const result = storage.putBoth(meta, data);

    next(() => {
      indexedDB.targets[2].onsuccess(targetEvent(indexedDB.targets[2]));
      indexedDB.targets[1].oncomplete();
    });

    const got = await result;

    expect(db.objectStores.get("meta").objects.get(got)).toEqual(meta);
    expect(db.objectStores.get("data").objects.get(got)).toEqual(data);
  });

  it("put and not present", async () => {
    using metaSpy = spy(storage, "putMeta");
    using bothSpy = spy(storage, "putBoth");

    const result = storage.put(meta, data);

    next(() => {
      indexedDB.targets[2].onsuccess(targetEvent(indexedDB.targets[2]));
      indexedDB.targets[1].oncomplete();
    });

    next(() => {
      indexedDB.targets[4].onsuccess(targetEvent(indexedDB.targets[4]));
      indexedDB.targets[3].oncomplete();
    });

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

    next(() => {
      indexedDB.targets[2].onsuccess(cursorEvent(key, meta));
      indexedDB.targets[1].oncomplete();
    });

    next(() => {
      indexedDB.targets[4].onsuccess(targetEvent(indexedDB.targets[4]));
      indexedDB.targets[3].oncomplete();
    });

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

    next(() => {
      indexedDB.targets[1].oncomplete();
    });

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

    next(() => {
      indexedDB.targets[2].onsuccess(cursorEvent(key1, meta1));
      indexedDB.targets[2].onsuccess(cursorEvent(key2, meta2));
      indexedDB.targets[1].oncomplete();
    });

    const got = await result;

    expect(got.length).toBe(2);
    expect(got[0].key).toBe(key1);
    expect(got[1].key).toBe(key2);
    expect(got[1].score).toBeGreaterThan(got[0].score);
  });

  it("search and not present", async () => {
    const result = storage.search("spock");

    next(() => {
      indexedDB.targets[1].oncomplete();
    });

    await expect(result).rejects.toThrow(/spock/);
  });

  it("findHash", async () => {
    db.objectStores.get("meta").objects.set(key, meta);

    const result = storage.findHash(meta.hash);

    next(() => {
      indexedDB.targets[2].onsuccess(cursorEvent(key, meta));
      indexedDB.targets[1].oncomplete();
    });

    const got = await result;

    expect(got).toEqual(key);
  });

  it("findHash and not present", async () => {
    const result = storage.findHash("deadbeef");

    next(() => {
      indexedDB.targets[1].oncomplete();
    });

    await expect(result).rejects.toThrow(/deadbeef/);
  });

  it("findLast", async () => {
    db.objectStores.get("meta").objects.set(key, meta);

    const result = storage.findLast();

    next(() => {
      indexedDB.targets[2].onsuccess(cursorEvent(key, meta));
      indexedDB.targets[1].oncomplete();
    });

    const got = await result;

    expect(got).toEqual(key);
  });

  it("findLast and not present", async () => {
    const result = storage.findLast();

    next(() => {
      indexedDB.targets[1].oncomplete();
    });

    await expect(result).rejects.toThrow(/no last/);
  });

  it("resets on versionchange", () => {
    expect(storage.db).toBeTruthy();
    db.onversionchange();
    expect(storage.db).toBeFalsy();
  });

  it("throws on error", () => {
    expect(() => storage.db.onerror(errorEvent("sorry"))).toThrow(/sorry/);
  });

  it("getData rejects on error", async () => {
    const result = storage.getData(key);

    next(() => {
      indexedDB.targets[1].error = new Error("error");
      indexedDB.targets[1].onerror();
    });

    await expect(result).rejects.toThrow(/error/);
  });

  it("getData rejects on abort", async () => {
    const result = storage.getData(key);

    next(() => {
      indexedDB.targets[1].error = new Error("abort");
      indexedDB.targets[1].onabort();
    });

    await expect(result).rejects.toThrow(/abort/);
  });

  it("purges", async () => {
    expect(storage.db).toBeTruthy();
    const result = storage.purge();

    next(() => {
      indexedDB.targets[1].onsuccess();
    });

    const got = await result;
    expect(got).toBeUndefined();
    expect(storage.db).toBeFalsy();
  });
});
