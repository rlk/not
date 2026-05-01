// Copyright 2025 Robert Kooima
//
// This file is licensed under the MIT License; see LICENSE for details.

import { expect } from "@std/expect";
import { beforeAll, describe, it } from "@std/testing/bdd";
import { parseDocument, setParser } from "./document.js";
import { MockDOMParser } from "./document.mock.js";
import {
  Append,
  Assign,
  Attribute,
  Insert,
  Remove,
  Replace,
} from "./operation.js";

setParser(new MockDOMParser());

const operationTestCases = [
  {
    desc: "Append",
    html: "<p>JAN FEB</p>",
    want: "<p>JAN FEB MAR</p>",
    make: (document) =>
      new Append(
        document.querySelector("p"),
        document.createTextNode(" MAR"),
      ),
    match: /parent.*JAN FEB.*child.*MAR/s,
  },
  {
    desc: "Insert",
    html: "<p><b>JAN</b><i>MAR</i></p>",
    want: "<p><b>JAN</b> FEB <i>MAR</i></p>",
    make: (document) =>
      new Insert(
        document.querySelector("p"),
        document.createTextNode(" FEB "),
        document.querySelector("i"),
      ),
    match: /parent.*JAN.*MAR.*child.*FEB.*sibling.*MAR/s,
  },
  {
    desc: "Remove",
    html: "<p><b>JAN</b><i>FEB</i></p>",
    want: "<p><b>JAN</b></p>",
    make: (document) =>
      new Remove(
        document.querySelector("p"),
        document.querySelector("i"),
      ),
    match: /parent.*JAN.*FEB.*child.*FEB.*sibling.*null/s,
  },
  {
    desc: "Replace",
    html: "<p><b>JAN</b><i>FEB</i></p>",
    want: "<p><b>JAN</b>MAR</p>",
    make: (document) =>
      new Replace(
        document.querySelector("p"),
        document.createTextNode("MAR"),
        document.querySelector("i"),
      ),
    match: /parent.*JAN.*FEB.*newChild.*MAR.*oldChild.*FEB/s,
  },
  {
    desc: "Assign",
    html: "<p><b>JAN</b><i>FEB</i></p>",
    want: "<p><b>JAN</b><i>MAR</i></p>",
    make: (document) =>
      new Assign(
        document.querySelector("i").firstChild,
        "MAR",
      ),
    match: /node.*FEB.*newValue.*MAR.*oldValue.*FEB/s,
  },
  {
    desc: "Assign with old value",
    html: "<p><b>JAN</b><i>FEB</i></p>",
    want: "<p><b>JAN</b><i>MAR</i></p>",
    make: (document) =>
      new Assign(
        document.querySelector("i").firstChild,
        "MAR",
        "FEB",
      ),
    match: /node.*FEB.*newValue.*MAR.*oldValue.*FEB/s,
  },
  {
    desc: "Attribute",
    html: `<p><b>JAN</b><i class="a">FEB</i></p>`,
    want: `<p><b>JAN</b><i class="b">FEB</i></p>`,
    make: (document) =>
      new Attribute(
        document.querySelector("i"),
        "class",
        "b",
      ),
    match: /node.*I.*newValue.*b.*oldValue.*a/s,
  },
  {
    desc: "Attribute with old value",
    html: `<p><b>JAN</b><i class="a">FEB</i></p>`,
    want: `<p><b>JAN</b><i class="b">FEB</i></p>`,
    make: (document) =>
      new Attribute(
        document.querySelector("i"),
        "class",
        "b",
        "a",
      ),
    match: /node.*I.*newValue.*b.*oldValue.*a/s,
  },
  {
    desc: "Attribute with no new value",
    html: `<p><b>JAN</b><i class="a">FEB</i></p>`,
    want: `<p><b>JAN</b><i>FEB</i></p>`,
    make: (document) =>
      new Attribute(
        document.querySelector("i"),
        "class",
      ),
    match: /node.*I.*newValue.*undefined.*oldValue.*a/s,
  },
  {
    desc: "Attribute with no old value",
    html: `<p><b>JAN</b><i>FEB</i></p>`,
    want: `<p><b>JAN</b><i class="b">FEB</i></p>`,
    make: (document) =>
      new Attribute(
        document.querySelector("i"),
        "class",
        "b",
      ),
    match: /node.*I.*newValue.*b.*oldValue.*null/s,
  },
];

describe("operation", () => {
  operationTestCases.forEach(({ desc, html, want, make, match }) => {
    describe(desc, () => {
      let document;
      let operation;

      beforeAll(() => {
        document = parseDocument(html);
        operation = make(document);
      });

      it(`writes to a string ${desc}`, () => {
        expect(operation.toString("test")).toMatch(match);
      });

      it(`performs ${desc}`, () => {
        operation.do();
        expect(document.body.innerHTML).toEqual(want);
      });

      it(`reverts ${desc}`, () => {
        operation.undo();
        expect(document.body.innerHTML).toEqual(html);
      });

      it(`repeats ${desc}`, () => {
        operation.do();
        expect(document.body.innerHTML).toEqual(want);
      });
    });
  });
});
