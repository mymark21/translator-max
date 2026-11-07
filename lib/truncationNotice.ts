/**
 * Appended to a streamed translation when the model hit the output-token cap.
 * Without it a long input came back half translated, which reads as a bad
 * translation rather than a limit — and there is no way for the user to tell.
 */
export const TRUNCATION_NOTICE =
  '\n\n[Output cut off at the length limit — translate the text in smaller parts to get the rest.]';
