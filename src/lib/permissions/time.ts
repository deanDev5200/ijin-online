import "server-only";

/** Use the application clock; the database host clock may be out of sync. */
export function getCurrentTime(): Date {
  return new Date();
}
