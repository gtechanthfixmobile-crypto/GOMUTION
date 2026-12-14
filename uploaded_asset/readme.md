# GOMUTION — Project & Asset Guide

Welcome to **GOMUTION** (`@gomution`). This guide outlines how your project files and uploaded media folders are organized so everything stays clear, easy to maintain, and ready to use.

---

## Folder Structure (`uploaded_asset`)

From the `uploaded_asset` directory, your media and documentation are organized into three folders and one README file[span_1](start_span)[span_1](end_span):

* `uploaded_asset/` — Main asset directory holding your uploaded media collections and project guide[span_2](start_span)[span_2](end_span).
* `uploaded_asset/audiobook_upload/` — Folder for uploaded audiobook files and audio recordings[span_3](start_span)[span_3](end_span).
* `uploaded_asset/gallery/` — Folder for images, icons, banners, and visual artwork (including platform icons)[span_4](start_span)[span_4](end_span).
* `uploaded_asset/videos_Books/` — Folder for video clips and book/reading files[span_5](start_span)[span_5](end_span).
* `uploaded_asset/readme.md` — Documentation file describing the directory and project setup[span_6](start_span)[span_6](end_span).

---

## Core Terms & Feedback Files

The Terms, Conditions, and Community Feedback experience is powered by four files:

1. **`terms-feedback.json`**
   * Stores **34 plain-language rules** organized across **6 clear categories** (Account & Identity, Creations & Creator Credit, Respectful Community, Platform Care, Interactive Feedback & Reporting, and Choice, Agreement & Fairness).
   * Provides **15 selectable feedback and report topics** covering creator credit, TikTok attribution (`@gomution`), community safety, account access, experience/speed, and new ideas or appreciation.
   * Holds official TikTok attribution (`@gomution`) and live storage paths.

2. **`terms.css`**
   * Uses a fluid, containerless layout with adaptive surface depth that shifts subtly as you scroll.
   * Includes a pulsing **live status dot** in the top bar (without extra text boxes or clutter) and a thin top reading progress bar.
   * Styles smooth kinetic accordions, compact pill chips for the 15 topics, a live tracking ID and status timeline (`Submitted`, `In Review`, `Responded`), a slide-up **Accept / Decline** agreement sheet, and zero-layout-shift toast notifications.

3. **`terms-page.js`**
   * Loads rules and topics from `terms-feedback.json` (with built-in fallbacks so the page still works smoothly).
   * Highlights the active section as you read and lets users expand or fold any category.
   * Supports live topic search, chip selection, automatic draft saving on the device as you type, instant visual feedback on submit, unique tracking IDs (such as `#GOMU-4210`), and live database sync.
   * Detects reaching the end of the page to open the **Accept / Decline** prompt, saving acceptance and redirecting smoothly to `/index.html` when accepted, or letting the user stay and review when declined.

4. **`terms.html`**
   * Brings together the header, live status dot, three `@gomution` TikTok links (top bar, hero section, and footer), the 34-rule guidelines across 6 categories, the 15-topic feedback & reporting form, the tracking strip, the `© 2026 GOMUTION. All rights reserved.` footer, and the Accept/Decline prompt.

---

## Home Page (`index.html`) Highlights

* Ends with a welcoming **7-item closing sequence** using **3 fade-out shifts** and **4 slide-out shifts**, written in warm, user-focused language without technical jargon or developer portal references.

---

## Attribution & Rights

* **Official TikTok:** `@gomution` (`https://www.tiktok.com/@gomution`)
* **Copyright:** `© 2026 GOMUTION. All rights reserved.`
