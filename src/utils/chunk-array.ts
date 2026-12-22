export function chunkArray<T>(array: T[], chunkSize: number): T[][] {
  if (!Number.isInteger(chunkSize) || chunkSize <= 0) {
    throw new RangeError('chunkSize must be a positive integer')
  }

  const chunkedArray: T[][] = []
  let i = 0

  while (i < array.length) {
    chunkedArray.push(array.slice(i, (i += chunkSize)))
  }

  return chunkedArray
}
