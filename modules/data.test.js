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

describe("data", () => {
  let document;
  let storage;
  let data;

  beforeEach(async () => {
    localStorage.removeItem("notStorageLastKey");

    document = parseDocument(indexHTML);
    storage = new MockStorage();
    data = await Data.create(document, storage, (_) => true);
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
    data = await Data.create(document, storage, (_) => true);

    const html1 = emptyHTML("alpha");
    const html2 = emptyHTML("alpha alpha");
    const html3 = emptyHTML("bravo");
    const html4 = emptyHTML("bravo bravo");

    const meta1 = Metadata.at(await Metadata.of(html1), new Data(1));
    const meta2 = Metadata.at(await Metadata.of(html2), new Data(2));
    const meta3 = Metadata.at(await Metadata.of(html3), new Data(3));
    const meta4 = Metadata.at(await Metadata.of(html4), new Data(4));

    key1 = await storage.put(meta1, html1);
    key2 = await storage.put(meta2, html2);

    await storage.put(meta3, html3);
    await storage.put(meta4, html4);
  });

  it("gets lucky", async () => {
    await data.luckyAsync("alpha");

    expect(document.querySelector("h1").textContent).toEqual("alpha alpha");
  });

  it("searches and ranks results", async () => {
    const promise = data.searchAsync("alpha");

    await expect(promise).resolves.toEqual([key2, key1]);
  });

  it("searches and finds nothing", async () => {
    const promise = data.searchAsync("xyzzy");

    await expect(promise).rejects.toThrow(/xyzzy/);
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
