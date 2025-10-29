import { beforeAll, describe, it } from "@std/testing/bdd";
import { DOMParser } from "@b-fuze/deno-dom";
import { expect } from "@std/expect";
import { Editor } from "./editor.js";
import { Range } from "./range.js";
import { Point } from "./point.js";

const parser = new DOMParser();

const editorTestCases = [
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

      it(`works ${desc}`, () => {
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
