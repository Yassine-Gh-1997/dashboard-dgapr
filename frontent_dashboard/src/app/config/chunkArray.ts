
  export function chunkArray(array: any[], size: number) {
  // Add defensive check
  if (!array || !Array.isArray(array) || array.length === 0) {
    return [];
  }
  
  const result = [];
  for (let i = 0; i < array.length; i += size) {
    result.push(array.slice(i, i + size));
  }
  return result;
}