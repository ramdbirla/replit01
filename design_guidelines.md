# Design Guidelines: AI Financial Advisor Chatbot

## Design Approach
**Selected Approach:** Hybrid - Combining productivity-focused design system principles with financial services reference patterns
**Justification:** This is a utility-focused application requiring trust, clarity, and efficiency, but also needs the polished aesthetic expected in fintech applications
**References:** Mint, Personal Capital, Robinhood for financial UI patterns; Linear, Notion for clean productivity interfaces

## Core Design Elements

### A. Color Palette
**Primary Colors:**
- Light mode: 220 85% 25% (deep blue - trust and stability)  
- Dark mode: 220 70% 85% (light blue for contrast)

**Secondary/Background:**
- Light mode: 220 15% 97% (near white with blue undertone)
- Dark mode: 220 25% 8% (dark blue-gray)

**Accent Colors:**
- Success/Positive: 142 70% 45% (green for savings, gains)
- Warning/Caution: 25 85% 55% (orange for alerts)
- Error: 0 70% 55% (red for overspending, errors)

### B. Typography
**Primary Font:** Inter (via Google Fonts CDN)
**Font Hierarchy:**
- Headlines: 600 weight, 1.5rem-3rem
- Body text: 400 weight, 1rem
- Data/Numbers: 500 weight (emphasis on financial figures)
- Chat messages: 400 weight, 0.9rem

### C. Layout System
**Tailwind Spacing Units:** Consistently use 2, 4, 6, 8, 12, 16
- Micro spacing: p-2, m-2
- Component spacing: p-4, gap-4, m-6  
- Section spacing: p-8, mb-12, mt-16

### D. Component Library

**Navigation:**
- Fixed sidebar with main sections: Dashboard, Chat, Upload, Settings
- Clean icons from Heroicons (outline style)
- Active state with subtle background fill

**Chat Interface:**
- Full-height chat container with message bubbles
- User messages: right-aligned with primary color background
- AI responses: left-aligned with neutral background
- Typing indicators and timestamp display

**File Upload:**
- Drag-and-drop zone with dashed border
- File type icons and progress indicators
- Security messaging for bank statement uploads

**Data Visualization:**
- Simple charts using Chart.js or similar
- Expense breakdowns with category colors
- Progress bars for budgeting goals
- Clean table layouts for transaction history

**Forms & Inputs:**
- Rounded corners (rounded-lg)
- Focus states with primary color outline
- Consistent spacing and clear labels
- Dark mode compatibility for all form elements

### E. Key UI Patterns

**Dashboard Layout:**
- Three-column grid: sidebar (240px), main content (flex-1), optional right panel (300px)
- Card-based metric displays with subtle shadows
- Consistent spacing between data sections

**Trust Elements:**
- Security badges and encryption messaging
- Clear data handling explanations
- Professional color treatment throughout
- Consistent branding and typography

**Responsive Behavior:**
- Mobile: Single column with bottom tab navigation
- Tablet: Collapsed sidebar, two-column main area
- Desktop: Full three-column layout

## Special Considerations

**Financial Data Display:**
- Currency always formatted consistently ($1,234.56)
- Positive/negative values with appropriate color coding
- Clear hierarchy for different data types (income vs. expenses)

**Chat UX:**
- Smooth scrolling to new messages
- Clear loading states for AI processing
- Contextual suggestions for common financial questions

**Security Visual Cues:**
- Subtle indicators for encrypted data
- Clear file processing status
- Professional, trustworthy aesthetic throughout

The design should feel modern and approachable while maintaining the serious, trustworthy aesthetic expected for financial applications.