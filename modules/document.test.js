import { beforeAll, describe, it } from "@std/testing/bdd";
import { DOMParser } from "@b-fuze/deno-dom";
import { expect } from "@std/expect";
import { capture, exportForTesting, release } from "./document.js";
import { Command } from "./operation.js";
import Range from "./range.js";
import Point from "./point.js";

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
  {
    desc: "bisect element at left",
    html: "<b><img></b><u><br><hr></u>",
    want: "<b><img></b><u><br><hr></u>",
    base: (document) => document.body,
    range: (document) =>
      Range.from(
        Point.fromQuery(document, "b", "b img"),
        Point.fromQuery(document, "u", "u br"),
      ),
    value: (document) =>
      Range.from(
        Point.fromQueryIndex(document, "body", 0),
        Point.fromQueryIndex(document, "body", 1),
      ),
  },
  {
    desc: "bisect element in middle",
    html: "<b><img></b><u><br><hr></u>",
    want: "<b><img></b><u><br></u><u><hr></u>",
    base: (document) => document.body,
    range: (document) =>
      Range.from(
        Point.fromQuery(document, "b", "b img"),
        Point.fromQuery(document, "u", "u hr"),
      ),
    value: (document) =>
      Range.from(
        Point.fromQueryIndex(document, "body", 0),
        Point.fromQueryIndex(document, "body", 2),
      ),
  },
  {
    desc: "bisect element at right",
    html: "<b><img></b><u><br><hr></u>",
    want: "<b><img></b><u><br><hr></u>",
    base: (document) => document.body,
    range: (document) =>
      Range.from(
        Point.fromQuery(document, "b", "b img"),
        Point.fromQuery(document, "u", null),
      ),
    value: (document) =>
      Range.from(
        Point.fromQueryIndex(document, "body", 0),
        Point.fromQueryIndex(document, "body", 2),
      ),
  },
  {
    desc: "trisect element A//",
    html: "<b><br><br><img><img><hr><hr></b>",
    want: "<b><br><br><img><img><hr><hr></b>",
    base: (document) => document.body,
    range: (document) =>
      Range.from(
        Point.fromQuery(document, "b", null),
        Point.fromQuery(document, "b", null),
      ),
    value: (document) =>
      Range.from(
        Point.fromQuery(document, "body", null),
        Point.fromQuery(document, "body", null),
      ),
  },
  {
    desc: "trisect element A/B/C",
    html: "<b><br><br><img><img><hr><hr></b>",
    want: "<b><br><br></b><b><img><img></b><b><hr><hr></b>",
    base: (document) => document.body,
    range: (document) =>
      Range.from(
        Point.fromQuery(document, "b", "b img"),
        Point.fromQuery(document, "b", "b hr"),
      ),
    value: (document) =>
      Range.from(
        Point.fromQueryIndex(document, "body", 1),
        Point.fromQueryIndex(document, "body", 2),
      ),
  },
];

describe("isolate", () => {
  isolateTestCases.forEach(({ desc, html, want, base, range, value }) => {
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
        expect(got.toString()).toBe(value(document).toString());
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

const captureTestCases = [
  {
    desc: "with an empty range",
    html: "JAN FEB MAR",
    want: "JAN FEB MAR",
    name: "U",
    range: (document) =>
      Range.from(
        Point.fromQueryIndexOffset(document, "body", 0, 3),
        Point.fromQueryIndexOffset(document, "body", 0, 3),
      ),
  },
  {
    desc: "within 1 text node at start",
    html: "JAN FEB MAR",
    want: "<u>JAN</u> FEB MAR",
    name: "U",
    range: (document) =>
      Range.from(
        Point.fromQueryIndexOffset(document, "body", 0, 0),
        Point.fromQueryIndexOffset(document, "body", 0, 3),
      ),
  },
  {
    desc: "within 1 text node in middle",
    html: "JAN FEB MAR",
    want: "JAN <u>FEB</u> MAR",
    name: "U",
    range: (document) =>
      Range.from(
        Point.fromQueryIndexOffset(document, "body", 0, 4),
        Point.fromQueryIndexOffset(document, "body", 0, 7),
      ),
  },
  {
    desc: "within 1 text node at end",
    html: "JAN FEB MAR",
    want: "JAN FEB <u>MAR</u>",
    name: "U",
    range: (document) =>
      Range.from(
        Point.fromQueryIndexOffset(document, "body", 0, 8),
        Point.fromQueryIndexOffset(document, "body", 0, 11),
      ),
  },
  {
    desc: "within 1 element node at start",
    html: "<br><br><img><img><hr><hr>",
    want: "<u><br><br></u><img><img><hr><hr>",
    name: "U",
    range: (document) =>
      Range.from(
        Point.fromQuery(document, "body", "br"),
        Point.fromQuery(document, "body", "img"),
      ),
  },
  {
    desc: "within 1 element node in middle",
    html: "<br><br><img><img><hr><hr>",
    want: "<br><br><u><img><img></u><hr><hr>",
    name: "U",
    range: (document) =>
      Range.from(
        Point.fromQuery(document, "body", "img"),
        Point.fromQuery(document, "body", "hr"),
      ),
  },
  {
    desc: "within 1 element node at end",
    html: "<br><br><img><img><hr><hr>",
    want: "<br><br><img><img><u><hr><hr></u>",
    name: "U",
    range: (document) =>
      Range.from(
        Point.fromQuery(document, "body", "hr"),
        Point.fromQuery(document, "body", null),
      ),
  },
  {
    desc: "across 2 text nodes",
    html: "JAN <b>FEB</b><i>MAR</i> APR",
    want: "JAN <b>F</b><u><b>EB</b><i>MA</i></u><i>R</i> APR",
    name: "U",
    range: (document) =>
      Range.from(
        Point.fromQueryIndexOffset(document, "b", 0, 1),
        Point.fromQueryIndexOffset(document, "i", 0, 2),
      ),
  },
  {
    desc: "expand to the left",
    html: "<p>JAN <b>FEB</b> MAR</p>",
    want: "<p><b>JAN FEB</b> MAR</p>",
    name: "B",
    range: (document) =>
      Range.from(
        Point.fromQueryIndexOffset(document, "p", 0, 0),
        Point.fromQueryIndexOffset(document, "b", 0, 2),
      ),
  },
  {
    desc: "expand to the right",
    html: "<p>JAN <b>FEB</b> MAR</p>",
    want: "<p>JAN <b>FEB MAR</b></p>",
    name: "B",
    range: (document) =>
      Range.from(
        Point.fromQueryIndexOffset(document, "b", 0, 2),
        Point.fromQueryIndexOffset(document, "p", 2, 4),
      ),
  },
];

describe("capture", () => {
  captureTestCases.forEach(({ desc, html, want, range, name }) => {
    describe(desc, () => {
      let document;
      let command;

      beforeAll(() => {
        document = parser.parseFromString(html, "text/html");
        command = new Command();
      });

      it(`works ${desc}`, () => {
        capture(document, command, range(document), name);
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
    range: (document) =>
      Range.from(
        Point.fromQueryIndexOffset(document, "b", 0, 2),
        Point.fromQueryIndexOffset(document, "b", 0, 2),
      ),
  },
  {
    desc: "with an inner range",
    html: "JAN <b>FEB</b> MAR",
    want: "JAN FEB MAR",
    name: "B",
    range: (document) =>
      Range.from(
        Point.fromQueryIndexOffset(document, "b", 0, 0),
        Point.fromQueryIndexOffset(document, "b", 0, 3),
      ),
  },
  {
    desc: "with an outer range",
    html: "JAN <b>FEB</b> MAR",
    want: "JAN FEB MAR",
    name: "B",
    range: (document) =>
      Range.from(
        Point.fromQueryIndexOffset(document, "body", 0, 4),
        Point.fromQueryIndexOffset(document, "body", 2, 0),
      ),
  },
  {
    desc: "with a parent range",
    html: "JAN <b>FEB</b> MAR",
    want: "JAN FEB MAR",
    name: "B",
    range: (document) =>
      Range.from(
        Point.fromQueryIndex(document, "body", 1),
        Point.fromQueryIndex(document, "body", 2),
      ),
  },
  {
    desc: "with a styling element at the start",
    html: "<b>JAN FEB MAR</b>",
    want: "JAN <b>FEB MAR</b>",
    name: "B",
    range: (document) =>
      Range.from(
        Point.fromQueryIndexOffset(document, "b", 0, 0),
        Point.fromQueryIndexOffset(document, "b", 0, 4),
      ),
  },
  {
    desc: "with a styling element in the middle",
    html: "<b>JAN FEB MAR</b>",
    want: "<b>JAN</b> FEB <b>MAR</b>",
    name: "B",
    range: (document) =>
      Range.from(
        Point.fromQueryIndexOffset(document, "b", 0, 3),
        Point.fromQueryIndexOffset(document, "b", 0, 8),
      ),
  },
  {
    desc: "with a styling element at the end",
    html: "<b>JAN FEB MAR</b>",
    want: "<b>JAN FEB</b> MAR",
    name: "B",
    range: (document) =>
      Range.from(
        Point.fromQueryIndexOffset(document, "b", 0, 7),
        Point.fromQueryIndexOffset(document, "b", 0, 11),
      ),
  },
  {
    desc: "spanning the start of a styling element",
    html: "JAN <b>FEB MAR</b>",
    want: "JAN FEB <b>MAR</b>",
    name: "B",
    range: (document) =>
      Range.from(
        Point.fromQueryIndexOffset(document, "body", 0, 0),
        Point.fromQueryIndexOffset(document, "b", 0, 4),
      ),
  },
  {
    desc: "spanning the end of a styling element",
    html: "<b>JAN FEB</b> MAR",
    want: "<b>JAN</b> FEB MAR",
    name: "B",
    range: (document) =>
      Range.from(
        Point.fromQueryIndexOffset(document, "b", 0, 3),
        Point.fromQueryIndexOffset(document, "body", 1, 4),
      ),
  },
  {
    desc: "with an outer nested styling",
    html: "<b><i>JAN FEB</i></b> <b><u>MAR APR</u></b>",
    want: "<b><i>JAN </i></b><i>FEB</i> <u>MAR</u><b><u> APR</u></b>",
    name: "B",
    range: (document) =>
      Range.from(
        Point.fromQueryIndexOffset(document, "i", 0, 4),
        Point.fromQueryIndexOffset(document, "u", 0, 3),
      ),
  },
  {
    desc: "with an inner nested styling",
    html: "<i><b>JAN FEB</b></i> <u><b>MAR APR</b></u>",
    want: "<i><b>JAN </b>FEB</i> <u>MAR<b> APR</b></u>",
    name: "B",
    range: (document) =>
      Range.from(
        Point.fromQueryIndexOffset(document, "i b", 0, 4),
        Point.fromQueryIndexOffset(document, "u b", 0, 3),
      ),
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
