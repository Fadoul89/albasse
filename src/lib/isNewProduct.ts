// Determine if a product is "new" (created within the last 2 weeks)
export function isNewProduct(createdAt: string): boolean {
  const productDate = new Date(createdAt);
  const now = new Date();
  const twoWeeksInMs = 14 * 24 * 60 * 60 * 1000; // 2 weeks in milliseconds
  
  return (now.getTime() - productDate.getTime()) < twoWeeksInMs;
}
