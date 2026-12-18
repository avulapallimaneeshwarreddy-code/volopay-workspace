/** There is no server-side record of questions asked, so the checklist uses a per-browser flag. */
export const ASKED_KEY = "hercules-asked-question";

export function markAsked() {
  try {
    window.localStorage.setItem(ASKED_KEY, "1");
  } catch {
    // storage unavailable: checklist simply stays unchecked
  }
}
