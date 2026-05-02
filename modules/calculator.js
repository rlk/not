// Copyright 2026 Robert Kooima
//
// This file is licensed under the MIT License; see LICENSE for details.

export class Calculator {
  constructor(document) {
    this.document = document;
  }

  evaluate(expression) {
    console.log("EVALUATE", expression);
    return "2";
  }

  refresh() {
    this.document.querySelectorAll("output").forEach((output)=>{
      output.textContents = this.evaluate(output.dataSet.expr);
    });
  }
}
