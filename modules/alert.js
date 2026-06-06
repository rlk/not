// Copyright 2025 Robert Kooima
//
// This file is licensed under the MIT License; see LICENSE for details.

export class Alert {
  constructor(document, type = "sine", frequency = 880, duration = 0.02) {
    this.document = document;
    this.type = type;
    this.frequency = frequency;
    this.duration = duration;

    if (globalThis.AudioContext) {
      this.audioContext = new globalThis.AudioContext();
    }
  }

  bell() {
    if (this.audioContext) {
      const now = this.audioContext.currentTime;

      const oscillator1 = this.audioContext.createOscillator();
      const oscillator2 = this.audioContext.createOscillator();

      oscillator1.connect(this.audioContext.destination);
      oscillator2.connect(this.audioContext.destination);

      oscillator1.type = this.type;
      oscillator2.type = this.type;

      oscillator1.frequency.setValueAtTime(this.frequency, now);
      oscillator2.frequency.setValueAtTime(this.frequency * 1.414, now);

      oscillator1.start();
      oscillator2.start(now + this.duration);

      oscillator1.stop(now + this.duration);
      oscillator2.stop(now + 2 * this.duration);
    }

    const wrap = this.document.getElementById("spinwrap");
    if (wrap) {
      const img = this.document.createElement("img");
      img.classList.add("pulse");
      img.setAttribute("src", "favicon.svg");

      wrap.append(img);

      this.timer = setTimeout(() => img.remove(), 500);
    }
  }
}
