// Copyright 2025 Robert Kooima
//
// This file is licensed under the MIT License; see LICENSE for details.

import { beforeAll, describe, it } from "@std/testing/bdd";
import { DOMParser } from "@b-fuze/deno-dom";
import { expect } from "@std/expect";
import { Command } from "./command.js";

const parser = new DOMParser();

const operationCommandTestCases = [
  {
    desc: "Command.append",
    html: "<p>JAN FEB</p>",
    want: "<p>JAN FEB MAR</p>",
    make: (document) =>
      (new Command()).append(
        document.querySelector("p"),
        document.createTextNode(" MAR"),
      ),
  },
  {
    desc: "Command.insert",
    html: "<p><b>JAN</b><i>MAR</i></p>",
    want: "<p><b>JAN</b> FEB <i>MAR</i></p>",
    make: (document) =>
      (new Command()).insert(
        document.querySelector("p"),
        document.createTextNode(" FEB "),
        document.querySelector("i"),
      ),
  },
  {
    desc: "Command.remove",
    html: "<p><b>JAN</b><i>FEB</i></p>",
    want: "<p><b>JAN</b></p>",
    make: (document) =>
      (new Command()).remove(
        document.querySelector("p"),
        document.querySelector("i"),
      ),
  },
  {
    desc: "Command.replace",
    html: "<p><b>JAN</b><i>FEB</i></p>",
    want: "<p><b>JAN</b>MAR</p>",
    make: (document) =>
      (new Command()).replace(
        document.querySelector("p"),
        document.createTextNode("MAR"),
        document.querySelector("i"),
      ),
  },
  {
    desc: "Command.assign",
    html: "<p><b>JAN</b><i>FEB</i></p>",
    want: "<p><b>JAN</b><i>MAR</i></p>",
    make: (document) =>
      (new Command()).assign(
        document.querySelector("i").firstChild,
        "MAR",
      ),
  },
];

describe("operation Command", () => {
  operationCommandTestCases.forEach(({ desc, html, want, make }) => {
    describe(desc, () => {
      let document;
      let operation;

      beforeAll(() => {
        document = parser.parseFromString(html, "text/html");
        operation = make(document);
      });

      it(`performs ${desc}`, () => {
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
