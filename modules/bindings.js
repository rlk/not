// Copyright 2025 Robert Kooima
//
// This file is licensed under the MIT License; see LICENSE for details.

export const NONE = 0;
export const SHIFT = 1;
export const ALT = 2;
export const META = 4;

// Maps key codes onto function bindings, separately for block and inline modes.
export class Bindings {
  constructor() {
    this.block = new Map();
    this.inline = new Map();
  }

  setAll(key, modifiers, func) {
    this.setBlock(key, modifiers, func);
    this.setInline(key, modifiers, func);
  }

  setBlock(key, modifiers, func) {
    if (!this.block.has(key)) {
      this.block.set(key, new Map());
    }
    this.block.get(key).set(modifiers, func);
  }

  setInline(key, modifiers, func) {
    if (!this.inline.has(key)) {
      this.inline.set(key, new Map());
    }
    this.inline.get(key).set(modifiers, func);
  }

  getBlock(key, modifiers) {
    return this.block.get(key)?.get(modifiers);
  }

  getInline(key, modifiers) {
    return this.inline.get(key)?.get(modifiers);
  }
}
