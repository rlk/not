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
        <p contenteditable="plaintext-only">root</p>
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
          <li id="d"><p contenteditable="plaintext-only">d</p>
            <table>
              <tbody>
                <tr>
                  <th id="daa"><p>daa</p></th>
                  <td id="dab"><p>dab</p></td>
                  <td id="dac"><p>dac</p></td>
                </tr>
                <tr>
                  <th id="dba"><p>dba</p></th>
                  <td id="dbb"><p>dbb</p></td>
                  <td id="dbc"><p>dbc</p></td>
                </tr>
                <tr>
                  <th id="dca"><p>dca</p></th>
                  <td id="dcb"><p>dcb</p></td>
                  <td id="dcc"><p>dcc</p></td>
                </tr>
              </tbody>
            </table>
          </li>
          <li id="e"><p contenteditable="plaintext-only">e</p>
        </ul>
      </article>
    </main>
  `;
  let document;
  let selection;
  let scrollOptions;

  beforeEach(() => {
    document = new MockDOMParser().parseFromString(html, "text/html");
    selection = new Selection(document);
    scrollOptions = undefined;

    Array.from(document.querySelectorAll("[contenteditable]")).forEach((e) => {
      e.focus = function () {};
      e.blur = function () {};
      e.scrollIntoView = function (options) {
        scrollOptions = options;
      };
    });
  });

  it("moves up in a list", () => {
    expect(selection.moveUp(Range.at("#ab").in(document)))
      .toEqualRange(Range.at("#aa").in(document));
  });

  it("moves down in a list", () => {
    expect(selection.moveDown(Range.at("#aa").in(document)))
      .toEqualRange(Range.at("#ab").in(document));
  });

  it("moves left in a list", () => {
    expect(selection.moveLeft(Range.at("#ab").in(document)))
      .toEqualRange(Range.at("#a").in(document));
  });

  it("moves up in a table", () => {
    expect(selection.moveUp(Range.at("#dbb").in(document)))
      .toEqualRange(Range.at("#dab").in(document));
  });

  it("moves down in a table", () => {
    expect(selection.moveDown(Range.at("#dbb").in(document)))
      .toEqualRange(Range.at("#dcb").in(document));
  });

  it("moves left in a table", () => {
    expect(selection.moveLeft(Range.at("#dbb").in(document)))
      .toEqualRange(Range.at("#dba").in(document));
  });

  it("moves right in a table", () => {
    expect(selection.moveRight(Range.at("#dbb").in(document)))
      .toEqualRange(Range.at("#dbc").in(document));
  });

  it("moves up and out of a table", () => {
    expect(selection.moveUp(Range.at("#dab").in(document)))
      .toEqualRange(Range.at("#d").in(document));
  });

  it("moves down and out of a table", () => {
    expect(selection.moveDown(Range.at("#dcb").in(document)))
      .toEqualRange(Range.at("#e").in(document));
  });

  it("jumps up in a list", () => {
    expect(selection.jumpUp(Range.at("#b").in(document)))
      .toEqualRange(Range.at("#a").in(document));
  });

  it("jumps down in a list", () => {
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

  it("selects up in a list", () => {
    expect(selection.selectUp(Range.at("#ab").in(document)))
      .toEqualRange(Range.at("#ab").to("#ac").in(document));
  });

  it("selects down in a list", () => {
    expect(selection.selectDown(Range.at("#aa").in(document)))
      .toEqualRange(Range.at("#aa").to("#ab").in(document));
  });

  it("selects left in a table", () => {
    expect(selection.selectLeft(Range.at("#dbb").in(document)))
      .toEqualRange(Range.at("#dbb").to("#dbc").in(document));
  });

  it("selects right in a table", () => {
    expect(selection.selectRight(Range.at("#dbb").in(document)))
      .toEqualRange(Range.at("#dbb").to("#dbc").in(document));
  });

  it("extends selection up in a list", () => {
    expect(selection.selectUp(Range.at("#ab").to("#ac").in(document)))
      .toEqualRange(Range.at("#aa").to("#ac").in(document));
  });

  it("extends selection down in a list", () => {
    expect(selection.selectDown(Range.at("#aa").to("#ab").in(document)))
      .toEqualRange(Range.at("#aa").to("#ac").in(document));
  });

  it("extends selection left in a table", () => {
    expect(selection.selectLeft(Range.at("#dbb").to("#dbc").in(document)))
      .toEqualRange(Range.at("#dba").to("#dbc").in(document));
  });

  it("extends selection right in a table", () => {
    expect(selection.selectRight(Range.at("#dbb").to("#dbc").in(document)))
      .toEqualRange(Range.at("#dbb").toEnd().in(document));
  });

  it("does not move left from the root", () => {
    expect(selection.moveLeft(Range.at("#root").in(document)))
      .toEqualRange(Range.at("#root").in(document));
  });

  it("does not move right from the end", () => {
    expect(selection.moveRight(Range.at("#e").in(document)))
      .toEqualRange(Range.at("#e").in(document));
  });

  it("does not move up past the start of a list", () => {
    expect(selection.moveUp(Range.at("#root").in(document)))
      .toEqualRange(Range.at("#root").in(document));
  });

  it("does not move down past the end of a list", () => {
    expect(selection.moveDown(Range.at("#e").in(document)))
      .toEqualRange(Range.at("#e").in(document));
  });

  it("does not move left past the edge of a table", () => {
    expect(selection.moveLeft(Range.at("#dba").in(document)))
      .toEqualRange(Range.at("#dba").in(document));
  });

  it("does not move right past the edge of a table", () => {
    expect(selection.moveRight(Range.at("#dbc").in(document)))
      .toEqualRange(Range.at("#dbc").in(document));
  });

  it("does not jump up from the start of a list", () => {
    expect(selection.jumpUp(Range.at("#root").in(document)))
      .toEqualRange(Range.at("#root").in(document));
  });

  it("does not jump down from the end of a list", () => {
    expect(selection.jumpDown(Range.at("#e").in(document)))
      .toEqualRange(Range.at("#e").in(document));
  });

  it("does not jump up in a table", () => {
    expect(selection.jumpUp(Range.at("#dbb").in(document)))
      .toEqualRange(Range.at("#dbb").in(document));
  });

  it("does not jump down in a table", () => {
    expect(selection.jumpDown(Range.at("#dbb").in(document)))
      .toEqualRange(Range.at("#dbb").in(document));
  });

  it("does not extend selection left in a list", () => {
    expect(selection.selectLeft(Range.at("#ab").to("#ac").in(document)))
      .toEqualRange(Range.at("#ab").to("#ac").in(document));
  });

  it("does not extend selection right in a list", () => {
    expect(selection.selectRight(Range.at("#aa").to("#ab").in(document)))
      .toEqualRange(Range.at("#aa").to("#ab").in(document));
  });

  it("does not extend selection left past the edge of a table", () => {
    expect(selection.selectLeft(Range.at("#dba").to("#dbb").in(document)))
      .toEqualRange(Range.at("#dba").to("#dbb").in(document));
  });

  it("does not extend selection right past the edge of a table", () => {
    expect(selection.selectRight(Range.at("#dbb").toEnd().in(document)))
      .toEqualRange(Range.at("#dbb").toEnd().in(document));
  });

  it("does not extend selection up in a table", () => {
    expect(selection.selectUp(Range.at("#dbb").to("#dbc").in(document)))
      .toEqualRange(Range.at("#dbb").to("#dbc").in(document));
  });

  it("does not extend selection down in a table", () => {
    expect(selection.selectDown(Range.at("#dbb").to("#dbc").in(document)))
      .toEqualRange(Range.at("#dbb").to("#dbc").in(document));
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

describe("Selection table edge case", () => {
  const html = `
    <main>
      <article id="root">
        <p contenteditable="plaintext-only">root</p>
        <ul>
          <li id="d"><p contenteditable="plaintext-only">d</p>
            <table>
              <tbody>
                <tr>
                  <th id="daa"><p>daa</p></th>
                  <td id="dab"><p>dab</p></td>
                  <td id="dac"><p>dac</p></td>
                </tr>
                <tr>
                  <th id="dba"><p>dba</p></th>
                  <td id="dbb"><p>dbb</p></td>
                  <td id="dbc"><p>dbc</p></td>
                </tr>
                <tr>
                  <th id="dca"><p>dca</p></th>
                  <td id="dcb"><p>dcb</p></td>
                  <td id="dcc"><p>dcc</p></td>
                </tr>
              </tbody>
            </table>
          </li>
        </ul>
      </article>
    </main>
  `;
  let document;
  let selection;
  let scrollOptions;

  beforeEach(() => {
    document = new MockDOMParser().parseFromString(html, "text/html");
    selection = new Selection(document);
    scrollOptions = undefined;

    Array.from(document.querySelectorAll("[contenteditable]")).forEach((e) => {
      e.focus = function () {};
      e.blur = function () {};
      e.scrollIntoView = function (options) {
        scrollOptions = options;
      };
    });
  });

  it("does not move down and out of a lone table", () => {
    expect(selection.moveDown(Range.at("#dcb").in(document)))
      .toEqualRange(Range.at("#dcb").in(document));
  });
});
