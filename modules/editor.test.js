import { beforeAll, describe, it } from "@std/testing/bdd";
import { DOMParser } from "@b-fuze/deno-dom";
import { expect } from "@std/expect";
import { Editor } from "./editor.js";
import { Command } from "./operation.js";

const parser = new DOMParser();

const splitTestCases = [
  {
    desc: "of text node",
    html: "alpha bravo charlie",
    want: "alpha bravo charlie",
    test: () => document.body.childNodes.length === 2,
    base: () => document.body,
    node: () => document.body.firstChild,
    index: 9,
  },
  {
    desc: "of element node",
    html: "<b><br><br></b>",
    want: "<b><br></b><b><br></b>",
    test: () => document.body.childNodes.length === 2,
    base: () => document.body,
    node: () => document.body.firstChild,
    index: 1,
  },
  {
    desc: "of text node in 1 element",
    html: "<b>alpha bravo charlie</b>",
    want: "<b>alpha bravo charlie</b>",
    test: () => document.querySelector("b").childNodes.length === 2,
    base: () => document.querySelector("b"),
    node: () => document.querySelector("b").firstChild,
    index: 9,
  },
  {
    desc: "of text node in 2 elements",
    html: "<b>alpha <i>bravo</i> charlie</b>",
    want: "<b>alpha <i>bra</i><i>vo</i> charlie</b>",
    base: () => document.querySelector("b"),
    node: () => document.querySelector("i").firstChild,
    index: 3,
  },
  {
    desc: "of text node in 3 elements",
    html: "<b>alpha <i>bravo <u>charlie</u> delta</i> echo</b>",
    want: "<b>alpha <i>bravo <u>char</u></i><i><u>lie</u> delta</i> echo</b>",
    base: () => document.querySelector("b"),
    node: () => document.querySelector("u").firstChild,
    index: 4,
  },
  {
    desc: "with point at start of text node",
    html: "<b>alpha <i>bravo <u>charlie</u> delta</i> echo</b>",
    want: "<b>alpha <i>bravo </i><i><u>charlie</u> delta</i> echo</b>",
    base: () => document.querySelector("b"),
    node: () => document.querySelector("u").firstChild,
    index: 0,
  },
  {
    desc: "with point at end of text node",
    html: "<b>alpha <i>bravo <u>charlie</u> delta</i> echo</b>",
    want: "<b>alpha <i>bravo <u>charlie</u></i><i> delta</i> echo</b>",
    base: () => document.querySelector("b"),
    node: () => document.querySelector("u").firstChild,
    index: 7,
  },
  {
    desc: "with point between elements",
    html: "<b>alpha <i>bravo <br><br> charlie</i> delta</b>",
    want: "<b>alpha <i>bravo <br></i><i><br> charlie</i> delta</b>",
    base: () => document.querySelector("b"),
    node: () => document.querySelector("i"),
    index: 2,
  },
  {
    desc: "with point at start of element",
    html: "<b>alpha <i>bravo <u>charlie</u> delta</i> echo</b>",
    want: "<b>alpha <i>bravo </i><i><u>charlie</u> delta</i> echo</b>",
    base: () => document.querySelector("b"),
    node: () => document.querySelector("u"),
    index: 0,
  },
  {
    desc: "with point at end of element",
    html: "<b>alpha <i>bravo <u>charlie</u> delta</i> echo</b>",
    want: "<b>alpha <i>bravo <u>charlie</u></i><i> delta</i> echo</b>",
    base: () => document.querySelector("b"),
    node: () => document.querySelector("u"),
    index: 1,
  },
  {
    desc: "with point at start of document",
    html: "<b>alpha <i>bravo <u>charlie</u> delta</i> echo</b>",
    want: "<b>alpha <i>bravo <u>charlie</u> delta</i> echo</b>",
    test: () => document.body.firstChild.childNodes.length === 3,
    base: () => document.body,
    node: () => document.body.firstChild,
    index: 0,
  },
  {
    desc: "with point at end of document",
    html: "<b>alpha <i>bravo <u>charlie</u> delta</i> echo</b>",
    want: "<b>alpha <i>bravo <u>charlie</u> delta</i> echo</b>",
    test: () => document.body.firstChild.childNodes.length === 3,
    base: () => document.body,
    node: () => document.body.firstChild,
    index: 3,
  },
];

describe("editor split", () => {
  splitTestCases.forEach(({ desc, html, want, test, base, node, index }) => {
    describe(desc, () => {
      let editor;
      let command;

      beforeAll(() => {
        globalThis.document = parser.parseFromString(html, "text/html");
        editor = new Editor(document);
        command = new Command();
      });

      it(`makes the expected change ${desc}`, () => {
        editor.split(command, base(), { node: node(), index: index });
        expect(document.body.innerHTML).toEqual(want);
      });

      it(`reverts the change ${desc}`, () => {
        command.undo();
        expect(document.body.innerHTML).toEqual(html);
      });

      it(`repeats the expected change ${desc}`, () => {
        command.do();
        expect(document.body.innerHTML).toEqual(want);
      });

      if (test) {
        it(`passes the correctness test ${desc} `, () => {
          expect(test()).toBeTruthy();
        });
      }
    });
  });
});

const surroundTestCases = [
  {
    desc: "spanning two text nodes",
    html: "alpha <b>bravo</b><i>charlie</i> delta",
    want: "alpha <b>bra</b><u><b>vo</b><i>char</i></u><i>lie</i> delta",
    base: () => document.body,
    leftNode: () => document.querySelector('b').firstChild,
    leftIndex: 3,
    rightNode: () => document.querySelector('i').firstChild,
    rightIndex: 4,
  },
];

describe("editor surround", () => {
  surroundTestCases.forEach(
    (
      { desc, html, want, base, leftNode, leftIndex, rightNode, rightIndex },
    ) => {
      describe(desc, () => {
        let editor;
        let command;

        beforeAll(() => {
          globalThis.document = parser.parseFromString(html, "text/html");
          editor = new Editor(document);
          command = new Command();
        });

        it(`makes the expected change ${desc}`, () => {
          const leftPoint = { node: leftNode(), index: leftIndex };
          const rightPoint = { node: rightNode(), index: rightIndex };

          editor.surround(command, base(), leftPoint, rightPoint);
          expect(document.body.innerHTML).toEqual(want);
        });

        it(`reverts the change ${desc}`, () => {
          command.undo();
          expect(document.body.innerHTML).toEqual(html);
        });

        it(`repeats the expected change ${desc}`, () => {
          command.do();
          expect(document.body.innerHTML).toEqual(want);
        });
      });
    },
  );
});
