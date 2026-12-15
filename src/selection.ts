import { makeAnnotation, type Annotation } from './model';

export function selectedTextRange(stage: HTMLElement) {
  const selection = window.getSelection();
  if (!selection?.rangeCount || selection.isCollapsed) return;
  const range = selection.getRangeAt(0);
  if (stage.contains(range.commonAncestorContainer) &&
      range.startContainer.parentElement?.closest('.pdf-text-layer') &&
      range.endContainer.parentElement?.closest('.pdf-text-layer') &&
      selection.toString().trim()) return range;
}

export function textHighlights(stage: HTMLElement, range: Range, scale: number, color: string) {
  const marks: Annotation[] = [];
  stage.querySelectorAll('.pdf-page').forEach((page, index) => {
    if (!range.intersectsNode(page)) return;
    const bounds = page.getBoundingClientRect();
    // Whole-span rectangles also include unselected text at line breaks in PDF.js.
    for (const span of page.querySelectorAll('.pdf-text-layer span:not(.markedContent)')) {
      const node = span.firstChild;
      if (!node || !range.intersectsNode(node)) continue;
      const part = document.createRange();
      part.selectNodeContents(node);
      if (range.startContainer === node) part.setStart(node, range.startOffset);
      if (range.endContainer === node) part.setEnd(node, range.endOffset);
      if (!part.toString().trim()) continue;
      for (const rect of part.getClientRects()) {
        const left = Math.max(bounds.left, rect.left), top = Math.max(bounds.top, rect.top);
        const width = Math.min(bounds.right, rect.right) - left;
        const height = Math.min(bounds.bottom, rect.bottom) - top;
        if (width > 0 && height > 0) marks.push(makeAnnotation(index, 'highlight',
          (left - bounds.left) / scale, (top - bounds.top) / scale,
          { color, width: width / scale, height: height / scale }));
      }
    }
  });
  return marks;
}
