// Copyright 2026 Robert Kooima
//
// This file is licensed under the MIT License; see LICENSE for details.

import { expect } from "@std/expect";
import { describe, it } from "@std/testing/bdd";
import { MockDOMParser } from "./document.mock.js";
import { Metadata } from "./metadata.js";

describe("Metadata constructor", () => {
  Metadata.parser = new MockDOMParser();

  it("stores the text and hash", async () => {
    const text = "<article><h1>H1</h1><p>P</p></article>";
    const md = await Metadata.of(text);
    expect(md.text).toEqual(text);
    expect(md.hash).toEqual(expect.stringMatching(/^c382.*4bfd$/));
  });
});

describe("Metadata blurb extractor", () => {
  Metadata.parser = new MockDOMParser();

  it("chooses the root text", async () => {
    const md = await Metadata.of("<article><h1>H1</h1><p>P</p></article>");
    expect(md.blurb).toEqual("H1");
  });

  it("falls back to empty", async () => {
    const md = await Metadata.of("<div>one</div><div>two</div>");
    expect(md.blurb).toEqual("⋯");
  });
});

describe("Metadata words extractor", () => {
  Metadata.parser = new MockDOMParser();

  it("enumerates all editables", async () => {
    const md = await Metadata.of("<p>alpha</p><p>bravo</p><p>charlie</p>");
    expect(md.words).toEqual(["alpha", "bravo", "charlie"]);
  });

  it("converts to lower case", async () => {
    const md = await Metadata.of("<p>Alpha BRAVO ChArLiE</p>");
    expect(md.words).toEqual(["alpha", "bravo", "charlie"]);
  });

  it("sorts", async () => {
    const md = await Metadata.of("<p>bravo charlie alpha</p>");
    expect(md.words).toEqual(["alpha", "bravo", "charlie"]);
  });

  it("eliminates duplicates", async () => {
    const md = await Metadata.of("<p>alpha bravo alpha charlie</p>");
    expect(md.words).toEqual(["alpha", "bravo", "charlie"]);
  });

  it("handles digits", async () => {
    const md = await Metadata.of("<p>alpha1 bravo2 charlie3 456</p>");
    expect(md.words).toEqual(["456", "alpha1", "bravo2", "charlie3"]);
  });

  it("handles non-ASCII characters", async () => {
    const md = await Metadata.of("<p>¿Qué año es?</p>");
    expect(md.words).toEqual(["año", "es", "qué"]);
  });

  it("handles non-Latin characters", async () => {
    const md = await Metadata.of("<p>Τι χρονιά είναι;</p>");
    expect(md.words).toEqual(["είναι", "τι", "χρονιά"]);
  });
});

describe("Metadata score extractor", () => {
  Metadata.parser = new MockDOMParser();

  it("scores equal count equally", async () => {
    const md = await Metadata.of("<p>alpha alpha bravo bravo</p>");
    expect(md.score.get("alpha")).toEqual(md.score.get("bravo"));
  });

  it("scores higher count higher", async () => {
    const md = await Metadata.of("<p>alpha alpha bravo</p>");
    expect(md.score.get("alpha")).toBeGreaterThan(md.score.get("bravo"));
  });

  it("scores H1 over H2", async () => {
    const md = await Metadata.of("<h1>alpha</h1><h2>bravo</h2>");
    expect(md.score.get("alpha")).toBeGreaterThan(md.score.get("bravo"));
  });

  it("scores H2 over H3", async () => {
    const md = await Metadata.of("<h2>alpha</h2><h3>bravo</h3>");
    expect(md.score.get("alpha")).toBeGreaterThan(md.score.get("bravo"));
  });

  it("scores H3 over text", async () => {
    const md = await Metadata.of("<h3>alpha</h3><p>bravo</p>");
    expect(md.score.get("alpha")).toBeGreaterThan(md.score.get("bravo"));
  });
});
