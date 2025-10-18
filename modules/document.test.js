import { beforeAll, describe, it } from "@std/testing/bdd";
import { DOMParser } from "@b-fuze/deno-dom";
import { expect } from "@std/expect";
import { enclose, release } from "./document.js";
import { Command } from "./operation.js";

const parser = new DOMParser();
/*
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

describe("document split", () => {
  splitTestCases.forEach(({ desc, html, want, test, base, node, index }) => {
    describe(desc, () => {
      let command;

      beforeAll(() => {
        globalThis.document = parser.parseFromString(html, "text/html");
        command = new Command();
      });

      it(`makes the expected change ${desc}`, () => {
        split(document, command, base(), { node: node(), index: index });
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
*/
const encloseTestCases = [
  {
    desc: "within 1 text node at start",
    html: "alpha bravo charlie",
    want: "<u>alpha</u> bravo charlie",
    name: "u",
    base: () => document.body,
    range: () => ({
      start: { node: document.body.firstChild, index: 0 },
      end: { node: document.body.firstChild, index: 5 },
    }),
  },
  {
    desc: "within 1 text node in middle",
    html: "alpha bravo charlie",
    want: "alpha <u>bravo</u> charlie",
    name: "u",
    base: () => document.body,
    range: () => ({
      start: { node: document.body.firstChild, index: 6 },
      end: { node: document.body.firstChild, index: 11 },
    }),
  },
  {
    desc: "within 1 text node at end",
    html: "alpha bravo charlie",
    want: "alpha bravo <u>charlie</u>",
    name: "u",
    base: () => document.body,
    range: () => ({
      start: { node: document.body.firstChild, index: 12 },
      end: { node: document.body.firstChild, index: 19 },
    }),
  },
  {
    desc: "within 1 element node at start",
    html: "<br><img><br>",
    want: "<u><br></u><img><br>",
    name: "u",
    base: () => document.body,
    range: () => ({
      start: { node: document.body, index: 0 },
      end: { node: document.body, index: 1 },
    }),
  },
  {
    desc: "within 1 element node in middle",
    html: "<br><img><br>",
    want: "<br><u><img></u><br>",
    name: "u",
    base: () => document.body,
    range: () => ({
      start: { node: document.body, index: 1 },
      end: { node: document.body, index: 2 },
    }),
  },
  {
    desc: "within 1 element node at end",
    html: "<br><img><br>",
    want: "<br><img><u><br></u>",
    name: "u",
    base: () => document.body,
    range: () => ({
      start: { node: document.body, index: 2 },
      end: { node: document.body, index: 3 },
    }),
  },
  {
    desc: "across 2 text nodes",
    html: "alpha <b>bravo</b><i>charlie</i> delta",
    want: "alpha <b>bra</b><u><b>vo</b><i>char</i></u><i>lie</i> delta",
    name: "u",
    base: () => document.body,
    range: () => ({
      start: { node: document.querySelector("b").firstChild, index: 3 },
      end: { node: document.querySelector("i").firstChild, index: 4 },
    }),
  },
];

describe("document enclose", () => {
  encloseTestCases.forEach(({ desc, html, want, base, range, name }) => {
    describe(desc, () => {
      let command;

      beforeAll(() => {
        globalThis.document = parser.parseFromString(html, "text/html");
        command = new Command();
      });

      it(`makes the expected change ${desc}`, () => {
        enclose(document, command, base(), range(), name);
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
  });
});
/*
const releaseTestCases = [
  {
    desc: "within element node in middle",
    html: "<b>alpha bravo charlie</b>",
    want: "<b>alpha</b> bravo <b>charlie</b>",
    name: "b",
    base: () => document.querySelector("b").firstChild,
    range: () => ({
      start: { node: document.querySelector("b").firstChild, index: 5 },
      end: { node: document.querySelector("b").firstChild, index: 12 },
    }),
  },
];

describe("document release", () => {
  releaseTestCases.forEach(({ desc, html, want, base, range, name }) => {
    describe(desc, () => {
      let command;

      beforeAll(() => {
        globalThis.document = parser.parseFromString(html, "text/html");
        command = new Command();
      });

      it(`makes the expected change ${desc}`, () => {
        release(document, command, base(), range(), name);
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
  });
});
*/
