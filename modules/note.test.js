// Copyright 2025 Robert Kooima
//
// This file is licensed under the MIT License; see LICENSE for details.

import { expect } from "@std/expect";
import { describe, it } from "@std/testing/bdd";
import { MockDOMParser } from "./document.mock.js";
import { Note } from "./note.js";

describe("Note blurb extractor", () => {
  Note.parser = new MockDOMParser();

  it("chooses the root text", () => {
    const note = new Note("<article><h1>H1</h1><p>P</p></article>");
    expect(note.blurb).toEqual("H1");
  });

  it("chooses the first editable", () => {
    const note = new Note("<h2>H2</h2><h3>H3</h3>");
    expect(note.blurb).toEqual("H2");
  });

  it("falls back to empty", () => {
    const note = new Note("<div>one</div><div>two</div><div>three</div>");
    expect(note.blurb).toEqual("");
  });
});

describe("Note words extractor", () => {
  Note.parser = new MockDOMParser();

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

  it("handles digits", () => {
    const note = new Note("<p>alpha1 bravo2 charlie3 456</p>");
    expect(note.words).toEqual(["456", "alpha1", "bravo2", "charlie3"]);
  });

  it("handles non-ASCII characters", () => {
    const note = new Note("<p>¿Qué año es?</p>");
    expect(note.words).toEqual(["año", "es", "qué"]);
  });

  it("handles non-Latin characters", () => {
    const note = new Note("<p>Τι χρονιά είναι;</p>");
    expect(note.words).toEqual(["είναι", "τι", "χρονιά"]);
  });
});

describe("Note score extractor", () => {
  Note.parser = new MockDOMParser();

  it("scores equal count equally", () => {
    const note = new Note("<p>alpha alpha bravo bravo</p>");
    expect(note.score.get("alpha")).toEqual(note.score.get("bravo"));
  });

  it("scores higher count higher", () => {
    const note = new Note("<p>alpha alpha bravo</p>");
    expect(note.score.get("alpha")).toBeGreaterThan(note.score.get("bravo"));
  });

  it("scores H1 over H2", () => {
    const note = new Note("<h1>alpha</h1><h2>bravo</h2>");
    expect(note.score.get("alpha")).toBeGreaterThan(note.score.get("bravo"));
  });

  it("scores H2 over H3", () => {
    const note = new Note("<h2>alpha</h2><h3>bravo</h3>");
    expect(note.score.get("alpha")).toBeGreaterThan(note.score.get("bravo"));
  });

  it("scores H3 over text", () => {
    const note = new Note("<h3>alpha</h3><p>bravo</p>");
    expect(note.score.get("alpha")).toBeGreaterThan(note.score.get("bravo"));
  });
});
