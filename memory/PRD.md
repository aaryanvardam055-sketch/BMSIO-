# BMS IO Configure - PRD

## Original Problem Statement
Build a complete production-ready PWA for BMS/HVAC engineering with IO Summary Generator, Controller Selection Tool, and Component Library management.

## Architecture
- Frontend: React (client-side only), no backend
- Storage: localStorage
- Export: SheetJS (xlsx) for Excel import/export
- PWA: manifest.json, service-worker.js

## What's Been Implemented (2026-04-01)
- [x] IO Summary Generator (full workflow with sub-location wise IO totals)
- [x] Controller Selection Tool (PXC + TXM + power rails + address keys)
- [x] Component Library Manager (add/import/export components & descriptions)
- [x] Custom component support (add FCU, VRF, etc. with IO descriptions)
- [x] Excel import/export for IO Summary, Controller results, and Component Library
- [x] Power rail fix: Rail 1=280mA (PXC), subsequent=1000mA (TXS1.12F10)
- [x] Sub-location wise IO breakdown table
- [x] Dark mode toggle, PWA, offline support
- [x] App renamed to "BMS IO Configure"

## Testing: 100% pass rate (iteration 2)

## Next Tasks
- Print-friendly view
- Multiple project save/load
- PDF export
- More HVAC component types (user can now self-add via Component Library)
