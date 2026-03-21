// Copyright 2026 Robert Kooima
//
// This file is licensed under the MIT License; see LICENSE for details.

import { expect } from "@std/expect";
import { beforeEach, describe, it } from "@std/testing/bdd";
import { parseDocument, setParser } from "./document.js";
import { MockDOMParser } from "./document.mock.js";
import { Drag } from "./drag.js";
import { Editor } from "./editor.js";

setParser(new MockDOMParser());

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
    );
  }
  return this.___boundingClientRect;
}

function patch(element, rect) {
  element.scrollTop = 0;

  element.___neNode = element.cloneNode;
  element.cloneNode = cloneNode;

  element.___boundingClientRect = rect;
  element.getBoundingClientRect = getBoundingClientRect;

  return element;
}

function move(range, count) {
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
  if (this.___previousElement) {
    this.___previousElement.___boundingClientRect = this.___previousClientRect;
    this.___previousElement = undefined;
    this.___previousClientRect = undefined;
    return true;
  }
  return false;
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
    document = parseDocument(html);
    editor = new Editor(document);
    editor.move = move;
    editor.undo = undo;
  });

  it("constructs", () => {
    const _ = patch(document.getElementById("x"), newRect(0, 0, 80, 80));
    const c = patch(document.getElementById("c"), newRect(0, 0, 10, 10));

    const drag = new Drag(document, editor, 40, 40, c);
    const copy = document.querySelector("dragCopy");

    expect(drag.count()).toBe(0);
    expect(copy).toBeDefined();
  });

  it("moves -3", () => {
    const _ = patch(document.getElementById("x"), newRect(0, 0, 80, 80));
    const c = patch(document.getElementById("c"), newRect(0, 0, 10, 10));

    const drag = new Drag(document, editor, 40, 40, c);
    drag.move({ clientX: 40, clientY: 10 });

    expect(drag.count()).toBe(-3);
  });

  it("moves -2", () => {
    const _ = patch(document.getElementById("x"), newRect(0, 0, 80, 80));
    const c = patch(document.getElementById("c"), newRect(0, 0, 10, 10));

    const drag = new Drag(document, editor, 40, 40, c);
    drag.move({ clientX: 40, clientY: 20 });

    expect(drag.count()).toBe(-2);
  });

  it("moves -1", () => {
    const _ = patch(document.getElementById("x"), newRect(0, 0, 80, 80));
    const c = patch(document.getElementById("c"), newRect(0, 0, 10, 10));

    const drag = new Drag(document, editor, 40, 40, c);
    drag.move({ clientX: 40, clientY: 30 });

    expect(drag.count()).toBe(-1);
  });

  it("moves 0", () => {
    const _ = patch(document.getElementById("x"), newRect(0, 0, 80, 80));
    const c = patch(document.getElementById("c"), newRect(0, 0, 10, 10));

    const drag = new Drag(document, editor, 40, 40, c);
    drag.move({ clientX: 60, clientY: 40 });

    expect(drag.count()).toBe(0);
  });

  it("moves +1", () => {
    const _ = patch(document.getElementById("x"), newRect(0, 0, 80, 80));
    const c = patch(document.getElementById("c"), newRect(0, 0, 10, 10));

    const drag = new Drag(document, editor, 40, 40, c);
    drag.move({ clientX: 40, clientY: 50 });

    expect(drag.count()).toBe(+1);
  });

  it("moves +2", () => {
    const _ = patch(document.getElementById("x"), newRect(0, 0, 80, 80));
    const c = patch(document.getElementById("c"), newRect(0, 0, 10, 10));

    const drag = new Drag(document, editor, 40, 40, c);
    drag.move({ clientX: 40, clientY: 60 });

    expect(drag.count()).toBe(+2);
  });

  it("moves +3", () => {
    const _ = patch(document.getElementById("x"), newRect(0, 0, 80, 80));
    const c = patch(document.getElementById("c"), newRect(0, 0, 10, 10));

    const drag = new Drag(document, editor, 40, 40, c);
    drag.move({ clientX: 40, clientY: 70 });

    expect(drag.count()).toBe(+3);
  });

  it("moves +1 x 3", () => {
    const _ = patch(document.getElementById("x"), newRect(0, 0, 80, 80));
    const c = patch(document.getElementById("c"), newRect(0, 0, 10, 10));

    const drag = new Drag(document, editor, 40, 40, c);
    drag.move({ clientX: 40, clientY: 50 });
    drag.move({ clientX: 40, clientY: 60 });
    drag.move({ clientX: 40, clientY: 70 });

    expect(drag.count()).toBe(+3);
  });

  it("scrolls up", () => {
    const x = patch(document.getElementById("x"), newRect(0, 0, 80, 80));
    const c = patch(document.getElementById("c"), newRect(0, 0, 10, 10));

    const drag = new Drag(document, editor, 40, 40, c);
    drag.move({ clientX: 40, clientY: 10 });

    const top0 = x.scrollTop;
    animate();
    const top1 = x.scrollTop;
    animate();
    const top2 = x.scrollTop;

    expect(top1).toBeLessThan(top0);
    expect(top2).toBeLessThan(top1);
  });

  it("scrolls down", () => {
    const x = patch(document.getElementById("x"), newRect(0, 0, 80, 80));
    const c = patch(document.getElementById("c"), newRect(0, 0, 10, 10));

    const drag = new Drag(document, editor, 40, 40, c);
    drag.move({ clientX: 40, clientY: 70 });

    const top0 = x.scrollTop;
    animate();
    const top1 = x.scrollTop;
    animate();
    const top2 = x.scrollTop;

    expect(top1).toBeGreaterThan(top0);
    expect(top2).toBeGreaterThan(top1);
  });

  it("ends", () => {
    const _ = patch(document.getElementById("x"), newRect(0, 0, 80, 80));
    const c = patch(document.getElementById("c"), newRect(0, 0, 10, 10));

    const drag = new Drag(document, editor, 40, 40, c);
    drag.move({ clientX: 40, clientY: 50 });

    drag.end();

    expect(document.querySelector("dragOrig")).toBeNull();
    expect(editor.undo()).toBe(true);
  });

  it("cancels", () => {
    const _ = patch(document.getElementById("x"), newRect(0, 0, 80, 80));
    const c = patch(document.getElementById("c"), newRect(0, 0, 10, 10));

    const drag = new Drag(document, editor, 40, 40, c);
    drag.move({ clientX: 40, clientY: 50 });

    drag.cancel();

    expect(document.querySelector("dragOrig")).toBeNull();
    expect(editor.undo()).toBe(false);
  });
});
