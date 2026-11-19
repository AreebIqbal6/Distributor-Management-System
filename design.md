---
name: Shaheen Traders Design System
colors:
  surface: '#f8f9ff'
  surface-dim: '#cbdbf5'
  surface-bright: '#f8f9ff'
  surface-container-lowest: '#ffffff'
  surface-container-low: '#eff4ff'
  surface-container: '#e5eeff'
  surface-container-high: '#dce9ff'
  surface-container-highest: '#d3e4fe'
  on-surface: '#0b1c30'
  on-surface-variant: '#464555'
  inverse-surface: '#213145'
  inverse-on-surface: '#eaf1ff'
  outline: '#777587'
  outline-variant: '#c7c4d8'
  surface-tint: '#4d44e3'
  primary: '#3525cd'
  on-primary: '#ffffff'
  primary-container: '#4f46e5'
  on-primary-container: '#dad7ff'
  inverse-primary: '#c3c0ff'
  secondary: '#006c49'
  on-secondary: '#ffffff'
  secondary-container: '#6cf8bb'
  on-secondary-container: '#00714d'
  tertiary: '#7e3000'
  on-tertiary: '#ffffff'
  tertiary-container: '#a44100'
  on-tertiary-container: '#ffd2be'
  error: '#ba1a1a'
  on-error: '#ffffff'
  error-container: '#ffdad6'
  on-error-container: '#93000a'
  primary-fixed: '#e2dfff'
  primary-fixed-dim: '#c3c0ff'
  on-primary-fixed: '#0f0069'
  on-primary-fixed-variant: '#3323cc'
  secondary-fixed: '#6ffbbe'
  secondary-fixed-dim: '#4edea3'
  on-secondary-fixed: '#002113'
  on-secondary-fixed-variant: '#005236'
  tertiary-fixed: '#ffdbcc'
  tertiary-fixed-dim: '#ffb695'
  on-tertiary-fixed: '#351000'
  on-tertiary-fixed-variant: '#7b2f00'
  background: '#f8f9ff'
  on-background: '#0b1c30'
  surface-variant: '#d3e4fe'
typography:
  headline-xl:
    fontFamily: Inter
    fontSize: 36px
    fontWeight: '700'
    lineHeight: 44px
    letterSpacing: -0.02em
  headline-xl-mobile:
    fontFamily: Inter
    fontSize: 28px
    fontWeight: '700'
    lineHeight: 34px
    letterSpacing: -0.01em
  headline-lg:
    fontFamily: Inter
    fontSize: 24px
    fontWeight: '600'
    lineHeight: 32px
    letterSpacing: -0.01em
  headline-md:
    fontFamily: Inter
    fontSize: 20px
    fontWeight: '600'
    lineHeight: 28px
  body-lg:
    fontFamily: Inter
    fontSize: 18px
    fontWeight: '400'
    lineHeight: 28px
  body-md:
    fontFamily: Inter
    fontSize: 16px
    fontWeight: '400'
    lineHeight: 24px
  body-sm:
    fontFamily: Inter
    fontSize: 14px
    fontWeight: '400'
    lineHeight: 20px
  label-md:
    fontFamily: Inter
    fontSize: 14px
    fontWeight: '500'
    lineHeight: 20px
    letterSpacing: 0.05em
  label-sm:
    fontFamily: Inter
    fontSize: 12px
    fontWeight: '600'
    lineHeight: 16px
rounded:
  sm: 0.125rem
  DEFAULT: 0.25rem
  md: 0.375rem
  lg: 0.5rem
  xl: 0.75rem
  full: 9999px
spacing:
  base: 4px
  xs: 4px
  sm: 8px
  md: 16px
  lg: 24px
  xl: 32px
  2xl: 48px
  3xl: 64px
  container-max: 1280px
  gutter: 24px
---

## Brand & Style
The brand personality is rooted in reliability, efficiency, and professional scale. As a B2B wholesale platform, the design system prioritizes functional density and clarity over decorative elements. 

The aesthetic follows a **Modern Corporate Minimalism** approach: 
- **Tech-Driven:** Clean lines and systematic spacing reflect a modern, digital-first wholesale experience.
- **Trust-Oriented:** A stable color palette and generous whitespace convey security in large-scale transactions.
- **Scalable:** The UI is built to handle complex data tables, extensive inventories, and multi-layered navigation without visual fatigue.
- **Flat Design:** Elements rely on color theory and subtle tonal shifts rather than heavy shadows or skeuomorphism to maintain a fast, performant feel.

## Colors
The palette is engineered for high legibility and semantic clarity in a B2B environment.

- **Primary (Indigo-600 / #4f46e5):** Used for core actions, branding, and focused states to signal trust and stability.
- **Success (Emerald-500 / #10b981):** Reserved for transactional confirmations, growth indicators, and positive stock status.
- **Warning (Amber-500 / #f59e0b):** Indicates low stock levels, pending approvals, or items requiring attention.
- **Neutral (Slate):** A comprehensive scale of Slate is used for typography and structural borders. Slate-50 provides a cool, clean background for light mode, while Slate-900 serves as the foundation for high-contrast dark mode interfaces.

## Typography
**Inter** is utilized across all levels to ensure maximum readability in data-heavy contexts. 

- **Headlines:** Use tighter letter spacing and semi-bold/bold weights to create a strong visual anchor for page sections.
- **Body:** Standard body text uses a 1.5x line-height ratio to maintain legibility during long periods of invoice review or inventory management.
- **Labels:** Small labels use a medium weight and slight tracking (letter-spacing) to differentiate them from interactive body text, particularly in table headers and metadata tags.

## Layout & Spacing
The spacing system is built on a **4px baseline grid**, ensuring mathematical consistency across all components.

- **Grid Strategy:** A 12-column fluid grid is used for desktop (breakpoint 1024px+), transitioning to an 8-column grid for tablets (768px), and a 4-column grid for mobile (320px).
- **Page Margins:** Desktop layouts utilize 32px external margins, while mobile devices scale down to 16px to maximize screen real estate.
- **Density:** For wholesale dashboards and order tables, use a "Compact" spacing model (8px between rows) to allow users to view more data without scrolling. Marketing or onboarding pages use "Default" spacing (16px-24px).

## Elevation & Depth
This design system uses **Tonal Layers** and **Low-Contrast Outlines** rather than heavy shadows to maintain a clean, flat aesthetic.

- **Surfaces:** Depth is achieved by shifting background colors. The base page is Slate-50; cards and secondary containers are White (#FFFFFF).
- **Borders:** Instead of shadows, use 1px solid borders (Slate-200) to define element boundaries.
- **Interactive Elevation:** On hover, a card does not lift; instead, its border color shifts to the Primary Indigo-600 or a very subtle, diffused 2px shadow is applied to indicate interactivity.
- **Overlays:** Modals and dropdowns use a soft backdrop blur (8px) and a thin Slate-200 border to separate from the background content.

## Shapes
The shape language is **Soft (0.25rem / 4px)**, reflecting a professional and systematic character.

- **Standard Elements:** Buttons, input fields, and checkboxes use a 4px corner radius (`rounded`).
- **Large Elements:** Cards and containers use an 8px (`rounded-lg`) radius to provide a modern feel without appearing too "consumer-oriented" or bubbly.
- **Full Rounding:** Only used for status badges (chips) and avatars to distinguish them from actionable buttons.

## Components
- **Buttons:** Primary buttons are solid Indigo-600 with white text. Secondary buttons use a Slate-200 outline. Large-scale wholesale actions (e.g., "Place Bulk Order") use Emerald-500.
- **Input Fields:** Use a 1px Slate-300 border. On focus, the border transitions to Indigo-600 with a 2px soft indigo glow (ring).
- **Data Tables:** The core of the system. Headers are Slate-100 with `label-sm` typography. Rows use a 1px bottom border (Slate-100). Alternate row striping is optional for high-density views.
- **Chips/Badges:** Small, fully rounded indicators. Use subtle background tints (e.g., Emerald-50 background with Emerald-700 text for "In Stock").
- **Cards:** White background, 1px Slate-200 border, 8px border radius. No shadow by default.
- **Checkboxes:** Square with 2px radius. When active, solid Indigo-600 with a white checkmark.
