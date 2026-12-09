const OFFSET = 14;

export class Tooltip {
  private readonly element: HTMLDivElement;

  constructor(parent: HTMLElement) {
    this.element = document.createElement('div');
    this.element.className = 'tooltip';
    this.element.setAttribute('role', 'status');
    this.element.setAttribute('aria-live', 'polite');
    this.element.hidden = true;
    parent.append(this.element);
  }

  show(lines: readonly string[], clientX: number, clientY: number): void {
    this.element.replaceChildren(
      ...lines.map((line, index) => {
        const row = document.createElement(index === 0 ? 'strong' : 'span');
        row.textContent = line;
        return row;
      }),
    );
    this.element.hidden = false;
    this.place(clientX, clientY);
  }

  hide(): void {
    this.element.hidden = true;
  }

  private place(clientX: number, clientY: number): void {
    const { width, height } = this.element.getBoundingClientRect();
    const left = clientX + OFFSET + width > window.innerWidth ? clientX - OFFSET - width : clientX + OFFSET;
    const top = clientY - OFFSET - height < 0 ? clientY + OFFSET : clientY - OFFSET - height;
    this.element.style.transform = `translate(${Math.max(4, left + window.scrollX)}px, ${top + window.scrollY}px)`;
  }
}
