// Copyright 2025 Robert Kooima
//
// This file is licensed under the MIT License; see LICENSE for details.

import { expect } from "@std/expect";
import { beforeEach, describe, it } from "@std/testing/bdd";
import { assertSpyCalls, spy } from "@std/testing/mock";
import { Calculator } from "./calculator.js";
import { Data } from "./data.js";
import { emptyArticle, parseDocument, setParser } from "./document.js";
import { MockDOMParser } from "./document.mock.js";
import { indexHTML } from "./index.html.js";
import { Metadata } from "./metadata.js";
import { Range } from "./range.js";
import { MockStorage } from "./storage.mock.js";
import { Tools } from "./tools.js";

setParser(new MockDOMParser());

describe("tools.search", () => {
  let document;
  let storage;
  let data;
  let selection;
  let editor;
  let tools;

  const put = async (title) => {
    const data = emptyArticle(title);
    const meta = await Metadata.of(data);
    return storage.put(meta, data);
  };

  beforeEach(() => {
    document = parseDocument(indexHTML);
    storage = new MockStorage();
    data = new Data(document, storage, (_) => true);
    selection = new MockSelection();
    editor = new MockEditor();
    tools = new Tools(document, storage, data, selection, editor);
  });

  it("initializes", () => {
    expect(tools.search.formElement).toBeDefined();
    expect(tools.search.inputElement).toBeDefined();
    expect(tools.search.resultsElement.children.length).toBeDefined();
    expect(tools.search.createElement).toBeDefined();

    expect(storage.meta.size).toBe(0);
    expect(storage.data.size).toBe(0);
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

    create.textContent = "Created";
    await tools.search.handleEvent(
      makeEvent("keydown", { key: "Enter", metaKey: true }),
    );

    expect(storage.meta.size).toBe(1);
    expect(storage.data.size).toBe(1);

    expect(storage.meta.get(1).blurb).toEqual("Created");
    expect(document.querySelector(".heading").textContent).toEqual("Created");
  });

  it("creates new on click", async () => {
    const create = tools.search.createElement.firstElementChild;

    create.textContent = "Created";
    await tools.search.handleEvent(
      makeEvent("click", { target: create }),
    );

    expect(storage.meta.size).toBe(1);
    expect(storage.data.size).toBe(1);

    expect(storage.meta.get(1).blurb).toEqual("Created");
    expect(document.querySelector(".heading").textContent).toEqual("Created");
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
    await put("alpha");
    await put("alpha alpha");

    tools.search.inputElement.value = "alpha";
    await tools.search.handleEvent(makeEvent("submit"));

    expect(tools.search.resultsElement.children.length).toBe(2);
    const r0 = tools.search.resultsElement.children[0];
    const r1 = tools.search.resultsElement.children[1];

    expect(r0.firstElementChild.textContent).toBe("alpha alpha");
    expect(r1.firstElementChild.textContent).toBe("alpha");
  });

  it("searches again", async () => {
    await put("alpha");
    await put("alpha alpha");
    await put("bravo");
    await put("bravo bravo");

    tools.search.inputElement.value = "alpha";
    await tools.search.handleEvent(makeEvent("submit"));

    tools.search.inputElement.value = "bravo";
    await tools.search.handleEvent(makeEvent("submit"));

    expect(tools.search.resultsElement.children.length).toBe(2);
    const r0 = tools.search.resultsElement.children[0];
    const r1 = tools.search.resultsElement.children[1];

    expect(r0.firstElementChild.textContent).toBe("bravo bravo");
    expect(r1.firstElementChild.textContent).toBe("bravo");
  });

  it("searches and finds nothing", async () => {
    tools.search.inputElement.value = "romeo";
    await tools.search.handleEvent(makeEvent("submit"));

    expect(tools.search.resultsElement.children.length).toBe(0);
  });

  it("clears results", async () => {
    await put("alpha");
    await put("alpha alpha");

    tools.search.inputElement.value = "alpha";
    await tools.search.handleEvent(makeEvent("submit"));

    tools.search.inputElement.value = "";
    await tools.search.handleEvent(makeEvent("submit"));

    expect(tools.search.resultsElement.children.length).toBe(0);
  });

  it("activates result", async () => {
    await put("alpha");
    await put("alpha alpha");

    tools.search.inputElement.value = "alpha";
    await tools.search.handleEvent(makeEvent("submit"));

    await tools.search.handleEvent(
      makeEvent("click", { target: tools.search.resultsElement.children[1] }),
    );

    expect(document.querySelector(".heading").textContent).toEqual("alpha");
  });

  it("selects result", async () => {
    await put("alpha");
    await put("alpha alpha");

    tools.search.inputElement.value = "alpha";
    await tools.search.handleEvent(makeEvent("submit"));

    await tools.search.select(1);

    expect(document.querySelector(".heading").textContent).toEqual("alpha");
  });

  it("leaves on ⌘S", async () => {
    using leaveSpy = spy(selection, "activate");

    await tools.search.handleEvent(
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
  let data;
  let selection;
  let editor;
  let calculator;
  let tools;
  let anchor;
  let input1;
  let input2;
  let output;
  let footer;

  beforeEach(() => {
    const html = indexHTML.replace(
      `<p>Text</p>`,
      `<p><a href="http://www.example.com">Link</a>` +
        `<output id="_1" data-expr="a = 2">2</output>` +
        `<output id="_2" data-expr="b = 3">3</output>` +
        `<output id="_3" data-expr="a + b">5</output></p>`,
    );
    document = parseDocument(html);
    storage = new MockStorage();
    data = new Data(document, storage, (_) => true);
    selection = new MockSelection();
    calculator = new Calculator(document);
    editor = new MockEditor();
    tools = new Tools(document, storage, data, selection, editor, calculator);

    anchor = document.querySelector("P > A");
    input1 = document.querySelector("#_1");
    input2 = document.querySelector("#_2");
    output = document.querySelector("#_3");
    footer = document.querySelector("FOOTER");

    output.htmlFor.add("_1");
    output.htmlFor.add("_2");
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

  it("sets an anchor value (element selection)", () => {
    const range = Range.over(anchor);
    tools.attribute.enter(range, () => {});

    tools.attribute.inputElement.value = "!!!";
    tools.attribute.handleEvent(makeEvent("submit"));

    expect(anchor.getAttribute("href")).toBe("!!!");
  });

  it("sets an anchor value (text selection)", () => {
    const range = Range.at("P > A").atText(0).toText(1).in(document);
    tools.attribute.enter(range, () => {});

    tools.attribute.inputElement.value = "!!!";
    tools.attribute.handleEvent(makeEvent("submit"));

    expect(anchor.getAttribute("href")).toBe("!!!");
  });

  it("sets an output value (element selection)", () => {
    const range = Range.over(output);
    tools.attribute.enter(range, () => {});

    tools.attribute.inputElement.value = "1 + 1";
    tools.attribute.handleEvent(makeEvent("submit"));

    expect(output.getAttribute("data-expr")).toBe("1 + 1");
  });

  it("sets an output value (text selection)", () => {
    const range = Range.at("#_3").atText(0).toText(1).in(document);
    tools.attribute.enter(range, () => {});

    tools.attribute.inputElement.value = "1 + 1";
    tools.attribute.handleEvent(makeEvent("submit"));

    expect(output.getAttribute("data-expr")).toBe("1 + 1");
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

  it("shows and hides for anchor", () => {
    expect(tools.attribute.inputElement.value).toBe(undefined);

    expect(footer.hidden).toBe(undefined);
    tools.attribute.showEditor(Range.over(anchor));
    expect(footer.hidden).toBe(false);
    tools.attribute.hideEditor();
    expect(footer.hidden).toBe(true);

    expect(tools.attribute.inputElement.value).toBe("http://www.example.com");
  });

  it("shows and hides for output", () => {
    expect(tools.attribute.inputElement.value).toBe(undefined);
    expect(footer.hidden).toBe(undefined);

    tools.attribute.showEditor(Range.over(output));
    expect(footer.hidden).toBe(false);
    expect(input1.classList.contains("referenced")).toBe(true);
    expect(input2.classList.contains("referenced")).toBe(true);

    tools.attribute.hideEditor();
    expect(footer.hidden).toBe(true);
    expect(input1.classList.contains("referenced")).toBe(false);
    expect(input2.classList.contains("referenced")).toBe(false);

    expect(tools.attribute.inputElement.value).toBe("a + b");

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
