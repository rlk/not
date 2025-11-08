// Copyright 2025 Robert Kooima
//
// This file is licensed under the MIT License; see LICENSE for details.

import { beforeAll, describe, it } from "@std/testing/bdd";
import { assertSpyCall, spy } from "@std/testing/mock";
import { Alert } from "./alert.js";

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
  let alert;
  let setSpy;
  let stopSpy;
  let startSpy;
  globalThis.AudioContext = MockAudioContext;

  beforeAll(() => {
    alert = new Alert("foo", 123, 4.0);

    setSpy = spy(alert.audioContext.oscillator.frequency, "setValueAtTime");
    stopSpy = spy(alert.audioContext.oscillator, "stop");
    startSpy = spy(alert.audioContext.oscillator, "start");

  });

  it("rings the bell", () => {
    alert.bell();

    assertSpyCall(setSpy, 0, { args: [ 123, 0]});
    assertSpyCall(stopSpy, 0, { args: [ 4.0 ]});
    assertSpyCall(startSpy, 0, { args: []});
  });
});
