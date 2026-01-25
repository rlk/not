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
        <input id="search">
        <img id="spinner" src="favicon.svg">
      </search>
      <output>
        <ol id="create" hidden><li></li></ol>
        <ol id="results"></ol>
      </output>
    </header>
    <main>
      <article>
        <h1 contenteditable="plaintext-only">Title</h1>
        <ol>
          <li>
            <p contenteditable="plaintext-only">Text</p>
          </li>
        </ol>
      </article>
    </main>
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
    expect(data.searchElement).toBeDefined();
    expect(data.spinnerElement).toBeDefined();
    expect(data.resultsElement).toBeDefined();
    expect(data.createElement).toBeDefined();

    expect(storage.map.size).toBe(1);

    expect(Array.from(storage.map.values()).at(0).blurb).toEqual("Untitled");
  });

  it("creates new on keydown", async () => {
    expect(storage.map.size).toBe(1);

    data.createElement.firstChild.textContent = "Created";
    data.handleEvent(makeEvent("keydown", { key: "Enter", metaKey: true }));
    await flush();

    expect(storage.map.size).toBe(2);

    expect(Array.from(storage.map.values()).at(1).blurb).toEqual("Created");
    expect(document.querySelector("h1").textContent).toEqual("Created");
  });

  it("creates new on click", async () => {
    expect(storage.map.size).toBe(1);

    data.createElement.firstChild.textContent = "Created";
    data.handleEvent(makeEvent("click"));
    await flush();

    expect(storage.map.size).toBe(2);

    expect(Array.from(storage.map.values()).at(1).blurb).toEqual("Created");
    expect(document.querySelector("h1").textContent).toEqual("Created");
  });

  it("updates the new title", () => {
    data.createElement.firstChild.textContent = "before";

    data.handleEvent(makeEvent("input", { target: { value: "after" } }));

    expect(data.createElement.firstChild.textContent).toBe("after");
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

  it("stops selected events", () => {
    const assertStopCall = (event) => {
      const stopSpy = spy(event, "stopPropagation");
      data.handleEvent(event);
      assertSpyCalls(stopSpy, 1);
    };

    assertStopCall(makeEvent("compositionstart"));
    assertStopCall(makeEvent("compositionend"));
    assertStopCall(makeEvent("beforeinput"));
    assertStopCall(makeEvent("focusout"));
    assertStopCall(makeEvent("focusin"));
    assertStopCall(makeEvent("cut"));
    assertStopCall(makeEvent("copy"));
    assertStopCall(makeEvent("paste"));
    assertStopCall(makeEvent("keydown", { key: "s", metaKey: true }));
  });

  it("focuses search and blurs selection", () => {
    using search = spy(data.searchElement, "focus");
    using select = spy(selection, "blur");
    using create = spy(data, "showCreate");

    data.focus();

    assertSpyCalls(search, 1);
    assertSpyCalls(create, 1);
    assertSpyCalls(select, 1);
  });

  it("focuses selection and blurs search", () => {
    using search = spy(data.searchElement, "blur");
    using select = spy(selection, "focus");
    using create = spy(data, "hideCreate");

    data.blur();

    assertSpyCalls(search, 1);
    assertSpyCalls(create, 1);
    assertSpyCalls(select, 1);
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
    data.searchElement.value = "alpha";
    data.handleEvent(makeEvent("search", { target: { value: "alpha" } }));

    await flush();

    const got1 = data.resultsElement.children[0];
    const got2 = data.resultsElement.children[1];

    expect(got1.textContent).toEqual("alpha alpha");
    expect(got2.textContent).toEqual("alpha");
  });

  it("searches and rewrites results", async () => {
    data.searchElement.value = "alpha";
    data.handleEvent(makeEvent("search", { target: { value: "alpha" } }));
    await flush();

    data.searchElement.value = "bravo";
    data.handleEvent(makeEvent("search", { target: { value: "bravo" } }));
    await flush();

    const got1 = data.resultsElement.children[0];
    const got2 = data.resultsElement.children[1];

    expect(got1.textContent).toEqual("bravo bravo");
    expect(got2.textContent).toEqual("bravo");
  });

  it("searches and finds nothing", async () => {
    data.searchElement.value = "xyzzy";
    data.handleEvent(makeEvent("search", { target: { value: "xyzzy" } }));

    await flush();

    expect(data.resultsElement.children.length).toBe(0);
  });

  it("searches and clears", async () => {
    data.searchElement.value = "alpha";
    data.handleEvent(makeEvent("search", { target: { value: "alpha" } }));

    await flush();
    expect(data.resultsElement.children.length).toBeGreaterThan(0);

    data.handleEvent(makeEvent("search", { target: { value: "" } }));

    await flush();
    expect(data.resultsElement.children.length).toBe(0);
  });

  it("searches and selects", async () => {
    data.searchElement.value = "alpha";
    data.handleEvent(makeEvent("search", { target: { value: "alpha" } }));
    await flush();

    data.select(0);
    await flush();
    expect(document.querySelector("h1").textContent).toEqual("alpha alpha");

    data.select(1);
    await flush();
    expect(document.querySelector("h1").textContent).toEqual("alpha");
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
