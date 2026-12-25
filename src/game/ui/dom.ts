/** Ajudas pequenas para montar a interface. */
export function el<K extends keyof HTMLElementTagNameMap>(tag: K, className = '', html = ''): HTMLElementTagNameMap[K] {
  const e = document.createElement(tag);
  e.className = className;
  if (html) e.innerHTML = html;
  return e;
}
/** Recomeça a animação de uma classe. */
export function again(e: HTMLElement, name: string): void { e.classList.remove(name); void e.offsetWidth; e.classList.add(name); }
