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
    base: () => document.querySelector("p"),
    range: () => ({
      start: { node: document.querySelector("p").firstChild, index: 4 },
      end: { node: document.querySelector("p").firstChild, index: 7 },
    }),
    func: (editor, base, range) => editor.strong(base, range),
  },
];

describe("editor", () => {
  editorTestCases.forEach(({ desc, html, want, base, range, func }) => {
    describe(desc, () => {
      let editor;

      beforeAll(() => {
        globalThis.document = parser.parseFromString(html, "text/html");
        editor = new Editor(document);
      });

      it(`makes the expected change ${desc}`, () => {
        func(editor, base(), range());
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
