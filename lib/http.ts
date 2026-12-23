/** Private API responses, including errors, must never enter shared caches. */
export function privateJson(data: unknown, init: ResponseInit = {}) {
  const headers = new Headers(init.headers);
  headers.set('Cache-Control', 'private, no-store');
  headers.set('Vary', 'Cookie, oai-authenticated-user-id');
  headers.set('X-Content-Type-Options', 'nosniff');
  return Response.json(data, {...init, headers});
}
