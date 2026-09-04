const PATH = {
  prev: "M15 4 L7 12 L15 20",
  next: "M9 4 L17 12 L9 20",
};

export function chevronSvg(dir) {
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" width="24" height="24" aria-hidden="true" focusable="false"><path d="${PATH[dir] || PATH.next}" fill="none" stroke="currentColor" stroke-width="2.25" stroke-linecap="square" stroke-linejoin="miter"/></svg>`;
}

export function paintChevron(btn, dir, label) {
  if (!btn) return;
  btn.setAttribute("aria-label", label);
  btn.innerHTML = chevronSvg(dir);
}
