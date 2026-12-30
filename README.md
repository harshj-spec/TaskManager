# TaskFlow — Executive Task & Dynamic Urgency Planner

A complete, professional web application designed to help you organize daily tasks, manage checklists/subtasks, track recurring routines, dynamically prioritize work by deadline urgency, report issues, and prioritize feature suggestions.

---

## 🌟 Key Features

### 1. ☀️ Crisp Executive Light Interface
- **Clean High-Contrast Palette**: Modern crisp slate-on-white visual hierarchy designed for executive focus and readability.
- **Urgency Indicator Stripes**: Vivid color-coded left borders for Overdue (Crimson), Critical (Orange), High (Amber), Medium (Blue), and Normal (Slate).
- **Glowing Checkbox Bloom**: Subtle emerald bloom on completing tasks with smooth checkmark animation.

### 1b. 📆 Daily & Weekly Recurring Tasks
- **Repeat Schedule Selector**: Create or edit any task as **Dates** (one-time or multi-date), **Daily**, or **Weekly**.
- **Specific Weekday Recurrence**: Select one or multiple days of the week (e.g., **Every Thursday**, or presets like **Mon–Fri** / **Sat–Sun**) with an optional weekly deadline time.
- **Automatic Occurrence Rollover**: Weekly tasks appear in **Today's Tasks** only on their scheduled weekday(s), reset cleanly for the next scheduled occurrence, and track consecutive scheduled streaks (`🔥 Xw`).
- **Dedicated Weekly Tab & Day Filter**: Filter all weekly tasks by **All Days** or any specific day (`Sun`–`Sat`).

### 2. 👤 Mandatory Account Creation & Per-User Task Isolation
- **Authentication Gate / Lock Screen:** When opening TaskFlow without being logged in, users cannot see or create tasks. A dedicated welcome screen prompts them to first **Create an Account** or **Log In** with their Email and Password.
- **"Remember Me" Option:** Users can check "Remember Me" to persist their session across browser restarts (`localStorage`). If left unchecked, closing the browser window/tab immediately logs out the session (`sessionStorage`), requiring password re-entry on next visit.
- **Strict Task Privacy & Isolation:** Tasks are linked strictly to the authenticated account (`taskflow_tasks_<email>`). Each account sees only their own daily pending tasks, completed history, and dynamic urgency schedules.
- **Protected Actions:** New task creation, subtask checklists, and backup management are completely locked until authentication.
- **Instant One-Click Sign Out:** Clicking Sign Out clears memory, locks the task dashboard, and returns to the welcome gate.

### 3. 🎧 Support & Help Page (Direct Email Delivery to harshjhahjh2008@gmail.com)
- Clean, focused interface asking simply: **"What is your problem?"**
- Multi-line description box with a single **Send** button.
- Submissions are dispatched directly to **harshjhahjh2008@gmail.com** via FormSubmit automated email delivery (with Gmail Web direct 1-click fallback), and recorded locally.
- Instant on-screen confirmation banner confirms delivery.

### 4. 🔒 Comprehensive Industry-Standard Privacy Policy
- Modeled after leading enterprise privacy policies (Notion, Google, Linear).
- 9 exhaustive sections covering collection minimization, 100% offline-first local storage architecture, zero data selling, zero tracking pixels, data portability (JSON export/import), right to erasure, and contact at **harshjhahjh2008@gmail.com**.

### 5. 💡 How to Improve TaskFlow (Minimal Idea Bar)
- Positioned directly below the blue banner **"How to improve TaskFlow"**.
- Single clean input bar where users write their thoughts, ideas, or suggestions.
- Upon clicking **Send Suggestion**, users see exclusively: **"Thank you for the suggestion"** with a quick option to write another, and the idea is dispatched to your email in the background.

### 6. ✨ Smooth Stagger Animations & Focus Stream Banner
- Smooth `animate-flow-in` fade-in-up animations that eliminate any odd gaps or visual jumps where tiles were previously removed.
- Elegant **Priority Stream Status Banner** showing live auto-sort status and quick task creation.

---

## 🖥️ How to Run

Double-click **[`Launch TaskFlow.bat`](file:///D:/Projects/TaskManager/Launch%20TaskFlow.bat)** or open **[`index.html`](file:///D:/Projects/TaskManager/index.html)** in any browser (Chrome, Edge, Firefox).
