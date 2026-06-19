// Copyright 2025 Robert Kooima
//
// This file is licensed under the MIT License; see LICENSE for details.

import { expect } from "@std/expect";
import { beforeEach, describe, it } from "@std/testing/bdd";
import { normalizeHTML, parseDocument, setParser } from "./document.js";
import { MockDOMParser } from "./document.mock.js";
import { editableSelector } from "./document.js";
import { Range, toEqualRange } from "./range.js";
import { Selection } from "./selection.js";

setParser(new MockDOMParser());

expect.extend({
  toEqualRange,
});

describe("Selection in list", () => {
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
              <li id="bc"><p></p></li>
            </ol>
          </li>
          <li id="c"><p>c</p>
            <ol>
              <li id="ca"><p><b>ca</b></p></li>
              <li id="cb"><p><b>cb</b></p></li>
              <li id="cc"><p><b>cc</b></p></li>
            </ol>
          </li>
        </ol>
      </article>
      <footer id="xx"></footer>
    </main>
  `;
  let document;
  let selection;
  let scrollOptions;

  beforeEach(() => {
    document = parseDocument(normalizeHTML(html));
    selection = new Selection(document);
    scrollOptions = undefined;

    Array.from(document.querySelectorAll(editableSelector)).forEach((e) => {
      e.scrollIntoView = function (options) {
        scrollOptions = options;
      };
    });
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

  it("selects an editable", () => {
    const editable = document.querySelector("#aa > p");

    selection.selectBlock(editable);

    expect(selection.getBlockRange()).toEqualRange(
      Range.at("#aa").in(document)
    );
  });

  it("selects over an editable", () => {
    const editable = document.querySelector("#aa > p");

    selection.selectBlock(editable, true);

    expect(selection.getBlockRange()).toEqualRange(
      Range.at("#aa").toNext().in(document)
    );
  });

  it("enters an editable", () => {
    const editable = document.querySelector("#aa > p");

    selection.enterEditable(editable);

    expect(selection.getInlineRange()).toEqualRange(
      Range.at("#aa > p").atText(0).toText(2).in(document),
    );
  });


  it("enters an empty editable", () => {
    const editable = document.querySelector("#bc > p");

    selection.enterEditable(editable);

    expect(selection.getInlineRange()).toEqualRange(
      Range.at("#bc > p").atText(0).in(document),
    );
  });

  it("leaves an editable", () => {
    const editable = document.querySelector("#aa > p");

    selection.leaveEditable(editable);

    expect(selection.getBlockRange()).toEqualRange(
      Range.at("#aa").in(document),
    );
  });

  it("enters an editable with text range", () => {
    const editable = document.querySelector("#aa > p");
    const range = Range.at("#aa > p").atText(0).toText(2).in(document);

    selection.enterEditable(editable);

    expect(selection.getInlineRange()).toEqual(range);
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
    const range = Range.at("#root").to("#xx").in(document);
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

  it("moves up", () => {
    expect(selection.moveUp(Range.at("#b").in(document)))
      .toEqualRange(Range.at("#ac").in(document));
  });

  it("deselects up", () => {
    expect(selection.moveUp(Range.at("#aa").toEnd().in(document)))
      .toEqualRange(Range.at("#aa").in(document));
  });

  it("does not move up past root", () => {
    expect(selection.moveUp(Range.at("#root").in(document)))
      .toEqualRange(Range.at("#root").in(document));
  });

  it("moves down", () => {
    expect(selection.moveDown(Range.at("#ac").in(document)))
      .toEqualRange(Range.at("#b").in(document));
  });

  it("deselects down", () => {
    expect(selection.moveDown(Range.at("#aa").toEnd().in(document)))
      .toEqualRange(Range.at("#ac").in(document));
  });

  it("does not move down past last", () => {
    expect(selection.moveDown(Range.at("#cc").in(document)))
      .toEqualRange(Range.at("#cc").in(document));
  });

  it("moves left", () => {
    expect(selection.moveLeft(Range.at("#ab").in(document)))
      .toEqualRange(Range.at("#a").in(document));
  });

  it("does not move left past root", () => {
    expect(selection.moveLeft(Range.at("#root").in(document)))
      .toEqualRange(Range.at("#root").in(document));
  });

  it("deselects left", () => {
    expect(selection.moveLeft(Range.at("#aa").toEnd().in(document)))
      .toEqualRange(Range.at("#aa").in(document));
  });

  it("moves right", () => {
    expect(selection.moveRight(Range.at("#a").in(document)))
      .toEqualRange(Range.at("#ac").in(document));
  });

  it("does not move right past last", () => {
    expect(selection.moveRight(Range.at("#ac").in(document)))
      .toEqualRange(Range.at("#ac").in(document));
  });

  it("deselects right", () => {
    expect(selection.moveRight(Range.at("#aa").toEnd().in(document)))
      .toEqualRange(Range.at("#ac").in(document));
  });

  it("moves previous", () => {
    expect(selection.movePrevious(Range.at("#b").in(document)))
      .toEqualRange(Range.at("#a").in(document));
  });

  it("deselects previous", () => {
    expect(selection.movePrevious(Range.at("#a").toEnd().in(document)))
      .toEqualRange(Range.at("#a").in(document));
  });

  it("does not move previous past first", () => {
    expect(selection.movePrevious(Range.at("#a").in(document)))
      .toEqualRange(Range.at("#a").in(document));
  });

  it("moves next", () => {
    expect(selection.moveNext(Range.at("#b").in(document)))
      .toEqualRange(Range.at("#c").in(document));
  });

  it("deselects next", () => {
    expect(selection.moveNext(Range.at("#a").toEnd().in(document)))
      .toEqualRange(Range.at("#c").in(document));
  });

  it("does not move next past last", () => {
    expect(selection.moveNext(Range.at("#c").in(document)))
      .toEqualRange(Range.at("#c").in(document));
  });

  it("moves first", () => {
    expect(selection.moveFirst(Range.at("#c").in(document)))
      .toEqualRange(Range.at("#a").in(document));
  });

  it("deselects first", () => {
    expect(selection.moveFirst(Range.at("#b").toEnd().in(document)))
      .toEqualRange(Range.at("#b").in(document));
  });

  it("moves last", () => {
    expect(selection.moveLast(Range.at("#a").in(document)))
      .toEqualRange(Range.at("#c").in(document));
  });

  it("deselects last", () => {
    expect(selection.moveLast(Range.at("#a").toEnd().in(document)))
      .toEqualRange(Range.at("#c").in(document));
  });

  it("moves to top", () => {
    expect(selection.moveTop(Range.at("#a").in(document)))
      .toEqualRange(Range.at("#root").in(document));
  });

  it("moves to bottom", () => {
    expect(selection.moveBottom(Range.at("#a").in(document)))
      .toEqualRange(Range.at("#ac").in(document));
  });

  it("moves to beginning", () => {
    expect(selection.moveBeginning(Range.at("#cb b").atText(1).in(document)))
      .toEqualRange(Range.at("#cb b").in(document));
  });

  it("moves to end", () => {
    expect(selection.moveEnd(Range.at("#cb b").atText(1).in(document)))
      .toEqualRange(Range.at("#cb b").atEnd().in(document));
  });

  it("extends previous", () => {
    expect(selection.extendPrevious(Range.at("#ab").in(document)))
      .toEqualRange(Range.at("#ab").to("#ac").in(document));
  });

  it("does not extend previous", () => {
    expect(selection.extendPrevious(Range.at("#aa").to("#ab").in(document)))
      .toEqualRange(Range.at("#aa").to("#ab").in(document));
  });

  it("extends next", () => {
    expect(selection.extendNext(Range.at("#aa").in(document)))
      .toEqualRange(Range.at("#aa").to("#ab").in(document));
  });

  it("does not extend next", () => {
    expect(selection.extendNext(Range.at("#ab").toEnd().in(document)))
      .toEqualRange(Range.at("#ab").toEnd().in(document));
  });

  it("extends first", () => {
    expect(selection.extendFirst(Range.at("#b").in(document)))
      .toEqualRange(Range.at("#a").to("#c").in(document));
  });

  it("extends last", () => {
    expect(selection.extendLast(Range.at("#b").in(document)))
      .toEqualRange(Range.at("#b").toEnd().in(document));
  });
});

describe("Selection in table", () => {
  const html = `
    <main>
      <article id="root">
        <p>root</p>
        <ol>
          <li id="one"><p>one</p>
            <ol class="table">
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
                </ol>
              </li>
            </ol>
          </li>
          <li id="two"><p>two</p>
            <ol class="table">
              <li id="d"><p>a</p>
              </li>
              <li id="e"><p>a</p>
                <ol>
                  <li id="ea"><p>aa</p></li>
                  <li id="eb"><p>ab</p></li>
                  <li id="ec"><p>ac</p></li>
                </ol>
              </li>
            </ol>
          </li>
        </ol>
      </article>
    </main>
  `;
  let document;
  let selection;

  beforeEach(() => {
    document = parseDocument(html);
    selection = new Selection(document);
  });

  it("moves up from head", () => {
    expect(selection.moveUp(Range.at("#b").in(document)))
      .toEqualRange(Range.at("#a").in(document));
  });

  it("moves up from data", () => {
    expect(selection.moveUp(Range.at("#ba").in(document)))
      .toEqualRange(Range.at("#aa").in(document));
  });

  it("moves up from head out of table", () => {
    expect(selection.moveUp(Range.at("#a").in(document)))
      .toEqualRange(Range.at("#one").in(document));
  });

  it("moves up from data out of table", () => {
    expect(selection.moveUp(Range.at("#aa").in(document)))
      .toEqualRange(Range.at("#one").in(document));
  });

  it("deselects up", () => {
    expect(selection.moveUp(Range.at("#aa").toEnd().in(document)))
      .toEqualRange(Range.at("#aa").in(document));
  });

  it("moves down from head", () => {
    expect(selection.moveDown(Range.at("#b").in(document)))
      .toEqualRange(Range.at("#c").in(document));
  });

  it("moves down from data", () => {
    expect(selection.moveDown(Range.at("#ba").in(document)))
      .toEqualRange(Range.at("#ca").in(document));
  });

  it("moves down from head out of table", () => {
    expect(selection.moveDown(Range.at("#c").in(document)))
      .toEqualRange(Range.at("#two").in(document));
  });

  it("moves down from data out of table", () => {
    expect(selection.moveDown(Range.at("#ca").in(document)))
      .toEqualRange(Range.at("#two").in(document));
  });

  it("does not move down from head out of table", () => {
    expect(selection.moveDown(Range.at("#e").in(document)))
      .toEqualRange(Range.at("#e").in(document));
  });

  it("does not move down from data out of table", () => {
    expect(selection.moveDown(Range.at("#ea").in(document)))
      .toEqualRange(Range.at("#ea").in(document));
  });

  it("deselects down", () => {
    expect(selection.moveDown(Range.at("#aa").toEnd().in(document)))
      .toEqualRange(Range.at("#ac").in(document));
  });

  it("does not move left from head", () => {
    expect(selection.moveLeft(Range.at("#b").in(document)))
      .toEqualRange(Range.at("#b").in(document));
  });

  it("moves left from data", () => {
    expect(selection.moveLeft(Range.at("#ba").in(document)))
      .toEqualRange(Range.at("#b").in(document));
  });

  it("deselects left", () => {
    expect(selection.moveLeft(Range.at("#aa").toEnd().in(document)))
      .toEqualRange(Range.at("#aa").in(document));
  });

  it("moves right from head", () => {
    expect(selection.moveRight(Range.at("#b").in(document)))
      .toEqualRange(Range.at("#ba").in(document));
  });

  it("moves right from data", () => {
    expect(selection.moveRight(Range.at("#ba").in(document)))
      .toEqualRange(Range.at("#bb").in(document));
  });

  it("does not move right from head", () => {
    expect(selection.moveRight(Range.at("#d").in(document)))
      .toEqualRange(Range.at("#d").in(document));
  });

  it("does not move right from data", () => {
    expect(selection.moveRight(Range.at("#bc").in(document)))
      .toEqualRange(Range.at("#bc").in(document));
  });

  it("deselects right", () => {
    expect(selection.moveRight(Range.at("#aa").toEnd().in(document)))
      .toEqualRange(Range.at("#ac").in(document));
  });

  it("moves previous at head", () => {
    expect(selection.movePrevious(Range.at("#b").in(document)))
      .toEqualRange(Range.at("#a").in(document));
  });

  it("moves previous at data", () => {
    expect(selection.movePrevious(Range.at("#ba").in(document)))
      .toEqualRange(Range.at("#aa").in(document));
  });

  it("deselects previous", () => {
    expect(selection.movePrevious(Range.at("#a").toEnd().in(document)))
      .toEqualRange(Range.at("#a").in(document));
  });

  it("does not move previous past first head", () => {
    expect(selection.movePrevious(Range.at("#a").in(document)))
      .toEqualRange(Range.at("#a").in(document));
  });

  it("does not move previous past first data", () => {
    expect(selection.movePrevious(Range.at("#aa").in(document)))
      .toEqualRange(Range.at("#aa").in(document));
  });

  it("moves next at head", () => {
    expect(selection.moveNext(Range.at("#b").in(document)))
      .toEqualRange(Range.at("#c").in(document));
  });

  it("moves next at data", () => {
    expect(selection.moveNext(Range.at("#aa").in(document)))
      .toEqualRange(Range.at("#ba").in(document));
  });

  it("deselects next", () => {
    expect(selection.moveNext(Range.at("#a").toEnd().in(document)))
      .toEqualRange(Range.at("#c").in(document));
  });

  it("does not move next past last head", () => {
    expect(selection.moveNext(Range.at("#c").in(document)))
      .toEqualRange(Range.at("#c").in(document));
  });

  it("does not move next past last data", () => {
    expect(selection.moveNext(Range.at("#cc").in(document)))
      .toEqualRange(Range.at("#cc").in(document));
  });

  it("moves first", () => {
    expect(selection.moveFirst(Range.at("#c").in(document)))
      .toEqualRange(Range.at("#a").in(document));
  });

  it("deselects first", () => {
    expect(selection.moveFirst(Range.at("#b").toEnd().in(document)))
      .toEqualRange(Range.at("#b").in(document));
  });

  it("moves last", () => {
    expect(selection.moveLast(Range.at("#a").in(document)))
      .toEqualRange(Range.at("#c").in(document));
  });

  it("deselects last", () => {
    expect(selection.moveLast(Range.at("#a").toEnd().in(document)))
      .toEqualRange(Range.at("#c").in(document));
  });

  it("moves home", () => {
    expect(selection.moveTop(Range.at("#b").in(document)))
      .toEqualRange(Range.at("#root").in(document));
  });

  it("moves end", () => {
    expect(selection.moveBottom(Range.at("#b").in(document)))
      .toEqualRange(Range.at("#bc").in(document));
  });

  it("extends previous", () => {
    expect(selection.extendPrevious(Range.at("#ab").in(document)))
      .toEqualRange(Range.at("#ab").to("#ac").in(document));
  });

  it("does not extend previous", () => {
    expect(selection.extendPrevious(Range.at("#aa").to("#ab").in(document)))
      .toEqualRange(Range.at("#aa").to("#ab").in(document));
  });

  it("extends next", () => {
    expect(selection.extendNext(Range.at("#aa").in(document)))
      .toEqualRange(Range.at("#aa").to("#ab").in(document));
  });

  it("does not extend next", () => {
    expect(selection.extendNext(Range.at("#ab").toEnd().in(document)))
      .toEqualRange(Range.at("#ab").toEnd().in(document));
  });

  it("extends first", () => {
    expect(selection.extendFirst(Range.at("#b").in(document)))
      .toEqualRange(Range.at("#a").to("#c").in(document));
  });

  it("extends last", () => {
    expect(selection.extendLast(Range.at("#b").in(document)))
      .toEqualRange(Range.at("#b").toEnd().in(document));
  });
});

describe("Selection in table of lists", () => {
  const html = `
    <main>
      <article id="root">
        <p>root</p>
        <ol>
          <li id="one"><p>one</p>
            <ol class="table">
              <li id="a"><p>a</p>
                <ol>
                  <li id="aa"><p>aa</p>
                    <ol>
                      <li id="aaa"><p>aaa</p></li>
                      <li id="aab"><p>aab</p></li>
                    </ol>
                  </li>
                  <li id="ab"><p>ab</p>
                    <ol>
                      <li id="aba"><p>aba</p></li>
                      <li id="abb"><p>abb</p></li>
                    </ol>
                  </li>
                </ol>
              </li>
              <li id="b"><p>b</p>
                <ol>
                  <li id="ba"><p>ba</p>
                    <ol>
                      <li id="baa"><p>baa</p></li>
                      <li id="bab"><p>bab</p></li>
                    </ol>
                  </li>
                  <li id="bb"><p>bb</p>
                    <ol>
                      <li id="bba"><p>bba</p></li>
                      <li id="bbb"><p>bbb</p></li>
                    </ol>
                  </li>
                </ol>
              </li>
            </ol>
          </li>
          <li id="two"><p>two</p>
          </li>
        </ol>
      </article>
    </main>
  `;
  let document;
  let selection;

  beforeEach(() => {
    document = parseDocument(html);
    selection = new Selection(document);
  });

  it("moves up from list", () => {
    expect(selection.moveUp(Range.at("#ba").in(document)))
      .toEqualRange(Range.at("#aab").in(document));
  });

  it("moves up from list at last", () => {
    expect(selection.moveUp(Range.at("#bb").in(document)))
      .toEqualRange(Range.at("#abb").in(document));
  });

  it("moves down from list", () => {
    expect(selection.moveDown(Range.at("#aab").in(document)))
      .toEqualRange(Range.at("#ba").in(document));
  });

  it("moves down from list at last", () => {
    expect(selection.moveDown(Range.at("#abb").in(document)))
      .toEqualRange(Range.at("#bb").in(document));
  });
});
