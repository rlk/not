// Copyright 2026 Robert Kooima
//
// This file is licensed under the MIT License; see LICENSE for details.

function isFunctionKeyDown(event) {
  return event.type === "keydown" && event.key.match(/F\d+/);
}

function dateString(when) {
  const dateOpt = {
    day: "2-digit",
    year: "numeric",
    month: "2-digit",
  };
  const timeOpt = {
    hour: "numeric",
    minute: "2-digit",
    second: "2-digit",
    hour12: true,
  };
  const dayOpt = {
    weekday: "short",
  };

  const time = when.toLocaleString("en-US", timeOpt);
  const day = when.toLocaleString("en-US", dayOpt);
  const date = when.toLocaleString("en-CA", dateOpt);

  return `${time} ${day} ${date}`;
}

class Tool {
  constructor(document, storage, selection, data, id) {
    this.document = document;
    this.storage = storage;
    this.selection = selection;
    this.data = data;
    this.range = undefined;
    this.pop = undefined;

    this.inputElement = document.getElementById(id);
    this.inputElement.focus ??= () => {};
    this.inputElement.blur ??= () => {};
  }

  enter(range, pop) {
    this.range = range;
    this.pop = pop;
    this.selection.deactivate();
    this.inputElement.focus();
  }

  leave() {
    this.inputElement.blur();
    this.pop?.();
  }
}

class Search extends Tool {
  constructor(document, storage, selection, data) {
    super(document, storage, selection, data, "search");

    this.formElement = document.getElementById("search-form");
    this.createElement = document.getElementById("create");
    this.resultsElement = document.getElementById("results");
  }

  handlesEvent(event) {
    if (isFunctionKeyDown(event)) {
      return false;
    } else {
      return event.target?.closest?.("search");
    }
  }

  async handleEvent(event) {
    switch (event.type) {
      case "click":
        await this.click(event);
        break;
      case "input":
        await this.input(event);
        break;
      case "keydown":
        await this.keydown(event);
        break;
      case "submit":
        await this.submit(event);
        break;
    }
  }

  async click(event) {
    if (
      this.createElement.firstElementChild === event.target &&
      this.createElement.firstElementChild.textContent.length > 0
    ) {
      await this.data.create(
        this.createElement.firstElementChild.textContent,
      );
    }
    if (parseInt(event.target.id)) {
      await this.data.load(parseInt(event.target.id));
    }
  }

  input(event) {
    const value = event.target.value.trim();
    this.createElement.firstElementChild.textContent = value;
    this.showCreate();
  }

  async keydown(event) {
    if (event.metaKey && event.key === "Enter") {
      if (this.createElement.firstElementChild.textContent.length > 0) {
        await this.data.create(
          this.createElement.firstElementChild.textContent,
        );
      }
    }

    if (event.metaKey && event.key === "s") {
      event.preventDefault();
      this.leave();
      this.selection.activate();
    }
  }

  async select(index) {
    const target = this.resultsElement.children[index];
    if (target) {
      await this.data.load(parseInt(target.id));
    }
  }

  async submit(event) {
    event?.preventDefault();

    const input = this.inputElement.value?.trim();
    let results = [];

    if (input && input.length > 0) {
      try {
        results = await this.data.search(input);
      } catch (_) {
        results = [];
      }
    } else {
      this.hideCreate();
    }

    await this.#showResults(results);
    return results;
  }

  // Creates a search result list item that can load its keyed data.
  async #createResult(key) {
    const item = this.document.createElement("li");
    const text = this.document.createElement("span");
    const space = this.document.createElement("span");
    const date = this.document.createElement("span");
    // const meta = await this.storage.getMeta(key);

    item.id = key;
    item.append(text);
    item.append(space);
    item.append(date);
    item.addEventListener("click", this);

    text.className = "blurb";
    space.className = "space";
    date.className = "date";

    text.append("⋯");
    date.append("⋯");

    this.storage.getMeta(key).then((meta) => {
      text.textContent = meta.blurb;
      date.textContent = dateString(meta.date);
    });

    return item;
  }

  // Creates a list of search results.
  async #showResults(results) {
    while (this.resultsElement.hasChildNodes()) {
      this.resultsElement.removeChild(this.resultsElement.lastChild);
    }
    for (const result of results.slice(0, 9)) {
      const item = await this.#createResult(result);
      this.resultsElement.append(item);
    }
  }

  showCreate() {
    this.createElement.hidden = this.createElement.textContent.length == 0;
  }

  hideCreate() {
    this.createElement.hidden = true;
  }

  enter(range, pop) {
    this.showCreate();
    super.enter(range, pop);
  }

  leave() {
    this.hideCreate();
    super.leave();
  }
}

class Attribute extends Tool {
  constructor(document, storage, selection, editor, data) {
    super(document, storage, selection, data, "attribute");

    this.selection = selection;
    this.editor = editor;

    this.formElement = document.getElementById("attribute-form");
    this.footerElement = document.querySelector("footer");
    this.element = undefined;
  }

  handlesEvent(event) {
    return event.target?.closest?.("footer");
  }

  handleEvent(event) {
    switch (event.type) {
      case "input":
        this.input(event);
        break;
      case "keydown":
        this.keydown(event);
        break;
      case "submit":
        this.submit(event);
        break;
      case "focusout":
        this.focusout(event);
        break;
    }
  }

  input(_) {
    this.inputElement.classList.add("dirty");
  }

  keydown(event) {
    if (event.type === "keydown" && event.key === "Enter" && !event.shiftKey) {
      event.preventDefault();
      this.submit();
    }

    if (event.metaKey && event.key === "e") {
      event.preventDefault();
      this.leave();
      this.selection.activate();
    }
  }

  submit(event) {
    event?.preventDefault();

    const value = this.inputElement.value;

    if (this.element && this.element.tagName === "A") {
      this.editor.attribute(this.range, this.element, "href", value);
    }
    this.inputElement.classList.remove("dirty");
    this.leave();
  }

  focusout() {
    this.inputElement.classList.remove("dirty");
  }

  showEditor(range) {
    this.inputElement.value = range.at.toElement().getAttribute("href");
    this.footerElement.hidden = false;
  }

  hideEditor() {
    this.footerElement.hidden = true;
  }

  enter(range, pop) {
    const element = range.at.toElement();

    this.inputElement.value = element.getAttribute("href");
    this.element = element;
    super.enter(range, pop);
  }
}

export class Tools {
  constructor(document, storage, selection, editor, data) {
    this.document = document;
    this.storage = storage;
    this.selection = selection;
    this.editor = editor;
    this.data = data;

    this.search = new Search(document, storage, selection, data);
    this.attribute = new Attribute(document, storage, selection, editor, data);

    this.data.refresh = () => {
      this.search.submit();
      this.search.leave();
      this.attribute.leave();
      selection.refresh();
      editor.refresh();
    };
  }
}
