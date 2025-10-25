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
    action: (document, editor) =>
      editor.strong([
        { node: document.querySelector("p").firstChild, index: 4 },
        { node: document.querySelector("p").firstChild, index: 7 },
      ]),
  },
  // {
  //   desc: "adding strong to left",
  //   html: "<p>JAN <strong>FEB</strong> MAR</p>",
  //   want: "<p><strong>JAN FEB</strong> MAR</p>",
  //   action: (document, editor) =>
  //     editor.strong([
  //       { node: document.querySelector("p").firstChild, index: 0 },
  //       { node: document.querySelector("strong").firstChild, index: 2 },
  //     ]),
  // },
];

describe("editor", () => {
  editorTestCases.forEach(({ desc, html, want, one, two, action }) => {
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
