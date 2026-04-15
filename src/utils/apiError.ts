export function getApiError(e: unknown, fallback: string): string {
  const err = e as any;
  return err?.response?.data?.message ?? err?.message ?? fallback;
}