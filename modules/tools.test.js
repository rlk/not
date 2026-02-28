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
import { Range } from "./range.js";
import { MockStorage } from "./storage.mock.js";
import { Tools } from "./tools.js";

function flush() {
  return new Promise((resolve) => setTimeout(resolve, 0));
}

describe("tools.search", () => {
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
    expect(tools.search.resultsElement.children.length).toBeDefined();
    expect(tools.search.createElement).toBeDefined();

    expect(storage.map.size).toBe(1);
    expect(Array.from(storage.map.values()).at(0).blurb).toEqual("Untitled");
  });

  it("handles events", () => {
    const input = tools.search.inputElement;
    const other = document.querySelector("MAIN");

    expect(tools.search.handlesEvent(
      makeEvent("click", { target: input }),
    )).toBeTruthy();

    expect(tools.search.handlesEvent(
      makeEvent("click", { target: other }),
    )).toBeFalsy();

    expect(tools.search.handlesEvent(
      makeEvent("keydown", { key: "F1" }),
    )).toBeFalsy();

    expect(tools.search.handlesEvent(
      makeEvent("keydown", { key: "x", target: input }),
    )).toBeTruthy();
  });

  it("creates new on keydown", async () => {
    const create = tools.search.createElement.firstElementChild;

    expect(storage.map.size).toBe(1);

    create.textContent = "Created";
    tools.search.handleEvent(
      makeEvent("keydown", { key: "Enter", metaKey: true }),
    );
    await flush();

    expect(storage.map.size).toBe(2);

    expect(Array.from(storage.map.values()).at(1).blurb).toEqual("Created");
    expect(document.querySelector("h1").textContent).toEqual("Created");
  });

  it("creates new on click", async () => {
    const create = tools.search.createElement.firstElementChild;

    expect(storage.map.size).toBe(1);

    create.textContent = "Created";
    tools.search.handleEvent(
      makeEvent("click", { target: create }),
    );
    await flush();

    expect(storage.map.size).toBe(2);

    expect(Array.from(storage.map.values()).at(1).blurb).toEqual("Created");
    expect(document.querySelector("h1").textContent).toEqual("Created");
  });

  it("updates the new title", () => {
    const create = tools.search.createElement.firstElementChild;

    create.textContent = "before";
    tools.search.handleEvent(
      makeEvent("input", { target: { value: "after" } }),
    );
    expect(create.textContent).toBe("after");
  });

  it("searches", async () => {
    await storage.putAsync(Note.newEmpty("alpha"));
    await storage.putAsync(Note.newEmpty("alpha alpha"));

    tools.search.inputElement.value = "alpha";
    tools.search.handleEvent(makeEvent("submit"));
    await flush();

    expect(tools.search.resultsElement.children.length).toBe(2);
    const one = tools.search.resultsElement.children[1];
    const two = tools.search.resultsElement.children[0];

    expect(one.textContent).toBe("alpha");
    expect(two.textContent).toBe("alpha alpha");
  });

  it("searches again", async () => {
    await storage.putAsync(Note.newEmpty("alpha"));
    await storage.putAsync(Note.newEmpty("alpha alpha"));
    await storage.putAsync(Note.newEmpty("bravo"));
    await storage.putAsync(Note.newEmpty("bravo bravo"));

    tools.search.inputElement.value = "alpha";
    tools.search.handleEvent(makeEvent("submit"));
    await flush();

    tools.search.inputElement.value = "bravo";
    tools.search.handleEvent(makeEvent("submit"));
    await flush();

    expect(tools.search.resultsElement.children.length).toBe(2);
    const one = tools.search.resultsElement.children[1];
    const two = tools.search.resultsElement.children[0];

    expect(one.textContent).toBe("bravo");
    expect(two.textContent).toBe("bravo bravo");
  });

  it("clears results", async () => {
    await storage.putAsync(Note.newEmpty("alpha"));
    await storage.putAsync(Note.newEmpty("alpha alpha"));

    tools.search.inputElement.value = "alpha";
    tools.search.handleEvent(makeEvent("submit"));
    await flush();

    tools.search.inputElement.value = "";
    tools.search.handleEvent(makeEvent("submit"));
    await flush();

    expect(tools.search.resultsElement.children.length).toBe(0);
  });

  it("activates result", async () => {
    await storage.putAsync(Note.newEmpty("alpha"));
    await storage.putAsync(Note.newEmpty("alpha alpha"));

    tools.search.inputElement.value = "alpha";
    tools.search.handleEvent(makeEvent("submit"));
    await flush();

    tools.search.handleEvent(
      makeEvent("click", { target: tools.search.resultsElement.children[1] }),
    );
    await flush();

    expect(document.querySelector("h1").textContent).toEqual("alpha");
  });

  it("selects result", async () => {
    await storage.putAsync(Note.newEmpty("alpha"));
    await storage.putAsync(Note.newEmpty("alpha alpha"));

    tools.search.inputElement.value = "alpha";
    tools.search.handleEvent(makeEvent("submit"));
    await flush();

    await tools.search.select(1);

    expect(document.querySelector("h1").textContent).toEqual("alpha");
  });

  it("leaves on ⌘S", () => {
    using leaveSpy = spy(selection, "activate");

    tools.search.handleEvent(
      makeEvent("keydown", { key: "s", metaKey: true }),
    );

    assertSpyCalls(leaveSpy, 1);
  });

  it("focuses search", () => {
    using search = spy(tools.search.inputElement, "focus");
    using create = spy(tools.search, "showCreate");

    tools.search.enter();

    assertSpyCalls(search, 1);
    assertSpyCalls(create, 1);
  });

  it("blurs search", () => {
    using search = spy(tools.search.inputElement, "blur");
    using create = spy(tools.search, "hideCreate");

    tools.search.leave();

    assertSpyCalls(search, 1);
    assertSpyCalls(create, 1);
  });
});

describe("tools.attribute", () => {
  let document;
  let storage;
  let selection;
  let editor;
  let data;
  let tools;
  let anchor;
  let footer;

  Note.parser = new MockDOMParser();

  beforeEach(async () => {
    localStorage.removeItem("notStorageLastKey");

    document = new MockDOMParser().parseFromString(indexHTML, "text/html");
    storage = new MockStorage();
    selection = new MockSelection();
    editor = new MockEditor();
    data = new Data(document, storage, (_) => true);
    tools = new Tools(document, storage, selection, editor, data);
    anchor = document.querySelector("P > A");
    footer = document.querySelector("FOOTER");

    await flush();
  });

  it("initializes", () => {
    expect(tools.attribute.formElement).toBeDefined();
    expect(tools.attribute.inputElement).toBeDefined();
  });

  it("handles events", () => {
    const input = tools.attribute.inputElement;
    const other = document.querySelector("MAIN");

    expect(tools.attribute.handlesEvent(
      makeEvent("click", { target: input }),
    )).toBeTruthy();

    expect(tools.attribute.handlesEvent(
      makeEvent("click", { target: other }),
    )).toBeFalsy();

    expect(tools.attribute.handlesEvent(
      makeEvent("keydown", { target: input, key: "x" }),
    )).toBeTruthy();
  });

  it("sets a value", () => {
    tools.attribute.enter(Range.over(anchor), () => {});

    tools.attribute.inputElement.value = "!!!";
    tools.attribute.handleEvent(makeEvent("submit"));

    expect(anchor.getAttribute("href")).toBe("!!!");
  });

  it("submits on Enter", () => {
    tools.attribute.enter(Range.over(anchor), () => {});

    tools.attribute.inputElement.value = "!!!";
    tools.attribute.handleEvent(
      makeEvent("keydown", { key: "Enter", metaKey: true }),
    );

    expect(anchor.getAttribute("href")).toBe("!!!");
  });

  it("leaves on ⌘E", () => {
    using leaveSpy = spy(selection, "activate");

    tools.attribute.enter(Range.over(anchor), () => {});
    tools.attribute.handleEvent(
      makeEvent("keydown", { key: "e", metaKey: true }),
    );

    assertSpyCalls(leaveSpy, 1);
  });

  it("shows and hides", () => {
    expect(tools.attribute.inputElement.value).toBe(undefined);

    expect(footer.hidden).toBe(undefined);
    tools.attribute.showEditor(Range.over(anchor));
    expect(footer.hidden).toBe(false);
    tools.attribute.hideEditor();
    expect(footer.hidden).toBe(true);

    expect(tools.attribute.inputElement.value).toBe("http://www.example.com");
  });

  it("tracks dirt with submit", () => {
    const classList = tools.attribute.inputElement.classList;

    tools.attribute.enter(Range.over(anchor), () => {});

    tools.attribute.handleEvent(makeEvent("input"));
    expect(classList.contains("dirty")).toBe(true);

    tools.attribute.handleEvent(makeEvent("submit"));
    expect(classList.contains("dirty")).toBe(false);
  });

  it("tracks dirt with focusout", () => {
    const classList = tools.attribute.inputElement.classList;

    tools.attribute.enter(Range.over(anchor), () => {});

    tools.attribute.handleEvent(makeEvent("input"));
    expect(classList.contains("dirty")).toBe(true);

    tools.attribute.handleEvent(makeEvent("focusout"));
    expect(classList.contains("dirty")).toBe(false);
  });

  it("focuses attribute", () => {
    using inputSpy = spy(tools.attribute.inputElement, "focus");

    tools.attribute.enter(Range.over(anchor), () => {});

    assertSpyCalls(inputSpy, 1);
  });

  it("blurs attribute", () => {
    using inputSpy = spy(tools.attribute.inputElement, "blur");

    tools.attribute.leave();

    assertSpyCalls(inputSpy, 1);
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
  attribute(_, element, name, value) {
    element.setAttribute(name, value);
  }
}
