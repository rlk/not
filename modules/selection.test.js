// Copyright 2025 Robert Kooima
//
// This file is licensed under the MIT License; see LICENSE for details.

import { expect } from "@std/expect";
import { beforeEach, describe, it } from "@std/testing/bdd";
import { MockDOMParser } from "./document.mock.js";
import { Range, toEqualRange } from "./range.js";
import { Selection } from "./selection.js";

expect.extend({
  toEqualRange,
});

describe("Selection", () => {
  const html = `
    <main>
      <article id="root">
        <p contenteditable="plaintext-only">a</p>
        <ul>
          <li id="a"><p contenteditable="plaintext-only">a</p>
            <ul>
              <li id="aa"><p contenteditable="plaintext-only">aa</p></li>
              <li id="ab"><p contenteditable="plaintext-only">ab</p></li>
              <li id="ac"><p contenteditable="plaintext-only">ac</p></li>
            </ul>
          </li>
          <li id="b"><p contenteditable="plaintext-only">b</p>
            <ul>
              <li id="ba"><p contenteditable="plaintext-only">ba</p></li>
              <li id="bb"><p contenteditable="plaintext-only">bb</p></li>
              <li id="bc"><p contenteditable="plaintext-only">bc</p></li>
            </ul>
          </li>
          <li id="c"><p contenteditable="plaintext-only">c</p>
            <ul>
              <li id="ca"><p contenteditable="plaintext-only">ca</p></li>
              <li id="cb"><p contenteditable="plaintext-only">cb</p></li>
              <li id="cc"><p contenteditable="plaintext-only">cc</p></li>
              <p id="xx"></p>
            </ul>
          </li>
        </ul>
      </article>
    </main>
  `;
  let document;
  let selection;
  let scrollOptions;
  let focused;
  let blurred;

  beforeEach(() => {
    document = new MockDOMParser().parseFromString(html, "text/html");
    selection = new Selection(document);
    focused = undefined;
    blurred = undefined;
    scrollOptions = undefined;

    Array.from(document.querySelectorAll("[contenteditable]")).forEach((e) => {
      e.focus = function () {
        focused = e;
      };
      e.blur = function () {
        blurred = e;
      };
      e.scrollIntoView = function (options) {
        scrollOptions = options;
      };
    });
  });

  it("moves up", () => {
    expect(selection.moveUp(Range.at("#ab").in(document)))
      .toEqualRange(Range.at("#aa").in(document));
  });

  it("moves down", () => {
    expect(selection.moveDown(Range.at("#aa").in(document)))
      .toEqualRange(Range.at("#ab").in(document));
  });

  it("moves left", () => {
    expect(selection.moveLeft(Range.at("#ab").in(document)))
      .toEqualRange(Range.at("#a").in(document));
  });

  it("does not move down past the end", () => {
    expect(selection.moveDown(Range.at("#cc").in(document)))
      .toEqualRange(Range.at("#cc").in(document));
  });

  it("does not move up past the start", () => {
    expect(selection.moveUp(Range.at("#root").in(document)))
      .toEqualRange(Range.at("#root").in(document));
  });

  it("jumps up", () => {
    expect(selection.jumpUp(Range.at("#b").in(document)))
      .toEqualRange(Range.at("#a").in(document));
  });

  it("jumps down", () => {
    expect(selection.jumpDown(Range.at("#a").in(document)))
      .toEqualRange(Range.at("#b").in(document));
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

  it("extends selection up", () => {
    expect(selection.selectUp(Range.at("#ab").to("#ac").in(document)))
      .toEqualRange(Range.at("#aa").to("#ac").in(document));
  });

  it("extends selection down", () => {
    expect(selection.selectDown(Range.at("#aa").to("#ab").in(document)))
      .toEqualRange(Range.at("#aa").to("#ac").in(document));
  });

  it("scrolls", () => {
    selection.scrollTo(document.querySelector("#aa"));
    expect(scrollOptions.block).toBe("nearest");
  });

  it("centers", () => {
    selection.center(Range.at("#aa").in(document));
    expect(scrollOptions.block).toBe("center");
  });

  it("focuses out on a selectable", () => {
    const target = document.querySelector("#aa");
    selection.activeEditable = target;
    selection.deactivate(target);
    expect(selection.getBlockRange())
      .toEqualRange(Range.at("#aa").in(document));
  });

  it("focuses in on an editable", () => {
    const target = document.querySelector("#aa > p");
    selection.activeEditable = undefined;
    selection.activate(target);
    expect(selection.getInlineRange())
      .toEqualRange(Range.at("#aa > p").atText(0).toText(2).in(document));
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
