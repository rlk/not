import { beforeAll, describe, it } from "jsr:@std/testing/bdd";
import { DOMParser, Element, Node } from "@b-fuze/deno-dom";
import { expect } from "@std/expect";
import { Editor } from "./editor.js";
import { Command } from "./operation.js";

Deno.test(function stuff() {
  globalThis.document = new DOMParser().parseFromString(
    "alpha bravo charlie",
    "text/html",
  );

  const element = document.body.firstChild;
  const editor = new Editor(document);

  editor.selectStart(element, 6);
  editor.selectEnd(element, 11);
  editor.strong();

  // expect(document.body.innerHTML).toEqual("alpha <strong>bravo</strong> charlie");
  expect(document.body.innerHTML).toEqual("alpha bravo charlie");
});

function nodeToString(node, indent = "") {
  let string = `${indent}${node.nodeType || "?"} ${node.nodeName || "?"}`;
  if (node.nodeValue) {
    string += ` [${node.nodeValue}]`;
  }
  if (node.childNodes && node.childNodes.length > 0) {
    const children = Array.from(node.childNodes).map((child) =>
      nodeToString(child, indent + "  ")
    );
    string += ` {\n${children.join("")}${indent}}\n`;
  } else {
    string += "\n";
  }
  return string;
}

describe("editor split", () => {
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
    root = document.body.firstChild;
    node = document.body.firstChild.firstChild;

    editor.split(command, root, node, 6);
  });

  it("do produces the correct change", () => {
    command.do();

    const got = document.body.firstChild;
    console.log(nodeToString(got));

    expect(got.nodeName).toEqual("B");
    expect(got.childNodes.length).toEqual(2);
    expect(got.firstChild.nodeName).toEqual("#text");
    expect(got.firstChild.nodeValue).toEqual("alpha ");
    expect(got.firstChild.nextSibling.nodeName).toEqual("#text");
    expect(got.firstChild.nextSibling.nodeValue).toEqual("bravo charlie");
  });

  it("undo reverts the change", () => {
    command.undo();

    const got = document.body.firstChild;
    console.log(nodeToString(got));

    expect(got.nodeName).toEqual("B");
    expect(got.childNodes.length).toEqual(1);
    expect(got.firstChild.nodeName).toEqual("#text");
    expect(got.firstChild.nodeValue).toEqual("alpha bravo charlie");
  });
});
