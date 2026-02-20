// Copyright 2025 Robert Kooima
//
// This file is licensed under the MIT License; see LICENSE for details.

import { expect } from "@std/expect";
import { beforeEach, describe, it } from "@std/testing/bdd";
import { assertSpyCalls, spy } from "@std/testing/mock";
import { Data } from "./data.js";
import { MockDOMParser } from "./document.mock.js";
import { Note } from "./note.js";
import { MockStorage } from "./storage.mock.js";

function flush() {
  return new Promise((resolve) => setTimeout(resolve, 0));
}

const initialHTML = `
  <body>
    <header>
      <search>
        <form id="header-form">
          <input id="search">
        </form>
        <img id="spinner" src="favicon.svg">
      </search>
      <output>
        <ol id="create" hidden><li></li></ol>
        <ol id="results"></ol>
      </output>
    </header>
    <main>
      <article>
        <h1>Title</h1>
        <ol>
          <li>
            <p>Text</p>
          </li>
        </ol>
      </article>
    </main>
    <footer>
      <form id="footer-form">
        <textarea id="attribute" spellcheck="false"></textarea>
      </form>
    </footer>
  </body>
`;

describe("data", () => {
  let data;
  let document;
  let storage;
  let selection;
  let editor;

  Note.parser = new MockDOMParser();

  beforeEach(async () => {
    localStorage.removeItem("notStorageLastKey");

    document = new MockDOMParser().parseFromString(initialHTML, "text/html");
    storage = new MockStorage();
    selection = new MockSelection();
    editor = new MockEditor();
    data = new Data(document, storage, selection, editor);

    await flush();
  });

  it("initializes", () => {
    expect(storage.map.size).toBe(1);
    expect(Array.from(storage.map.values()).at(0).blurb).toEqual("Untitled");
  });

  it("stores change", async () => {
    await data.storeAsync();
    expect(Array.from(storage.map.values()).at(0).blurb).toEqual("Untitled");

    document.querySelector("h1").textContent = "Changed";

    await data.storeAsync();
    expect(Array.from(storage.map.values()).at(0).blurb).toEqual("Changed");
  });

  it("deletes the only note", async () => {
    data.confirm = (_) => true;

    const keys0 = Array.from(storage.map.keys());

    expect(document.querySelector("h1").textContent).toEqual("Untitled");
    await data.deleteAsync();
    expect(document.querySelector("h1").textContent).toEqual("Untitled");

    const keys1 = Array.from(storage.map.keys());

    expect(keys0).not.toEqual(keys1);
  });

  it("doesn't delete the only note", async () => {
    data.confirm = (_) => false;

    const keys0 = Array.from(storage.map.keys());

    expect(document.querySelector("h1").textContent).toEqual("Untitled");
    await data.deleteAsync();
    expect(document.querySelector("h1").textContent).toEqual("Untitled");

    const keys1 = Array.from(storage.map.keys());

    expect(keys0).toEqual(keys1);
  });
});

describe("data with stored notes", () => {
  let data;
  let document;
  let storage;
  let selection;
  let editor;
  let key1;
  let key2;

  Note.parser = new MockDOMParser();

  beforeEach(async () => {
    localStorage.removeItem("notStorageLastKey");

    document = new MockDOMParser().parseFromString(initialHTML, "text/html");
    storage = new MockStorage();
    selection = new MockSelection();
    editor = new MockEditor();
    data = new Data(document, storage, selection, editor);

    await flush();

    key1 = await storage.putAsync(Note.newEmpty("alpha"));
    key2 = await storage.putAsync(Note.newEmpty("alpha alpha"));

    await storage.putAsync(Note.newEmpty("bravo"));
    await storage.putAsync(Note.newEmpty("bravo bravo"));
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
    expect(storage.map.get(key1)).toBeUndefined();

    await data.deleteAsync();
    expect(document.querySelector("h1").textContent).toEqual("Untitled");
    expect(storage.map.get(key2)).toBeUndefined();
  });

  it("eliminates redundant loads", async () => {
    using loadSpy = spy(Note, "load");
    assertSpyCalls(loadSpy, 0);

    await data.loadAsync(key1);
    assertSpyCalls(loadSpy, 1);

    await data.loadAsync(key1);
    assertSpyCalls(loadSpy, 1);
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
  reset() {}
}

class MockEditor {
  purge() {}
}
