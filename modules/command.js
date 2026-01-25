// Copyright 2025 Robert Kooima
//
// This file is licensed under the MIT License; see LICENSE for details.

import {
  Append,
  Assign,
  Attribute,
  Insert,
  Remove,
  Replace,
} from "./operation.js";
import { Range } from "./range.js";

export class Command {
  constructor(blockMode) {
    this.blockMode = blockMode;
    this.preRange = undefined;
    this.postRange = undefined;
    this.operations = [];
  }

  // Creates a block, executes the action, and stores the pre and post ranges.
  static create(blockMode, range, action) {
    const command = new Command(blockMode);

    command.preRange = range?.copy();
    command.postRange = action(command)?.copy();

    return command;
  }

  static createBlock(range, action) {
    return Command.create(true, range, action);
  }

  static createInline(range, action) {
    return Command.create(false, range, action);
  }

  isBlockMode() {
    return this.blockMode;
  }

  getPreRange() {
    return this.preRange;
  }

  getPostRange() {
    return this.postRange;
  }

  add(operation) {
    this.operations.push(operation);
    operation.do();
  }

  do() {
    this.operations.forEach((operation) => operation.do());
  }

  undo() {
    this.operations.toReversed().forEach((operation) => operation.undo());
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

  attribute(node, name, newValue, oldValue) {
    this.add(new Attribute(node, name, newValue, oldValue));
    return this;
  }

  // Returns a new command merging `this` with `next`.
  // Assumes `this.mergesWith(next)` is true.
  mergedWith(next) {
    const thisOp = this.operations[0];
    const nextOp = next.operations[0];
    const command = new Command(this.blockMode);

    command.preRange = this.preRange;
    command.operations.push(
      new Assign(
        thisOp.node,
        nextOp.newValue,
        thisOp.oldValue,
      ),
    );
    command.postRange = Range.of(
      this.postRange.at.withReference(
        Math.min(
          this.postRange.at.reference,
          next.postRange.at.reference,
        ),
      ),
      this.postRange.to.withReference(
        Math.max(
          this.postRange.to.reference,
          next.postRange.to.reference,
        ),
      ),
    );
    return command;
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

    // Neither operation modifies an attribute.
    if (this.operations[0].name !== undefined){
      return false;
    }
    if (next.operations[0].name !== undefined){
      return false;
    }

    // Both operations change the nodeValues.
    if (this.operations[0].newValue === undefined) {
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
    return this.postRange.to.isEqualTo(next.preRange.at);
  }
}
