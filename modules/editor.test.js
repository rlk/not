import { beforeAll, describe, it } from "@std/testing/bdd";
import { assertSpyCalls, spy } from "@std/testing/mock";
import { DOMParser } from "@b-fuze/deno-dom";
import { expect } from "@std/expect";
import { Editor } from "./editor.js";
import { Range } from "./range.js";
import { Point } from "./point.js";

const parser = new DOMParser();

const editorTestCases = [
  {
    desc: "make code",
    html: "<p>JAN FEB MAR</p>",
    want: "<p>JAN <code>FEB</code> MAR</p>",
    action: (document, editor) =>
      editor.code(Range.from(
        Point.fromQueryIndexOffset(document, "p", 0, 4),
        Point.fromQueryIndexOffset(document, "p", 0, 7),
      )),
  },
  {
    desc: "make em",
    html: "<p>JAN FEB MAR</p>",
    want: "<p>JAN <em>FEB</em> MAR</p>",
    action: (document, editor) =>
      editor.em(Range.from(
        Point.fromQueryIndexOffset(document, "p", 0, 4),
        Point.fromQueryIndexOffset(document, "p", 0, 7),
      )),
  },
  {
    desc: "make strong",
    html: "<p>JAN FEB MAR</p>",
    want: "<p>JAN <strong>FEB</strong> MAR</p>",
    action: (document, editor) =>
      editor.strong(Range.from(
        Point.fromQueryIndexOffset(document, "p", 0, 4),
        Point.fromQueryIndexOffset(document, "p", 0, 7),
      )),
  },
  {
    desc: "unmake strong",
    html: "<p><strong>JAN FEB MAR</strong></p>",
    want: "<p><strong>JAN</strong> FEB <strong>MAR</strong></p>",
    action: (document, editor) =>
      editor.strong(Range.from(
        Point.fromQueryIndexOffset(document, "strong", 0, 3),
        Point.fromQueryIndexOffset(document, "strong", 0, 8),
      )),
  },
];

describe("editor", () => {
  editorTestCases.forEach(({ desc, html, want, action }) => {
    describe(desc, () => {
      let document;
      let editor;

      beforeAll(() => {
        document = parser.parseFromString(html, "text/html");
        editor = new Editor(document);
      });

      it(`performs ${desc}`, () => {
        action(document, editor);
        expect(document.body.innerHTML).toEqual(want);
      });

      it(`reverts ${desc}`, () => {
        editor.undo();
        expect(document.body.innerHTML).toEqual(html);
      });

      it(`repeats ${desc}`, () => {
        editor.redo();
        expect(document.body.innerHTML).toEqual(want);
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
