/** The value inside the data block a tool answered. */
export const read = (block: string): unknown =>
  JSON.parse(block.split('\n').slice(1, -1).join('\n'))
