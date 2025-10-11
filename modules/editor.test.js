import { beforeAll, describe, it } from "@std/testing/bdd";
import { DOMParser } from "@b-fuze/deno-dom";
import { expect } from "@std/expect";
import { Editor, nodeToString } from "./editor.js";
import { Command } from "./operation.js";

describe("editor split one", () => {
  let editor;
  let command;
  let root;
  let node;

  beforeAll(() => {
    globalThis.document = new DOMParser().parseFromString(
      "<b>alpha bravo charlie</b>",
      "text/html",
    );
    command = new Command();
    editor = new Editor(document);
    root = document.querySelector("b");
    node = root.firstChild;

    editor.split(command, root, node, 9);
  });

  it("do produces the correct result", () => {
    command.do();

    const got = document.body.firstChild;

    expect(got.nodeName).toEqual("B");
    expect(got.childNodes.length).toEqual(2);
    expect(got.firstChild.nodeName).toEqual("#text");
    expect(got.firstChild.nodeValue).toEqual("alpha bra");
    expect(got.firstChild.nextSibling.nodeName).toEqual("#text");
    expect(got.firstChild.nextSibling.nodeValue).toEqual("vo charlie");
  });

  it("undo reverts the change", () => {
    command.undo();

    const got = document.body.firstChild;

    expect(got.nodeName).toEqual("B");
    expect(got.childNodes.length).toEqual(1);
    expect(got.firstChild.nodeName).toEqual("#text");
    expect(got.firstChild.nodeValue).toEqual("alpha bravo charlie");
  });
});

describe("editor split two", () => {
  let editor;
  let command;
  let root;
  let node;

  beforeAll(() => {
    globalThis.document = new DOMParser().parseFromString(
      "<b>alpha <i>bravo</i> charlie</b>",
      "text/html",
    );
    command = new Command();
    editor = new Editor(document);
    root = document.querySelector("b");
    node = document.querySelector("i").firstChild;

    editor.split(command, root, node, 3);
  });

  it("do produces the correct result", () => {
    command.do();
    expect(document.body.innerHTML).toEqual("<b>alpha <i>bra</i><i>vo</i> charlie</b>");
  });

  it("undo reverts the change", () => {
    command.undo();
    expect(document.body.innerHTML).toEqual("<b>alpha <i>bravo</i> charlie</b>");
  });
});

describe("editor split three", () => {
  let editor;
  let command;
  let root;
  let node;

  beforeAll(() => {
    globalThis.document = new DOMParser().parseFromString(
      "<b>alpha <i>bravo <u>charlie</u> delta</i> echo</b>",
      "text/html",
    );
    command = new Command();
    editor = new Editor(document);
    root = document.querySelector("b");
    node = document.querySelector("u").firstChild;

    editor.split(command, root, node, 4);
  });

  it("do produces the correct result", () => {
    command.do();
    expect(document.body.innerHTML).toEqual(
      "<b>alpha <i>bravo <u>char</u></i><i><u>lie</u> delta</i> echo</b>",
    );
  });

  it("undo reverts the change", () => {
    command.undo();
    expect(document.body.innerHTML).toEqual(
      "<b>alpha <i>bravo <u>charlie</u> delta</i> echo</b>",
    );
  });
});
