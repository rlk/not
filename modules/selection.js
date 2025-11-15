// Copyright 2025 Robert Kooima
//
// This file is licensed under the MIT License; see LICENSE for details.

export class Selection {
  // Invariants:
  // - If point is set then selection is empty.
  // - If selection is non-empty then point is undefined;
  constructor(document) {
    this.document = document;
    this.point = undefined;
    this.selection = [];
  }

  blockMode() {
    return false;
  }

  editables() {
    return this.document.querySelectorAll("[contenteditable]");
  }

  elementBefore(element) {
    const all = this.editables();
    const index = Array.from(all).indexOf(element);

    if (index < 0 && all.length > 0) {
      return all[0];
    }
    if (index > 0) {
      return all[index - 1];
    }
    return element;
  }

  elementAfter(element) {
    const all = this.editables();
    const index = Array.from(all).indexOf(element);

    if (index < 0 && all.length > 0) {
      return all[0];
    }
    if (index < all.length - 1) {
      return all[index + 1];
    }
    return element;
  }

  change(point, selection) {
    this.document.querySelectorAll(".point").forEach((node) => {
      node.classList.remove("point");
    });
    this.document.querySelectorAll(".selection").forEach((node) => {
      node.classList.remove("selection");
    });

    this.point = point;
    this.selection = selection;

    if (this.point) {
      console.log(this.point);
      this.point.classList.add("point");
    }
    this.selection.forEach((element) => {
      element.classList.add("selection");
    });
  }

  up(shift) {
    const first = this.selection.at(0);
    if (shift) {
      if (this.point) {
        this.change(undefined, [this.point]);
      } else {
        this.change(undefined, [this.elementBefore(first), ...this.selection]);
      }
    } else {
      if (this.point) {
        this.change(this.elementBefore(this.point), []);
      } else {
        this.change(this.elementBefore(first), []);
      }
    }
  }

  down(shift) {
    const last = this.selection.at(-1);
    if (shift) {
      if (this.point) {
        this.change(undefined, [this.elementAfter(this.point)]);
      } else {
        this.change(undefined, [...this.selection, this.elementAfter(last)]);
      }
    } else {
      if (this.point) {
        this.change(this.elementAfter(this.point), []);
      } else {
        this.change(last, []);
      }
    }
  }

  left(_meta, _alt, _shift) {
  }

  right(_meta, _alt, _shift) {
  }
}
