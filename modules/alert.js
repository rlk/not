// Copyright 2025 Robert Kooima
//
// This file is licensed under the MIT License; see LICENSE for details.

export class Alert {
  constructor(type = "sine", frequency = 880, duration = 0.03) {
    this.type = type;
    this.frequency = frequency;
    this.duration = duration;

    if (globalThis.AudioContext) {
      this.audioContext = new globalThis.AudioContext();
    }
  }

  bell() {
    if (this.audioContext) {
      const oscillator = this.audioContext.createOscillator();
      const now = this.audioContext.currentTime;

      oscillator.connect(this.audioContext.destination);
      oscillator.type = this.type;
      oscillator.frequency.setValueAtTime(this.frequency, now);
      oscillator.start();
      oscillator.stop(now + this.duration);
    }
  }
}
