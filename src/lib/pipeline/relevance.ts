/** Title words that point to a software engineering role. */
const engineeringTitle =
  /\b(software|front[- ]?end|back[- ]?end|full[- ]?stack|web|mobile|ios|android|react|react native|javascript|typescript|node(\.?js)?|next\.?js|ui|developer|programmer|engineering manager|head of engineering|vp,? engineering|tech(nical)? lead|staff engineer|principal engineer|architect|platform engineer|product engineer|devops|site reliability|sre)\b/i;

/** Titles that look technical but aren't the kind of role this app is for. */
const excludedTitle =
  /\b(sales|account (executive|manager)|recruit(er|ing)|talent|marketing|legal|counsel|finance|accountant|customer (success|support)|support engineer|solutions? (engineer|architect|consultant)|sales engineer|pre-?sales|intern(ship)?|firmware|embedded|hardware|mechanical|electrical|manufacturing|data scientist|analyst|designer(?! engineer)|teacher|tutor|writer|product manager|project manager|program manager|developer (relations|advocate)|devrel|advocate|evangelist)\b/i;

/** True when the title is a software role worth scoring at all. */
export function isRelevantTitle(title: string): boolean {
  return engineeringTitle.test(title) && !excludedTitle.test(title);
}
