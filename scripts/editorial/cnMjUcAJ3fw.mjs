/**
 * Day 3 flagship notes.
 *
 * The transcript is the lightly cleaned posted caption text already used in
 * the approved Option AB mock (CBS-SITE-5). Takeaways, FAQ, and tldr are a
 * draft for Sophy's review. They are not final teaching copy.
 *
 * Ingest uses this only when a fresh caption download is unavailable, and
 * only for YouTube id cnMjUcAJ3fw.
 */
export const day3Draft = {
  transcript_source: "approved-mock-captions",
  captions_status: "approved-mock",
  tldr:
    "If a technical interview gives you a sorted array and asks for a pair that hits a target, reach for two pointers: one person at each end of the line, walking in until the sum is right.",
  tldr_status: "draft",
  takeaways_status: "draft",
  takeaways: [
    "Trigger: a sorted array and a question about a pair (or similar two-ended condition).",
    "The pattern: two pointers move in sync through a structure until one or both hit a condition.",
    "If the current sum is too small, move the left pointer right. If it’s too big, move the right pointer left.",
    "Two-sum on a sorted list is only one example. The same idea shows up in a lot of interview questions.",
  ],
  faq_status: "draft",
  faq: [
    {
      q: "What is the two pointers pattern?",
      a: "Two pointers iterate in sync through a data structure — often a sorted array — until one or both meet a condition. A common picture: two people standing at the ends of a numbered line, looking for a pair that adds to a target.",
    },
    {
      q: "When should I reach for it in an interview?",
      a: "As soon as you’re given a sorted array and asked for a pair of something. That’s the trigger this video is built around.",
    },
    {
      q: "How do the pointers actually move?",
      a: "If the sum of the current positions is less than the target, the left pointer moves right (the sum grows). If the sum is too large, the right pointer moves left (the sum shrinks). Repeat until you hit the target.",
    },
  ],
  segments: [
    {
      start: 0,
      text: "In a technical interview, if you're given a sorted array and asked for a pair of something, immediately you should be thinking: could I use two pointers here?",
    },
    {
      start: 6,
      text: "This is day three of explaining data structures and algorithms to you like a toddler until you pass your technical interview.",
    },
    {
      start: 10,
      text: "The two pointers approach is a pattern where two pointers will iterate in sync through a data structure until one or both pointers meet a certain condition.",
    },
    {
      start: 17,
      text: "Picture a long line of numbers ordered from smallest to largest, with a person standing at each end of the line of numbers.",
    },
    {
      start: 23,
      text: "And imagine that their goal is to find two numbers in this line that add up to a specific target.",
    },
    {
      start: 27,
      text: "If each person's current position yields a sum that is less than the target number, then the person to the left would need to move right, effectively increasing the sum.",
    },
    {
      start: 35,
      text: "And the same thing goes the other way around. If the sum is too large, the person on the right would need to move left, effectively decreasing the sum.",
    },
    {
      start: 42,
      text: "And this would continue until the target sum was eventually reached.",
    },
    {
      start: 45,
      text: "This was just one example, but the two pointers approach can be applied to a variety of different questions.",
    },
    {
      start: 49,
      text: "I hope this was helpful — and follow along for day four.",
    },
  ],
};
