// The director pages move the profile card with translateY while the page scrolls.
// maxCardShift is the largest shift that keeps the card inside its column, so at the end of the
// page the card's bottom lines up with the content column's bottom (it never runs into the footer gap).
export const maxCardShift = (card: HTMLElement) => {
  const column = card.closest('aside') as HTMLElement | null
  if (!column) return 0
  // Card's own top inside the column, ignoring the transform (offsetTop is not affected by transforms)
  let top = 0
  let node: HTMLElement | null = card
  while (node && node !== column && column.contains(node)) {
    top += node.offsetTop
    node = node.offsetParent as HTMLElement | null
  }
  if (node !== column) top -= column.offsetTop
  return Math.max(0, column.offsetHeight - top - card.offsetHeight)
}
