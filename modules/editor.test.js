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
    desc: "within 1 text node at start",
    html: "alpha bravo charlie",
    want: "<u>alpha</u> bravo charlie",
    base: () => document.body.firstChild,
    leftNode: () => document.body.firstChild,
    leftIndex: 0,
    rightNode: () => document.body.firstChild,
    rightIndex: 5,
  },
  {
    desc: "within 1 text node in middle",
    html: "alpha bravo charlie",
    want: "alpha <u>bravo</u> charlie",
    base: () => document.body.firstChild,
    leftNode: () => document.body.firstChild,
    leftIndex: 6,
    rightNode: () => document.body.firstChild,
    rightIndex: 11,
  },
  {
    desc: "within 1 text node at end",
    html: "alpha bravo charlie",
    want: "alpha bravo <u>charlie</u>",
    base: () => document.body.firstChild,
    leftNode: () => document.body.firstChild,
    leftIndex: 12,
    rightNode: () => document.body.firstChild,
    rightIndex: 19,
  },
  {
    desc: "within 1 element node at start",
    html: "<br><img><br>",
    want: "<u><br></u><img><br>",
    base: () => document.body,
    leftNode: () => document.body,
    leftIndex: 0,
    rightNode: () => document.body,
    rightIndex: 1,
  },
  {
    desc: "within 1 element node in middle",
    html: "<br><img><br>",
    want: "<br><u><img></u><br>",
    base: () => document.body,
    leftNode: () => document.body,
    leftIndex: 1,
    rightNode: () => document.body,
    rightIndex: 2,
  },
  {
    desc: "within 1 element node at end",
    html: "<br><img><br>",
    want: "<br><img><u><br></u>",
    base: () => document.body,
    leftNode: () => document.body,
    leftIndex: 2,
    rightNode: () => document.body,
    rightIndex: 3,
  },
  {
    desc: "across 2 text nodes",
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
