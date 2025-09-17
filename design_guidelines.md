# Design Guidelines: AI Financial Advisor - Professional Fintech Theme

## Design Approach
**Selected Approach:** Reference-Based (Financial Services Leadership)
**Primary References:** Chase Mobile, Goldman Sachs Marcus, Stripe Dashboard, Modern Treasury
**Justification:** Banking-grade applications require established trust patterns, sophisticated visual hierarchy, and proven fintech UI conventions that users recognize from premium financial institutions.

## Core Design Elements

### A. Color Palette
**Primary Brand Colors:**
- Light mode: 214 84% 20% (deep financial blue)
- Dark mode: 214 40% 88% (light blue for contrast)

**Secondary Financial Colors:**
- Accent green: 152 68% 35% (growth, positive returns)
- Professional gray: 220 8% 46% (neutral data)
- Background light: 214 32% 97% (subtle blue undertone)
- Background dark: 220 20% 11% (deep charcoal blue)

**Status Colors:**
- Success: 142 65% 42% (portfolio gains)
- Warning: 35 84% 58% (attention needed)
- Error: 358 68% 52% (losses, alerts)

**Gradient Treatments:**
- Hero sections: Subtle vertical gradient from primary to 214 84% 25%
- Card highlights: Micro-gradients on hover states
- Chart backgrounds: Minimal gradients for depth

### B. Typography
**Primary Font:** Inter (Google Fonts CDN)
**Financial Hierarchy:**
- Display numbers: 600 weight, tabular-nums for alignment
- Headlines: 600 weight, 1.75rem-2.5rem
- Data labels: 500 weight, 0.875rem
- Body text: 400 weight, 1rem
- Fine print: 400 weight, 0.75rem

### C. Layout System
**Tailwind Units:** 3, 4, 6, 8, 12, 16, 20
- Card padding: p-6
- Section margins: mb-12, mt-16
- Component gaps: gap-4, gap-8
- Data spacing: space-y-3

### D. Component Library

**Navigation:**
- Primary sidebar: 280px width with company branding
- Secondary tabs for dashboard sections
- Heroicons (solid style for active, outline for inactive)

**Financial Cards:**
- Elevated shadows (shadow-lg on hover)
- Rounded corners: rounded-xl
- Account balances in large, tabular typography
- Micro-interactions on data refresh

**Data Visualization:**
- Chart.js integration with custom financial color palette
- Portfolio allocation pie charts
- Trend lines with gradient fills
- Interactive tooltips with detailed breakdowns

**Banking Interface Elements:**
- Transaction rows with merchant icons
- Account selector dropdowns
- Security badges and SSL indicators
- Professional loading states with percentage indicators

**Trust & Security Elements:**
- Bank-level encryption badges
- Two-factor authentication flows
- Secure document upload with progress tracking
- Audit trail timestamps

### E. Professional Fintech Patterns

**Dashboard Layout:**
- Account overview cards in responsive grid
- Quick actions toolbar
- Real-time balance updates
- Portfolio performance widgets

**Data Hierarchy:**
- Primary metrics: Large tabular numbers
- Secondary data: Subtle gray text
- Trend indicators: Color-coded arrows and percentages

**Interactive Elements:**
- Smooth transitions (200ms duration)
- Hover states with subtle elevation
- Focus rings matching primary brand color
- Loading skeletons for data fetching

## Images
- **Hero Section:** No large hero image - focus on clean data presentation
- **Icons:** Heroicons for UI elements, custom financial category icons via placeholders
- **Charts:** Dynamic data visualizations, no static chart images
- **Security Badges:** Small SVG badges for certifications and security indicators

## Key Differentiators
- Banking-grade visual sophistication
- Tabular number formatting throughout
- Subtle premium gradients and shadows
- Professional spacing that matches enterprise financial software
- Trust-building visual cues integrated seamlessly into the interface

The design conveys institutional-level professionalism while maintaining modern usability standards expected in premium fintech applications.