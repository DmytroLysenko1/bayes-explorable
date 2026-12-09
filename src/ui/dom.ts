export function required<T extends Element>(root: ParentNode, selector: string): T {
  const element = root.querySelector<T>(selector);
  if (element === null) {
    throw new Error(`missing element ${selector}`);
  }
  return element;
}

export function optional<T extends Element>(root: ParentNode, selector: string): T | null {
  return root.querySelector<T>(selector);
}

export class TextBinder {
  constructor(private readonly root: ParentNode) {}

  bind(key: string, text: string): void {
    this.root.querySelectorAll<HTMLElement>(`[data-bind="${key}"]`).forEach((element) => {
      element.textContent = text;
    });
  }

  bindAll(values: Readonly<Record<string, string>>): void {
    Object.entries(values).forEach(([key, text]) => this.bind(key, text));
  }
}
