// Copyright 2026 Robert Kooima
//
// This file is licensed under the MIT License; see LICENSE for details.

import { rootTag } from "./document.js";
import { Point } from "./point.js";
import { Range } from "./range.js";

export function blockHead(block) {
  return block.children?.[0];
}

export function blockList(block) {
  return block.children?.[1];
}

export function parentBlock(block) {
  return block.parentElement?.parentElement;
}

export function nextBlockSibling(block) {
  return block.nextElementSibling || null;
}

export function previousBlockSibling(block) {
  return block.previousElementSibling || null;
}

export function hasChildBlocks(block) {
  return blockList(block)?.children?.length > 0;
}

export function lastBlockChild(block) {
  return blockList(block)?.lastElementChild || null;
}

export function firstBlockChild(block) {
  return blockList(block)?.firstElementChild || null;
}

// Appends a block to a parent, adding the child block list if needed.
export function appendBlock(command, parent, block) {
  if (!blockList(parent)) {
    command.append(parent, parent.ownerDocument.createElement("OL"));
  }

  command.append(blockList(parent), block);
}

// Inserts a block in a parent, adding the child block list if needed.
export function insertBlock(command, parent, block, sibling) {
  if (!blockList(parent)) {
    command.append(parent, parent.ownerDocument.createElement("OL"));
  }

  command.insert(blockList(parent), block, sibling);
}

// Removes a block from its parent, removing the child block list if possible.
export function removeBlock(command, parent, block) {
  command.remove(blockList(parent), block);

  if (!hasChildBlocks(parent)) {
    command.remove(parent, blockList(parent));
  }
}

//-----------------------------------------------------------------------------

// Moves a block up, using exactly one removal and one insertion operation.
function moveUp(command, block) {
  const parent = parentBlock(block);
  const sibling = previousBlockSibling(block);

  if (sibling) {
    command.sub((sub) => {
      removeBlock(sub, parent, block);
    });
    command.sub((sub) => {
      appendBlock(sub, sibling, block);
    });
  } else if (parent.tagName !== rootTag) {
    command.sub((sub) => {
      removeBlock(sub, parent, block);
    });
    command.sub((sub) => {
      insertBlock(sub, parentBlock(parent), block, parent);
    });
  }
}

// Moves a block down, using exactly one removal and one insertion operation.
function moveDown(command, block) {
  const parent = parentBlock(block);
  const sibling = nextBlockSibling(block);

  if (sibling) {
    command.sub((sub) => {
      removeBlock(sub, parent, block);
    });
    command.sub((sub) => {
      insertBlock(sub, sibling, block, firstBlockChild(sibling));
    });
  } else if (parent.tagName !== rootTag) {
    command.sub((sub) => {
      removeBlock(sub, parent, block);
    });
    command.sub((sub) => {
      insertBlock(sub, parentBlock(parent), block, nextBlockSibling(parent));
    });
  }
}

// Moves a single block by the given number of steps, negative or positive.
// Each step uses one removal and one insertion, so once finished, the command
// is optimized by eliminating all but the first removal and the last insertion.
function moveOne(command, block, count) {
  for (let i = 0; i < Math.abs(count); i++) {
    if (count < 0) {
      moveUp(command, block);
    } else {
      moveDown(command, block);
    }
  }
  if (command.operations.length > 2) {
    command.operations = [
      command.operations.at(0),
      command.operations.at(-1),
    ];
  }
  return block;
}

// Moves a range of blocks by the given number of steps, negative or positive.
export function moveCount(command, range, count) {
  if (range.isEmpty()) {
    return Range.of(Point.of(moveOne(command, range.at.reference, count)));
  }
  if (range.isSingle()) {
    return Range.over(moveOne(command, range.at.reference, count));
  }
  return Range.of(Point.of(moveOne(command, range.at.reference, count)));
}
