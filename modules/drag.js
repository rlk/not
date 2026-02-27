// Copyright 2026 Robert Kooima
//
// This file is licensed under the MIT License; see LICENSE for details.

import { Range } from "./range.js";

export class Drag {
  constructor(document, editor, startX, startY, target) {
    this.document = document;
    this.editor = editor;
    this.startX = startX;
    this.startY = startY;

    this.dragOrig = target;
    this.dragCount = 0;

    this.scrollSpeed = 0;
    this.scrollElement = undefined;
    this.scrollRect = undefined;
    this.scrollId = undefined;

    if (this.dragOrig) {
      this.start();
      this.scrollElement = this.document.querySelector("MAIN");
      this.scrollRect = this.scrollElement.getBoundingClientRect();
      this.scrollId = globalThis.requestAnimationFrame(() => this.scroll());
    }
  }

  start() {
    const rect = this.dragOrig.getBoundingClientRect();

    this.dragCopy = this.dragOrig.cloneNode(true);

    this.dragOrig.classList.add("dragOrig");
    this.dragCopy.classList.add("dragCopy");

    this.dragCopy.getBoundingClientRect ??= this.dragOrig.getBoundingClientRect;
    this.dragCopy.style ??= {};

    this.dragCopy.style.top = `${rect.top}px`;
    this.dragCopy.style.left = `${rect.left}px`;
    this.dragCopy.style.width = `${rect.width}px`;
    this.dragCopy.style.height = `${rect.height}px`;

    this.document.body.appendChild(this.dragCopy);
  }

  count() {
    return this.dragCount;
  }

  scroll() {
    if (this.scrollElement) {
      if (this.scrollSpeed < 0 || this.scrollSpeed > 0) {
        this.scrollElement.scrollTop += this.scrollSpeed;
      }
      this.scrollId = globalThis.requestAnimationFrame(() => this.scroll());
    }
  }

  follow(event) {
    if (this.scrollElement) {
      const top = this.scrollRect.height * 0.15;
      const bot = this.scrollRect.height * 0.85;
      const dY = event.clientY - this.scrollRect.top;

      if (dY < top) {
        this.scrollSpeed = -Math.max(1, (top - dY) / 2);
      } else if (dY > bot) {
        this.scrollSpeed = +Math.max(1, (dY - bot) / 2);
      } else {
        this.scrollSpeed = 0;
      }
    }
  }

  move(event) {
    if (this.dragOrig) {
      const dX = event.clientX - this.startX;
      const dY = event.clientY - this.startY;

      this.dragCopy.style.transform = `translate(${dX}px, ${dY}px)`;

      if (this.dragCount !== 0) {
        this.editor.undo();
      }

      const dist = (count) => {
        this.editor.moveCount(Range.over(this.dragOrig), count);

        const orig = this.dragOrig.getBoundingClientRect();
        const copy = this.dragCopy.getBoundingClientRect();
        const dx = copy.x - orig.x;
        const dy = copy.y - orig.y;

        this.editor.undo();

        return Math.sqrt(dx * dx + dy * dy);
      };

      const tests = [
        this.dragCount - 1,
        this.dragCount + 1,
        this.dragCount - 2,
        this.dragCount + 2,
        this.dragCount - 3,
        this.dragCount + 3,
      ];

      const [_, n] = tests
        .map((n) => [dist(n), n])
        .reduce(([a, m], [d, n]) => d < a ? [d, n] : [a, m], [
          dist(this.dragCount),
          this.dragCount,
        ]);

      this.dragCount = n;

      if (this.dragCount !== 0) {
        this.editor.moveCount(Range.over(this.dragOrig), this.dragCount);
      }

      this.follow(event);
    }
  }

  end() {
    if (this.dragOrig) {
      this.dragOrig.classList.remove("dragOrig");
    }
    if (this.dragCopy) {
      this.document.body.removeChild(this.dragCopy);
    }
    if (this.scrollId) {
      globalThis.cancelAnimationFrame(this.scrollId);
    }
  }

  cancel() {
    if (this.dragCount !== 0) {
      this.editor.undo();
    }
    this.end();
  }
}
