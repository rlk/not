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

function testEditor(
  { assumeHTML, expectHTML, edit, assumeRange, expectRange, clipboard },
) {
  const assumeDocument = parseDocument(assumeHTML);
  const expectDocument = parseDocument(expectHTML);
  const document = normalize(parseDocument(assumeHTML));
  const editor = new Editor(document);
  const data = MockDataTransfer.withHTML(clipboard);

  it("works", () => {
    const got = edit(editor, assumeRange.in(document), data);
    expect(document).toEqualDocument(expectDocument);
    expect(got).toEqualRange(expectRange.in(document));
  });

  it("reverts", () => {
    const got = editor.undo();
    expect(document).toEqualDocument(assumeDocument);
    expect(got.getUndoRange()).toEqualRange(assumeRange.in(document));
  });

  it("repeats", () => {
    const got = editor.redo();
    expect(document).toEqualDocument(expectDocument);
    expect(got.getRedoRange()).toEqualRange(expectRange.in(document));
  });
}

function testEditorThrows({ assumeHTML, edit, assumeRange, expectThrow }) {
  const document = parseDocument(assumeHTML);
  const editor = new Editor(document);

  it("throws", () => {
    expect(() => edit(editor, assumeRange.in(document)))
      .toThrow(expectThrow);
  });
}

describe("insert", () =>
  testEditor({
    assumeHTML: "<p>JAN MAR</p>",
    expectHTML: "<p>JAN FEB MAR</p>",
    edit: (editor, range) => editor.insert(range, "FEB "),
    assumeRange: Range.at("p").atText(4).toText(4),
    expectRange: Range.at("p").atText(4).toText(8),
  }));

describe("delete", () =>
  testEditor({
    assumeHTML: "<p>JAN FEB MAR</p>",
    expectHTML: "<p>JAN MAR</p>",
    edit: (editor, range) => editor.delete(range),
    assumeRange: Range.at("p").atText(4).toText(8),
    expectRange: Range.at("p").atText(4).toText(4),
  }));

describe("paste at point", () =>
  testEditor({
    assumeHTML: "<p>JAN MAR</p>",
    expectHTML: "<p>JAN FEB MAR</p>",
    edit: (editor, range, data) => editor.paste(range, data),
    assumeRange: Range.at("p").atText(4).toText(4),
    expectRange: Range.at("p").atText(4).toText(8),
    clipboard: `FEB `,
  }));

describe("paste at selection", () =>
  testEditor({
    assumeHTML: "<p>JAN FEB</p>",
    expectHTML: "<p>!!! FEB</p>",
    edit: (editor, range, data) => editor.paste(range, data),
    assumeRange: Range.at("p").atText(0).toText(3),
    expectRange: Range.at("p").atText(0).toText(3),
    clipboard: `!!!`,
  }));

describe("cut", () =>
  testEditor({
    assumeHTML: "<p>JAN FEB</p>",
    expectHTML: "<p>FEB</p>",
    edit: (editor, range, data) => editor.cut(range, data),
    assumeRange: Range.at("p").atText(0).toText(4),
    expectRange: Range.at("p").atText(0),
  }));

describe("create child with no children", () =>
  testEditor({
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
  }));

describe("create child with children", () =>
  testEditor({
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
  }));

describe("create child inline", () =>
  testEditor({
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
  }));

describe("create sibling at point", () =>
  testEditor({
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
  }));

describe("create sibling inline", () =>
  testEditor({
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
  }));

describe("create sibling of selection", () =>
  testEditor({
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
  }));

describe("create before", () =>
  testEditor({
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
  }));

describe("create before inline", () =>
  testEditor({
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
  }));

describe("deleteBlock at point", () =>
  testEditor({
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
  }));

describe("deleteBlock selection", () =>
  testEditor({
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
  }));

describe("deleteBlock selection of all siblings", () =>
  testEditor({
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
  }));

describe("pasteBlock at point", () =>
  testEditor({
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
  }));

describe("pasteBlock at selection", () =>
  testEditor({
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
  }));

describe("cutBlock", () =>
  testEditor({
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
  }));

describe("make heading at point", () =>
  testEditor({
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
  }));

describe("make heading of selection", () =>
  testEditor({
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
  }));

describe("make paragraph at point", () =>
  testEditor({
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
  }));

describe("make paragraph of selection", () =>
  testEditor({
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
  }));

describe("make collapsed", () =>
  testEditor({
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
  }));

describe("make expanded", () =>
  testEditor({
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
  }));

describe("make collapsed in text", () =>
  testEditor({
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
  }));

describe("make collapsed range", () =>
  testEditor({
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
  }));

describe("make table", () =>
  testEditor({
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
  }));

describe("make ordered", () =>
  testEditor({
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
  }));

describe("make unordered", () =>
  testEditor({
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
  }));

describe("make unordered deep", () =>
  testEditor({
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
  }));

describe("make flat", () =>
  testEditor({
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
  }));

describe("make flat in text", () =>
  testEditor({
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
  }));

describe("make a", () =>
  testEditor({
    assumeHTML: `<p>JAN FEB MAR</p>`,
    expectHTML: `<p>JAN <a target='_blank' href='${URL}'/>FEB</a> MAR</p>`,
    edit: (editor, range) => editor.a(range),
    assumeRange: Range.at("p").atText(4).toText(7),
    expectRange: Range.at("a").atText(0).toText(3),
  }));

describe("make output", () =>
  testEditor({
    assumeHTML: `<p>JAN FEB MAR</p>`,
    expectHTML: `<p>JAN <output data-expr="FEB">FEB</output> MAR</p>`,
    edit: (editor, range) => editor.output(range),
    assumeRange: Range.at("p").atText(4).toText(7),
    expectRange: Range.at("output").atText(0).toText(3),
  }));

describe("make mark", () =>
  testEditor({
    assumeHTML: `<p>JAN FEB MAR</p>`,
    expectHTML: `<p>JAN <mark>FEB</mark> MAR</p>`,
    edit: (editor, range) => editor.mark(range),
    assumeRange: Range.at("p").atText(4).toText(7),
    expectRange: Range.at("mark").atText(0).toText(3),
  }));

describe("make b", () =>
  testEditor({
    assumeHTML: `<p>JAN FEB MAR</p>`,
    expectHTML: `<p>JAN <b>FEB</b> MAR</p>`,
    edit: (editor, range) => editor.b(range),
    assumeRange: Range.at("p").atText(4).toText(7),
    expectRange: Range.at("b").atText(0).toText(3),
  }));

describe("make i", () =>
  testEditor({
    assumeHTML: `<p>JAN FEB MAR</p>`,
    expectHTML: `<p>JAN <i>FEB</i> MAR</p>`,
    edit: (editor, range) => editor.i(range),
    assumeRange: Range.at("p").atText(4).toText(7),
    expectRange: Range.at("i").atText(0).toText(3),
  }));

describe("make u", () =>
  testEditor({
    assumeHTML: `<p>JAN FEB MAR</p>`,
    expectHTML: `<p>JAN <u>FEB</u> MAR</p>`,
    edit: (editor, range) => editor.u(range),
    assumeRange: Range.at("p").atText(4).toText(7),
    expectRange: Range.at("u").atText(0).toText(3),
  }));

describe("make s", () =>
  testEditor({
    assumeHTML: `<p>JAN FEB MAR</p>`,
    expectHTML: `<p>JAN <s>FEB</s> MAR</p>`,
    edit: (editor, range) => editor.s(range),
    assumeRange: Range.at("p").atText(4).toText(7),
    expectRange: Range.at("s").atText(0).toText(3),
  }));

describe("make sub", () =>
  testEditor({
    assumeHTML: `<p>JAN FEB MAR</p>`,
    expectHTML: `<p>JAN <sub>FEB</sub> MAR</p>`,
    edit: (editor, range) => editor.sub(range),
    assumeRange: Range.at("p").atText(4).toText(7),
    expectRange: Range.at("sub").atText(0).toText(3),
  }));

describe("make sup", () =>
  testEditor({
    assumeHTML: `<p>JAN FEB MAR</p>`,
    expectHTML: `<p>JAN <sup>FEB</sup> MAR</p>`,
    edit: (editor, range) => editor.sup(range),
    assumeRange: Range.at("p").atText(4).toText(7),
    expectRange: Range.at("sup").atText(0).toText(3),
  }));

describe("make code", () =>
  testEditor({
    assumeHTML: `<p>JAN FEB MAR</p>`,
    expectHTML: `<p>JAN <code>FEB</code> MAR</p>`,
    edit: (editor, range) => editor.code(range),
    assumeRange: Range.at("p").atText(4).toText(7),
    expectRange: Range.at("code").atText(0).toText(3),
  }));

describe("unmake b", () =>
  testEditor({
    assumeHTML: `<p><b>JAN FEB MAR</b></p>`,
    expectHTML: `<p><b>JAN</b> FEB <b>MAR</b></p>`,
    edit: (editor, range) => editor.b(range),
    assumeRange: Range.at("b").atText(3).toText(8),
    expectRange: Range.at("p").atText(0, 1).toText(5, 1),
  }));

describe("attribute", () =>
  testEditor({
    assumeHTML: `<p><a href="foo">JAN</a></p>`,
    expectHTML: `<p><a href="bar">JAN</a></p>`,
    edit: (editor, range) =>
      editor.attribute(range, range.at.reference, "href", "bar"),
    assumeRange: Range.at("a"),
    expectRange: Range.at("a"),
  }));

describe("create child", () =>
  testEditorThrows({
    assumeHTML: `
      <ol>
        <li><p>JAN</p></li>
        <li><p>FEB</p></li>
      </ol>`,
    edit: (editor, range) => editor.createChild(range, true),
    assumeRange: Range.at("ol > li > p"),
    expectMatch: /Can't/,
  }));

describe("create sibling", () =>
  testEditorThrows({
    assumeHTML: `
      <ol>
        <li><p>JAN</p></li>
        <li><p>FEB</p></li>
      </ol>`,
    edit: (editor, range) => editor.createSibling(range, true),
    assumeRange: Range.at("ol > li > p"),
    expectMatch: /Can't/,
  }));

describe("create before", () =>
  testEditorThrows({
    assumeHTML: `
      <article>
        <p>JAN</p>
      </article>`,
    edit: (editor, range) => editor.createBefore(range, true),
    assumeRange: Range.at("article > p"),
    expectMatch: /Can't/,
  }));

describe("delete block", () =>
  testEditorThrows({
    assumeHTML: `
      <ol>
        <li><p>JAN</p></li>
        <li><p>FEB</p></li>
      </ol>`,
    edit: (editor, range) => editor.deleteBlock(range, true),
    assumeRange: Range.at("ol > li > p"),
    expectMatch: /Can't/,
  }));

describe("paste block", () =>
  testEditorThrows({
    assumeHTML: `
      <ol>
        <li><p>JAN</p></li>
        <li><p>FEB</p></li>
      </ol>`,
    edit: (editor, range) => editor.pasteBlock(range, true),
    assumeRange: Range.at("ol > li > p"),
    expectMatch: /Can't/,
  }));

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

describe("editor does not command", () => {
  it("empty style", () => {
    const html = "<p>JAN FEB</p>";
    const document = parseDocument(html);
    const editor = new Editor(document);
    const text = document.body.firstChild.firstChild;

    editor.b(Range.at(Point.of(4, text)));
    expect(document.body.innerHTML).toEqual(html);
    expect(editor.undo()).toBeUndefined();
  });

  it("empty unstyle", () => {
    const html = "<p><b>JAN</b> FEB</p>";
    const document = parseDocument(html);
    const editor = new Editor(document);
    const text = document.body.firstChild.firstChild.firstChild;

    editor.b(Range.at(Point.of(4, text)));
    expect(document.body.innerHTML).toEqual(html);
    expect(editor.undo()).toBeUndefined();
  });
});

describe("editor does not merge commands", () => {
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

describe("alert", () => {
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

describe("block moves", () => {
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
