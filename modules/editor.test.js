import { beforeAll, describe, it } from "@std/testing/bdd";
import { DOMParser } from "@b-fuze/deno-dom";
import { expect } from "@std/expect";
import { Editor } from "./editor.js";
import { Command } from "./operation.js";

const parser = new DOMParser();

const splitTestCases = [
  {
    desc: "text node",
    html: "<b>alpha bravo charlie</b>",
    want: "<b>alpha bravo charlie</b>",
    root: () => document.querySelector("b"),
    node: () => document.querySelector("b").firstChild,
    test: () => document.querySelector("b").childNodes.length == 2,
    index: 9,
  },
  {
    desc: "one element",
    html: "<b>alpha <i>bravo</i> charlie</b>",
    want: "<b>alpha <i>bra</i><i>vo</i> charlie</b>",
    root: () => document.querySelector("b"),
    node: () => document.querySelector("i").firstChild,
    index: 3,
  },
  {
    desc: "two elements",
    html: "<b>alpha <i>bravo <u>charlie</u> delta</i> echo</b>",
    want: "<b>alpha <i>bravo <u>char</u></i><i><u>lie</u> delta</i> echo</b>",
    root: () => document.querySelector("b"),
    node: () => document.querySelector("u").firstChild,
    index: 4,
  },
];

describe("editor split", () => {
  splitTestCases.forEach(({ desc, html, want, root, node, index, test }) => {
    describe(desc, () => {
      let editor;
      let command;

      beforeAll(() => {
        globalThis.document = parser.parseFromString(html, "text/html");
        editor = new Editor(document);
        command = new Command();

        editor.split(command, root(), node(), index);
      });

      it("1. makes the expected change with do", () => {
        command.do();
        expect(document.body.innerHTML).toEqual(want);
      });

      it("2. reverts the change with undo", () => {
        command.undo();
        expect(document.body.innerHTML).toEqual(html);
      });

      it("3. repeats the expected change with redo", () => {
        command.do();
        expect(document.body.innerHTML).toEqual(want);
      });

      if (test) {
        it("4. passes the correctness test", () => {
          expect(test()).toBeTruthy();
        });
      }
    });
  });
});
