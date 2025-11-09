// Copyright 2025 Robert Kooima
//
// This file is licensed under the MIT License; see LICENSE for details.

import { Point } from "./point.js";
import { Range } from "./range.js";

export class Selection {
  constructor(document) {
    this.document = document;
    this.range = Range.at(Point.at(document.body, document.body.firstChild));
  }

  change(range) {
    // unset the point and range attributes across the current range
    // update the current range
    // set the point and range attributes across the current range
  }

  up(_meta, _alt, _shift) {
  }

  down(_meta, _alt, _shift) {
  }

  left(_meta, _alt, _shift) {
  }

  right(_meta, _alt, _shift) {
  }
}
