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

  it("moves up", () => {
    expect(selection.moveUp(Range.at("#ab").in(document)))
      .toEqualRange(Range.at("#aa").in(document));
  });

  it("moves up option", () => {
    expect(selection.moveUp(Range.at("#bb").in(document), true))
      .toEqualRange(Range.at("#ab").in(document));
  });

  it("moves down", () => {
    expect(selection.moveDown(Range.at("#aa").in(document)))
      .toEqualRange(Range.at("#ab").in(document));
  });

  it("moves down option", () => {
    expect(selection.moveDown(Range.at("#ab").in(document), true))
      .toEqualRange(Range.at("#bb").in(document));
  });

  it("move down option fallback", () => {
    expect(selection.moveDown(Range.at("#ca").in(document), true))
      .toEqualRange(Range.at("#cb").in(document));
  });

  it("moves left", () => {
    expect(selection.moveLeft(Range.at("#ab").in(document)))
      .toEqualRange(Range.at("#aa").in(document));
  });

  it("moves left option", () => {
    expect(selection.moveLeft(Range.at("#ab").in(document), true))
      .toEqualRange(Range.at("#aa").in(document));
  });

  it("moves right", () => {
    expect(selection.moveRight(Range.at("#aa").in(document)))
      .toEqualRange(Range.at("#ab").in(document));
  });

  it("moves right option", () => {
    expect(selection.moveRight(Range.at("#ab").in(document), true))
      .toEqualRange(Range.at("#ac").in(document));
  });

  it("moves to home", () => {
    expect(selection.moveHome(Range.at("#ab").in(document)))
      .toEqualRange(Range.at("#a").in(document));
  });

  it("moves to end child", () => {
    expect(selection.moveEnd(Range.at("#a").in(document)))
      .toEqualRange(Range.at("#ac").in(document));
  });

  it("moves to end sibling", () => {
    expect(selection.moveEnd(Range.at("#aa").in(document)))
      .toEqualRange(Range.at("#ac").in(document));
  });

  it("deselects up", () => {
    expect(selection.moveUp(Range.at("#aa").to("#ac").in(document)))
      .toEqualRange(Range.at("#aa").in(document));
  });

  it("deselects down", () => {
    expect(selection.moveDown(Range.at("#aa").to("#ac").in(document)))
      .toEqualRange(Range.at("#ab").in(document));
  });

  it("deselects left", () => {
    expect(selection.moveLeft(Range.at("#aa").to("#ac").in(document)))
      .toEqualRange(Range.at("#aa").in(document));
  });

  it("deselects right", () => {
    expect(selection.moveRight(Range.at("#aa").to("#ac").in(document)))
      .toEqualRange(Range.at("#ab").in(document));
  });

  it("selects up", () => {
    expect(selection.selectUp(Range.at("#ab").in(document)))
      .toEqualRange(Range.at("#ab").to("#ac").in(document));
  });

  it("selects down", () => {
    expect(selection.selectDown(Range.at("#aa").in(document)))
      .toEqualRange(Range.at("#aa").to("#ab").in(document));
  });

  it("selects left", () => {
    expect(selection.selectLeft(Range.at("#ab").in(document)))
      .toEqualRange(Range.at("#ab").to("#ac").in(document));
  });

  it("selects right", () => {
    expect(selection.selectRight(Range.at("#aa").in(document)))
      .toEqualRange(Range.at("#aa").to("#ab").in(document));
  });

  it("extends selection up", () => {
    expect(selection.selectUp(Range.at("#ab").to("#ac").in(document)))
      .toEqualRange(Range.at("#aa").to("#ac").in(document));
  });

  it("extends selection down", () => {
    expect(selection.selectDown(Range.at("#aa").to("#ab").in(document)))
      .toEqualRange(Range.at("#aa").to("#ac").in(document));
  });

  it("does not move home from the root", () => {
    expect(selection.moveHome(Range.at("#root").in(document)))
      .toEqualRange(Range.at("#root").in(document));
  });

  it("does not move right from the end", () => {
    expect(selection.moveRight(Range.at("#e").in(document)))
      .toEqualRange(Range.at("#e").in(document));
  });

  it("does not move up past the start", () => {
    expect(selection.moveUp(Range.at("#root").in(document)))
      .toEqualRange(Range.at("#root").in(document));
  });

  it("does not move down past the end", () => {
    expect(selection.moveDown(Range.at("#e").in(document)))
      .toEqualRange(Range.at("#e").in(document));
  });

  it("does not move left past the start", () => {
    expect(selection.moveLeft(Range.at("#root").in(document), true))
      .toEqualRange(Range.at("#root").in(document));
  });

  it("does not move right past the end", () => {
    expect(selection.moveRight(Range.at("#e").in(document), true))
      .toEqualRange(Range.at("#e").in(document));
  });

  it("does not extend selection up", () => {
    expect(selection.selectUp(Range.at("#aa").to("#ab").in(document)))
      .toEqualRange(Range.at("#aa").to("#ab").in(document));
  });

  it("does not extend selection down", () => {
    expect(selection.selectDown(Range.at("#ab").toEnd().in(document)))
      .toEqualRange(Range.at("#ab").toEnd().in(document));
  });

  it("does not extend selection left", () => {
    expect(selection.selectLeft(Range.at("#aa").to("#ab").in(document)))
      .toEqualRange(Range.at("#aa").to("#ab").in(document));
  });

  it("does not extend selection right", () => {
    expect(selection.selectRight(Range.at("#ab").toEnd().in(document)))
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
