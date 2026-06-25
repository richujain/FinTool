<!-- GSD:project-start source:PROJECT.md -->

## Project

**[my-app] Personal Finance Tracker**

**Core Value:** A premium, highly interactive personal finance web app that makes tracking income and expenses an engaging experience through playful, dynamic animations and a beautiful dashboard.
<!-- GSD:project-end -->

<!-- GSD:stack-start source:codebase/STACK.md -->

## Technology Stack

## Languages

- JavaScript (ES6+)
- HTML5
- CSS3

## Runtime

- Node.js environment for build and development

## Frameworks & Libraries

- **React (`^19.2.7`)**: Core UI library.
- **React DOM (`^19.2.7`)**: React DOM rendering.
- **react-scripts (`5.0.1`)**: Create React App build and development scripts.
- **web-vitals (`^2.1.4`)**: Web performance metrics.

## Configuration

- Standard Create React App ESLint config (`react-app`, `react-app/jest`).
- Browserslist configured for standard production and development targets.

<!-- GSD:stack-end -->

<!-- GSD:conventions-start source:CONVENTIONS.md -->

## Conventions

## Code Style

- Follows `react-app` ESLint configuration.
- Functional React components.

## Naming

- Components: PascalCase.
- Variables/Functions: camelCase.

## Error Handling

- Standard JavaScript error handling. No specific global error boundary currently implemented.

<!-- GSD:conventions-end -->

<!-- GSD:architecture-start source:ARCHITECTURE.md -->

## Architecture

## Pattern

- Standard Single Page Application (SPA) using React.

## Layers

- **UI Layer**: React components (`src/App.js`).

## Data Flow

- Standard React unidirectional data flow. Currently no state management library (like Redux or Zustand) is installed.

## Entry Points

- `public/index.html` - Base HTML template.
- `src/index.js` - Application entry point that renders the root React component (`App`).

<!-- GSD:architecture-end -->

<!-- GSD:skills-start source:skills/ -->

## Project Skills

No project skills found. Add skills to any of: `.agents/skills/`, `.agents/skills/`, `.cursor/skills/`, `.github/skills/`, or `.codex/skills/` with a `SKILL.md` index file.
<!-- GSD:skills-end -->

<!-- GSD:workflow-start source:GSD defaults -->

## GSD Workflow Enforcement

Before using Edit, Write, or other file-changing tools, start work through a GSD command so planning artifacts and execution context stay in sync.

Use these entry points:

- `/gsd-quick` for small fixes, doc updates, and ad-hoc tasks
- `/gsd-debug` for investigation and bug fixing
- `/gsd-execute-phase` for planned phase work

Do not make direct repo edits outside a GSD workflow unless the user explicitly asks to bypass it.
<!-- GSD:workflow-end -->

<!-- GSD:profile-start -->

## Developer Profile

> Profile not yet configured. Run `/gsd-profile-user` to generate your developer profile.
> This section is managed by `generate-claude-profile` -- do not edit manually.
<!-- GSD:profile-end -->
