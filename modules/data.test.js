// Copyright 2025 Robert Kooima
//
// This file is licensed under the MIT License; see LICENSE for details.

import { expect } from "@std/expect";
import { beforeEach, describe, it } from "@std/testing/bdd";
import { assertSpyCalls, spy } from "@std/testing/mock";
import { Data } from "./data.js";
import { emptyArticle, parseDocument, setParser } from "./document.js";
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
    document = parseDocument(indexHTML);
    storage = new MockStorage();
    data = await Data.init(document, storage, (_) => true);
  });

  it("initializes", () => {
    expect(storage.meta.size).toBe(1);
    expect(Array.from(storage.meta.values()).at(0).blurb).toEqual("Untitled");
  });

  it("stores change", async () => {
    await data.store();
    expect(Array.from(storage.meta.values()).at(0).blurb).toEqual("Untitled");

    document.querySelector(".heading").textContent = "Changed";

    await data.store();
    expect(Array.from(storage.meta.values()).at(0).blurb).toEqual("Changed");
  });

  it("deletes the only note", async () => {
    data.confirm = (_) => true;

    const keys0 = Array.from(storage.meta.keys());

    expect(document.querySelector(".heading").textContent).toEqual("Untitled");
    await data.delete();
    expect(document.querySelector(".heading").textContent).toEqual("Untitled");

    const keys1 = Array.from(storage.meta.keys());

    expect(keys0).not.toEqual(keys1);
  });

  it("doesn't delete the only note", async () => {
    data.confirm = (_) => false;

    const keys0 = Array.from(storage.meta.keys());

    expect(document.querySelector(".heading").textContent).toEqual("Untitled");
    await data.delete();
    expect(document.querySelector(".heading").textContent).toEqual("Untitled");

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
  let key3;
  let key4;

  beforeEach(async () => {
    document = parseDocument(indexHTML);
    storage = new MockStorage();

    const html1 = emptyArticle("alpha");
    const html2 = emptyArticle("alpha alpha");

    const meta1 = await Metadata.of(html1, new Date(2000));
    const meta2 = await Metadata.of(html2, new Date(1000));

    key1 = await storage.put(meta1, html1);
    key2 = await storage.put(meta2, html2);

    data = await Data.init(document, storage, (_) => true);
  });

  it("gets lucky", async () => {
    await data.lucky("alpha");

    expect(document.querySelector(".heading").textContent).toEqual(
      "alpha alpha",
    );
  });

  it("invokes refresh callback", async () => {
    data.refresh = () => {};

    using refreshSpy = spy(data, "refresh");

    assertSpyCalls(refreshSpy, 0);
    await data.lucky("alpha");
    assertSpyCalls(refreshSpy, 1);
  });

  it("searches and ranks results", async () => {
    const result = data.search("alpha");

    await expect(result).resolves.toEqual([key2, key1]);
  });

  it("searches and finds nothing", async () => {
    const result = data.search("xyzzy");

    await expect(result).rejects.toThrow(/xyzzy/);
  });

  it("deletes and goes to last modified", async () => {
    data.confirm = (_) => true;

    expect(document.querySelector(".heading").textContent).toEqual("alpha");
    await data.delete();
    expect(storage.meta.get(key1)).toBeUndefined();

    expect(document.querySelector(".heading").textContent).toEqual(
      "alpha alpha",
    );
    await data.delete();
    expect(storage.meta.get(key2)).toBeUndefined();
  });

  it("eliminates redundant loads", async () => {
    using getSpy = spy(storage, "getData");
    assertSpyCalls(getSpy, 0);

    await data.load(key2);
    assertSpyCalls(getSpy, 1);

    await data.load(key2);
    assertSpyCalls(getSpy, 1);
  });
});

describe("data import / export", () => {
  let document;
  let storage;
  let data;

  beforeEach(async () => {
    document = parseDocument(indexHTML);
    storage = new MockStorage();
    data = await Data.init(document, storage, (_) => true);
  });

  it("imports", async () => {
    await data.importAll(`
        <html>
          <body>
            <main>
              <article data-date="1970-06"><p>Alpha</p></article>
              <article data-date="1971-06"><p>Bravo</p></article>
            </main>
          </body>
        </html>`);

    const meta2 = await storage.getMeta(2);
    const meta3 = await storage.getMeta(3);

    expect(meta2.blurb).toEqual("Alpha");
    expect(meta3.blurb).toEqual("Bravo");

    expect(meta2.date.getFullYear()).toEqual(1970);
    expect(meta3.date.getFullYear()).toEqual(1971);
  });

  it("imports with default date", async () => {
    await data.importAll(`
        <html>
          <body>
            <main>
              <article><p>Alpha</p></article>
              <article><p>Bravo</p></article>
            </main>
          </body>
        </html>`);

    const meta2 = await storage.getMeta(2);
    const meta3 = await storage.getMeta(3);

    expect(meta2.blurb).toEqual("Alpha");
    expect(meta3.blurb).toEqual("Bravo");

    expect(isNaN(meta2.date)).toBe(false);
    expect(isNaN(meta3.date)).toBe(false);
  });

  it("exports all", async () => {
    await data.importAll(`
      <html>
        <body>
          <main>
            <article><p>Alpha</p></article>
            <article><p>Bravo</p></article>
          </main>
        </body>
      </html>`);
    const text = await data.exportAll();

    expect(text).toMatch(
      /<article.*><p.*>Untitled<.p><ol><li><p><.p><.li><.ol><.article>/,
    );
    expect(text).toMatch(
      /<article.*><p.*>Alpha<.p><.article>/,
    );
    expect(text).toMatch(
      /<article.*><p.*>Bravo<.p><.article>/,
    );
  });

  it("exports one", async () => {
    await data.importAll(`
      <html>
        <body>
          <main>
            <article><p>Alpha</p></article>
            <article><p>Bravo</p></article>
          </main>
        </body>
      </html>`);

    await data.load(1).then();
    expect(data.exportOne()).resolves.toMatch(
      /<article.*><p.*>Untitled<.p><ol><li><p><.p><.li><.ol><.article>/,
    );

    await data.load(2).then();
    expect(data.exportOne()).resolves.toMatch(
      /<article.*><p.*>Alpha<.p><.article>/,
    );

    await data.load(3).then();
    expect(data.exportOne()).resolves.toMatch(
      /<article.*><p.*>Bravo<.p><.article>/,
    );
  });
});

describe("mock storage edge cases", () => {
  let storage;

  beforeEach(() => {
    storage = new MockStorage();
  });

  it("throws on empty", () => {
    expect(storage.findLast()).rejects.toThrow(/empty/);
  });

  it("finds one", async () => {
    const html1 = emptyArticle("alpha");
    const html2 = emptyArticle("alpha alpha");

    const meta1 = await Metadata.of(html1, new Date(2000));
    const meta2 = await Metadata.of(html2, new Date(1000));

    const key1 = await storage.put(meta1, html1);
    const _ey2 = await storage.put(meta2, html2);

    expect(storage.findLast()).resolves.toBe(key1);
  });

  it("finds two", async () => {
    const html1 = emptyArticle("alpha");
    const html2 = emptyArticle("alpha alpha");

    const meta1 = await Metadata.of(html1, new Date(1000));
    const meta2 = await Metadata.of(html2, new Date(2000));

    const _ey1 = await storage.put(meta1, html1);
    const key2 = await storage.put(meta2, html2);

    expect(storage.findLast()).resolves.toBe(key2);
  });
});
