import { beforeAll, describe, it } from "@std/testing/bdd";
import { DOMParser } from "@b-fuze/deno-dom";
import { expect } from "@std/expect";
import { enclose, exportForTesting, release } from "./document.js";
import { Command } from "./operation.js";

const { collapse } = exportForTesting;

const parser = new DOMParser();

const encloseTestCases = [
  {
    desc: "within 1 text node at start",
    html: "JAN FEB MAR",
    want: "<u>JAN</u> FEB MAR",
    name: "U",
    base: () => document.body,
    range: () => ({
      start: { node: document.body.firstChild, index: 0 },
      end: { node: document.body.firstChild, index: 3 },
    }),
  },
  {
    desc: "within 1 text node in middle",
    html: "JAN FEB MAR",
    want: "JAN <u>FEB</u> MAR",
    name: "U",
    base: () => document.body,
    range: () => ({
      start: { node: document.body.firstChild, index: 4 },
      end: { node: document.body.firstChild, index: 7 },
    }),
  },
  {
    desc: "within 1 text node at end",
    html: "JAN FEB MAR",
    want: "JAN FEB <u>MAR</u>",
    name: "U",
    base: () => document.body,
    range: () => ({
      start: { node: document.body.firstChild, index: 8 },
      end: { node: document.body.firstChild, index: 11 },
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
    html: "JAN <b>FEB</b><i>MAR</i> APR",
    want: "JAN <b>F</b><u><b>EB</b><i>MA</i></u><i>R</i> APR",
    name: "U",
    base: () => document.body,
    range: () => ({
      start: { node: document.querySelector("b").firstChild, index: 1 },
      end: { node: document.querySelector("i").firstChild, index: 2 },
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
    html: "JAN <b>FEB</b> MAR",
    want: "JAN FEB MAR",
    name: "B",
    base: () => document.body,
    range: () => ({
      start: { node: document.querySelector("b").firstChild, index: 0 },
      end: { node: document.querySelector("b").firstChild, index: 3 },
    }),
  },
  {
    desc: "unstyle with outside range",
    html: "JAN <b>FEB</b> MAR",
    want: "JAN FEB MAR",
    name: "B",
    base: () => document.body,
    range: () => ({
      start: { node: document.body.childNodes[0], index: 4 },
      end: { node: document.body.childNodes[2], index: 0 },
    }),
  },
  {
    desc: "unstyle with parent range",
    html: "JAN <b>FEB</b> MAR",
    want: "JAN FEB MAR",
    name: "B",
    base: () => document.body,
    range: () => ({
      start: { node: document.body, index: 1 },
      end: { node: document.body, index: 2 },
    }),
  },
  {
    desc: "unstyle a styling element at start",
    html: "<b>JAN FEB MAR</b>",
    want: "JAN <b>FEB MAR</b>",
    name: "B",
    base: () => document.body,
    range: () => ({
      start: { node: document.querySelector("b").firstChild, index: 0 },
      end: { node: document.querySelector("b").firstChild, index: 4 },
    }),
  },
  {
    desc: "unstyle a styling element in middle",
    html: "<b>JAN FEB MAR</b>",
    want: "<b>JAN</b> FEB <b>MAR</b>",
    name: "B",
    base: () => document.body,
    range: () => ({
      start: { node: document.querySelector("b").firstChild, index: 3 },
      end: { node: document.querySelector("b").firstChild, index: 8 },
    }),
  },
  {
    desc: "unstyle a styling element at end",
    html: "<b>JAN FEB MAR</b>",
    want: "<b>JAN FEB</b> MAR",
    name: "B",
    base: () => document.body,
    range: () => ({
      start: { node: document.querySelector("b").firstChild, index: 7 },
      end: { node: document.querySelector("b").firstChild, index: 11 },
    }),
  },
  {
    desc: "unstyle spanning the start of a styling element",
    html: "JAN <b>FEB MAR</b>",
    want: "JAN FEB <b>MAR</b>",
    name: "B",
    base: () => document.body,
    range: () => ({
      start: { node: document.body.firstChild, index: 0 },
      end: { node: document.querySelector("b").firstChild, index: 4 },
    }),
  },
  {
    desc: "unstyle spanning the end of a styling element",
    html: "<b>JAN FEB</b> MAR",
    want: "<b>JAN</b> FEB MAR",
    name: "B",
    base: () => document.body,
    range: () => ({
      start: { node: document.querySelector("b").firstChild, index: 3 },
      end: { node: document.body.firstChild.nextSibling, index: 4 },
    }),
  },
  {
    desc: "unstyle an outer nested styling",
    html: "<b><i>JAN FEB</i></b> <b><u>MAR APR</u></b>",
    want: "<b><i>JAN </i></b><i>FEB</i> <u>MAR</u><b><u> APR</u></b>",
    name: "B",
    base: () => document.body,
    range: () => ({
      start: { node: document.querySelector("i").firstChild, index: 4 },
      end: { node: document.querySelector("u").firstChild, index: 3 },
    }),
  },
  {
    desc: "unstyle an inner nested styling",
    html: "<i><b>JAN FEB</b></i> <u><b>MAR APR</b></u>",
    want: "<i><b>JAN </b>FEB</i> <u>MAR<b> APR</b></u>",
    name: "B",
    base: () => document.body,
    range: () => ({
      start: { node: document.querySelector("i b").firstChild, index: 4 },
      end: { node: document.querySelector("u b").firstChild, index: 3 },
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

const collapseTestCases = [
  {
    desc: "with redundancy at start",
    html: "<b>JAN </b><b>FEB</b> MAR",
    want: "<b>JAN FEB</b> MAR",
    node: () => document.body,
    test: () => document.querySelector("b").childNodes.length == 1,
  },
  {
    desc: "with redundancy in middle",
    html: "JAN <b>FEB</b><b> MAR</b> APR",
    want: "JAN <b>FEB MAR</b> APR",
    node: () => document.body,
    test: () => document.querySelector("b").childNodes.length == 1,
  },
  {
    desc: "with redundancy at end",
    html: "JAN <b>FEB</b><b> MAR</b>",
    want: "JAN <b>FEB MAR</b>",
    node: () => document.body,
    test: () => document.querySelector("b").childNodes.length == 1,
  },
  {
    desc: "with 2 redundancies",
    html: "JAN <b>FEB</b><b> MAR</b><b> APR</b> MAY",
    want: "JAN <b>FEB MAR APR</b> MAY",
    node: () => document.body,
    test: () => document.querySelector("b").childNodes.length == 1,
  },
  {
    desc: "with empty before",
    html: "JAN <b></b><b>FEB</b> MAR",
    want: "JAN <b>FEB</b> MAR",
    node: () => document.body,
    test: () => document.querySelector("b").childNodes.length == 1,
  },
  {
    desc: "with empty after",
    html: "JAN <b>FEB</b><b></b> MAR",
    want: "JAN <b>FEB</b> MAR",
    node: () => document.body,
    test: () => document.querySelector("b").childNodes.length == 1,
  },
];

describe("document collapse", () => {
  collapseTestCases.forEach(({ desc, html, want, node, test }) => {
    describe(desc, () => {
      let command;

      beforeAll(() => {
        globalThis.document = parser.parseFromString(html, "text/html");
        command = new Command();
      });

      it(`makes the expected change ${desc}`, () => {
        collapse(command, node());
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

      it(`passes the correctness test ${desc}`, () => {
        expect(test()).toBeTruthy();
      });
    });
  });
});
