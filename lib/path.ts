/** Only allow redirects to a path on this site. */
export const safePath = (v: unknown) =>
  typeof v === "string" && /^\/(?![/\\])[\w\-/?=&]*$/.test(v) ? v : "/";
