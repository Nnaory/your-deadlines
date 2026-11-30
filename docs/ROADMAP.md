MISSING: # 7B. Phase 2.6 - v1.0 Final MISSING: # 8. Phase 3 - Student Workspace MISSING: - Edit profile (profile photo as a link only, name, bio)
- Time notes  MISSING: ## Later (owner plans) # Development Roadmap

## 1. Roadmap Overview

The project is developed incrementally.

Each phase has a specific purpose and should produce a clear result before the next phase begins.

The development roadmap is:

```text
Phase 0
Product Planning
      ↓
Phase 0.5
AI Agent & Project Specification
      ↓
Phase 1
Project Foundation
      ↓
Phase 2
MVP — Core Academic Management
      ↓
Phase 3
Student Workspace
      ↓
Phase 4
Integration & Automation
      ↓
Phase 5
Intelligence Layer
      ↓
Phase 6
Polish & Production
      ↓
Phase 7
Future Expansion
```

The phases are sequential conceptually, but later phases may be adjusted based on actual project needs.

---

# 2. Development Philosophy

The project uses an AI-assisted / vibe-coding workflow.

The human project owner defines:

- Requirements
- Product behavior
- Architecture
- UX decisions
- Scope
- Priorities
- Final acceptance

The AI agent implements the requested changes.

The agent should not be treated as an autonomous product decision-maker.

The goal is controlled iteration:

```text
Define
  ↓
Document
  ↓
Implement
  ↓
Validate
  ↓
Review
  ↓
Continue
```

---

# 3. Phase Structure

Each development phase should follow this general pattern:

```text
Phase Goal
    ↓
Implementation Tasks
    ↓
Small Agent Tasks
    ↓
Validation
    ↓
Human Review
    ↓
Phase Checkpoint
```

A phase should not be considered complete merely because the code exists.

The result must also be validated against the requirements.

---

# 4. Phase 0 — Product Planning

## Purpose

Define what the product is before implementation begins.

## Completed Decisions

Phase 0 established:

- Product problem
- Initial target user
- Product goal
- Core features
- Semester model
- Course model
- Meeting concept
- Feature boundaries
- Technology direction
- Initial MVP scope
- General UX direction

## Phase 0 Meetings

1. Product Vision & Problem
2. User & Core Workflow
3. Feature & MVP Scope
4. Data & Information Structure
5. Technical Direction
6. UX & Application Structure
7. Final Phase 0 Checkpoint

## Output

The result of Phase 0 is the initial product definition that becomes the foundation for Phase 0.5.

---

# 5. Phase 0.5 — AI Agent & Project Specification

## Purpose

Prepare the project documentation that will guide the AI coding agent.

This phase converts the decisions from Phase 0 into structured project documentation.

## Documentation

```text
AGENTS.md
docs/
├── PRODUCT.md
├── ARCHITECTURE.md
├── DATABASE.md
├── FEATURES.md
├── DESIGN.md
└── ROADMAP.md
```

## Current Status

Completed:

- `AGENTS.md`
- `PRODUCT.md`
- `ARCHITECTURE.md`
- `DATABASE.md`
- `FEATURES.md`
- `ROADMAP.md`

Deferred:

- `DESIGN.md`

`DESIGN.md` will be created through a separate UI/UX planning discussion.

## Purpose of Each Document

### AGENTS.md

Defines:

- Agent behavior
- Project-wide rules
- Scope discipline
- Implementation principles
- Documentation hierarchy

### PRODUCT.md

Defines:

- Product identity
- Problem
- Target user
- Product goal
- Core value
- Product scope

### ARCHITECTURE.md

Defines:

- System architecture
- Technology responsibilities
- Application layers
- Feature boundaries
- Architectural principles

### DATABASE.md

Defines:

- Data model
- Entity relationships
- Ownership
- Data isolation
- Database principles

### FEATURES.md

Defines:

- Feature behavior
- Feature boundaries
- User workflows
- MVP behavior

### DESIGN.md

Defines:

- UI/UX
- Visual hierarchy
- Layout
- Components
- Interaction patterns

### ROADMAP.md

Defines:

- Development phases
- Implementation sequence
- Agent execution strategy

---

# 6. Phase 1 — Project Foundation

## Purpose

Create the technical foundation of the application.

## Main Goals

- Initialize the Next.js project.
- Configure Supabase.
- Configure authentication.
- Establish the database connection.
- Establish the initial project structure.
- Configure environment variables.
- Establish basic application routing.
- Establish basic development and validation workflow.

## Important Rule

Phase 1 should establish the foundation without attempting to build every feature.

Do not implement the complete dashboard, schedule, deadline manager, file manager, and attendance system during the foundation phase.

## Expected Result

At the end of Phase 1:

```text
Next.js
    ↓
Supabase
    ↓
Authentication
    ↓
Database
    ↓
Basic Application Shell
```

The application should be able to run reliably in the development environment.

---

# 7. Phase 2 — MVP: Core Academic Management

## Purpose

Build the first genuinely usable version of the product.

## Main Features

### Semester

- Create semester
- Manage semesters
- Select active semester

### Courses

- Create course
- Edit course
- Remove course
- View courses

### Schedule

- Create schedule
- View schedule
- Edit schedule
- Delete schedule
- Recurring schedule

### Deadlines

- Create deadline
- View deadline
- Edit deadline
- Delete deadline
- Mark done/not done

### File Manager

- Add external URL
- Organize by course
- Organize by category
- Open external resource
- Edit/remove entries

### Attendance

- Create/manage course meetings
- Record attendance
- Review attendance

### Dashboard

- Today's Schedule
- Upcoming Deadlines

## Expected Result

A user should be able to use the application for basic semester management without relying on unfinished future features.

---

# 8. Phase 3 — Student Workspace

## Purpose

Improve the academic workspace and make course-level information more useful.

Potential focus:

- Better meeting management
- Material tracking
- Summary tracking
- Course progress
- Attendance overview
- File/material statistics
- Improved academic navigation
- Better semester context

The exact scope should be refined after Phase 2 is usable.

## Expected Result

The application becomes more than a collection of CRUD features and starts functioning as a coherent academic workspace.

---

# 9. Phase 4 — Integration & Automation

## Purpose

Reduce repetitive manual work where automation provides clear value.

Potential areas:

- More advanced reminders
- Notifications
- Calendar-related integration
- Google Drive-related integration
- Automated academic workflows
- Cross-feature convenience

Possible integrations must be evaluated individually.

Do not introduce an integration merely because an API exists.

## Important Rule

Automation must preserve the feature boundaries established in earlier phases.

---

# 10. Phase 5 — Intelligence Layer

## Purpose

Explore intelligent features that can improve the usefulness of the academic workspace.

Potential areas:

- AI-assisted academic organization
- Intelligent summaries
- Task prioritization assistance
- Academic insights
- Natural-language interaction
- Intelligent recommendations

These features are intentionally not part of the MVP.

AI must assist the user rather than silently making important academic decisions.

---

# 11. Phase 6 — Polish & Production

## Purpose

Improve reliability, usability, performance, and production readiness.

Potential areas:

- UI polish
- Responsive refinement
- Accessibility
- Performance optimization
- Error handling
- Loading states
- Empty states
- Validation improvements
- Security review
- Testing
- Production deployment refinement
- Monitoring

The exact work should be based on issues discovered during previous phases.

---

# 12. Phase 7 — Future Expansion

## Purpose

Handle larger product directions after the core product is stable.

Possible areas:

- Broader student support
- Collaboration
- Advanced analytics
- More integrations
- Mobile application
- Additional academic workflows
- More advanced AI features

Future expansion should be driven by actual user needs and explicit product decisions.

---

# 13. Agent Execution Rules

This project must be implemented through small, controlled AI-agent tasks.

## Rule 1 — One meaningful task at a time

Do not give the agent an entire phase as one coding prompt.

Instead, divide a phase into small implementation tasks.

Example:

```text
Phase 1
 ├── Task 1: Initialize project
 ├── Task 2: Configure Supabase
 ├── Task 3: Configure authentication
 ├── Task 4: Create database foundation
 ├── Task 5: Create application shell
 └── Task 6: Validate foundation
```

---

## Rule 2 — Read before changing

Before implementing a task, the agent should inspect:

- Relevant documentation
- Existing implementation
- Related components
- Existing database structures

The agent should not assume that the project is still in the state described by an old prompt.

---

## Rule 3 — Keep changes focused

A task should modify only what is necessary for that task.

Avoid unrelated refactoring.

Avoid rewriting working code without a reason.

---

## Rule 4 — Validate after implementation

After completing a task, the agent should validate the result.

Depending on the task, validation may include:

- Type checking
- Linting
- Build
- Tests
- Database validation
- Manual browser verification

The relevant validation should be chosen based on the task.

---

## Rule 5 — Human review between significant steps

The project owner reviews the result before continuing when a task introduces significant changes.

The agent should not continuously make large changes without checkpoints.

---

## Rule 6 — Do not silently expand scope

If implementation reveals a new requirement, the agent should not automatically expand the project.

Instead:

```text
New requirement discovered
        ↓
Report it
        ↓
Human decision
        ↓
Update documentation if necessary
        ↓
Continue implementation
```

---

## Rule 7 — Documentation must evolve with the project

If a deliberate product, architecture, database, or feature decision changes, the relevant documentation should be updated.

Documentation should remain aligned with the actual implementation.

---

# 14. Phase Completion Criteria

A phase is complete when:

1. The intended scope has been implemented.
2. The implementation has been validated.
3. No known critical issue remains within the phase scope.
4. Documentation reflects important decisions made during the phase.
5. The project remains runnable.
6. The human project owner has reviewed the result.
7. A checkpoint has been created before moving to the next phase.

A phase does not need to be perfect before continuing.

However, unresolved issues that can affect later architecture or data must be identified before moving forward.

---

# 15. Change Management

Project requirements may change.

Changes should be handled deliberately.

## Small Change

If a change does not affect architecture, database structure, or major feature behavior:

```text
Decision
 ↓
Implement
 ↓
Validate
```

## Significant Change

If a change affects:

- Product scope
- Architecture
- Database
- Major feature relationships
- User workflow

then:

```text
Identify change
      ↓
Review affected documentation
      ↓
Update documentation
      ↓
Review implementation impact
      ↓
Implement
      ↓
Validate
```

## Conflicting Requirements

If two documents contain conflicting requirements, the AI agent must not silently choose one when the conflict materially affects the implementation.

The conflict should be reported to the human project owner.

The human makes the final decision.

---

# 16. Development Principle

The project should evolve through controlled iterations.

The preferred workflow is:

```text
Think
 ↓
Document
 ↓
Small Task
 ↓
Agent Implementation
 ↓
Validate
 ↓
Review
 ↓
Checkpoint
 ↓
Next Task
```

The project should not be developed by giving the AI agent one large instruction to build the entire application.

The objective is controlled collaboration between the human project owner and the AI agent.
