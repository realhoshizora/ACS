// Mọi chữ từ sheet đi qua textContent/append, không bao giờ qua innerHTML.
export function el(tag, cls, ...children) {
  const e = document.createElement(tag);
  if (cls) e.className = cls;
  e.append(...children);
  return e;
}
export const names = (list) => el("p", "", ...list.map((n) => el("span", "", n)));
export const teamName = { a: "Bảng A", b: "Bảng B" };
