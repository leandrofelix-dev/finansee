const DEFAULT_STICKY_INSET = 12;

export function ganttBarLabelShift({
  contentLeft,
  contentWidth,
  labelWidth,
  stickyInset = DEFAULT_STICKY_INSET,
  viewportLeft,
}: {
  contentLeft: number;
  contentWidth: number;
  labelWidth: number;
  stickyInset?: number;
  viewportLeft: number;
}) {
  const maxShift = Math.max(0, contentWidth - labelWidth);
  return Math.min(Math.max(0, viewportLeft + stickyInset - contentLeft), maxShift);
}
