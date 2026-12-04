---
slug: two-pointers
title: The two pointers trick you need to know
youtube_title: "The two pointers trick you need to know #datastructures #algorithms"
date: 2026-09-08
tldr: "If a technical interview gives you a sorted array and asks for a pair
  that hits a target, reach for two pointers: one person at each end of the
  line, walking in until the sum is right."
tldr_status: draft
series: dsa-toddler
series_day: 3
topics:
  - dsa
platforms:
  youtube: cnMjUcAJ3fw
duration: PT53S
duration_seconds: 53
view_count: 908
short: true
description: ""
code_urls: []
takeaways:
  - "Trigger: a sorted array and a question about a pair (or similar two-ended
    condition)."
  - "The pattern: two pointers move in sync through a structure until one or
    both hit a condition."
  - If the current sum is too small, move the left pointer right. If it’s too
    big, move the right pointer left.
  - Two-sum on a sorted list is only one example. The same idea shows up in a
    lot of interview questions.
takeaways_status: draft
faq:
  - q: What is the two pointers pattern?
    a: "Two pointers iterate in sync through a data structure — often a sorted array
      — until one or both meet a condition. A common picture: two people
      standing at the ends of a numbered line, looking for a pair that adds to a
      target."
  - q: When should I reach for it in an interview?
    a: As soon as you’re given a sorted array and asked for a pair of something.
      That’s the trigger this video is built around.
  - q: How do the pointers actually move?
    a: If the sum of the current positions is less than the target, the left pointer
      moves right (the sum grows). If the sum is too large, the right pointer
      moves left (the sum shrinks). Repeat until you hit the target.
faq_status: draft
canonical_platform: youtube
captions_status: approved-mock
transcript_source: approved-mock-captions
transcript_file: two-pointers.json
thumbnail_vertical: https://i.ytimg.com/vi/cnMjUcAJ3fw/oar2.jpg
thumbnail_wide: https://i.ytimg.com/vi/cnMjUcAJ3fw/maxresdefault.jpg
source: watch-page
---

Teaching summary below is a draft for review.

If a technical interview gives you a sorted array and asks for a pair that hits a target, reach for two pointers: one person at each end of the line, walking in until the sum is right.
