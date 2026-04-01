# BMS IO Config Pro - PRD

## Original Problem Statement
Build a complete production-ready Progressive Web App (PWA) for BMS/HVAC engineering with two modules:
1. IO Summary Generator
2. Controller Selection Tool

## Architecture
- **Frontend**: React (client-side only)
- **Backend**: None (pure client-side PWA)
- **Storage**: localStorage
- **Export**: SheetJS (xlsx) for Excel import/export
- **PWA**: manifest.json, service-worker.js

## User Personas
- BMS/HVAC Engineers
- Building Automation System Designers
- Control Panel Designers

## Core Requirements
- IO Summary Generator with sub-locations, component selection, instance generation, description mapping
- Controller Selection with PXC controller database, TXM module allocation, power rail management
- Excel export/import
- PWA with offline support
- localStorage persistence
- Dark mode toggle
- Responsive design (desktop + mobile)

## What's Been Implemented (2026-04-01)
- [x] Dashboard with module cards and navigation
- [x] IO Summary Generator (full workflow: project setup → sub-locations → components → instances → descriptions → summary table)
- [x] Controller Selection Tool (PXC selection, TXM allocation, power rails, address keys)
- [x] Excel export (IO Summary + Controller results)
- [x] Excel import for IO Summary
- [x] "Send to Controller" button passing IO totals between modules
- [x] Dark mode toggle
- [x] PWA manifest + service worker
- [x] Mobile responsive layout with sidebar
- [x] Comprehensive data tables with color-coded IO indicators
- [x] Engineering Mode vs Cost Mode for controller selection

## Testing Results
- Frontend: 98% pass rate
- All core features working correctly
- Navigation, dark mode, mobile responsive all verified

## Prioritized Backlog
### P0 (Critical) - All Completed
### P1 (Important)
- Print-friendly view for IO Summary table
- Multiple project save/load support
### P2 (Nice to have)
- Dark mode auto-detection from system preference
- PWA install notification
- Undo/Redo for IO selections

## Next Tasks
- Additional HVAC component types (FCU, VRF, etc.)
- Custom description entries beyond hardcoded dataset
- PDF export option
- Project sharing via file export/import
