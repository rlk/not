// Copyright 2025 Robert Kooima
//
// This file is licensed under the MIT License; see LICENSE for details.

import { expect } from "@std/expect";
import { beforeAll, describe, it } from "@std/testing/bdd";
import { assertSpyCall, spy } from "@std/testing/mock";
import { Alert } from "./alert.js";
import { parseDocument, setParser } from "./document.js";
import { MockDOMParser } from "./document.mock.js";
import { indexHTML } from "./index.html.js";

setParser(new MockDOMParser());

class MockAudioContext {
  constructor() {
    this.currentTime = 0;
    this.oscillator = {
      type: undefined,
      connect: () => {},
      frequency: { setValueAtTime: () => {} },
      start: () => {},
      stop: () => {},
    };
  }

  createOscillator() {
    return this.oscillator;
  }
}

describe("Alert", () => {
  let document;
  let alert;
  let setSpy;
  let stopSpy;
  let startSpy;
  let timeoutFunc;

  globalThis.AudioContext = MockAudioContext;
  globalThis.setTimeout = (func, _) => {
    timeoutFunc = func;
  };

  beforeAll(() => {
    document = parseDocument(indexHTML);
    alert = new Alert(document, "foo", 123, 4.0);

    setSpy = spy(alert.audioContext.oscillator.frequency, "setValueAtTime");
    stopSpy = spy(alert.audioContext.oscillator, "stop");
    startSpy = spy(alert.audioContext.oscillator, "start");
  });

  it("rings the bell", () => {
    alert.bell();
    timeoutFunc();

    assertSpyCall(setSpy, 0, { args: [123, 0] });
    assertSpyCall(stopSpy, 0, { args: [4.0] });
    assertSpyCall(startSpy, 0, { args: [] });
  });

  it("flashes the menu bar", () => {
    expect(document.querySelectorAll(".pulse").length).toBe(0);
    alert.bell();
    expect(document.querySelectorAll(".pulse").length).toBe(1);
    timeoutFunc();
    expect(document.querySelectorAll(".pulse").length).toBe(0);
  });
});
