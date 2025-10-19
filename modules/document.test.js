import { beforeAll, describe, it } from "@std/testing/bdd";
import { DOMParser } from "@b-fuze/deno-dom";
import { expect } from "@std/expect";
import { enclose, release } from "./document.js";
import { Command } from "./operation.js";

const parser = new DOMParser();

const encloseTestCases = [
  {
    desc: "within 1 text node at start",
    html: "alpha bravo charlie",
    want: "<u>alpha</u> bravo charlie",
    name: "U",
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
    name: "U",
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
    name: "U",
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
    name: "U",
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
    name: "U",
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
    name: "U",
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
    name: "U",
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

const releaseTestCases = [
  {
    desc: "unstyle with inside range",
    html: "alpha <b>bravo</b> charlie",
    want: "alpha bravo charlie",
    name: "B",
    base: () => document.body,
    range: () => ({
      start: { node: document.querySelector("b").firstChild, index: 0 },
      end: { node: document.querySelector("b").firstChild, index: 5 },
    }),
  },
  {
    desc: "unstyle with outside range",
    html: "alpha <b>bravo</b> charlie",
    want: "alpha bravo charlie",
    name: "B",
    base: () => document.body,
    range: () => ({
      start: { node: document.body.childNodes[0], index: 6 },
      end: { node: document.body.childNodes[2], index: 0 },
    }),
  },
  {
    desc: "unstyle with parent range",
    html: "alpha <b>bravo</b> charlie",
    want: "alpha bravo charlie",
    name: "B",
    base: () => document.body,
    range: () => ({
      start: { node: document.body, index: 1 },
      end: { node: document.body, index: 2 },
    }),
  },
  {
    desc: "unstyle a styling element at start",
    html: "<b>alpha bravo charlie</b>",
    want: "alpha <b>bravo charlie</b>",
    name: "B",
    base: () => document.body,
    range: () => ({
      start: { node: document.querySelector("b").firstChild, index: 0 },
      end: { node: document.querySelector("b").firstChild, index: 6 },
    }),
  },
  {
    desc: "unstyle a styling element in middle",
    html: "<b>alpha bravo charlie</b>",
    want: "<b>alpha</b> bravo <b>charlie</b>",
    name: "B",
    base: () => document.body,
    range: () => ({
      start: { node: document.querySelector("b").firstChild, index: 5 },
      end: { node: document.querySelector("b").firstChild, index: 12 },
    }),
  },
  {
    desc: "unstyle a styling element at end",
    html: "<b>alpha bravo charlie</b>",
    want: "<b>alpha bravo</b> charlie",
    name: "B",
    base: () => document.body,
    range: () => ({
      start: { node: document.querySelector("b").firstChild, index: 11 },
      end: { node: document.querySelector("b").firstChild, index: 19 },
    }),
  },
  {
    desc: "unstyle spanning the start of a styling element",
    html: "alpha <b>bravo charlie</b>",
    want: "alpha bravo <b>charlie</b>",
    name: "B",
    base: () => document.body,
    range: () => ({
      start: { node: document.body.firstChild, index: 0 },
      end: { node: document.querySelector("b").firstChild, index: 6 },
    }),
  },
  {
    desc: "unstyle spanning the end of a styling element",
    html: "<b>alpha bravo</b> charlie",
    want: "<b>alpha</b> bravo charlie",
    name: "B",
    base: () => document.body,
    range: () => ({
      start: { node: document.querySelector("b").firstChild, index: 5 },
      end: { node: document.body.firstChild.nextSibling, index: 8 },
    }),
  },
  {
    desc: "unstyle an outer nested styling",
    html: "<b><i>alpha bravo</i></b> <b><u>charlie delta</u></b>",
    want: "<b><i>alpha </i></b><i>bravo</i> <u>charlie</u><b><u> delta</u></b>",
    name: "B",
    base: () => document.body,
    range: () => ({
      start: { node: document.querySelector("i").firstChild, index: 6 },
      end: { node: document.querySelector("u").firstChild, index: 7 },
    }),
  },
  {
    desc: "unstyle an inner nested styling",
    html: "<i><b>alpha bravo</b></i> <u><b>charlie delta</b></u>",
    want: "<i><b>alpha </b></i><i>bravo</i> <u>charlie</u><u><b> delta</b></u>",
    name: "B",
    base: () => document.body,
    range: () => ({
      start: { node: document.querySelector("i b").firstChild, index: 6 },
      end: { node: document.querySelector("u b").firstChild, index: 7 },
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
