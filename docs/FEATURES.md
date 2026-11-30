# Feature Specification

## 1. Feature Specification Overview

This document defines the expected behavior of the application's core features.

It describes:

- What each feature does
- What information it manages
- How users interact with it conceptually
- Important feature boundaries
- MVP limitations

This document focuses on feature behavior rather than visual design.

Detailed UI/UX decisions belong in `design.md`.

---

# 2. Authentication

## 2.1 Purpose

Authentication identifies the user and protects user-owned academic data.

## 2.2 Authentication Method

The MVP uses:

- Email
- Password

Authentication is handled by Supabase Auth.

## 2.3 Initial Flow

```text
Unauthenticated User
        ↓
     Login
        ↓
Authenticated User
        ↓
Active Semester
```

If the user has no semester:

```text
Authenticated User
        ↓
No Semester
        ↓
Create Semester
```

## 2.4 Requirements

- Users must authenticate before accessing their academic workspace.
- User data must remain isolated from other users.
- Authentication should use the existing Supabase Auth system.
- The application should not create a separate authentication mechanism.

---

# 3. Semester Management

## 3.1 Purpose

Semester is the primary academic workspace boundary.

A user can manage multiple semesters independently.

## 3.2 Creating a Semester

A new semester requires:

- Semester number
- Courses

The semester does not require a custom name.

## 3.3 Semester Context

Once a semester is active, all academic features operate within that semester.

```text
Active Semester
    ↓
Courses
Schedule
Deadlines
File Manager
Attendance
```

## 3.4 Empty State

If an authenticated user has no semester:

```text
Login
 ↓
Empty academic workspace
 ↓
Create New Semester
```

After creating the semester and configuring its courses, the user enters the semester workspace.

## 3.5 Active Semester Persistence

The application should remember the user's previously active semester when possible.

When the user returns, the application should restore that semester as the active academic context.

---

# 4. Course Management

## 4.1 Purpose

Courses organize academic information within a semester.

## 4.2 Course Fields

A course currently contains:

- Course name
- Course code
- SKS

## 4.3 Excluded Course Information

The following are intentionally excluded from the current product:

- Lecturer
- Class section
- Course notes

Do not add these fields unless explicitly requested later.

## 4.4 Course Ownership

Each course belongs to one semester.

Courses from different semesters must remain independent.

---

# 5. Dashboard

## 5.1 Purpose

The dashboard provides a quick overview of the user's current academic context.

## 5.2 Initial Content

The initial dashboard prioritizes:

1. Today's Schedule
2. Upcoming Deadlines

These are the most immediately actionable pieces of information.

## 5.3 Dashboard Scope

The initial dashboard should remain focused.

Do not turn the dashboard into a complex analytics page unless explicitly requested.

Additional information may be introduced later if it provides clear value.

---

# 6. Schedule

## 6.1 Purpose

Schedule manages time-based activities.

Examples:

- College classes
- Study sessions
- Other activities

## 6.2 Schedule Information

A schedule event contains conceptually:

- Event name
- Date/day
- Start time
- End time
- Location
- Category
- Repeater
- Notes

## 6.3 Recurring Schedule

Schedule supports recurring events.

This is particularly important for weekly class schedules.

A recurring event should be represented as a recurring schedule rather than requiring the user to manually recreate the same event every week.

The exact recurrence implementation is defined during technical implementation.

## 6.4 Schedule Behavior

The Schedule feature should allow the user to:

- View scheduled activities
- Create activities
- Edit activities
- Remove activities
- Manage recurring activities

The exact interaction pattern is defined in `design.md`.

## 6.5 Feature Boundary

Schedule is a time-management system.

A Schedule event is not automatically a Deadline.

---

# 7. Deadlines

## 7.1 Purpose

Deadlines manage tasks or obligations that need to be completed by a specific date and/or time.

## 7.2 Deadline Information

A deadline contains conceptually:

- Name
- Date
- Time
- Priority
- Status
- Notes

## 7.3 Status

The initial status model is:

- Not done
- Done

No additional workflow states are required for the MVP.

## 7.4 Deadline Behavior

The user should be able to:

- Create a deadline
- View deadlines
- Edit deadlines
- Mark a deadline as done
- Mark a deadline as not done
- Remove a deadline

## 7.5 Priority

Deadlines have a priority value.

The exact priority options are a product/UI decision that can be finalized during implementation.

## 7.6 Feature Boundary

Deadlines are intentionally independent from the File Manager.

A deadline:

- Does not require a file.
- Does not require a Google Drive URL.
- Does not automatically create a File Manager entry.

---

# 8. File Manager

## 8.1 Purpose

File Manager organizes academic resources stored externally.

The application acts as an organizer and index rather than the actual file storage system.

## 8.2 External Storage

The MVP uses Google Drive as the primary external file storage location.

The application stores URLs.

The application does not upload or store the actual file contents.

## 8.3 Organization

Files are organized by course.

Current categories:

- Material
- Task
- Summary

Conceptually:

```text
Course
├── Material
├── Task
└── Summary
```

## 8.4 File Behavior

The user should be able to:

- Add an external file URL
- Organize it under the appropriate course/category
- Open the external resource
- Edit its information
- Remove the entry

## 8.5 Optional Nature

File Manager entries are optional.

Not every academic activity requires a file.

For example:

- A physical assignment may have no file.
- A class may have no uploaded material.
- A task may exist without a Google Drive document.

## 8.6 Summary Progress

The product concept expects summaries to be useful when course materials exist.

The application may later use material/summary information to visualize course progress.

For example:

```text
5 meetings
5 materials
4 summaries
```

could indicate that one meeting does not yet have a summary.

The exact progress calculation and UI behavior are defined separately.

## 8.7 Feature Boundary

File Manager does not automatically create or manage Deadlines.

A task file may exist without a Deadline.

A Deadline may exist without a task file.

---

# 9. Course Meetings

## 9.1 Purpose

Meetings represent individual course sessions.

Each course consists of numbered meetings.

Example:

```text
Course
├── Meeting 01
├── Meeting 02
├── Meeting 03
├── Meeting 04
└── ...
```

## 9.2 Meeting Number

Each meeting must have a meaningful meeting number within its course.

The meeting number is important for:

- Attendance
- Course progress
- Academic organization

## 9.3 Meeting Context

A meeting may contain or reference:

- Attendance information
- Material information
- Task information

The exact fields are defined by the database and detailed implementation.

## 9.4 Meeting Workflow

A typical workflow may be:

```text
Course Meeting
    ↓
Record Attendance
    ↓
Add Material if available
    ↓
Add Summary if applicable
    ↓
If there is a task
    ↓
Create Deadline
```

The Deadline remains in the Deadline system.

---

# 10. Attendance

## 10.1 Purpose

Attendance records whether the student attended a course meeting.

## 10.2 Attendance States

Only two states are required:

- Present
- Absent

Illness, permission, or other reasons are still represented as absent.

No additional attendance categories are required in the MVP.

## 10.3 Attendance Context

Attendance is associated with:

```text
Course
 ↓
Meeting
 ↓
Attendance
```

The user should be able to understand which meeting number each attendance record belongs to.

## 10.4 Attendance Behavior

The user should be able to:

- View course meetings
- Record attendance
- Change attendance when necessary
- Review attendance history

## 10.5 Attendance Overview

The application should eventually provide a clear overview of attendance by course.

The exact visualization is defined in `design.md`.

---

# 11. Semester Switching

## 11.1 Purpose

Users may have multiple semesters and need to switch between them.

## 11.2 Behavior

When the active semester changes:

- Courses change
- Schedule context changes
- Deadline context changes
- File Manager context changes
- Attendance context changes

The application must not mix information from different semesters.

## 11.3 Conceptual Flow

```text
Semester 1
    ↓
Switch Semester
    ↓
Semester 2
    ↓
All academic context updates
```

## 11.4 Active Semester

The application should maintain one active semester at a time for the current user session/context.

---

# 12. Feature Interaction Rules

The core features are separate systems.

## Schedule → Deadlines

No automatic relationship is required.

A scheduled activity does not automatically become a deadline.

---

## Deadlines → File Manager

No automatic relationship is required.

A deadline may exist without a file.

---

## File Manager → Deadlines

Adding a file does not automatically create a deadline.

---

## Meeting → Deadline

A task discovered during a meeting may lead the user to create a Deadline.

The Deadline remains managed by the Deadline system.

---

## Meeting → File Manager

Meeting materials, tasks, or summaries may be represented in the File Manager.

The exact relationship between a meeting and file entries may be refined during implementation.

---

## Meeting → Attendance

Attendance belongs directly to the course meeting context.

---

# 13. MVP Feature Boundaries

The MVP should provide a complete basic workflow for:

```text
Login
 ↓
Create Semester
 ↓
Add Courses
 ↓
Enter Semester
 ↓
Manage Schedule
 ↓
Manage Deadlines
 ↓
Organize Academic Links
 ↓
Record Attendance
```

The MVP does not require:

- Google Drive API
- Google Calendar synchronization
- Automatic external data import
- AI assistant
- Complex notifications
- Advanced analytics
- Collaboration
- Social features
- Native mobile application
- Application-owned file storage

---

# 14. Deferred Feature Decisions

The following details are intentionally left open for later decisions:

- Exact schedule recurrence rules
- Exact schedule categories
- Exact deadline priority levels
- Exact file metadata
- Exact material/summary progress calculation
- Exact meeting metadata
- Exact meeting-to-file relationship
- Exact meeting-to-deadline relationship
- Detailed attendance statistics
- Notification behavior
- Reminder implementation
- Advanced search/filtering
- Bulk operations
- Import/export functionality

These decisions should be made when the relevant feature is implemented rather than being invented prematurely.

---

# 15. Feature Implementation Rule

When implementing a feature:

1. Read this document.
2. Check `product.md`.
3. Check `architecture.md`.
4. Check `database.md`.
5. Check `design.md` when UI behavior is involved.
6. Implement only the required behavior.
7. Preserve feature boundaries.
8. Do not introduce automatic relationships that are not specified.
9. Avoid adding features because they appear convenient.
10. Validate the behavior after implementation.

If a requirement is unclear or conflicts with another document, do not silently choose an interpretation when the decision affects product behavior.

Report the conflict and request clarification.

```

```
