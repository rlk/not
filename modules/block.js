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

export function previousBlockSibling(block) {
  return block.previousElementSibling || null;
}

export function nextBlockSibling(block) {
  return block.nextElementSibling || null;
}

export function hasChildBlocks(block) {
  return blockList(block)?.children?.length > 0;
}

export function firstBlockChild(block) {
  return blockList(block)?.firstElementChild || null;
}

export function lastBlockChild(block) {
  return blockList(block)?.lastElementChild || null;
}

export function blockChildAt(block, index) {
  return block?.children?.[1]?.children?.[index] || null;
}

export function blockChildIndex(block) {
  return Array.from(block.parentElement.children).indexOf(block);
}

export function previousBlockCousin(block) {
  return blockChildAt(
    previousBlockSibling(parentBlock(block)),
    blockChildIndex(block),
  );
}

export function nextBlockCousin(block) {
  return blockChildAt(
    nextBlockSibling(parentBlock(block)),
    blockChildIndex(block),
  );
}

// Appends a block to a parent, adding the child block list if needed.
export function appendBlock(command, parent, block) {
  if (!blockList(parent)) {
    command.append(parent, parent.ownerDocument.createElement("ol"));
  }

  command.append(blockList(parent), block);
}

// Inserts a block in a parent, adding the child block list if needed.
export function insertBlock(command, parent, block, sibling) {
  if (!blockList(parent)) {
    command.append(parent, parent.ownerDocument.createElement("ol"));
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

// Moves a block one step up in the traversal.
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
    return 1;
  } else if (parent.tagName !== rootTag) {
    command.sub((sub) => {
      removeBlock(sub, parent, block);
    });
    command.sub((sub) => {
      insertBlock(sub, parentBlock(parent), block, parent);
    });
    return 1;
  }
  return 0;
}

// Moves a block one step down in the traversal.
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
    return 1;
  } else if (parent.tagName !== rootTag) {
    command.sub((sub) => {
      removeBlock(sub, parent, block);
    });
    command.sub((sub) => {
      insertBlock(sub, parentBlock(parent), block, nextBlockSibling(parent));
    });
    return 1;
  }
  return 0;
}

// Moves a single block by the given number of steps, negative or positive.
// Each step uses one removal and one insertion, so once finished, the command
// is optimized by eliminating all but the first removal and the last insertion.
function moveOne(command, block, count) {
  let total = 0;
  let moved = 1;
  for (let i = 0; moved > 0 && i < Math.abs(count); i++) {
    if (count < 0) {
      moved = moveUp(command, block);
    } else {
      moved = moveDown(command, block);
    }
    total += moved;
  }
  if (command.operations.length > 2) {
    command.operations = [
      command.operations.at(0),
      command.operations.at(-1),
    ];
  }
  return total;
}

// Moves a range of blocks by the given number of steps, negative or positive.
// The first block moves as far as possible. The rest move the same distance.
export function moveCount(command, range, count) {
  const first = range.at.reference;

  // Early-out the trivial cases.
  if (range.isEmpty()) {
    moveOne(command, first, count);
    return Range.of(Point.of(first));
  }
  if (range.isSingle()) {
    moveOne(command, first, count);
    return Range.over(first);
  }

  const list = Array.from(range.siblings());
  const last = list.at(-1);

  if (count > 0) {
    list.reverse();
  }

  const [head, ...tail] = list;

  // Move the first, then move the rest.
  const steps = command.sub((c) => moveOne(c, head, count));
  if (steps > 0) {
    for (const block of tail) {
      command.sub((command) =>
        moveOne(command, block, count > 0 ? steps : -steps)
      );
    }
  }

  // Family relationships will have changed. Return a new Range to accommodate.
  const next = last.nextElementSibling ?? null;
  return Range.of(
    Point.of(first, first.parentElement),
    Point.of(next, first.parentElement),
  );
}

// Moves a block from before the range to after it.
export function movePrevious(command, range) {
  if (range.isEmpty()) {
    return movePrevious(command, range.expand()).collapse();
  }

  const first = range.at.reference;
  const next = range.to.reference;

  const parent = parentBlock(first);
  const sibling = previousBlockSibling(first);

  if (sibling) {
    command.remove(blockList(parent), sibling);
    command.insert(blockList(parent), sibling, next);

    return Range.of(
      Point.of(first, first.parentElement),
      Point.of(sibling, first.parentElement),
    );
  }
  return range;
}

// Moves a block from after the range to before it.
export function moveNext(command, range) {
  if (range.isEmpty()) {
    return moveNext(command, range.expand()).collapse();
  }

  const first = range.at.reference;
  const next = range.to.reference;

  if (next) {
    const parent = parentBlock(first);
    const sibling = nextBlockSibling(next);

    command.remove(blockList(parent), next);
    command.insert(blockList(parent), next, first);

    return Range.of(
      Point.of(first, first.parentElement),
      Point.of(sibling, first.parentElement),
    );
  }
  return range;
}
