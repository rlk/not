// Copyright 2025 Robert Kooima
//
// This file is licensed under the MIT License; see LICENSE for details.

import { expect } from "@std/expect";
import { beforeAll, beforeEach, describe, it } from "@std/testing/bdd";
import { assertSpyCalls, spy } from "@std/testing/mock";
import { MockDataTransfer } from "./datatransfer.mock.js";
import {
  normalize,
  parseDocument,
  setParser,
  toEqualDocument,
} from "./document.js";
import { MockDOMParser } from "./document.mock.js";
import { Editor } from "./editor.js";
import { Point, toEqualPoint } from "./point.js";
import { Range, toEqualRange } from "./range.js";

setParser(new MockDOMParser());

expect.extend({
  toEqualDocument,
  toEqualRange,
  toEqualPoint,
});

const URL = "http://www.example.com";

const editorTestCases = [
  {
    desc: "insert",
    assumeHTML: "<p>JAN MAR</p>",
    expectHTML: "<p>JAN FEB MAR</p>",
    edit: (editor, range) => editor.insert(range, "FEB "),
    assumeRange: Range.at("p").atText(4).toText(4),
    expectRange: Range.at("p").atText(4).toText(8),
  },
  {
    desc: "delete",
    assumeHTML: "<p>JAN FEB MAR</p>",
    expectHTML: "<p>JAN MAR</p>",
    edit: (editor, range) => editor.delete(range),
    assumeRange: Range.at("p").atText(4).toText(8),
    expectRange: Range.at("p").atText(4).toText(4),
  },
  {
    desc: "paste at point",
    assumeHTML: "<p>JAN MAR</p>",
    expectHTML: "<p>JAN FEB MAR</p>",
    edit: (editor, range, data) => editor.paste(range, data),
    assumeRange: Range.at("p").atText(4).toText(4),
    expectRange: Range.at("p").atText(4).toText(8),
    clipboard: `FEB `,
  },
  {
    desc: "paste at selection",
    assumeHTML: "<p>JAN FEB</p>",
    expectHTML: "<p>!!! FEB</p>",
    edit: (editor, range, data) => editor.paste(range, data),
    assumeRange: Range.at("p").atText(0).toText(3),
    expectRange: Range.at("p").atText(0).toText(3),
    clipboard: `!!!`,
  },
  {
    desc: "cut",
    assumeHTML: "<p>JAN FEB</p>",
    expectHTML: "<p>FEB</p>",
    edit: (editor, range, data) => editor.cut(range, data),
    assumeRange: Range.at("p").atText(0).toText(4),
    expectRange: Range.at("p").atText(0),
    test: (data) => data.getData("text/html") === "JAN ",
  },
  {
    desc: "create child with no children",
    assumeHTML: `
      <ol>
        <li><p>JAN</p></li>
        <li><p>FEB</p></li>
      </ol>`,
    expectHTML: `
      <ol>
        <li><p>JAN</p>
          <ol>
            <li><p></p></li>
          </ol>
        </li>
        <li><p>FEB</p></li>
      </ol>`,
    edit: (editor, range) => editor.createChild(range, true),
    assumeRange: Range.at("ol > li"),
    expectRange: Range.at("ol > li > ol > li").toNext(),
  },
  {
    desc: "create child with children",
    assumeHTML: `
      <ol>
        <li><p>JAN</p>
          <ol>
            <li><p>1</p></li>
            <li><p>2</p></li>
          </ol>
        </li>
        <li><p>FEB</p></li>
      </ol>`,
    expectHTML: `
      <ol>
        <li><p>JAN</p>
          <ol>
            <li><p></p></li>
            <li><p>1</p></li>
            <li><p>2</p></li>
          </ol>
        </li>
        <li><p>FEB</p></li>
      </ol>`,
    edit: (editor, range) => editor.createChild(range, true),
    assumeRange: Range.at("ol > li"),
    expectRange: Range.at("ol > li > ol > li").toNext(),
  },
  {
    desc: "create child inline",
    assumeHTML: `
      <ol>
        <li><p>JAN</p></li>
        <li><p>FEB</p></li>
      </ol>`,
    expectHTML: `
      <ol>
        <li><p>JAN</p>
          <ol>
            <li><p></p></li>
          </ol>
        </li>
        <li><p>FEB</p></li>
      </ol>`,
    edit: (editor, range) => editor.createChild(range, false),
    assumeRange: Range.at("ol > li > p").atText(0).toText(3),
    expectRange: Range.at("ol > li > ol > li").toNext(),
  },
  {
    desc: "create sibling at point",
    assumeHTML: `
      <ol>
        <li><p>JAN</p></li>
        <li><p>FEB</p></li>
      </ol>`,
    expectHTML: `
      <ol>
        <li><p>JAN</p></li>
        <li><p></p></li>
        <li><p>FEB</p></li>
      </ol>`,
    edit: (editor, range) => editor.createSibling(range, true),
    assumeRange: Range.at("ol > li"),
    expectRange: Range.at("ol > li:nth-child(2)").toNext(),
  },
  {
    desc: "create sibling inline",
    assumeHTML: `
      <ol>
        <li><p>JAN</p></li>
        <li><p>FEB</p></li>
      </ol>`,
    expectHTML: `
      <ol>
        <li><p>JAN</p></li>
        <li><p></p></li>
        <li><p>FEB</p></li>
      </ol>`,
    edit: (editor, range) => editor.createSibling(range, false),
    assumeRange: Range.at("ol > li > p").atText(0).toText(3),
    expectRange: Range.at("ol > li:nth-child(2)").toNext(),
  },
  {
    desc: "create sibling of selection",
    assumeHTML: `
      <ol>
        <li><p>JAN</p></li>
        <li><p>FEB</p></li>
      </ol>`,
    expectHTML: `
      <ol>
        <li><p></p></li>
        <li><p>FEB</p></li>
      </ol>`,
    edit: (editor, range) => editor.createSibling(range, true),
    assumeRange: Range.at("ol > li").toNext(),
    expectRange: Range.at("ol > li").toNext(),
  },
  {
    desc: "create before",
    assumeHTML: `
      <ol>
        <li><p>JAN</p></li>
        <li><p>FEB</p></li>
      </ol>`,
    expectHTML: `
      <ol>
        <li><p></p></li>
        <li><p>JAN</p></li>
        <li><p>FEB</p></li>
      </ol>`,
    edit: (editor, range) => editor.createBefore(range, true),
    assumeRange: Range.at("ol > li"),
    expectRange: Range.at("ol > li").toNext(),
  },
  {
    desc: "create before inline",
    assumeHTML: `
      <ol>
        <li><p>JAN</p></li>
        <li><p>FEB</p></li>
      </ol>`,
    expectHTML: `
      <ol>
        <li><p></p></li>
        <li><p>JAN</p></li>
        <li><p>FEB</p></li>
      </ol>`,
    edit: (editor, range) => editor.createBefore(range, false),
    assumeRange: Range.at("ol > li > p").atText(0).toText(3),
    expectRange: Range.at("ol > li").toNext(),
  },
  {
    desc: "deleteBlock at point",
    assumeHTML: `
      <article>
        <ol>
          <li><p>JAN</p></li>
          <li><p>FEB</p></li>
        </ol>
      </article>`,
    expectHTML: `
      <article>
        <ol>
          <li><p>FEB</p></li>
        </ol>
      </article>`,
    edit: (editor, range) => editor.deleteBlock(range),
    assumeRange: Range.at("ol > li"),
    expectRange: Range.at("article"),
  },
  {
    desc: "deleteBlock selection",
    assumeHTML: `
      <article>
        <ol>
          <li><p>JAN</p></li>
          <li><p>FEB</p></li>
        </ol>
      </article>`,
    expectHTML: `
      <article>
        <ol>
          <li><p>FEB</p></li>
        </ol>
      </article>`,
    edit: (editor, range) => editor.deleteBlock(range),
    assumeRange: Range.at("ol > li").toNext(),
    expectRange: Range.at("article"),
  },
  {
    desc: "deleteBlock selection of all siblings",
    assumeHTML: `
      <ol>
        <li>
          <p>ABC</p>
          <ol>
            <li><p>JAN</p></li>
            <li><p>FEB</p></li>
            <li><p>MAR</p></li>
          </ol>
        </li>
      </ol>`,
    expectHTML: `
      <ol>
        <li>
          <p>ABC</p>
        </li>
      </ol>`,
    edit: (editor, range) => editor.deleteBlock(range),
    assumeRange: Range.at("ol > li > ol > li").toEnd(),
    expectRange: Range.at("ol > li"),
  },
  {
    desc: "pasteBlock at point",
    assumeHTML: `
      <ol>
        <li><p>JAN</p></li>
        <li><p>FEB</p></li>
      </ol>`,
    expectHTML: `
      <ol>
        <li><p>JAN</p></li>
        <li><p>!!!</p></li>
        <li><p>FEB</p></li>
      </ol>`,
    edit: (editor, range, data) => editor.pasteBlock(range, data),
    assumeRange: Range.at("ol > li"),
    expectRange: Range.at("ol > li:nth-child(2)").toNext(),
    clipboard: `<li><p>!!!</p></li>`,
  },
  {
    desc: "pasteBlock at selection",
    assumeHTML: `
      <ol>
        <li><p>JAN</p></li>
        <li><p>FEB</p></li>
      </ol>`,
    expectHTML: `
      <ol>
        <li><p>!!!</p></li>
        <li><p>FEB</p></li>
      </ol>`,
    edit: (editor, range, data) => editor.pasteBlock(range, data),
    assumeRange: Range.at("ol > li").toNext(),
    expectRange: Range.at("ol > li").toNext(),
    clipboard: `<li><p>!!!</p></li>`,
  },
  {
    desc: "cutBlock",
    assumeHTML: `
      <article>
        <ol>
          <li><p>JAN</p></li>
          <li><p>FEB</p></li>
        </ol>
      </article>`,
    expectHTML: `
      <article>
        <ol>
          <li><p>FEB</p></li>
        </ol>
      </article>`,
    edit: (editor, range, data) => editor.cutBlock(range, data),
    assumeRange: Range.at("ol > li").toNext(),
    expectRange: Range.at("article"),
    test: (data) => data.getData("text/html") === "<li><p>JAN</p></li>",
  },
  {
    desc: "make heading at point",
    assumeHTML: `
      <ol>
        <li><p>JAN</p></li>
        <li><p>FEB</p></li>
      </ol>`,
    expectHTML: `
      <ol>
        <li><p class=\"heading\">JAN</p></li>
        <li><p>FEB</p></li>
      </ol>`,
    edit: (editor, range) => editor.heading(range),
    assumeRange: Range.at("ol > li"),
    expectRange: Range.at("ol > li"),
  },
  {
    desc: "make heading of selection",
    assumeHTML: `
      <ol>
        <li><p>JAN</p></li>
        <li><p>FEB</p></li>
      </ol>`,
    expectHTML: `
      <ol>
        <li><p class=\"heading\">JAN</p></li>
        <li><p class=\"heading\">FEB</p></li>
      </ol>`,
    edit: (editor, range) => editor.heading(range),
    assumeRange: Range.at("ol > li").toEnd(),
    expectRange: Range.at("ol > li").toEnd(),
  },
  {
    desc: "make paragraph at point",
    assumeHTML: `
      <ol>
        <li><p class=\"heading\">JAN</p></li>
        <li><p class=\"heading\">FEB</p></li>
      </ol>`,
    expectHTML: `
      <ol>
        <li><p>JAN</p></li>
        <li><p class=\"heading\">FEB</p></li>
      </ol>`,
    edit: (editor, range) => editor.paragraph(range),
    assumeRange: Range.at("ol > li"),
    expectRange: Range.at("ol > li"),
  },
  {
    desc: "make paragraph of selection",
    assumeHTML: `
      <ol>
        <li><p class=\"heading\">JAN</p></li>
        <li><p class=\"heading\">FEB</p></li>
      </ol>`,
    expectHTML: `
      <ol>
        <li><p>JAN</p></li>
        <li><p>FEB</p></li>
      </ol>`,
    edit: (editor, range) => editor.paragraph(range),
    assumeRange: Range.at("ol > li").toEnd(),
    expectRange: Range.at("ol > li").toEnd(),
  },
  {
    desc: "make collapsed",
    assumeHTML: `
      <ol><li><p>JAN</p>
        <ol><li><p>FEB</p></li></ol>
      </li></ol>`,
    expectHTML: `
      <ol><li data-collapsed="true"><p>JAN</p>
        <ol><li><p>FEB</p></li></ol>
      </li></ol>`,
    edit: (editor, range) => editor.toggle(range),
    assumeRange: Range.at("ol > li"),
    expectRange: Range.at("ol > li"),
  },
  {
    desc: "make expanded",
    assumeHTML: `
      <ol><li data-collapsed="true"><p>JAN</p>
        <ol><li><p>FEB</p></li></ol>
      </li></ol>`,
    expectHTML: `
      <ol><li><p>JAN</p>
        <ol><li><p>FEB</p></li></ol>
      </li></ol>`,
    edit: (editor, range) => editor.toggle(range),
    assumeRange: Range.at("ol > li"),
    expectRange: Range.at("ol > li"),
  },
  {
    desc: "make collapsed in text",
    assumeHTML: `
      <ol><li><p>JAN</p>
        <ol><li><p>FEB</p></li></ol>
      </li></ol>`,
    expectHTML: `
      <ol><li data-collapsed="true"><p>JAN</p>
        <ol><li><p>FEB</p></li></ol>
      </li></ol>`,
    edit: (editor, range) => editor.toggle(range),
    assumeRange: Range.at("p").atText(1).toText(2),
    expectRange: Range.at("p").atText(1).toText(2),
  },
  {
    desc: "make collapsed range",
    assumeHTML: `
      <ol>
        <li><p>JAN</p></li>
        <li><p>FEB</p></li>
        <li><p>MAR</p></li>
      </ol>`,
    expectHTML: `
      <ol>
        <li data-collapsed="true"><p>JAN</p></li>
        <li data-collapsed="true"><p>FEB</p></li>
        <li><p>MAR</p></li>
      </ol>`,
    edit: (editor, range) => editor.toggle(range),
    assumeRange: Range.at("ol > li").toNext().toNext(),
    expectRange: Range.at("ol > li").toNext().toNext(),
  },
  {
    desc: "make table",
    assumeHTML: `
      <ol><li><p>JAN</p>
        <ol><li><p>FEB</p></li></ol>
      </li></ol>`,
    expectHTML: `
      <ol class="table"><li><p>JAN</p>
        <ol><li><p>FEB</p></li></ol>
      </li></ol>`,
    edit: (editor, range) => editor.table(range),
    assumeRange: Range.at("ol > li"),
    expectRange: Range.at("ol > li"),
  },
  {
    desc: "make ordered",
    assumeHTML: `
      <ol class="unordered">
        <li><p>JAN</p>
          <ol class="unordered">
            <li><p>FEB</p></li>
          </ol>
        </li>
      </ol>`,
    expectHTML: `
      <ol>
        <li><p>JAN</p>
          <ol class="unordered">
            <li><p>FEB</p></li>
          </ol>
        </li>
      </ol>`,
    edit: (editor, range) => editor.ordered(range),
    assumeRange: Range.at("ol > li"),
    expectRange: Range.at("ol > li"),
  },
  {
    desc: "make unordered",
    assumeHTML: `
      <ol><li><p>JAN</p>
        <ol><li><p>FEB</p></li></ol>
      </li></ol>`,
    expectHTML: `
      <ol class="unordered"><li><p>JAN</p>
        <ol><li><p>FEB</p></li></ol>
      </li></ol>`,
    edit: (editor, range) => editor.unordered(range),
    assumeRange: Range.at("ol > li"),
    expectRange: Range.at("ol > li"),
  },
  {
    desc: "make unordered deep",
    assumeHTML: `
      <ol><li><p>JAN</p>
        <ol><li><p>FEB</p></li></ol>
      </li></ol>`,
    expectHTML: `
      <ol class="unordered"><li><p>JAN</p>
        <ol class="unordered"><li><p>FEB</p></li></ol>
      </li></ol>`,
    edit: (editor, range) => editor.unordered(range, true, true),
    assumeRange: Range.at("ol > li"),
    expectRange: Range.at("ol > li"),
  },
  {
    desc: "make flat",
    assumeHTML: `
      <ol><li><p>JAN</p>
        <ol><li><p>FEB</p></li></ol>
      </li></ol>`,
    expectHTML: `
      <ol class="flat"><li><p>JAN</p>
        <ol><li><p>FEB</p></li></ol>
      </li></ol>`,
    edit: (editor, range) => editor.flat(range),
    assumeRange: Range.at("ol > li"),
    expectRange: Range.at("ol > li"),
  },
  {
    desc: "make flat in text",
    assumeHTML: `
      <ol><li><p>JAN</p>
        <ol><li><p>FEB</p></li></ol>
      </li></ol>`,
    expectHTML: `
      <ol class="flat"><li><p>JAN</p>
        <ol><li><p>FEB</p></li></ol>
      </li></ol>`,
    edit: (editor, range) => editor.flat(range),
    assumeRange: Range.at("ol > li > p").atText(0).toText(3),
    expectRange: Range.at("ol > li > p").atText(0).toText(3),
  },
  {
    desc: "make a",
    assumeHTML: `<p>JAN FEB MAR</p>`,
    expectHTML: `<p>JAN <a target='_blank' href='${URL}'/>FEB</a> MAR</p>`,
    edit: (editor, range) => editor.a(range),
    assumeRange: Range.at("p").atText(4).toText(7),
    expectRange: Range.at("a").atText(0).to("p").toText(0, 2),
  },
  {
    desc: "make mark",
    assumeHTML: `<p>JAN FEB MAR</p>`,
    expectHTML: `<p>JAN <mark>FEB</mark> MAR</p>`,
    edit: (editor, range) => editor.mark(range),
    assumeRange: Range.at("p").atText(4).toText(7),
    expectRange: Range.at("mark").atText(0).to("p").toText(0, 2),
  },
  {
    desc: "make b",
    assumeHTML: `<p>JAN FEB MAR</p>`,
    expectHTML: `<p>JAN <b>FEB</b> MAR</p>`,
    edit: (editor, range) => editor.b(range),
    assumeRange: Range.at("p").atText(4).toText(7),
    expectRange: Range.at("b").atText(0).to("p").toText(0, 2),
  },
  {
    desc: "make i",
    assumeHTML: `<p>JAN FEB MAR</p>`,
    expectHTML: `<p>JAN <i>FEB</i> MAR</p>`,
    edit: (editor, range) => editor.i(range),
    assumeRange: Range.at("p").atText(4).toText(7),
    expectRange: Range.at("i").atText(0).to("p").toText(0, 2),
  },
  {
    desc: "make u",
    assumeHTML: `<p>JAN FEB MAR</p>`,
    expectHTML: `<p>JAN <u>FEB</u> MAR</p>`,
    edit: (editor, range) => editor.u(range),
    assumeRange: Range.at("p").atText(4).toText(7),
    expectRange: Range.at("u").atText(0).to("p").toText(0, 2),
  },
  {
    desc: "make s",
    assumeHTML: `<p>JAN FEB MAR</p>`,
    expectHTML: `<p>JAN <s>FEB</s> MAR</p>`,
    edit: (editor, range) => editor.s(range),
    assumeRange: Range.at("p").atText(4).toText(7),
    expectRange: Range.at("s").atText(0).to("p").toText(0, 2),
  },
  {
    desc: "make sub",
    assumeHTML: `<p>JAN FEB MAR</p>`,
    expectHTML: `<p>JAN <sub>FEB</sub> MAR</p>`,
    edit: (editor, range) => editor.sub(range),
    assumeRange: Range.at("p").atText(4).toText(7),
    expectRange: Range.at("sub").atText(0).to("p").toText(0, 2),
  },
  {
    desc: "make sup",
    assumeHTML: `<p>JAN FEB MAR</p>`,
    expectHTML: `<p>JAN <sup>FEB</sup> MAR</p>`,
    edit: (editor, range) => editor.sup(range),
    assumeRange: Range.at("p").atText(4).toText(7),
    expectRange: Range.at("sup").atText(0).to("p").toText(0, 2),
  },
  {
    desc: "make code",
    assumeHTML: `<p>JAN FEB MAR</p>`,
    expectHTML: `<p>JAN <code>FEB</code> MAR</p>`,
    edit: (editor, range) => editor.code(range),
    assumeRange: Range.at("p").atText(4).toText(7),
    expectRange: Range.at("code").atText(0).to("p").toText(0, 2),
  },
  {
    desc: "unmake b",
    assumeHTML: `<p><b>JAN FEB MAR</b></p>`,
    expectHTML: `<p><b>JAN</b> FEB <b>MAR</b></p>`,
    edit: (editor, range) => editor.b(range),
    assumeRange: Range.at("b").atText(3).toText(8),
    expectRange: Range.at("p").atText(0, 1).to("b:nth-child(2)").toText(),
  },
  {
    desc: "attribute",
    assumeHTML: `<p><a href="foo">JAN</a></p>`,
    expectHTML: `<p><a href="bar">JAN</a></p>`,
    edit: (editor, range) =>
      editor.attribute(range, range.at.reference, "href", "bar"),
    assumeRange: Range.at("a"),
    expectRange: Range.at("a"),
  },
];

describe("editor", () => {
  editorTestCases.forEach(
    (
      {
        desc,
        assumeHTML,
        expectHTML,
        edit,
        assumeRange,
        expectRange,
        clipboard,
        test,
      },
    ) => {
      describe(desc, () => {
        let assumeDocument;
        let expectDocument;
        let document;
        let editor;
        let data;

        beforeAll(() => {
          assumeDocument = parseDocument(assumeHTML);
          expectDocument = parseDocument(expectHTML);
          document = parseDocument(assumeHTML);
          editor = new Editor(document);
          data = MockDataTransfer.withHTML(clipboard);
        });

        it(`performs ${desc}`, () => {
          const got = edit(editor, assumeRange.in(document), data);
          expect(document).toEqualDocument(expectDocument);
          expect(got).toEqualRange(expectRange.in(expectDocument));
        });

        it(`reverts ${desc}`, () => {
          const got = editor.undo();
          expect(document).toEqualDocument(assumeDocument);
          expect(got.getUndoRange()).toEqualRange(
            assumeRange.in(assumeDocument),
          );
        });

        it(`repeats ${desc}`, () => {
          const got = editor.redo();
          expect(document).toEqualDocument(expectDocument);
          expect(got.getRedoRange()).toEqualRange(
            expectRange.in(expectDocument),
          );
        });

        if (test) {
          it(`checks ${desc}`, () => {
            expect(test(data)).toBeTruthy();
          });
        }
      });
    },
  );
});

const editorTestThrowingCases = [
  {
    desc: "create child",
    assumeHTML: `
      <ol>
        <li><p>JAN</p></li>
        <li><p>FEB</p></li>
      </ol>`,
    edit: (editor, range) => editor.createChild(range, true),
    assumeRange: Range.at("ol > li > p"),
    expectMatch: /Can't/,
  },
  {
    desc: "create sibling",
    assumeHTML: `
      <ol>
        <li><p>JAN</p></li>
        <li><p>FEB</p></li>
      </ol>`,
    edit: (editor, range) => editor.createSibling(range, true),
    assumeRange: Range.at("ol > li > p"),
    expectMatch: /Can't/,
  },
  {
    desc: "create before",
    assumeHTML: `
      <article>
        <p>JAN</p>
      </article>`,
    edit: (editor, range) => editor.createBefore(range, true),
    assumeRange: Range.at("article > p"),
    expectMatch: /Can't/,
  },
  {
    desc: "delete block",
    assumeHTML: `
      <ol>
        <li><p>JAN</p></li>
        <li><p>FEB</p></li>
      </ol>`,
    edit: (editor, range) => editor.deleteBlock(range, true),
    assumeRange: Range.at("ol > li > p"),
    expectMatch: /Can't/,
  },
  {
    desc: "paste block",
    assumeHTML: `
      <ol>
        <li><p>JAN</p></li>
        <li><p>FEB</p></li>
      </ol>`,
    edit: (editor, range) => editor.pasteBlock(range, true),
    assumeRange: Range.at("ol > li > p"),
    expectMatch: /Can't/,
  },
];

describe("editor", () => {
  editorTestThrowingCases.forEach(
    ({ desc, assumeHTML, edit, assumeRange, expectMatch }) => {
      describe(desc, () => {
        let document;
        let editor;

        beforeAll(() => {
          document = parseDocument(assumeHTML);
          editor = new Editor(document);
        });

        it(`throws ${desc}`, () => {
          expect(() => edit(editor, assumeRange.in(document)))
            .toThrow(expectMatch);
        });
      });
    },
  );
});

describe("editor merges commands", () => {
  const html = "<p>JAN FEB</p>";
  let document;
  let editor;
  let text;

  beforeAll(() => {
    document = parseDocument(html);
    editor = new Editor(document);
    text = document.body.firstChild.firstChild;
  });

  it("takes a first insert", () => {
    editor.insert(Range.of(Point.of(7, text)), " MAR");
    expect(document.body.innerHTML).toEqual("<p>JAN FEB MAR</p>");
  });

  it("takes a second insert", () => {
    editor.insert(Range.of(Point.of(11, text)), " APR");
    expect(document.body.innerHTML).toEqual("<p>JAN FEB MAR APR</p>");
  });

  it("undoes both at once", () => {
    const command = editor.undo();
    expect(document.body.innerHTML).toEqual("<p>JAN FEB</p>");
    expect(command.getUndoRange()).toEqualRange(
      Range.of(Point.of(7, text)),
    );
  });

  it("redoes both at once", () => {
    const command = editor.redo();
    expect(document.body.innerHTML).toEqual("<p>JAN FEB MAR APR</p>");
    expect(command.getRedoRange()).toEqualRange(
      Range.of(Point.of(7, text), Point.of(15, text)),
    );
  });
});

describe("editor doesn't merge commands", () => {
  const html = "<p>JAN FEB</p>";
  let document;
  let editor;
  let text;

  beforeAll(() => {
    document = parseDocument(html);
    editor = new Editor(document);
    text = document.body.firstChild.firstChild;
  });

  it("takes a first insert", () => {
    editor.insert(Range.of(Point.of(7, text)), " MAR");
    expect(document.body.innerHTML).toEqual("<p>JAN FEB MAR</p>");
  });

  it("takes a second insert", () => {
    editor.insert(Range.of(Point.of(7, text)), " !!!");
    expect(document.body.innerHTML).toEqual("<p>JAN FEB !!! MAR</p>");
  });

  it("undoes only one", () => {
    const command = editor.undo();
    expect(document.body.innerHTML).toEqual("<p>JAN FEB MAR</p>");
    expect(command.getUndoRange()).toEqualRange(
      Range.of(Point.of(7, text)),
    );
  });

  it("redoes both at once", () => {
    const command = editor.redo();
    expect(document.body.innerHTML).toEqual("<p>JAN FEB !!! MAR</p>");
    expect(command.getRedoRange()).toEqualRange(
      Range.of(Point.of(7, text), Point.of(11, text)),
    );
  });
});

describe("editor alert", () => {
  const html = "<p></p>";
  let document;
  let editor;
  let bellSpy;

  beforeAll(() => {
    document = parseDocument(html);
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

  it("purges the stacks", () => {
    editor.undoStack = [1, 2, 3];
    editor.redoStack = [4, 5, 6];

    editor.refresh();

    expect(editor.undoStack.length).toBe(0);
    expect(editor.redoStack.length).toBe(0);
  });
});

describe("editor moves", () => {
  const html = `
    <article id="A"><p>A</p>
      <ol>
        <li id="B"><p>B</p>
          <ol>
            <li id="C"><p>C</p>
              <ol>
                <li id="D"><p>D</p></li>
                <li id="E"><p>E</p></li>
                <li id="F"><p>F</p></li>
              </ol>
            </li>
            <li id="G"><p>G</p>
              <ol>
                <li id="H"><p>H</p></li>
                <li id="I"><p>I</p></li>
                <li id="J"><p>J</p></li>
              </ol>
            </li>
          </ol>
        </li>
      </ol>
    </article>
  `;

  const htmlAfter = (func) => {
    func(editor);
    return normalize(document.body, true).outerHTML;
  };

  let document;
  let editor;

  beforeEach(() => {
    document = parseDocument(html);
    editor = new Editor(document);
  });

  it("moves zero", () => {
    expect(htmlAfter((editor) => {
      return editor.move(Range.at("#H").in(document), 0);
    })).toMatch(/A.*B.*C.*D.*E.*F.*G.*H.*I.*J/);
  });

  it("moves negative", () => {
    expect(htmlAfter((editor) => {
      return editor.move(Range.at("#H").in(document), -1);
    })).toMatch(/A.*B.*C.*D.*E.*F.*H.*G.*I.*J/);
  });

  it("moves positive", () => {
    expect(htmlAfter((editor) => {
      return editor.move(Range.at("#H").in(document), +1);
    })).toMatch(/A.*B.*C.*D.*E.*F.*G.*I.*H.*J/);
  });

  it("moves up", () => {
    expect(htmlAfter((editor) => {
      return editor.moveUp(Range.at("#H").in(document));
    })).toMatch(/A.*B.*C.*D.*E.*F.*H.*G.*I.*J/);
  });

  it("moves down", () => {
    expect(htmlAfter((editor) => {
      return editor.moveDown(Range.at("#H").in(document));
    })).toMatch(/A.*B.*C.*D.*E.*F.*G.*I.*H.*J/);
  });

  it("moves previous", () => {
    expect(htmlAfter((editor) => {
      return editor.movePrevious(Range.at("#G").in(document));
    })).toMatch(/A.*B.*G.*H.*I.*J.*C.*D.*E.*F/);
  });

  it("moves next", () => {
    expect(htmlAfter((editor) => {
      return editor.moveNext(Range.at("#C").in(document));
    })).toMatch(/A.*B.*G.*H.*I.*J.*C.*D.*E.*F/);
  });

  it("doesn't move first child previous", () => {
    expect(htmlAfter((editor) => {
      return editor.movePrevious(Range.at("#D").in(document));
    })).toMatch(/A.*B.*C.*D.*E.*F.*G.*H.*I.*J/);
  });

  it("doesn't move last child next", () => {
    expect(htmlAfter((editor) => {
      return editor.moveNext(Range.at("#F").in(document));
    })).toMatch(/A.*B.*C.*D.*E.*F.*G.*H.*I.*J/);
  });
});
