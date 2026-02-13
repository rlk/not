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

// Append a block to a parent, adding the block list if needed.
export function appendBlock(command, parent, block) {
  if (!blockList(parent)) {
    command.append(parent, parent.ownerDocument.createElement("OL"));
  }

  command.append(blockList(parent), block);
}

// Insert a block in a parent, adding the block list if needed.
export function insertBlock(command, parent, block, sibling) {
  if (!blockList(parent)) {
    command.append(parent, parent.ownerDocument.createElement("OL"));
  }

  command.insert(blockList(parent), block, sibling);
}

// Remove a block from its parent, removing the block list if possible.
export function removeBlock(command, parent, block) {
  command.remove(blockList(parent), block);

  if (!hasChildBlocks(parent)) {
    command.remove(parent, blockList(parent));
  }
}

//-----------------------------------------------------------------------------

export function moveUp(command, range) {
  const block = range.at.reference;
  const parent = parentBlock(block);
  const sibling = previousBlockSibling(block);

  if (sibling) {
    command.sub((sub) => {
      removeBlock(sub, parent, block);
    });
    command.sub((sub) => {
      appendBlock(sub, sibling, block);
    });

    return Range.of(Point.of(block));
  } else if (parent.tagName !== rootTag) {
    command.sub((sub) => {
      removeBlock(sub, parent, block);
    });
    command.sub((sub) => {
      insertBlock(sub, parentBlock(parent), block, parent);
    });

    return Range.of(Point.of(block));
  }
  return undefined;
}

export function moveDown(command, range) {
  const block = range.at.reference;
  const parent = parentBlock(block);
  const sibling = nextBlockSibling(block);

  if (sibling) {
    command.sub((sub) => {
      removeBlock(sub, parent, block);
    });
    command.sub((sub) => {
      insertBlock(sub, sibling, block, firstBlockChild(sibling));
    });

    return Range.of(Point.of(block));
  } else if (parent.tagName !== rootTag) {
    command.sub((sub) => {
      removeBlock(sub, parent, block);
    });
    command.sub((sub) => {
      insertBlock(sub, parentBlock(parent), block, nextBlockSibling(parent));
    });

    return Range.of(Point.of(block));
  }

  return undefined;
}

export function moveCount(command, range, count) {
  for (let i = 0; range && i < Math.abs(count); i++) {
    if (count < 0) {
      range = moveUp(command, range);
    } else {
      range = moveDown(command, range);
    }
  }

  if (range && command.operations.length > 0) {
    if (command.operations.length > 2) {
      command.operations = [
        command.operations.at(0),
        command.operations.at(-1),
      ];
    }
    return range;
  }

  return undefined;
}
