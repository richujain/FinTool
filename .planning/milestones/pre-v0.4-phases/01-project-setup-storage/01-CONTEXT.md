# Phase 1: Project Setup & Storage Context

## Domain
Initialize the application state, layout shell, and local storage persistence.

## Decisions

### Local Storage Schema
- Use separate keys for different data types (e.g., `my-app-transactions`, `my-app-categories`).

### State Management
- Use React Context API to provide the state globally across the application.

### Base Layout Shell Structure
- Implement a responsive layout: bottom tab bar for mobile devices, and a left sidebar for tablets/desktop.

### Default Categories Format
- Default categories should be stored as objects containing predefined colors and icons.

## Canonical Refs
- ROADMAP.md (Goal: Initialize the application state, layout shell, and local storage persistence)

## Deferred Ideas
- None
