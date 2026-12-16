export function adminRedirectUrl(
  pathAndQuery: string,
  message: { notice?: string; error?: string } = {},
): string {
  const url = new URL(pathAndQuery, "http://placeholder.local");
  if (message.notice) {
    url.searchParams.set("notice", message.notice);
  }
  if (message.error) {
    url.searchParams.set("error", message.error);
  }
  return `${url.pathname}${url.search}`;
}
