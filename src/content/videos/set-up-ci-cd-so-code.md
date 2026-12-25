---
slug: set-up-ci-cd-so-code
title: How to Set Up CI/CD So the Code You Deploy Is Always Tested
youtube_title: How to Set Up CI/CD So the Code You Deploy Is Always Tested
date: 2026-12-24
published_at: 2026-12-24T16:32:50+00:00
tldr: "How to set up CI/CD so the code you deploy is always tested All the free
  resources for each day: codebysophy.github.io/techmas-2026 CI/CD stands for
  continuous integration and continuous deployment. 1. Continuous integration:
  every push and pull request triggers a GitHub Actions workflow that builds
  your app and runs the full test suite. If one test fails, the build fails. 2."
tldr_status: sourced
series: techmas
series_day: 22
topics: []
platforms:
  youtube: MFrOplk5qLo
view_count: 1003
short: true
description: >-
  How to set up CI/CD so the code you deploy is always tested


  All the free resources for each day: codebysophy.github.io/techmas-2026


  CI/CD stands for continuous integration and continuous deployment.


  1. Continuous integration: every push and pull request triggers a GitHub
  Actions workflow that builds your app and runs the full test suite. If one
  test fails, the build fails.

  2. Keep secrets out of your repo: store your server address and deploy key in
  GitHub's encrypted secrets, and limit the deploy key so it can only run your
  deploy script.

  3. Continuous deployment: once the tests pass on main, the workflow SSHs into
  your server and runs the deploy script, which pulls the code and restarts the
  container.


  For our Techmas app, that's how one git push ships the 2027 goal tracker.


  This is Day 22 of Techmas: building one piece of a live app every day until it
  goes live December 25.


  #cicd #githubactions #devops #softwareengineering #computerscience #coding
  #techmas
code_urls: []
takeaways: []
takeaways_status: placeholder
faq: []
faq_status: placeholder
canonical_platform: youtube
captions_status: blocked
thumbnail_vertical: https://i.ytimg.com/vi/MFrOplk5qLo/oar2.jpg
thumbnail_wide: https://i.ytimg.com/vi/MFrOplk5qLo/maxresdefault.jpg
source: rss+watch
---

How to set up CI/CD so the code you deploy is always tested All the free resources for each day: codebysophy.github.io/techmas-2026 CI/CD stands for continuous integration and continuous deployment. 1. Continuous integration: every push and pull request triggers a GitHub Actions workflow that builds your app and runs the full test suite. If one test fails, the build fails. 2.
