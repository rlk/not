import { beforeAll, describe, it } from "@std/testing/bdd";
import { DOMParser } from "@b-fuze/deno-dom";
import { expect } from "@std/expect";
import { Editor } from "./editor.js";

const parser = new DOMParser();

const editorTestCases = [
  {
    desc: "to strong",
    html: "<p>JAN FEB MAR</p>",
    want: "<p>JAN <strong>FEB</strong> MAR</p>",
    start: (doc) => ({ node: doc.querySelector("p").firstChild, index: 4 }),
    end: (doc) => ({ node: doc.querySelector("p").firstChild, index: 7 }),
    func: (editor, range) => editor.strong(range),
  },
];

describe("editor", () => {
  editorTestCases.forEach(({ desc, html, want, start, end, func }) => {
    describe(desc, () => {
      let document;
      let editor;

      beforeAll(() => {
        document = parser.parseFromString(html, "text/html");
        editor = new Editor(document);
      });

      it(`makes the expected change ${desc}`, () => {
        func(editor, { start: start(document), end: end(document) });
        expect(document.body.innerHTML).toEqual(want);
      });

      it(`reverts the change ${desc}`, () => {
        editor.undo();
        expect(document.body.innerHTML).toEqual(html);
      });

      it(`repeats the expected change ${desc}`, () => {
        editor.redo();
        expect(document.body.innerHTML).toEqual(want);
      });
    });
  });
});
