---
name: InklusiCerdas Visual Language
colors:
  surface: '#fbf9fa'
  surface-dim: '#dbd9db'
  surface-bright: '#fbf9fa'
  surface-container-lowest: '#ffffff'
  surface-container-low: '#f5f3f4'
  surface-container: '#efedef'
  surface-container-high: '#e9e8e9'
  surface-container-highest: '#e4e2e3'
  on-surface: '#1b1c1d'
  on-surface-variant: '#43474c'
  inverse-surface: '#303032'
  inverse-on-surface: '#f2f0f2'
  outline: '#74777d'
  outline-variant: '#c4c6cd'
  surface-tint: '#4e6073'
  primary: '#162839'
  on-primary: '#ffffff'
  primary-container: '#2c3e50'
  on-primary-container: '#96a9be'
  inverse-primary: '#b5c8df'
  secondary: '#006b5b'
  on-secondary: '#ffffff'
  secondary-container: '#88f3da'
  on-secondary-container: '#00705f'
  tertiary: '#362308'
  on-tertiary: '#ffffff'
  tertiary-container: '#4e381c'
  on-tertiary-container: '#c1a17d'
  error: '#ba1a1a'
  on-error: '#ffffff'
  error-container: '#ffdad6'
  on-error-container: '#93000a'
  primary-fixed: '#d1e4fb'
  primary-fixed-dim: '#b5c8df'
  on-primary-fixed: '#091d2e'
  on-primary-fixed-variant: '#36485b'
  secondary-fixed: '#8bf5dd'
  secondary-fixed-dim: '#6ed9c1'
  on-secondary-fixed: '#00201a'
  on-secondary-fixed-variant: '#005144'
  tertiary-fixed: '#ffddb7'
  tertiary-fixed-dim: '#e3c19b'
  on-tertiary-fixed: '#291802'
  on-tertiary-fixed-variant: '#5a4225'
  background: '#fbf9fa'
  on-background: '#1b1c1d'
  surface-variant: '#e4e2e3'
typography:
  h1:
    fontFamily: Plus Jakarta Sans
    fontSize: 40px
    fontWeight: '700'
    lineHeight: '1.2'
  h2:
    fontFamily: Plus Jakarta Sans
    fontSize: 32px
    fontWeight: '600'
    lineHeight: '1.3'
  h3:
    fontFamily: Plus Jakarta Sans
    fontSize: 24px
    fontWeight: '600'
    lineHeight: '1.4'
  body-lg:
    fontFamily: Plus Jakarta Sans
    fontSize: 20px
    fontWeight: '400'
    lineHeight: '1.6'
  body-md:
    fontFamily: Plus Jakarta Sans
    fontSize: 18px
    fontWeight: '400'
    lineHeight: '1.6'
  label-lg:
    fontFamily: Plus Jakarta Sans
    fontSize: 16px
    fontWeight: '600'
    lineHeight: '1.2'
    letterSpacing: 0.02em
  button:
    fontFamily: Plus Jakarta Sans
    fontSize: 18px
    fontWeight: '600'
    lineHeight: '1'
rounded:
  sm: 0.25rem
  DEFAULT: 0.5rem
  md: 0.75rem
  lg: 1rem
  xl: 1.5rem
  full: 9999px
spacing:
  unit: 8px
  container-padding: 32px
  gutter: 24px
  stack-sm: 12px
  stack-md: 24px
  stack-lg: 48px
---

## Brand & Style
The design system is anchored in the concept of "Accessible Sophistication." It targets a diverse demographic, including senior users, requiring an interface that feels both authoritative and deeply empathetic. The personality is calm and professional, avoiding loud disruptions in favor of a steady, guiding presence.

We utilize a **Modern Corporate** style with a focus on high-clarity minimalism. By leveraging ample whitespace (negative space) and a disciplined color palette, the system reduces cognitive load. Every element is designed to be intentional, ensuring that the interface remains "invisible" so the user's task remains the primary focus.

## Colors
The palette is chosen for its low-strain, high-contrast properties. 
- **Primary Navy (#2C3E50):** Used for structural elements like the sidebar and primary headers to establish trust.
- **Accent Teal (#45B39D):** Used sparingly for primary actions and highlights to evoke a sense of growth and calmness.
- **Background & Surface:** The distinction between the Ivory background and White cards creates a subtle layering effect that guides the eye without harsh lines.
- **Semantic Colors:** These follow standard conventions but are adjusted for "softness" to ensure they are legible against white backgrounds while remaining distinct for users with visual sensitivities.

## Typography
This design system prioritizes **Plus Jakarta Sans** for its friendly, open counters and modern geometric feel, which aids readability at larger scales. 

The type scale is intentionally oversized. The base body size is set to 18px (up from the standard 16px) to accommodate senior users. Line heights are generous (1.6x) to prevent lines of text from "blurring" together. Headlines use a tighter tracking to maintain a professional, editorial look.

## Layout & Spacing
The layout follows a **Fixed-Fluid Hybrid** model. While the sidebar remains at a fixed width of 280px for consistency, the main content area utilizes a fluid grid with a maximum content width of 1280px to prevent excessively long line lengths for text.

Spacing follows an 8px linear scale. We use "Generous Padding" as a core principle: interactive elements never feel cramped, and content groups are separated by clear vertical stacks. This prevents accidental clicks—a common frustration for the target demographic.

## Elevation & Depth
Depth in this design system is created through **Soft Ambient Shadows** rather than heavy borders. We use a single level of elevation for cards:
- **Card Shadow:** `0px 4px 12px rgba(0, 0, 0, 0.05)`.

This low-contrast shadow helps the white cards pop against the ivory background without creating "visual noise." For navigation and sidebars, we use a flat approach with a subtle 1px border (`#EEEEEE`) to maintain a clean, architectural look.

## Shapes
The shape language is defined by "The Friendly Radius." We avoid sharp corners to maintain the approachable character of the brand.
- **Small Elements (Inputs, Badges):** 8px radius.
- **Medium Elements (Cards, Buttons):** 12px radius.
- **Large Elements (Modals):** 16px radius.

Buttons use the `rounded-lg` (1rem) setting to create a "squircle" look that feels tactile and safe to press.

## Components
### Buttons
Buttons are tall (minimum 56px height) with 32px horizontal padding. The Primary button uses the Navy background with white text. Hover states should involve a slight darkening of the color rather than a shadow change.

### Cards
Cards are the primary container for information. They must include a minimum internal padding of 24px. Header sections within cards should be separated by a light divider or a change in background tint.

### Sidebar Navigation
The sidebar uses a clean, vertical list. Active states are indicated by a teal vertical bar on the left and a subtle background tint (`rgba(69, 179, 157, 0.1)`). Icons should be 24px and use a medium stroke weight for clarity.

### Form Inputs
Inputs feature a 12px padding and a 18px font size. Labels are always positioned above the input (never as placeholder-only) to ensure users don't lose context while typing.

### Status Chips
Chips use a "Soft Fill" style—light background with dark text in the corresponding status color (e.g., Success: Light green background with Dark green text). This ensures high legibility and a calm aesthetic.
