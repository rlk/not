// Copyright 2025 Robert Kooima
//
// This file is licensed under the MIT License; see LICENSE for details.

import { describe, it } from "@std/testing/bdd";
import { DOMParser } from "@b-fuze/deno-dom";
import { expect } from "@std/expect";
import { Note } from "./note.js";

describe("Note word parser", () => {
  Note.parser = new DOMParser();

  it("enumerates all editables", () => {
    const note = new Note("<p>alpha</p><p>bravo</p><p>charlie</p>");
    expect(note.words).toEqual(["alpha", "bravo", "charlie"]);
  });

  it("converts to lower case", () => {
    const note = new Note("<p>Alpha BRAVO ChArLiE</p>");
    expect(note.words).toEqual(["alpha", "bravo", "charlie"]);
  });

  it("sorts", () => {
    const note = new Note("<p>bravo charlie alpha</p>");
    expect(note.words).toEqual(["alpha", "bravo", "charlie"]);
  });

  it("eliminates duplicates", () => {
    const note = new Note("<p>alpha bravo alpha charlie</p>");
    expect(note.words).toEqual(["alpha", "bravo", "charlie"]);
  });

  it("handles non-ASCII characters", () => {
    const note = new Note("<p>¿Qué año es?</p>");
    expect(note.words).toEqual(["año", "es", "qué"]);
  });

  it("handles non-Latin characters", () => {
    const note = new Note("<p>Τι χρονιά είναι;</p>");
    expect(note.words).toEqual(["είναι", "τι", "χρονιά" ]);
  });

});
