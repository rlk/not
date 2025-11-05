import { beforeAll, describe, it } from "@std/testing/bdd";
import { assertSpyCalls, spy } from "@std/testing/mock";
import { DOMParser } from "@b-fuze/deno-dom";
import { expect } from "@std/expect";
import { nodeToString } from "./document.js";
import { Editor } from "./editor.js";
import { Range, toEqualRange } from "./range.js";
import { Point, toEqualPoint } from "./point.js";

const parser = new DOMParser();

expect.extend({
  toEqualRange,
  toEqualPoint,
});

const editorTestCases = [
  {
    desc: "make code",
    assumeHTML: "<p>JAN FEB MAR</p>",
    expectHTML: "<p>JAN <code>FEB</code> MAR</p>",
    edit: (document, editor) =>
      editor.code(Range.from(
        Point.fromQueryIndexOffset(document, "p", 0, 4),
        Point.fromQueryIndexOffset(document, "p", 0, 7),
      )),
    result: (document) =>
      Range.from(
        Point.fromQueryIndex(document, "p", 1),
        Point.fromQueryIndex(document, "p", 2),
      ),
  },
  {
    desc: "make em",
    assumeHTML: "<p>JAN FEB MAR</p>",
    expectHTML: "<p>JAN <em>FEB</em> MAR</p>",
    edit: (document, editor) =>
      editor.em(Range.from(
        Point.fromQueryIndexOffset(document, "p", 0, 4),
        Point.fromQueryIndexOffset(document, "p", 0, 7),
      )),
    result: (document) =>
      Range.from(
        Point.fromQueryIndex(document, "p", 1),
        Point.fromQueryIndex(document, "p", 2),
      ),
  },
  {
    desc: "make strong",
    assumeHTML: "<p>JAN FEB MAR</p>",
    expectHTML: "<p>JAN <strong>FEB</strong> MAR</p>",
    edit: (document, editor) =>
      editor.strong(Range.from(
        Point.fromQueryIndexOffset(document, "p", 0, 4),
        Point.fromQueryIndexOffset(document, "p", 0, 7),
      )),
    result: (document) =>
      Range.from(
        Point.fromQueryIndex(document, "p", 1),
        Point.fromQueryIndex(document, "p", 2),
      ),
  },
  {
    desc: "unmake strong",
    assumeHTML: "<p><strong>JAN FEB MAR</strong></p>",
    expectHTML: "<p><strong>JAN</strong> FEB <strong>MAR</strong></p>",
    edit: (document, editor) =>
      editor.strong(Range.from(
        Point.fromQueryIndexOffset(document, "strong", 0, 3),
        Point.fromQueryIndexOffset(document, "strong", 0, 8),
      )),
    result: (document) =>
      Range.from(
        Point.fromQueryIndex(document, "p", 1),
        Point.fromQueryIndex(document, "p", 2),
      ),
  },
  {
    desc: "insert in the middle of a text node",
    assumeHTML: "<p>FEB MAR</p>",
    expectHTML: "<p>JAN FEB MAR</p>",
    edit: (document, editor) =>
      editor.insert(Range.from(
        Point.fromQueryIndexOffset(document, "p", 0, 0),
        Point.fromQueryIndexOffset(document, "p", 0, 0),
      ), "JAN "),
    result: (document) =>
      Range.from(
        Point.fromQueryIndexOffset(document, "p", 0, 0),
        Point.fromQueryIndexOffset(document, "p", 0, 4),
      ),
  },
  {
    desc: "insert in the middle of a text node",
    assumeHTML: "<p>JAN MAR</p>",
    expectHTML: "<p>JAN FEB MAR</p>",
    edit: (document, editor) =>
      editor.insert(Range.from(
        Point.fromQueryIndexOffset(document, "p", 0, 4),
        Point.fromQueryIndexOffset(document, "p", 0, 4),
      ), "FEB "),
    result: (document) =>
      Range.from(
        Point.fromQueryIndexOffset(document, "p", 0, 4),
        Point.fromQueryIndexOffset(document, "p", 0, 8),
      ),
  },
  {
    desc: "insert at the end of a text node",
    assumeHTML: "<p>JAN FEB</p>",
    expectHTML: "<p>JAN FEB MAR</p>",
    edit: (document, editor) =>
      editor.insert(Range.from(
        Point.fromQueryIndexOffset(document, "p", 0, 7),
        Point.fromQueryIndexOffset(document, "p", 0, 7),
      ), " MAR"),
    result: (document) =>
      Range.from(
        Point.fromQueryIndexOffset(document, "p", 0, 7),
        Point.fromQueryIndexOffset(document, "p", 0, 11),
      ),
  },
];

describe("editor", () => {
  editorTestCases.forEach(({ desc, assumeHTML, expectHTML, edit, result }) => {
    describe(desc, () => {
      let document;
      let editor;

      beforeAll(() => {
        document = parser.parseFromString(assumeHTML, "text/html");
        editor = new Editor(document);
      });

      it(`performs ${desc}`, () => {
        const got = edit(document, editor);
        const want = result(document);
        expect(document.body.innerHTML).toEqual(expectHTML);
        expect(got).toEqualRange(want);
      });

      it(`reverts ${desc}`, () => {
        editor.undo();
        expect(document.body.innerHTML).toEqual(assumeHTML);
      });

      it(`repeats ${desc}`, () => {
        editor.redo();
        expect(document.body.innerHTML).toEqual(expectHTML);
      });
    });
  });
});

describe("editor alert", () => {
  const html = "<p></p>";
  let document;
  let editor;
  let bellSpy;

  beforeAll(() => {
    document = parser.parseFromString(html, "text/html");
    editor = new Editor(document);
    bellSpy = spy(editor, "bell");
  });

  it("beeps on empty undo stack", () => {
    editor.undo();
    assertSpyCalls(bellSpy, 1);
  });

  it("beeps on empty redo stack", () => {
    editor.redo();
    assertSpyCalls(bellSpy, 2);
  });
});
