# RESQAI — COMPLETE WEBSITE RECONNAISSANCE, BROWSER AUDIT & UI/UX FORENSIC ANALYSIS

**Audit Date:** 2026-12-11  
**Target:** `http://localhost:3000` (ResQAI — AI-Powered Crisis & Rescue Management Platform)  
**Scope:** Full-application reconnaissance across all three ecosystems (Crisis Management, EcoPlus / ECHO+, Custom Rescue Builder) without modifying any source code, styles, or configuration.

---

## 1. Executive Summary

ResQAI is a multi-ecosystem emergency intelligence and crisis management platform built on an Express.js + Socket.IO backend with a vanilla HTML/CSS/JS + Tailwind CDN frontend. While the application delivers rich functional breadth—including real-time SOS workflows, USGS earthquake feeds, AI-assisted guidance, ONNX weapon detection, hotel emergency management, and a 4-step custom rescue system builder—the UI/UX and frontend architecture exhibit significant fragmentation.

**Key Findings:**
- **Three Distinct Visual Identities:** Crisis Management and Custom Rescue Builder use a dark `#0a0e14` / `#050505` + coral-red (`#dc2626` / `#ff5352`) + cyan (`#14d1ff`) + `Space Grotesk` / `Inter` system, whereas EcoPlus (`ECHO+`) overrides itself with `Syne` / `DM Sans` + coral-purple (`#ff6f61` / `#c084fc`) while retaining cool-blue (`#4f8ef7`) on its Staff Dashboard.
- **Critical Responsive & Layout Failures:** Multiple pages suffer from sidebar/header overlaps at tablet (`768x1024`) and mobile (`375x812`, `390x844`) viewports, including a trapped mobile drawer in the Guest Crisis Portal and a fixed header covering the `<h1>` on the Custom Rescue Builder Dashboard.
- **Functional & Data Integrity Gaps:** A `SyntaxError` in `sql-module.html:851` breaks Quick Queries; Wizard Step 3 drops secondary staff members on save; `User Panel` Alerts tab renders blank; EcoPlus `i18n` toggles do not translate Admin UI; and `weapon-model.onnx` produces false-positive `GUN 68%` alerts on a synthetic logo canvas.

---

## 2. Application Overview

ResQAI is served by `src/server.js` on `http://localhost:3000` using SQLite (`emergencies.db`) with MySQL fallback, Socket.IO for real-time events, and multi-provider AI routing (Gemini, OpenRouter, Groq, with rule-based offline fallback).

- **Entry Point:** `/` (`public/pages/landing.html`) → cinematic 6-phase scroll-driven landing experience → `/pages/loader.html` → `/pages/module-selection.html`.
- **Three Core Ecosystems:**
  1. **Crisis Management:** Public/guest emergency portal, live hazard feeds, SOS dispatch, AI chat, and SQL data intelligence.
  2. **EcoPlus (`ECHO+`):** Hotel & resort emergency command center with Admin, Guest, and Staff role-based portals.
  3. **Custom Rescue Builder:** Self-service 4-step wizard for organizations to generate custom rescue systems, QR-accessible user panels, and admin control panels.

---

## 3. Ecosystem Architecture

```
ResQAI (http://localhost:3000)
├── Global Entry & Auth
│   ├── / (landing.html)
│   ├── /pages/loader.html
│   ├── /pages/module-selection.html
│   ├── /pages/auth.html, admin-login.html, admin-register.html, etc.
│   └── /pages/faq.html, privacy-policy.html, module-guidance.html
│
├── Ecosystem 1: Crisis Management
│   ├── /modules/crisis-portal/pages/guest-crisis-portal.html (5-tab SPA)
│   ├── /modules/crisis-portal/pages/command-center.html (redirects to guest-crisis-portal.html)
│   └── /pages/sql-module.html (Live Intel / SQL Data Module)
│
├── Ecosystem 2: EcoPlus (ECHO+)
│   ├── /modules/echo-plus/wrapper.html (60px ResQAI bar + iframe)
│   └── /modules/echo-plus/index.html (Landing + Admin / Guest / Staff SPAs)
│
└── Ecosystem 3: Custom Rescue Builder
    ├── /modules/rescue-builder/pages/custom-rescue-entry.html
    ├── /modules/rescue-builder/pages/custom-builder-org-select.html
    ├── /modules/rescue-builder/index.html?entry=wizard&type=<org> (4-step Wizard)
    ├── /dashboard (/modules/rescue-builder/pages/custom-builder-dashboard.html)
    ├── /modules/rescue-builder/pages/admin-panel.html?systemID=<uuid>
    ├── /modules/rescue-builder/pages/user-home.html
    ├── /modules/rescue-builder/pages/user-panel.html?systemID=<uuid>
    └── /s/:code (public system access via system.html)
```

---

## 4. Complete Route and Page Inventory

| Route / Path | Title | Ecosystem | Status | Notes |
| :--- | :--- | :--- | :--- | :--- |
| `/` | ResQAI — AI Crisis Intelligence System | Global | 200 OK | 6-phase scroll landing + loader |
| `/pages/module-selection.html` | ResQAI - India Emergency Intelligence System | Global | 200 OK | 3 ecosystem cards + footer |
| `/pages/auth.html` | ResQAI - Login / Register | Global | 200 OK | User profile/auth |
| `/pages/module-guidance.html` | ResQAI - Module Guidance | Global | 200 OK | Interactive documentation |
| `/pages/faq.html` | ResQAI - FAQs | Global | 200 OK | FAQ accordion |
| `/pages/privacy-policy.html` | ResQAI - Privacy Policy | Global | 200 OK | Static policy |
| `/modules/crisis-portal/pages/guest-crisis-portal.html` | ResQAI | Guest Crisis Portal | Crisis Mgmt | 200 OK | 5-tab SPA (Command, Live Intel, Deployment, Signal Hub, Archive) |
| `/modules/crisis-portal/pages/command-center.html` | Redirects | Crisis Mgmt | 302/JS | Redirects to `guest-crisis-portal.html` |
| `/pages/sql-module.html` | ResQAI — SQL Data Module | Crisis Mgmt | 200 OK | JS SyntaxError at line 851 |
| `/modules/echo-plus/index.html` | ECHO+ | EcoPlus | 200 OK | Landing + Admin/Guest/Staff SPAs |
| `/modules/echo-plus/wrapper.html` | EcoPlus Hotel Emergency Module | EcoPlus | 200 OK | 60px header + iframe |
| `/modules/rescue-builder/pages/custom-rescue-entry.html` | ResQAI - Custom Rescue Access | Rescue Builder | 200 OK | Admin vs User entry |
| `/modules/rescue-builder/pages/custom-builder-org-select.html` | ResQAI - Select Organization Type | Rescue Builder | 200 OK | Org type cards |
| `/modules/rescue-builder/index.html` | Redirects | Rescue Builder | 200 OK | Redirects to dashboard unless `?entry=wizard` |
| `/dashboard` | ResQAI - Your Rescue Systems | Rescue Builder | 200 OK | System list & Share modal |
| `/modules/rescue-builder/pages/admin-panel.html` | ResQAI — Admin Control Panel | Rescue Builder | 200 OK | 7-tab system management |
| `/modules/rescue-builder/pages/user-home.html` | ResQAI - User Portal | Rescue Builder | 200 OK | Public system directory |
| `/modules/rescue-builder/pages/user-panel.html` | ResQAI — User Panel | Rescue Builder | 200 OK | 5-tab end-user panel |

---

## 5. Crisis Management Audit

- **Guest Crisis Portal (`guest-crisis-portal.html`):**
  - **Purpose:** Real-time citizen/visitor emergency hub with SOS dispatch, live hazard feeds (USGS earthquakes), nearby safe zones, quick-dial (`112`, `101`), and AI emergency chat.
  - **Interactions Tested:** Switched all 5 SPA tabs (`Command Center`, `Live Intel`, `Deployment`, `Signal Hub`, `Archive`); tested `Ask AI` (`POST /api/chat`) and `AI DRAFT` (returned offline emergency fallback template); clicked `NAVIGATE` (yellow toast warning) and `shield`.
  - **Issues:** At `<=1024px`, `mobile.css` zeroes `.md:ml-72` while `aside` remains visible, causing the 288px sidebar to overlap `main` across all 5 views. CartoDB map tiles show `"API KEY REQUIRED"` watermarks and aborted requests.
- **SQL Data Module (`sql-module.html`):**
  - **Purpose:** Live database telemetry (`Total Systems: 2`, `SOS Events: 6`, `Alerts Sent: 4`) and AI-assisted SQL query runner.
  - **Issues:** `Uncaught SyntaxError: Unexpected end of input` at line 851 breaks Quick Query buttons and `Run`. Floating `☰` button overlaps `Clear` in Query History.

---

## 6. EcoPlus (`ECHO+`) Audit

- **Authentication:** Gated behind role portals (`Admin`, `Staff Login`, `Guest` room verification). Admin login (`POST /api/echo-plus/admin-login`) rejected the provided credential (`401`) but unlocked with the on-screen demo credential (`200`). Staff login (`STAFF-RS01`) and Guest verification (`The Oberoi Grand` / Room `203`) both unlocked cleanly. *(Credentials omitted from report per security rules.)*
- **Admin Command Center:** 3-column grid (`260px 1fr 300px`) with Emergency Triggers, 6-floor SVG map, Gemini AI Decision Engine, AI Camera Surveillance (`weapon-model.onnx`), Seismic Monitor, Zone Control, and Comm Hub.
  - **Issues:** `हि`/`বাং` language toggles do not translate Admin UI; `Export Incident Report` downloads `.html` instead of `.pdf`; `Camera 1` misclassifies the `E+` logo as `GUN 68%` every ~9s; `🚨 Broadcast Emergency Alert` is a no-op; sticky `ALL SYSTEMS NORMAL` bar overlaps scrolled content.
- **Guest Dashboard:** Top bar, Identity/Status, AI Voice Call (`Connecting` → `Listening`), Floor 2 SVG map, SOS Report (`Fire`, `Med`, `Quake`, `Sec`), Chat Hub, Nearby Responders (cramped 6-col grid at 1440px), and Escape Plans.
  - **Issues:** Map zoom button is a no-op; `Safety Status` still reads `CLEAR` during active Fire SOS; responder contact inserts `"undefined: System: ..."` in Chat Hub.
- **Staff Dashboard:** `ON DUTY` banner, `My Tasks`, `Emergency Contacts`, `Zone Status`, `Shift Notes`.
  - **Issues:** `#screen-staff-login` is pinned top-left; `FIRE ALERT` toast overlaps `00:00:00 TIME ON DUTY`; `Zone Status` stays `CLEAR` during active Fire Alert.

---

## 7. Custom Rescue Builder Audit

- **End-to-End Workflow Tested (`Test Building`):**
  1. `custom-builder-org-select.html` → selected `Educational Institution`.
  2. Wizard Step 1 (Basic Info) → Step 2 (Structure: 4 floors, 24 rooms) → Step 3 (Staff: added 2 members `Alex Tester` & `Sam Warden`) → Step 4 (Risk Assessment: Fire, Medical, Earthquake) → `Build System` (`POST /api/custom-system/create` 200 OK, generated `RESQ-2648`).
- **Issues Found:**
  - **Data Loss:** Only 1 staff member (`Alex Tester`) persisted; `Sam Warden` was dropped.
  - **Dashboard:** Newly created `Test Building` showed no Public Code and Share triggered `"⚠️ This system has no public code yet"`. Share modal on `Portal Visibility Test` showed a blank QR box (`api.qrserver.com` failed). Header renders double arrows (`← ← Exit`).
  - **Org Select:** Footer overlaps the second row of organization cards.
  - **Admin Panel (`admin-panel.html`):** `<aside>` has `aria-hidden="true"` on desktop; Overview KPIs show mock numbers (`SOS Events: 6`, `Alerts Sent: 4`) contradicting `0` real events; Emergency log shows `UNDEFINED` badges; Analytics numbers randomize on reload.
  - **User Panel (`user-panel.html`):** `Alerts` tab renders blank content below the navbar.

---

## 8. Complete User Journey Maps

1. **Crisis Management:** `/` (Loader → 6-phase scroll) → `/pages/module-selection.html` → `Guest / Visitor Crisis Portal` → `/modules/crisis-portal/pages/guest-crisis-portal.html` → Switch SPA tabs (`Command Center` / `Live Intel` / `Deployment` / `Signal Hub` / `Archive`) → `Ask AI` / `NAVIGATE`.
   - *Friction:* Sidebar overlaps main content at `<=1024px`; mobile drawer traps user at `375px`.
2. **EcoPlus (`ECHO+`):** `/pages/module-selection.html` → `Hotel / Resort Management` → `/modules/echo-plus/wrapper.html` → Select Role (`Admin` / `Guest` / `Staff`) → Authenticate → Role Dashboard → Trigger/Respond to Alert.
   - *Friction:* Wrapper iframe clips bottom of role cards at `1440x900`; Staff login misaligned; Admin `i18n` broken.
3. **Custom Rescue Builder:** `/pages/module-selection.html` → `Custom Rescue Builder` → `custom-rescue-entry.html` → `Admin Panel` / `custom-builder-org-select.html` → 4-Step Wizard → `custom-builder-dashboard.html` → `admin-panel.html` / `user-panel.html`.
   - *Friction:* Staff member data loss in Step 3; blank QR code in Share modal; blank `Alerts` tab in `user-panel.html`.

---

## 9. Existing Colour Palette with HEX Values

| Ecosystem | Role | HEX / Value | Usage |
| :--- | :--- | :--- | :--- |
| **Global / Crisis** | Background Primary | `#050505` / `#0a0e14` | Landing / Portals |
| **Global / Crisis** | Background Secondary | `#0a0a0a` / `#181c22` | Cards, surfaces |
| **Global / Crisis** | Primary Accent | `#dc2626` / `#ff5352` | SOS, CTAs, active states |
| **Global / Crisis** | Secondary Accent | `#14d1ff` / `#b76dff` | Ambient orbs, focus rings |
| **Global / Crisis** | Status Success | `#22c55e` / `#74f0c4` | Operational badges |
| **EcoPlus (`ECHO+`)** | Background | `#080b11` / `#0d1119` / `#131926` | `enhance.css` dark surfaces |
| **EcoPlus (`ECHO+`)** | Primary Accent | `#ff6f61` | Coral accent (`--blue` override) |
| **EcoPlus (`ECHO+`)** | Secondary Accent | `#c084fc` | Purple gradient pair |
| **EcoPlus (`ECHO+`)** | Legacy Blue | `#4f8ef7` | Staff Dashboard (`hotel-safe.css`) |
| **EcoPlus (`ECHO+`)** | Semantic | `#ff4545` (Fire), `#00e887` (Safe), `#ffc200` (Quake) | Incident badges |
| **Rescue Builder** | Text Primary / Muted | `#dfe2eb` / `#94a3b8` / `#64748b` | `ai-rescue-guide.css` |

---

## 10. Typography Inventory

- **Global & Crisis Management:** `Space Grotesk` (headings), `Inter` (body, `15px–17px`), `Material Symbols Outlined` (icons). Landing `.phase-heading`: `clamp(36px, 5vw, 64px)`.
- **EcoPlus (`ECHO+`):** `Syne` (display headings, `clamp(40px, 7vw, 84px)`), `DM Sans` (body, `15px`, `line-height: 1.6`), `Space Mono` (loaded), `FontAwesome 6.5.0` (icons).
- **Custom Rescue Builder:** `Space Grotesk` (headings), `Inter` (body), `JetBrains Mono` (code/IDs), plus system stack `-apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto` in `style.css`.

---

## 11. Layout and Spacing Analysis

- **Landing:** `500vh` scroll container, `862.4px` rendered content width inside `1440px` viewport.
- **Guest Crisis Portal:** `288px` (`w-72`) fixed sidebar + `md:ml-72` main area (broken at `<=1024px`).
- **EcoPlus Admin:** 3-column CSS Grid `260px 1fr 300px` (`240px 1fr 280px` at `<=1100px`, `1fr` at `<=900px`).
- **Custom Rescue Builder:** `256px` (`lg:ml-64`) sidebar on Dashboard; `320px` (`20rem`) fixed sidebar on `user-home.html` with `max-width: 96rem` content.

---

## 12. Component Inventory

- **Shared:** `cool-ui.css` ambient orbs, `mobile-ui.js` floating `☰` drawer toggle, `footer.css` global footer, toast notifications (top-right).
- **Crisis Management:** SOS trigger card, CartoDB/Leaflet map, USGS alert cards, Quick-Dial buttons, AI Chat widget, SQL Query editor.
- **EcoPlus:** Role selection cards, 3-step Guest onboarding, 6-floor SVG map, AI Camera Surveillance feed, Seismic Monitor, Zone Control toggles, Comm Hub.
- **Rescue Builder:** 4-step Wizard stepper, Organization Type cards, System cards, Share QR modal, 7-tab Admin Control Panel, 5-tab User Panel.

---

## 13. Gradient and Visual Effects Analysis

- Heavy use of `backdrop-filter: blur(10px–20px)` glassmorphism and multi-stop radial/linear gradients (`linear-gradient(135deg, #ff6f61, #c084fc)`, `blur(74px)` ambient orbs).
- **Impact:** In EcoPlus, the translucent `ALL SYSTEMS NORMAL` bar bleeds over scrolled content. On `user-home.html`, the mobile drawer uses a dark blur backdrop with low-contrast nav text.

---

## 14. Animation and Interaction Inventory

- **Homepage:** Scroll-linked phase transitions (Phases 1–6) and `#landing-loader` fade-out.
- **Portals:** CSS hover/active transitions, pulse dots (`#4fa743`, `#ff4444`), and EcoPlus `AI System Builder` progress bar (`10% → 90%`).
- **Issues:** Homepage `.progress-dot` clicks do not navigate; `animate-pulse` and continuous ONNX inference (`350ms` scan) strain the main thread.

---

## 15. Responsive Design Analysis

Tested across `375x812`, `390x844`, `768x1024`, `1366x768`, and `1920x1080`:
- **Homepage:** Zero horizontal overflow; CTAs stack cleanly at `375x812`.
- **Module Selection:** Horizontal overflow at `375x812` and `390x844` (3 cards do not stack); cramped `208px` columns at `768x1024`.
- **Guest Crisis Portal:** Header `BROADCAST LOCATION` and bottom `ASK AI` overflow at `375x812`; sidebar overlaps `main` at `768x1024`; mobile drawer at `375x812` has no close button and traps the user.
- **EcoPlus Landing:** Zero overflow, but 2-column grid at `375–768px` leaves `Staff Login` orphaned in row 2.
- **Rescue Builder Dashboard:** Fixed `84px` header covers `<h1>` at `375x812` and `390x844`; system cards overflow horizontally at `375–390px`.

---

## 16. Functional Testing Results

- **Working:** Homepage scroll, Module Selection routing, Guest Crisis Portal SPA tabs & AI fallback, USGS live alerts, EcoPlus Admin/Guest/Staff auth & scenario triggers, Rescue Builder 4-step wizard (`POST /api/custom-system/create`).
- **Broken:** `sql-module.html` Quick Queries & `Run`, Rescue Builder Step 3 multi-staff persistence, `user-panel.html` Alerts tab, EcoPlus `i18n` Admin translation, EcoPlus `Broadcast Emergency Alert` button, EcoPlus map zoom, Rescue Builder Share QR code.

---

## 17. Browser Console and Network Findings

- **Console Errors:**
  - `sql-module.html:851`: `Uncaught SyntaxError: Unexpected end of input`
  - `echo-plus/js/app.js:1070`: SVG `<polyline>` `points` received `NaN`
  - `echo-plus/js/app.js:2135`: `TypeError: Cannot set properties of null (setting 'innerHTML')`
  - `echo-plus/js/ai-safe.js:31`: `[ECHO+ AI] [error] Failed to get emergency guidance`
- **Network Failures:**
  - `api.qrserver.com` QR generation failed (`status: 0`)
  - CartoDB map tiles aborted / `"API KEY REQUIRED"`
  - `/video/output.mp4` initial range request aborted before `206` load

---

## 18. Accessibility Observations

- `admin-panel.html` sets `aria-hidden="true"` on the visible desktop `<aside>` and uses `<div class="nav-link">` instead of `<button>`/`<a>`.
- Guest Crisis Portal mobile drawer traps keyboard/touch users (no close button, `Escape` fails).
- Touch targets `<44px` on `module-selection.html` (`40x40` avatar, `21px` footer links) and `guest-crisis-portal.html` (`36px` AI input).
- Low-contrast text in EcoPlus Comm Hub active `All` tab and Rescue Builder Staff tab metadata.

---

## 19. Performance Observations

- EcoPlus `Camera 1` runs `onnxruntime-web` (`weapon-model.onnx`) every ~350ms on a synthetic canvas, saturating the main thread and triggering repeated false-positive alerts.
- Multiple external CDN dependencies (Tailwind CDN `3.4.17`, Google Fonts, FontAwesome) cause occasional `status 0` font loads on initial render.

---

## 20. UX Problems and Inconsistencies (Issue Classification)

| ID | Sev | Ecosystem | Page / Route | Description |
| :--- | :--- | :--- | :--- | :--- |
| **ISS-01** | **P0** | Crisis Mgmt | `sql-module.html:851` | `SyntaxError: Unexpected end of input` breaks Quick Queries and `Run`. |
| **ISS-02** | **P0** | Rescue Builder | `index.html?entry=wizard` | Step 3 drops secondary staff members on `POST /api/custom-system/create`. |
| **ISS-03** | **P1** | Crisis Mgmt | `guest-crisis-portal.html` | Sidebar overlaps `main` at `<=1024px`; mobile drawer traps user at `375px`. |
| **ISS-04** | **P1** | Rescue Builder | `custom-builder-dashboard.html` | Fixed `84px` header covers `<h1>` at `375–390px`; cards overflow horizontally. |
| **ISS-05** | **P1** | Rescue Builder | `user-panel.html` | `Alerts` tab renders blank body despite active alerts. |
| **ISS-06** | **P1** | EcoPlus | `index.html` (Admin) | `Camera 1` YOLO11 false-positive `GUN 68%` loop saturates main thread. |
| **ISS-07** | **P1** | EcoPlus | `index.html` (Admin) | `हि`/`বাং` language toggles do not translate Admin UI; `Broadcast Emergency Alert` is a no-op. |
| **ISS-08** | **P1** | Global | `module-selection.html` | 3 module cards overflow horizontally at `375x812` and `390x844`. |
| **ISS-09** | **P2** | Rescue Builder | `admin-panel.html` | `<aside>` has `aria-hidden="true"` on desktop; mock KPIs contradict `0` real events. |
| **ISS-10** | **P2** | Rescue Builder | `custom-builder-dashboard.html` | Share modal QR code blank (`api.qrserver.com` failed); newly created system lacks Public Code. |
| **ISS-11** | **P2** | Rescue Builder | `custom-builder-org-select.html` | Footer overlaps second row of organization cards. |
| **ISS-12** | **P2** | EcoPlus | `index.html` (Staff/Guest) | Staff login pinned top-left; `FIRE ALERT` toast overlaps timer; Guest `Safety Status` stays `CLEAR` during Fire SOS. |
| **ISS-13** | **P3** | Global / Crisis | `landing.html` / `module-selection.html` | Homepage `.progress-dot` clicks do not jump phases; `← ← Exit` double arrow; toast overlaps navbar. |

---

## 21. Screenshot Index

All 55 screenshots are saved under `audit/screenshots/`:
- `homepage/`: `homepage_loader_1440x900.png`, `homepage_loaded_1440x900.png`, `homepage_final_cta_1440x900.png`, `module_selection_hero_1440x900.png`, `module_selection_cards_1440x900.png`, `module_selection_footer_1440x900.png`
- `crisis-management/`: `guest_portal_sos_map_1440x900.png`, `guest_portal_quick_dial_ai_1440x900.png`, `guest_portal_live_intel_1440x900.png`, `guest_portal_deployment_1440x900.png`, `guest_portal_signal_hub_1440x900.png`, `guest_portal_archive_1440x900.png`, `sql_module_1440x900.png`, `module_guidance_1440x900.png`, `faq_1440x900.png`, `auth_1440x900.png`
- `ecoplus/`: `ecoplus_landing_1440x900.png`, `ecoplus_wrapper_1440x900.png`, `ecoplus_admin_login_1440x900.png`, `ecoplus_admin_dashboard_1440x900.png`, `ecoplus_admin_broadcast_1440x900.png`, `ecoplus_admin_interactions_1440x900.png`, `ecoplus_guest_step1_1440x900.png`, `ecoplus_guest_step2_1440x900.png`, `ecoplus_guest_dashboard_1440x900.png`, `ecoplus_guest_sos_fire_1440x900.png`, `ecoplus_guest_ai_call_1440x900.png`, `ecoplus_staff_login_1440x900.png`, `ecoplus_staff_dashboard_1440x900.png`, `ecoplus_staff_active_emergency_1440x900.png`
- `custom-builder/`: `builder_dashboard_1440x900.png`, `builder_entry_1440x900.png`, `builder_org_select_1440x900.png`, `builder_wizard_step1_1440x900.png`, `builder_wizard_step2_1440x900.png`, `builder_wizard_step3_1440x900.png`, `builder_wizard_step4_1440x900.png`, `builder_progress_1440x900.png`, `builder_share_modal_blank_qr_1440x900.png`, `admin_panel_overview_1440x900.png`, `admin_panel_ai_control_1440x900.png`, `admin_panel_analytics_1440x900.png`, `user_panel_home_1440x900.png`, `user_home_1440x900.png`
- `responsive/`: `homepage_375x812.png`, `homepage_768x1024.png`, `module_selection_375x812.png`, `module_selection_768x1024.png`, `guest_portal_375x812.png`, `guest_portal_drawer_trapped_375x812.png`, `guest_portal_sidebar_overlap_768x1024.png`, `ecoplus_landing_375x812.png`, `ecoplus_landing_768x1024.png`, `builder_dashboard_header_overlap_375x812.png`, `builder_dashboard_768x1024.png`

---

## 22. Existing Design-System Strengths

- Consistent dark-mode aesthetic (`#050505` / `#0a0e14`) with high-impact emergency red (`#dc2626` / `#ff5352`) for SOS actions.
- Clear `Space Grotesk` + `Inter` typographic hierarchy in Crisis Management and Rescue Builder.
- Well-structured 6-phase cinematic storytelling on the landing page.

---

## 23. Existing Design-System Weaknesses

- **Fragmented Token Architecture:** EcoPlus uses `Syne` + `DM Sans` + `#ff6f61`/`#c084fc` while Staff Dashboard uses `#4f8ef7`, conflicting with the global `Space Grotesk` + `Inter` + `#dc2626`/`#14d1ff` system.
- **Competing CSS Layers:** `styles/mobile.css`, `styles/cool-ui.css`, Tailwind CDN, and module-level stylesheets (`enhance.css`, `hotel-safe.css`, `ai-rescue-guide.css`) override each other unpredictably at `<=1024px`.

---

## 24. Technical Architecture Relevant to Redesign

- **No Build Step:** Vanilla HTML/JS/CSS served statically by Express (`public/`) with Tailwind CSS loaded via CDN (`3.4.17`).
- **Design Handoff Constraints:** Redesigning the UI must preserve existing DOM IDs/classes bound to vanilla JS event listeners (`app.js`, `main.js`, `builder.js`, `ai-rescue-guide-admin.js`, `ai-rescue-guide-user.js`) and Socket.IO handlers.

---

## 25. Features and Workflows That MUST NOT Break

1. SOS dispatch, USGS live earthquake feed, and `/api/chat` AI fallback in `guest-crisis-portal.html`.
2. EcoPlus role-based authentication (`Admin`, `Guest`, `Staff`), 6-floor SVG map, and Comm Hub.
3. Custom Rescue Builder 4-step wizard (`POST /api/custom-system/create`) and `/s/:code` public access.

---

## 26. Unverified Features and Testing Limitations

- **External / Destructive Actions Not Triggered:** Live SOS broadcasts (`TRIGGER SOS NOW`, `BROADCAST ALL SECTORS`) were not executed to avoid external side effects.
- **Public `/s/:code` Route:** Not directly navigated after `api.qrserver.com` failed in the Share modal.

---

## 27. Final Readiness Assessment

The codebase is **ready for redesign specification**, provided the redesign unifies the CSS token layer, resolves the `<=1024px` sidebar/header overlap bugs, and preserves all vanilla JS DOM hooks. Zero source files were modified during this audit.
