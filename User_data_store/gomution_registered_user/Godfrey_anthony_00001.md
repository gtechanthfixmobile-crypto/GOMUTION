# GOMUTION — Registered User Profile & System Spec

## 1. Identity & Profile Metadata
- **First Name:** Precious Ifeanyichukwu
- **Last Name:** Godfrey
- **Aliases / Handles:** Scientist Godfrey, Gomo
- **Date of Birth:** 2008-02-23 (Age: 18)
- **Location:** Asaba, Delta State, Nigeria
- **Status:** Student (Secondary/SSCE completed; preparing for 2027 JAMB UTME)
- **Target Track:** Robotics / Mechatronics Engineering
- **Profile Fields (per notes):** Profile picture, username, bio/date-of-birth/age/school/location/status toggle (Student vs. Professional)[span_3](start_span)[span_3](end_span)
- **Engagement Metrics:** Categories, likes, followers, following, comments[span_4](start_span)[span_4](end_span)

## 2. Platform & Navigation Notes
- **Core Pages:** `feed-normal.html` (with Settings/Profile hooks), `feed-pro.html`, `studio.html`[span_5](start_span)[span_5](end_span)
- **Top Navigation:** Compact primary bar (Photo, Following, For You / Explore) with Search container; remove bottom nav bar[span_6](start_span)[span_6](end_span)
- **Chat Interface:** Floating bubble icon holding G-Tech AnthoFlock logo at bottom-right; search icon becomes visible when typing; Gomo AI integration[span_7](start_span)[span_7](end_span)[span_8](start_span)[span_8](end_span)
- **User Menu:** Messages, Ask AI (`gomo.ai` / webhook query routing), saved/history/videos[span_9](start_span)[span_9](end_span)

## 3. Data Isolation, Storage & Quotas
- **User-Space Isolation:** Keep user-space data isolated under the user's namespace[span_10](start_span)[span_10](end_span).
- **Local / Real Info Budget:** `6.6 MB` per user real info / `6.6 MB` per user local info limit (with quota alerts)[span_11](start_span)[span_11](end_span).
- **Sync Strategy:** Firebase Realtime Database + Supabase sync / caching with offline resilience[span_12](start_span)[span_12](end_span).

## 4. Firebase RTDB Schema Reference
```json
{
  "gomution": {
    "users": {
      "precious_ifeanyichukwu_godfrey": {
        "profile": {
          "firstName": "Precious Ifeanyichukwu",
          "lastName": "Godfrey",
          "displayName": "Scientist Godfrey",
          "handle": "gomo",
          "dob": "2008-02-23",
          "location": "Asaba, Delta State",
          "roleStatus": "student",
          "targetField": "Robotics / Mechatronics Engineering"
        },
        "quotas": {
          "realInfoLimitBytes": 6920601,
          "localInfoLimitBytes": 6920601
        },
        "userSearchHistory": [],
        "projectCertificates": []
      }
    },
    "streamVideos": {},
    "streamRepos": {}
  }
}
```
