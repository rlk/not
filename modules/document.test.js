import { beforeAll, describe, it } from "@std/testing/bdd";
import { DOMParser } from "@b-fuze/deno-dom";
import { expect } from "@std/expect";
import { enclose, exportForTesting, release } from "./document.js";
import { Command } from "./operation.js";

const { collapse, isolate } = exportForTesting;

const parser = new DOMParser();

const collapseTestCases = [
  {
    desc: "with redundancy at start",
    html: "<b>JAN </b><b>FEB</b> MAR",
    want: "<b>JAN FEB</b> MAR",
    node: (document) => document.body,
    test: (document) => document.querySelector("b").childNodes.length == 1,
  },
  {
    desc: "with redundancy in middle",
    html: "JAN <b>FEB</b><b> MAR</b> APR",
    want: "JAN <b>FEB MAR</b> APR",
    node: (document) => document.body,
    test: (document) => document.querySelector("b").childNodes.length == 1,
  },
  {
    desc: "with redundancy at end",
    html: "JAN <b>FEB</b><b> MAR</b>",
    want: "JAN <b>FEB MAR</b>",
    node: (document) => document.body,
    test: (document) => document.querySelector("b").childNodes.length == 1,
  },
  {
    desc: "with 2 redundancies",
    html: "JAN <b>FEB</b><b> MAR</b><b> APR</b> MAY",
    want: "JAN <b>FEB MAR APR</b> MAY",
    node: (document) => document.body,
    test: (document) => document.querySelector("b").childNodes.length == 1,
  },
  {
    desc: "with empty before",
    html: "JAN <b></b><b>FEB</b> MAR",
    want: "JAN <b>FEB</b> MAR",
    node: (document) => document.body,
    test: (document) => document.querySelector("b").childNodes.length == 1,
  },
  {
    desc: "with empty after",
    html: "JAN <b>FEB</b><b></b> MAR",
    want: "JAN <b>FEB</b> MAR",
    node: (document) => document.body,
    test: (document) => document.querySelector("b").childNodes.length == 1,
  },
];

describe("collapse", () => {
  collapseTestCases.forEach(({ desc, html, want, node, test }) => {
    describe(desc, () => {
      let document;
      let command;

      beforeAll(() => {
        document = parser.parseFromString(html, "text/html");
        command = new Command();
      });

      it(`works ${desc}`, () => {
        collapse(command, node(document));
        expect(document.body.innerHTML).toEqual(want);
      });

      it(`reverts ${desc}`, () => {
        command.undo();
        expect(document.body.innerHTML).toEqual(html);
      });

      it(`repeats ${desc}`, () => {
        command.do();
        expect(document.body.innerHTML).toEqual(want);
      });

      it(`passes ${desc}`, () => {
        expect(test(document)).toBeTruthy();
      });
    });
  });
});

const isolateTestCases = [
  // {
  //   desc: "bisect element at left",
  //   html: "<b><img></b><u><br><hr></u>",
  //   want: "<b><img></b><u><br><hr></u>",
  //   base: (document) => document.body,
  //   range: (document) => [
  //     {
  //       container: document.querySelector("b"),
  //       reference: document.querySelector("b img"),
  //     },
  //     {
  //       container: document.querySelector("u"),
  //       reference: document.querySelector("u br"),
  //     },
  //   ],
  // },
  // {
  //   desc: "bisect element in middle",
  //   html: "<b><img></b><u><br><hr></u>",
  //   want: "<b><img></b><u><br></u><u><hr></u>",
  //   base: (document) => document.body,
  //   range: (document) => [
  //     {
  //       container: document.querySelector("b"),
  //       reference: document.querySelector("b img"),
  //     },
  //     {
  //       container: document.querySelector("u"),
  //       reference: document.querySelector("u hr"),
  //     },
  //   ],
  // },
  // {
  //   desc: "bisect element at right",
  //   html: "<b><img></b><u><br><hr></u>",
  //   want: "<b><img></b><u><br><hr></u>",
  //   base: (document) => document.body,
  //   range: (document) => [
  //     {
  //       container: document.querySelector("b"),
  //       reference: document.querySelector("b img"),
  //     },
  //     {
  //       container: document.querySelector("u"),
  //       reference: null,
  //     },
  //   ],
  // },
  // {
  //   desc: "trisect element A//",
  //   html: "<b><br><br><img><img><hr><hr></b>",
  //   want: "<b><br><br><img><img><hr><hr></b>",
  //   base: (document) => document.body,
  //   range: (document) => [
  //     {
  //       container: document.querySelector("b"),
  //       reference: null,
  //     },
  //     {
  //       container: document.querySelector("b"),
  //       reference: null,
  //     },
  //   ],
  // },
  {
    desc: "trisect element A/B/C",
    html: "<b><br><br><img><img><hr><hr></b>",
    want: "<b><br><br></b><b><img><img></b><b><hr><hr></b>",
    base: (document) => document.body,
    range: (document) => [
      {
        container: document.querySelector("b"),
        reference: document.querySelector("b img"),
      },
      {
        container: document.querySelector("b"),
        reference: document.querySelector("b hr"),
      },
    ],
    result: (document) => [
      { reference: document.body.childNodes[1] },
      { reference: document.body.childNodes[2] },
    ],
  },
];

describe("isolate", () => {
  isolateTestCases.forEach(({ desc, html, want, base, range, result }) => {
    describe(desc, () => {
      let document;
      let command;

      beforeAll(() => {
        document = parser.parseFromString(html, "text/html");
        command = new Command();
      });

      it(`works ${desc}`, () => {
        const got = isolate(document, command, base(document), range(document));
        expect(document.body.innerHTML).toEqual(want);
        expect(got).toMatchObject(result(document));
      });

      it(`reverts ${desc}`, () => {
        command.undo();
        expect(document.body.innerHTML).toEqual(html);
      });

      it(`repeats ${desc}`, () => {
        command.do();
        expect(document.body.innerHTML).toEqual(want);
      });
    });
  });
});

const encloseTestCases = [
  {
    desc: "with an empty range",
    html: "JAN FEB MAR",
    want: "JAN FEB MAR",
    name: "U",
    range: (document) => [
      { container: document.body.firstChild, reference: 3 },
      { container: document.body.firstChild, reference: 3 },
    ],
  },
  {
    desc: "within 1 text node at start",
    html: "JAN FEB MAR",
    want: "<u>JAN</u> FEB MAR",
    name: "U",
    range: (document) => [
      { container: document.body.firstChild, reference: 0 },
      { container: document.body.firstChild, reference: 3 },
    ],
  },
  {
    desc: "within 1 text node in middle",
    html: "JAN FEB MAR",
    want: "JAN <u>FEB</u> MAR",
    name: "U",
    range: (document) => [
      { container: document.body.firstChild, reference: 4 },
      { container: document.body.firstChild, reference: 7 },
    ],
  },
  {
    desc: "within 1 text node at end",
    html: "JAN FEB MAR",
    want: "JAN FEB <u>MAR</u>",
    name: "U",
    range: (document) => [
      { container: document.body.firstChild, reference: 8 },
      { container: document.body.firstChild, reference: 11 },
    ],
  },
  {
    desc: "within 1 element node at start",
    html: "<br><br><img><img><hr><hr>",
    want: "<u><br><br></u><img><img><hr><hr>",
    name: "U",
    range: (document) => [
      { container: document.body, reference: document.querySelector("br") },
      { container: document.body, reference: document.querySelector("img") },
    ],
  },
  {
    desc: "within 1 element node in middle",
    html: "<br><br><img><img><hr><hr>",
    want: "<br><br><u><img><img></u><hr><hr>",
    name: "U",
    range: (document) => [
      { container: document.body, reference: document.querySelector("img") },
      { container: document.body, reference: document.querySelector("hr") },
    ],
  },
  {
    desc: "within 1 element node at end",
    html: "<br><br><img><img><hr><hr>",
    want: "<br><br><img><img><u><hr><hr></u>",
    name: "U",
    range: (document) => [
      { container: document.body, reference: document.querySelector("hr") },
      { container: document.body, reference: null },
    ],
  },
  {
    desc: "across 2 text nodes",
    html: "JAN <b>FEB</b><i>MAR</i> APR",
    want: "JAN <b>F</b><u><b>EB</b><i>MA</i></u><i>R</i> APR",
    name: "U",
    range: (document) => [
      { container: document.querySelector("b").firstChild, reference: 1 },
      { container: document.querySelector("i").firstChild, reference: 2 },
    ],
  },
  {
    desc: "expand to the left",
    html: "<p>JAN <b>FEB</b> MAR</p>",
    want: "<p><b>JAN FEB</b> MAR</p>",
    name: "B",
    range: (document) => [
      { container: document.querySelector("p").childNodes[0], reference: 0 },
      { container: document.querySelector("b").firstChild, reference: 2 },
    ],
  },
  {
    desc: "expand to the right",
    html: "<p>JAN <b>FEB</b> MAR</p>",
    want: "<p>JAN <b>FEB MAR</b></p>",
    name: "B",
    range: (document) => [
      { container: document.querySelector("b").firstChild, reference: 2 },
      { container: document.querySelector("p").childNodes[2], reference: 4 },
    ],
  },
];

describe("enclose", () => {
  encloseTestCases.forEach(({ desc, html, want, range, name }) => {
    describe(desc, () => {
      let document;
      let command;

      beforeAll(() => {
        document = parser.parseFromString(html, "text/html");
        command = new Command();
      });

      it(`works ${desc}`, () => {
        enclose(document, command, range(document), name);
        expect(document.body.innerHTML).toEqual(want);
      });

      it(`reverts ${desc}`, () => {
        command.undo();
        expect(document.body.innerHTML).toEqual(html);
      });

      it(`repeats ${desc}`, () => {
        command.do();
        expect(document.body.innerHTML).toEqual(want);
      });
    });
  });
});

const releaseTestCases = [
  {
    desc: "with an empty range",
    html: "JAN <b>FEB</b> MAR",
    want: "JAN <b>FEB</b> MAR",
    name: "B",
    range: (document) => [
      { container: document.querySelector("b").firstChild, reference: 2 },
      { container: document.querySelector("b").firstChild, reference: 2 },
    ],
  },
  {
    desc: "with an inner range",
    html: "JAN <b>FEB</b> MAR",
    want: "JAN FEB MAR",
    name: "B",
    range: (document) => [
      { container: document.querySelector("b").firstChild, reference: 0 },
      { container: document.querySelector("b").firstChild, reference: 3 },
    ],
  },
  {
    desc: "with an outer range",
    html: "JAN <b>FEB</b> MAR",
    want: "JAN FEB MAR",
    name: "B",
    range: (document) => [
      { container: document.body.childNodes[0], reference: 4 },
      { container: document.body.childNodes[2], reference: 0 },
    ],
  },
  {
    desc: "with a parent range",
    html: "JAN <b>FEB</b> MAR",
    want: "JAN FEB MAR",
    name: "B",
    range: (document) => [
      { container: document.body, reference: document.body.childNodes[1] },
      { container: document.body, reference: document.body.childNodes[2] },
    ],
  },
  {
    desc: "with a styling element at the start",
    html: "<b>JAN FEB MAR</b>",
    want: "JAN <b>FEB MAR</b>",
    name: "B",
    range: (document) => [
      { container: document.querySelector("b").firstChild, reference: 0 },
      { container: document.querySelector("b").firstChild, reference: 4 },
    ],
  },
  {
    desc: "with a styling element in the middle",
    html: "<b>JAN FEB MAR</b>",
    want: "<b>JAN</b> FEB <b>MAR</b>",
    name: "B",
    range: (document) => [
      { container: document.querySelector("b").firstChild, reference: 3 },
      { container: document.querySelector("b").firstChild, reference: 8 },
    ],
  },
  {
    desc: "with a styling element at the end",
    html: "<b>JAN FEB MAR</b>",
    want: "<b>JAN FEB</b> MAR",
    name: "B",
    range: (document) => [
      { container: document.querySelector("b").firstChild, reference: 7 },
      { container: document.querySelector("b").firstChild, reference: 11 },
    ],
  },
  {
    desc: "spanning the start of a styling element",
    html: "JAN <b>FEB MAR</b>",
    want: "JAN FEB <b>MAR</b>",
    name: "B",
    range: (document) => [
      { container: document.body.firstChild, reference: 0 },
      { container: document.querySelector("b").firstChild, reference: 4 },
    ],
  },
  {
    desc: "spanning the end of a styling element",
    html: "<b>JAN FEB</b> MAR",
    want: "<b>JAN</b> FEB MAR",
    name: "B",
    range: (document) => [
      { container: document.querySelector("b").firstChild, reference: 3 },
      { container: document.body.firstChild.nextSibling, reference: 4 },
    ],
  },
  {
    desc: "with an outer nested styling",
    html: "<b><i>JAN FEB</i></b> <b><u>MAR APR</u></b>",
    want: "<b><i>JAN </i></b><i>FEB</i> <u>MAR</u><b><u> APR</u></b>",
    name: "B",
    range: (document) => [
      { container: document.querySelector("i").firstChild, reference: 4 },
      { container: document.querySelector("u").firstChild, reference: 3 },
    ],
  },
  {
    desc: "with an inner nested styling",
    html: "<i><b>JAN FEB</b></i> <u><b>MAR APR</b></u>",
    want: "<i><b>JAN </b>FEB</i> <u>MAR<b> APR</b></u>",
    name: "B",
    range: (document) => [
      { container: document.querySelector("i b").firstChild, reference: 4 },
      { container: document.querySelector("u b").firstChild, reference: 3 },
    ],
  },
];

describe("release", () => {
  releaseTestCases.forEach(({ desc, html, want, range, name }) => {
    describe(desc, () => {
      let document;
      let command;

      beforeAll(() => {
        document = parser.parseFromString(html, "text/html");
        command = new Command();
      });

      it(`works ${desc}`, () => {
        release(document, command, range(document), name);
        expect(document.body.innerHTML).toEqual(want);
      });

      it(`reverts ${desc}`, () => {
        command.undo();
        expect(document.body.innerHTML).toEqual(html);
      });

      it(`repeats ${desc}`, () => {
        command.do();
        expect(document.body.innerHTML).toEqual(want);
      });
    });
  });
});
