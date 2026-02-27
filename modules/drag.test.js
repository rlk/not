// Copyright 2026 Robert Kooima
//
// This file is licensed under the MIT License; see LICENSE for details.

import { expect } from "@std/expect";
import { beforeEach, describe, it } from "@std/testing/bdd";
import { MockDOMParser } from "./document.mock.js";
import { Drag } from "./drag.js";
import { Editor } from "./editor.js";

function newRect(x, y, w, h) {
  return {
    x: x,
    y: y,
    width: w,
    height: h,
    top: y,
    right: x + w,
    bottom: y + h,
    left: x,
  };
}

function cloneNode() {
  const that = this.___neNode();
  that.___neNode = this.___neNode;
  that.cloneNode = this.cloneNode;
  that.___boundingClientRect = this.___boundingClientRect;
  that.getBoundingClientRect = this.getBoundingClientRect;
  return that;
}

function getBoundingClientRect() {
  if (this.style?.transform) {
    const match = /.*?(-?\d+).*?(-?\d+)/.exec(this.style.transform);
    return newRect(
      this.___boundingClientRect.x + parseInt(match[1], 10),
      this.___boundingClientRect.y + parseInt(match[2], 10),
      this.___boundingClientRect.width,
      this.___boundingClientRect.height,
    )
  }
  return this.___boundingClientRect;
}

function patch(element, rect) {
  element.___neNode = element.cloneNode;
  element.cloneNode = cloneNode;

  element.___boundingClientRect = rect;
  element.getBoundingClientRect = getBoundingClientRect;

  return element;
}

function moveCount(range, count) {
  const move = range.at.reference;
  const rect = move.___boundingClientRect;

  this.___previousElement = move;
  this.___previousClientRect = rect;
  move.___boundingClientRect = newRect(
    rect.x,
    rect.y + count * 10,
    rect.width,
    rect.height,
  );
}

function undo() {
  this.___previousElement.___boundingClientRect = this.___previousClientRect;
  this.___previousElement = undefined;
  this.___previousClientRect = undefined;
}

describe("drag", () => {
  const html = `
    <main id="x">
      <article id="p"><p>p</p>
        <ol>
          <li id="a"><p>a</p></li>
          <li id="b"><p>b</p></li>
          <li id="c"><p>c</p></li>
          <li id="d"><p>d</p></li>
          <li id="e"><p>e</p></li>
        </ol>
      </article>
    </main>
  `;

  let document;
  let editor;
  let animate;

  globalThis.cancelAnimationFrame = (_) => {
    animate = undefined;
  };
  globalThis.requestAnimationFrame = (func) => {
    animate = func;
    return 1;
  };

  beforeEach(() => {
    document = new MockDOMParser().parseFromString(html, "text/html");
    editor = new Editor(document);
    editor.moveCount = moveCount;
    editor.undo = undo;
  });

  it("constructs", () => {
    const _ = patch(document.getElementById("x"), newRect(0, 0, 90, 90));
    const c = patch(document.getElementById("c"), newRect(0, 0, 10, 10));

    const drag = new Drag(document, editor, 50, 50, c);
    const copy = document.querySelector("dragCopy");

    expect(drag.count()).toBe(0);
    expect(copy).toBeDefined();

    // drag.move({ clientX: 10, clientY: 10 });

    // animate();
    // animate();

    // drag.end();
  });

  it("moves -3", () => {
    const _ = patch(document.getElementById("x"), newRect(0, 0, 90, 90));
    const c = patch(document.getElementById("c"), newRect(0, 0, 10, 10));

    const drag = new Drag(document, editor, 50, 50, c);
    drag.move({ clientX: 50, clientY: 20 });

    expect(drag.count()).toBe(-3);
  });

  it("moves -2", () => {
    const _ = patch(document.getElementById("x"), newRect(0, 0, 90, 90));
    const c = patch(document.getElementById("c"), newRect(0, 0, 10, 10));

    const drag = new Drag(document, editor, 50, 50, c);
    drag.move({ clientX: 50, clientY: 30 });

    expect(drag.count()).toBe(-2);
  });

  it("moves -1", () => {
    const _ = patch(document.getElementById("x"), newRect(0, 0, 90, 90));
    const c = patch(document.getElementById("c"), newRect(0, 0, 10, 10));

    const drag = new Drag(document, editor, 50, 50, c);
    drag.move({ clientX: 50, clientY: 40 });

    expect(drag.count()).toBe(-1);
  });

  it("moves 0", () => {
    const _ = patch(document.getElementById("x"), newRect(0, 0, 90, 90));
    const c = patch(document.getElementById("c"), newRect(0, 0, 10, 10));

    const drag = new Drag(document, editor, 50, 50, c);
    drag.move({ clientX: 60, clientY: 50 });

    expect(drag.count()).toBe(0);
  });

  it("moves +1", () => {
    const _ = patch(document.getElementById("x"), newRect(0, 0, 90, 90));
    const c = patch(document.getElementById("c"), newRect(0, 0, 10, 10));

    const drag = new Drag(document, editor, 50, 50, c);
    drag.move({ clientX: 50, clientY: 60 });

    expect(drag.count()).toBe(+1);
  });

  it("moves +2", () => {
    const _ = patch(document.getElementById("x"), newRect(0, 0, 90, 90));
    const c = patch(document.getElementById("c"), newRect(0, 0, 10, 10));

    const drag = new Drag(document, editor, 50, 50, c);
    drag.move({ clientX: 50, clientY: 70 });

    expect(drag.count()).toBe(+2);
  });

  it("moves +3", () => {
    const _ = patch(document.getElementById("x"), newRect(0, 0, 90, 90));
    const c = patch(document.getElementById("c"), newRect(0, 0, 10, 10));

    const drag = new Drag(document, editor, 50, 50, c);
    drag.move({ clientX: 50, clientY: 80 });

    expect(drag.count()).toBe(+3);
  });

  it("moves +1 x 3", () => {
    const _ = patch(document.getElementById("x"), newRect(0, 0, 90, 90));
    const c = patch(document.getElementById("c"), newRect(0, 0, 10, 10));

    const drag = new Drag(document, editor, 50, 50, c);
    drag.move({ clientX: 50, clientY: 60 });
    drag.move({ clientX: 50, clientY: 70 });
    drag.move({ clientX: 50, clientY: 80 });

    expect(drag.count()).toBe(+3);
  });
});
