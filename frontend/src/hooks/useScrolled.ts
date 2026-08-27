import { useEffect, useRef, useState, type RefObject } from "react";

const SCROLLABLE = /(auto|scroll|overlay)/;

function findScrollParent(element: HTMLElement): EventTarget {
  let current: HTMLElement | null = element.parentElement;

  while (current) {
    const { overflowY } = getComputedStyle(current);
    if (SCROLLABLE.test(overflowY) && current.scrollHeight > current.clientHeight + 1) {
      return current;
    }
    current = current.parentElement;
  }

  return window;
}

function readScrollTop(target: EventTarget) {
  if (target === window || target === document || target === document.scrollingElement) {
    return window.scrollY || document.documentElement.scrollTop;
  }

  return (target as HTMLElement).scrollTop;
}

export function useScrolled<T extends HTMLElement = HTMLElement>(
  threshold = 8
): {
  ref: RefObject<T | null>;
  scrolled: boolean;
} {
  const ref = useRef<T | null>(null);
  const [scrolled, setScrolled] = useState(false);

  useEffect(() => {
    const node = ref.current;
    if (!node) {
      return;
    }

    const parent = findScrollParent(node);
    const update = () => {
      setScrolled(readScrollTop(parent) > threshold);
    };

    update();
    parent.addEventListener("scroll", update, { passive: true });
    return () => parent.removeEventListener("scroll", update);
  }, [threshold]);

  return { ref, scrolled };
}
