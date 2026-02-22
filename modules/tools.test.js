// Copyright 2025 Robert Kooima
//
// This file is licensed under the MIT License; see LICENSE for details.

import { expect } from "@std/expect";
import { beforeEach, describe, it } from "@std/testing/bdd";
import { assertSpyCalls, spy } from "@std/testing/mock";
import { Data } from "./data.js";
import { MockDOMParser } from "./document.mock.js";
import { indexHTML } from "./index.html.js";
import { Note } from "./note.js";
import { MockStorage } from "./storage.mock.js";
import { Tools } from "./tools.js";

function flush() {
  return new Promise((resolve) => setTimeout(resolve, 0));
}

describe("tools", () => {
  let document;
  let storage;
  let selection;
  let editor;
  let data;
  let tools;

  Note.parser = new MockDOMParser();

  beforeEach(async () => {
    localStorage.removeItem("notStorageLastKey");

    document = new MockDOMParser().parseFromString(indexHTML, "text/html");
    storage = new MockStorage();
    selection = new MockSelection();
    editor = new MockEditor();
    data = new Data(document, storage, (_) => true);
    tools = new Tools(document, storage, selection, editor, data);

    await flush();
  });

  it("initializes", () => {
    expect(tools.search.formElement).toBeDefined();
    expect(tools.search.inputElement).toBeDefined();
    expect(tools.search.resultsElement).toBeDefined();
    expect(tools.search.createElement).toBeDefined();

    expect(tools.attribute.formElement).toBeDefined();
    expect(tools.attribute.inputElement).toBeDefined();

    expect(storage.map.size).toBe(1);
    expect(Array.from(storage.map.values()).at(0).blurb).toEqual("Untitled");
  });

  it("creates new on keydown", async () => {
    expect(storage.map.size).toBe(1);

    tools.search.createElement.firstElementChild.textContent = "Created";
    tools.search.handleEvent(makeEvent("keydown", { key: "Enter", metaKey: true }));
    await flush();

    expect(storage.map.size).toBe(2);

    expect(Array.from(storage.map.values()).at(1).blurb).toEqual("Created");
    expect(document.querySelector("h1").textContent).toEqual("Created");
  });

  it("creates new on click", async () => {
    expect(storage.map.size).toBe(1);

    tools.search.createElement.firstElementChild.textContent = "Created";
    tools.search.handleEvent(makeEvent("click"));
    await flush();

    expect(storage.map.size).toBe(2);

    expect(Array.from(storage.map.values()).at(1).blurb).toEqual("Created");
    expect(document.querySelector("h1").textContent).toEqual("Created");
  });

  it("updates the new title", () => {
    tools.search.createElement.firstElementChild.textContent = "before";

    tools.search.handleEvent(makeEvent("input", { target: { value: "after" } }));

    expect(tools.search.createElement.firstElementChild.textContent).toBe("after");
  });

  it("focuses search and blurs selection", () => {
    using search = spy(tools.search.inputElement, "focus");
    using create = spy(tools.search, "showCreate");
    using select = spy(selection, "deactivate");

    tools.search.enter();

    assertSpyCalls(search, 1);
    assertSpyCalls(create, 1);
    assertSpyCalls(select, 1);
  });

  it("focuses selection and blurs search", () => {
    using search = spy(tools.search.inputElement, "blur");
    using create = spy(tools.search, "hideCreate");
    using select = spy(selection, "activate");

    tools.search.leave();

    assertSpyCalls(search, 1);
    assertSpyCalls(create, 1);
    assertSpyCalls(select, 1);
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
  refresh() {}
  activate() {}
  deactivate() {}
}

class MockEditor {
  refresh() {}
}
