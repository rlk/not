// Copyright 2025 Robert Kooima
//
// This file is licensed under the MIT License; see LICENSE for details.

import { expect } from "@std/expect";
import { beforeEach, describe, it } from "@std/testing/bdd";
import { parseDocument, setParser } from "./document.js";
import { MockDOMParser } from "./document.mock.js";
import { editableSelector } from "./document.js";
import { Range, toEqualRange } from "./range.js";
import { Selection } from "./selection.js";

setParser(new MockDOMParser());

expect.extend({
  toEqualRange,
});

describe("Selection", () => {
  const html = `
    <main>
      <article id="root">
        <p>root</p>
        <ol>
          <li id="a"><p>a</p>
            <ol>
              <li id="aa"><p>aa</p></li>
              <li id="ab"><p>ab</p></li>
              <li id="ac"><p>ac</p></li>
            </ol>
          </li>
          <li id="b"><p>b</p>
            <ol>
              <li id="ba"><p>ba</p></li>
              <li id="bb"><p>bb</p></li>
              <li id="bc"><p>bc</p></li>
            </ol>
          </li>
          <li id="c"><p>c</p>
            <ol>
              <li id="ca"><p>ca</p></li>
              <li id="cb"><p>cb</p></li>
              <li id="cc"><p>cc</p></li>
              <p id="xx"></p>
            </ol>
          </li>
          <li id="e"><p>e</p></li>
        </ol>
      </article>
    </main>
  `;
  let document;
  let selection;
  let scrollOptions;

  beforeEach(() => {
    document = parseDocument(html);
    selection = new Selection(document);
    scrollOptions = undefined;

    Array.from(document.querySelectorAll(editableSelector)).forEach((e) => {
      e.focus = function () {};
      e.blur = function () {};
      e.scrollIntoView = function (options) {
        scrollOptions = options;
      };
    });
  });

  it("moves to previous", () => {
    expect(selection.movePrevious(Range.at("#b").in(document)))
      .toEqualRange(Range.at("#ac").in(document));
  });

  it("moves to previous sibling", () => {
    expect(selection.movePreviousSibling(Range.at("#ab").in(document)))
      .toEqualRange(Range.at("#aa").in(document));
  });

  it("moves to previous cousin", () => {
    expect(selection.movePreviousCousin(Range.at("#bb").in(document)))
      .toEqualRange(Range.at("#ab").in(document));
  });

  it("moves to first sibling", () => {
    expect(selection.moveFirstSibling(Range.at("#ac").in(document)))
      .toEqualRange(Range.at("#aa").in(document));
  });

  it("moves to next", () => {
    expect(selection.moveNext(Range.at("#ac").in(document)))
      .toEqualRange(Range.at("#b").in(document));
  });

  it("moves to next sibling", () => {
    expect(selection.moveNextSibling(Range.at("#aa").in(document)))
      .toEqualRange(Range.at("#ab").in(document));
  });

  it("moves to next cousin", () => {
    expect(selection.moveNextCousin(Range.at("#ab").in(document)))
      .toEqualRange(Range.at("#bb").in(document));
  });

  it("moves to last sibling", () => {
    expect(selection.moveLastSibling(Range.at("#aa").in(document)))
      .toEqualRange(Range.at("#ac").in(document));
  });

  it("move to next cousin fallback", () => {
    expect(selection.moveNextCousin(Range.at("#ca").in(document)))
      .toEqualRange(Range.at("#cb").in(document));
  });

  it("moves to parent", () => {
    expect(selection.moveParent(Range.at("#ab").in(document)))
      .toEqualRange(Range.at("#a").in(document));
  });

  it("moves to end child", () => {
    expect(selection.moveLastChild(Range.at("#a").in(document)))
      .toEqualRange(Range.at("#ac").in(document));
  });

  it("moves to end sibling", () => {
    expect(selection.moveLastChild(Range.at("#aa").in(document)))
      .toEqualRange(Range.at("#ac").in(document));
  });

  it("deselects up", () => {
    expect(selection.movePreviousSibling(Range.at("#aa").to("#ac").in(document)))
      .toEqualRange(Range.at("#aa").in(document));
  });

  it("deselects down", () => {
    expect(selection.moveNextSibling(Range.at("#aa").to("#ac").in(document)))
      .toEqualRange(Range.at("#ab").in(document));
  });

  it("selects up", () => {
    expect(selection.selectPreviousSibling(Range.at("#ab").in(document)))
      .toEqualRange(Range.at("#ab").to("#ac").in(document));
  });

  it("selects down", () => {
    expect(selection.selectNextSibling(Range.at("#aa").in(document)))
      .toEqualRange(Range.at("#aa").to("#ab").in(document));
  });

  it("extends selection up", () => {
    expect(selection.selectPreviousSibling(Range.at("#ab").to("#ac").in(document)))
      .toEqualRange(Range.at("#aa").to("#ac").in(document));
  });

  it("extends selection down", () => {
    expect(selection.selectNextSibling(Range.at("#aa").to("#ab").in(document)))
      .toEqualRange(Range.at("#aa").to("#ac").in(document));
  });

  it("does not move home from the root", () => {
    expect(selection.moveParent(Range.at("#root").in(document)))
      .toEqualRange(Range.at("#root").in(document));
  });

  it("does not move prevous past the start", () => {
    expect(selection.movePreviousSibling(Range.at("#root").in(document)))
      .toEqualRange(Range.at("#root").in(document));
  });

  it("does not move next past the end", () => {
    expect(selection.moveNextSibling(Range.at("#e").in(document)))
      .toEqualRange(Range.at("#e").in(document));
  });

  it("does not extend selection previous", () => {
    expect(selection.selectPreviousSibling(Range.at("#aa").to("#ab").in(document)))
      .toEqualRange(Range.at("#aa").to("#ab").in(document));
  });

  it("does not extend selection next", () => {
    expect(selection.selectNextSibling(Range.at("#ab").toEnd().in(document)))
      .toEqualRange(Range.at("#ab").toEnd().in(document));
  });

  it("enters an editable with text range", () => {
    const range = Range.at("#aa > p").atText(0).toText(2).in(document);
    const element = selection.enterEditable(range);

    expect(element).toEqual(document.querySelector("#aa > p"));
    expect(selection.getInlineRange()).toEqual(range);
  });

  it("styles current", () => {
    const element = document.querySelector("article");

    selection.activate();
    expect(element.classList.contains("current")).toBe(true);

    selection.deactivate();
    expect(element.classList.contains("current")).toBe(false);
  });

  it("styles editable", () => {
    const element = document.querySelector("article > p");

    selection.activate();
    expect(element.classList.contains("editable")).toBe(true);

    selection.deactivate();
    expect(element.classList.contains("editable")).toBe(false);
  });

  it("styles selected", () => {
    selection.setBlockRange(Range.at("#aa").to("#ab").in(document));
    selection.activate();

    expect(document.getElementById("aa").classList.contains("selected"))
      .toBe(true);
    expect(document.getElementById("ab").classList.contains("selected"))
      .toBe(false);
    expect(document.getElementById("ac").classList.contains("selected"))
      .toBe(false);
  });

  it("enters an editable", () => {
    const range = Range.at("#aa").in(document);
    const element = selection.enterEditable(range);

    expect(element).toEqual(document.querySelector("#aa > p"));
    expect(selection.getInlineRange()).toEqual(
      Range.at("#aa > p").atText(0).toText(2).in(document),
    );
  });

  it("leaves an editable", () => {
    const range = Range.at("#aa > p").in(document);
    const element = selection.leaveEditable(range);

    expect(element).toEqual(document.querySelector("#aa > p"));
    expect(selection.getBlockRange()).toEqual(
      Range.at("#aa").in(document),
    );
  });

  it("scrolls", () => {
    selection.scrollTo(document.querySelector("#aa"));
    expect(scrollOptions.block).toBe("nearest");
  });

  it("centers", () => {
    selection.center(Range.at("#aa").in(document));
    expect(scrollOptions.block).toBe("center");
  });

  it("set and getBlockRange work", () => {
    const range = Range.at("#ab").to("#ac").in(document);
    selection.setBlockRange(range);
    expect(selection.getBlockRange()).toEqual(range);
  });

  it("setBlockRange sets selected", () => {
    selection.setBlockRange(Range.at("#aa").to("#ac").in(document));

    const selected = document.querySelectorAll(".selected");
    expect(selected.length).toBe(2);
    expect(selected.item(0)).toEqual(document.getElementById("aa"));
    expect(selected.item(1)).toEqual(document.getElementById("ab"));
  });

  it("setBlockRange clears selected", () => {
    selection.setBlockRange(Range.at("#aa").to("#ac").in(document));
    selection.setBlockRange(Range.at("#ba").to("#bc").in(document));

    const selected = document.querySelectorAll(".selected");
    expect(selected.length).toBe(2);
    expect(selected.item(0)).toEqual(document.getElementById("ba"));
    expect(selected.item(1)).toEqual(document.getElementById("bb"));
  });

  it("setBlockRange throws common container", () => {
    const range = Range.at("#ab").to("#bb").in(document);
    expect(() => selection.setBlockRange(range))
      .toThrow(/range must have a common container/);
  });

  it("setBlockRange throws selectable start", () => {
    const range = Range.at("#xx").in(document);
    expect(() => selection.setBlockRange(range))
      .toThrow(/range start must be selectable/);
  });

  it("setBlockRange throws selectable end", () => {
    const range = Range.at("#ca").to("#xx").in(document);
    expect(() => selection.setBlockRange(range))
      .toThrow(/range end must be selectable/);
  });

  it("set and getInlineRange work", () => {
    const range = Range.at("#ab").to("#ac").in(document);
    selection.setInlineRange(range);
    expect(selection.getInlineRange()).toEqual(range);
  });

  it("setInlinePoint works", () => {
    const range = Range.at("#ab").in(document);
    selection.setInlinePoint(range.to);
    expect(selection.getInlineRange()).toEqual(range);
  });

  it("getInlineRange returns no selection", () => {
    expect(selection.getInlineRange()).toBe(undefined);
  });
});
