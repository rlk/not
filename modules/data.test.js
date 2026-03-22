// Copyright 2025 Robert Kooima
//
// This file is licensed under the MIT License; see LICENSE for details.

import { expect } from "@std/expect";
import { beforeEach, describe, it } from "@std/testing/bdd";
import { assertSpyCalls, spy } from "@std/testing/mock";
import { Data } from "./data.js";
import { emptyHTML, parseDocument, setParser } from "./document.js";
import { MockDOMParser } from "./document.mock.js";
import { indexHTML } from "./index.html.js";
import { Metadata } from "./metadata.js";
import { MockStorage } from "./storage.mock.js";

setParser(new MockDOMParser());

function flush() {
  return new Promise((resolve) => setTimeout(resolve, 0));
}

describe("data", () => {
  let document;
  let storage;
  let data;

  beforeEach(async () => {
    localStorage.removeItem("notStorageLastKey");

    document = parseDocument(indexHTML);
    storage = new MockStorage();
    data = new Data(document, storage, (_) => true);

    await flush();
  });

  it("initializes", () => {
    expect(storage.meta.size).toBe(1);
    expect(Array.from(storage.meta.values()).at(0).blurb).toEqual("Untitled");
  });

  it("stores change", async () => {
    await data.storeAsync();
    expect(Array.from(storage.meta.values()).at(0).blurb).toEqual("Untitled");

    document.querySelector("h1").textContent = "Changed";

    await data.storeAsync();
    expect(Array.from(storage.meta.values()).at(0).blurb).toEqual("Changed");
  });

  it("deletes the only note", async () => {
    data.confirm = (_) => true;

    const keys0 = Array.from(storage.meta.keys());

    expect(document.querySelector("h1").textContent).toEqual("Untitled");
    await data.deleteAsync();
    expect(document.querySelector("h1").textContent).toEqual("Untitled");

    const keys1 = Array.from(storage.meta.keys());

    expect(keys0).not.toEqual(keys1);
  });

  it("doesn't delete the only note", async () => {
    data.confirm = (_) => false;

    const keys0 = Array.from(storage.meta.keys());

    expect(document.querySelector("h1").textContent).toEqual("Untitled");
    await data.deleteAsync();
    expect(document.querySelector("h1").textContent).toEqual("Untitled");

    const keys1 = Array.from(storage.meta.keys());

    expect(keys0).toEqual(keys1);
  });
});

describe("data with stored notes", () => {
  let document;
  let storage;
  let data;

  let key1;
  let key2;

  beforeEach(async () => {
    localStorage.removeItem("notStorageLastKey");

    document = parseDocument(indexHTML);
    storage = new MockStorage();
    data = new Data(document, storage, (_) => true);

    await flush();

    const html1 = emptyHTML("alpha");
    const html2 = emptyHTML("alpha alpha");
    const html3 = emptyHTML("bravo");
    const html4 = emptyHTML("bravo bravo");

    key1 = await Metadata.of(html1).then((meta) => storage.put(meta, html1));
    key2 = await Metadata.of(html2).then((meta) => storage.put(meta, html2));

    await Metadata.of(html3).then((meta) => storage.put(meta, html3));
    await Metadata.of(html4).then((meta) => storage.put(meta, html4));
  });

  it("gets lucky", async () => {
    await data.luckyAsync("alpha");

    expect(document.querySelector("h1").textContent).toEqual("alpha alpha");
  });

  it("searches and ranks results", async () => {
    let got = [];

    data.searchAsync("alpha", (results) => {
      got = results;
    });

    await flush();

    expect(got[0]).toEqual(key2);
    expect(got[1]).toEqual(key1);
  });

  it("searches and finds nothing", async () => {
    let got = [];

    data.searchAsync("xyzzy", (results) => {
      got = results;
    });

    await flush();

    expect(got).toEqual([]);
  });

  it("deletes and goes back", async () => {
    data.confirm = (_) => true;

    await data.loadAsync(key1);
    await data.loadAsync(key2);
    await data.loadAsync(key1);
    expect(document.querySelector("h1").textContent).toEqual("alpha");

    await data.deleteAsync();
    expect(document.querySelector("h1").textContent).toEqual("alpha alpha");
    expect(storage.meta.get(key1)).toBeUndefined();

    await data.deleteAsync();
    expect(document.querySelector("h1").textContent).toEqual("Untitled");
    expect(storage.meta.get(key2)).toBeUndefined();
  });

  it("eliminates redundant loads", async () => {
    using getSpy = spy(storage, "getData");
    assertSpyCalls(getSpy, 0);

    await data.loadAsync(key1);
    assertSpyCalls(getSpy, 1);

    await data.loadAsync(key1);
    assertSpyCalls(getSpy, 1);
  });
});

function makeEvent(type, entries) {
  return {
    type: type,
    stopPropagation: () => {},
    preventDefault: () => {},
    ...entries,
  };
}

class MockSelection {
  blur() {}
  focus() {}
  refresh() {}
}

class MockEditor {
  refresh() {}
}
