# Product Specification

## 1. Product Overview

This project is a personal student workspace designed to help students manage academic activities in one structured place.

The application combines academic time management, deadline management, external file organization, and attendance tracking within a semester-based workspace.

The initial target user is the project owner. The product should remain extensible enough to support other students in the future.

---

## 2. Problem

The main problem is not simply having many academic tasks.

Academic information is often scattered across different places.

For example:

- Class schedules may be stored separately from task information.
- Deadlines may be remembered or recorded in another application.
- Materials and summaries may be stored in Google Drive.
- Attendance information may not be tracked systematically.
- Important information can become difficult to find even when it has already been organized.

This creates unnecessary friction when the student needs to answer questions such as:

- What do I have today?
- What needs to be completed soon?
- Where is the material for this course?
- Have I summarized the material?
- How many meetings have occurred?
- Which meetings have I attended?

The product addresses this problem by providing one structured academic workspace.

---

## 3. Target User

### Initial User

The initial target user is the project owner.

The application is therefore optimized first for personal use rather than for a broad multi-user product.

### Future Users

The product may eventually be expanded for other students.

However, future generalization must not unnecessarily complicate the initial implementation.

---

## 4. Product Goal

The primary goal is to help students manage academic activities in a structured and accessible way.

The application should make it easier to:

- Understand what needs to be done.
- Understand when something needs to be done.
- Find relevant academic resources.
- Track course meeting progress.
- Track attendance.
- Keep academic information organized within the correct semester.

The product should reduce the fragmentation of academic information without attempting to replace every external tool.

---

## 5. Core Value

The core value of the product is:

> One structured academic workspace for managing time, responsibilities, resources, and course progress.

The application is not intended to be only a task manager.

Deadlines are one part of a broader academic workspace that also includes schedules, materials, summaries, and attendance.

---

## 6. Product Concept

The application is organized around semesters.

A user can have multiple semesters, and each semester acts as an independent academic workspace.

Conceptually:

User
→ Semester
→ Courses
→ Academic Information

Each semester contains its own academic context.

Changing the active semester changes the information displayed throughout the application.

The previously active semester should be restored when the user returns to the application, when possible.

---

## 7. Core Features

### 7.1 Schedule

Schedule manages time-based activities.

Examples include:

- College classes
- Study sessions
- Other activities

Schedule supports recurring events, especially for weekly academic schedules.

Its purpose is to answer:

> What do I have to do at a particular time?

---

### 7.2 Deadlines

Deadlines manage things that need to be completed at a specific date and/or time.

A deadline includes:

- Name
- Date
- Time
- Priority
- Completion status
- Notes

Its purpose is to answer:

> What needs to be completed, and when?

A deadline does not require a corresponding file.

---

### 7.3 File Manager

File Manager organizes external academic resources.

The MVP uses Google Drive as external storage.

The application stores and organizes URLs rather than uploading files to its own storage.

Files are organized by course and category:

- Material
- Task
- Summary

Its purpose is to answer:

> Where is the academic resource I need?

The File Manager is optional. Not every academic activity needs an associated file.

---

### 7.4 Attendance

Attendance records whether the student attended a course meeting.

The current attendance model only requires:

- Present
- Absent

Other reasons such as illness or permission do not require separate attendance states.

Attendance is associated with numbered course meetings.

Its purpose is to answer:

> Which meeting am I on, and did I attend it?

---

## 8. Core User Workflow

The basic application flow is:

```text
Login
  ↓
Active Semester
  ↓
Dashboard
  ├── Schedule
  ├── Deadlines
  ├── File Manager
  └── Attendance

If the user does not have a semester yet:

Login
  ↓
No Semester
  ↓
Create New Semester
  ↓
Add Courses
  ↓
Enter Semester Workspace

The user can switch between semesters later.

Switching semesters changes the complete academic context.

9. Semester & Academic Context

A semester is the main organizational boundary of the application.

A semester contains:

Semester number
Courses
Schedule
Deadlines
File Manager data
Attendance data

Each course contains:

Course name
Course code
SKS

Lecturer, class section, and course notes are not part of the current product model.

Courses belong to a specific semester.

Academic information should not accidentally appear in the wrong semester context.

10. Feature Boundaries

The core systems intentionally remain separate.

Schedule

Responsible for time-based activities.

Deadlines

Responsible for reminders and completion of tasks or obligations.

File Manager

Responsible for organizing external file links.

Attendance

Responsible for course meeting attendance.

These systems may interact through user workflows, but they should not automatically become one generic entity.

For example:

Course Meeting
    │
    ├── Attendance
    │
    ├── Material
    │
    └── Task
          ↓
      Deadline

A task discovered during a course meeting may result in the user creating a Deadline.

The task remains managed by the Deadline system.

Similarly, a file may be associated with academic activity without requiring a Deadline.

11. Dashboard

The initial dashboard should focus on the information that is most immediately useful.

Primary dashboard information:

Today's Schedule
Upcoming Deadlines

Additional dashboard information may be introduced later if it provides clear value.

The dashboard should not become an overloaded analytics page in the initial version.

12. MVP Scope
Included

The initial MVP includes:

User authentication
Multiple semesters
Course management
Active semester context
Schedule
Recurring schedule
Deadlines
File Manager
Google Drive URL storage
Attendance
Course meeting tracking
Basic dashboard
Responsive desktop/mobile web interface
Excluded

The following are outside the initial MVP:

Google Drive API integration
Google Calendar integration
Automatic external data synchronization
AI assistant functionality
Advanced automation
Complex notification systems
Advanced academic analytics
Collaboration features
Social features
Native mobile application
Application-owned file storage

These may be considered in later development phases.

13. Product Direction

The product starts as a personal academic workspace.

The initial priority is not to build a large feature set, but to establish a useful and coherent foundation.

If the product proves useful for personal use, it may later evolve into a more general student productivity product.

Future expansion should be based on actual needs and explicit product decisions rather than speculative features.
```
