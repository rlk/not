// Copyright 2025 Robert Kooima
//
// This file is licensed under the MIT License; see LICENSE for details.

import { Append, Assign, Insert, Remove, Replace } from "./operation.js";
import { Range } from "./range.js";

export class Command {
  constructor() {
    this.operations = [];
  }

  static create(before, action) {
    const command = new Command();

    command.beforeRange = before?.copy();
    const after = action(command, before);
    command.afterRange = after?.copy();

    return command;
  }

  add(operation) {
    this.operations.push(operation);
    operation.do();
  }

  do() {
    this.operations.forEach((operation) => operation.do());
    return this.afterRange;
  }

  undo() {
    this.operations.toReversed().forEach((operation) => operation.undo());
    return this.beforeRange;
  }

  append(parent, child) {
    this.add(new Append(parent, child));
    return this;
  }

  insert(parent, child, sibling) {
    this.add(new Insert(parent, child, sibling));
    return this;
  }

  remove(parent, child) {
    this.add(new Remove(parent, child));
    return this;
  }

  replace(parent, newChild, oldChild) {
    this.add(new Replace(parent, newChild, oldChild));
    return this;
  }

  assign(node, newValue, oldValue) {
    this.add(new Assign(node, newValue, oldValue));
    return this;
  }

  // Two Command objects may be merged if...
  mergesWith(next) {
    // They both have exactly one Operation.
    if (this.operations.length !== 1) {
      return false;
    }
    if (next.operations.length !== 1) {
      return false;
    }

    // Both operations modify the same node.
    if (this.operations[0].node !== next.operations[0].node) {
      return false;
    }

    // Both operations change the nodeValues.
    if (this.operations[0].newValue === undefined) {
      return false;
    }
    if (this.operations[0].oldValue === undefined) {
      return false;
    }
    if (next.operations[0].newValue === undefined) {
      return false;
    }
    if (next.operations[0].oldValue === undefined) {
      return false;
    }

    // Their operations are transitive in value.
    if (this.operations[0].newValue !== next.operations[0].oldValue) {
      return false;
    }

    // Their ranges connect.
    return this.afterRange.end.equals(next.beforeRange.start);
  }

  mergedWith(next) {
    const thisOp = this.operations[0];
    const nextOp = next.operations[0];
    const command = new Command();

    command.beforeRange = this.beforeRange
    command.assign(
      thisOp.node,
      nextOp.newValue,
      thisOp.oldValue,
    );
    command.afterRange = Range.from(
      this.afterRange.start.withReference(
        Math.min(
          this.afterRange.start.reference,
          next.afterRange.start.reference,
        ),
      ),
      this.afterRange.end.withReference(
        Math.max(
          this.afterRange.end.reference,
          next.afterRange.end.reference,
        ),
      ),
    );
    return command;
  }
}
