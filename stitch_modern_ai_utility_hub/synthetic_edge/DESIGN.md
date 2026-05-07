---
name: Synthetic Edge
colors:
  surface: '#0b1326'
  surface-dim: '#0b1326'
  surface-bright: '#31394d'
  surface-container-lowest: '#060e20'
  surface-container-low: '#131b2e'
  surface-container: '#171f33'
  surface-container-high: '#222a3d'
  surface-container-highest: '#2d3449'
  on-surface: '#dae2fd'
  on-surface-variant: '#cbc3d7'
  inverse-surface: '#dae2fd'
  inverse-on-surface: '#283044'
  outline: '#958ea0'
  outline-variant: '#494454'
  surface-tint: '#d0bcff'
  primary: '#d0bcff'
  on-primary: '#3c0091'
  primary-container: '#a078ff'
  on-primary-container: '#340080'
  inverse-primary: '#6d3bd7'
  secondary: '#5de6ff'
  on-secondary: '#00363e'
  secondary-container: '#00cbe6'
  on-secondary-container: '#00515d'
  tertiary: '#ffafd3'
  on-tertiary: '#620040'
  tertiary-container: '#e364a7'
  on-tertiary-container: '#560038'
  error: '#ffb4ab'
  on-error: '#690005'
  error-container: '#93000a'
  on-error-container: '#ffdad6'
  primary-fixed: '#e9ddff'
  primary-fixed-dim: '#d0bcff'
  on-primary-fixed: '#23005c'
  on-primary-fixed-variant: '#5516be'
  secondary-fixed: '#a2eeff'
  secondary-fixed-dim: '#2fd9f4'
  on-secondary-fixed: '#001f25'
  on-secondary-fixed-variant: '#004e5a'
  tertiary-fixed: '#ffd8e7'
  tertiary-fixed-dim: '#ffafd3'
  on-tertiary-fixed: '#3d0026'
  on-tertiary-fixed-variant: '#85145a'
  background: '#0b1326'
  on-background: '#dae2fd'
  surface-variant: '#2d3449'
typography:
  h1:
    fontFamily: Space Grotesk
    fontSize: 48px
    fontWeight: '700'
    lineHeight: '1.1'
    letterSpacing: -0.02em
  h2:
    fontFamily: Space Grotesk
    fontSize: 32px
    fontWeight: '600'
    lineHeight: '1.2'
    letterSpacing: -0.01em
  h3:
    fontFamily: Space Grotesk
    fontSize: 24px
    fontWeight: '600'
    lineHeight: '1.3'
  body-lg:
    fontFamily: Inter
    fontSize: 18px
    fontWeight: '400'
    lineHeight: '1.6'
  body-md:
    fontFamily: Inter
    fontSize: 16px
    fontWeight: '400'
    lineHeight: '1.6'
  label-sm:
    fontFamily: Inter
    fontSize: 13px
    fontWeight: '600'
    lineHeight: '1'
    letterSpacing: 0.05em
rounded:
  sm: 0.25rem
  DEFAULT: 0.5rem
  md: 0.75rem
  lg: 1rem
  xl: 1.5rem
  full: 9999px
spacing:
  unit: 4px
  xs: 4px
  sm: 8px
  md: 16px
  lg: 24px
  xl: 48px
  container-max: 1280px
  gutter: 24px
---

## Brand & Style

This design system is engineered to convey a sense of high-performance intelligence and futuristic utility. The brand personality is authoritative yet frictionless, positioning the platform as a sophisticated "AI Swiss Army Knife" for power users.

The aesthetic follows a **Modern Dark** direction, heavily utilizing **Glassmorphism** to create depth and a "heads-up display" (HUD) feel. By layering semi-transparent surfaces over deep charcoal voids, the UI achieves a premium, multi-dimensional quality. High-energy accents in electric violet and cyan provide a sense of "active power," signaling where the AI is processing or where the user should focus their attention.

## Colors

The palette is anchored by a deep charcoal neutral base, moving away from pure black to allow for richer shadows and light play.

- **Primary (Electric Violet):** Reserved for primary calls-to-action, active states, and AI-driven insights.
- **Secondary (Cyan):** Used for secondary highlights, progress indicators, and data visualizations.
- **Surface Strategy:** Backgrounds utilize the deep charcoal (#0F172A). Glass containers use a semi-transparent variation of this base with a 12px-20px backdrop blur to maintain legibility against dynamic content.
- **Accents:** High-contrast white (#F8FAFC) is used for primary text to ensure maximum readability against the dark canvas.

## Typography

This design system employs a dual-font strategy to balance technical sophistication with utility. 

**Space Grotesk** is used for headlines to provide a geometric, futuristic character that reflects the AI theme. **Inter** is used for all body copy and functional UI labels to ensure clinical clarity and exceptional readability at small sizes. All type should favor high-contrast whites and light grays to pop against the dark backgrounds.

## Layout & Spacing

The layout philosophy uses a **Fixed Grid** for desktop (12 columns) and a **Fluid Grid** for mobile devices. The rhythm is based on a 4px baseline power-of-two scale to ensure mathematical consistency.

Content should feel airy despite the dense "Swiss Army Knife" functionality. Use wide margins (24px-48px) to frame the glassmorphic cards, preventing the UI from feeling cluttered. Elements within cards should follow a consistent 16px internal padding.

## Elevation & Depth

Depth is established through **Glassmorphism** and **Tonal Layers** rather than traditional heavy shadows. 

1.  **Level 0 (Canvas):** The base background (#020617).
2.  **Level 1 (Cards):** Semi-transparent surfaces with a 1px solid border (rgba 255, 255, 255, 0.1) and a backdrop blur of 16px. 
3.  **Level 2 (Popovers/Modals):** Increased transparency and a subtle outer glow using the primary electric violet color at 10% opacity to simulate light emission.

Avoid pitch-black shadows; instead, use slightly darker, blurred glows to create a "floating" effect.

## Shapes

The shape language is consistently **Rounded**, using a 12px-16px corner radius for major components. This softness offsets the "coldness" of the dark theme and technical fonts, making the AI feel more approachable. 

Interactive elements like buttons should use the `rounded-lg` (16px) setting, while smaller tags and chips may use a full pill-shape for distinct visual categorization.

## Components

- **Buttons:** Primary buttons use a solid Electric Violet fill with white text. Secondary buttons use a cyan ghost style with a 1px border. All buttons include a subtle hover transition that increases the backdrop blur or adds a faint outer glow.
- **Cards:** The core container. Must feature a 1px subtle border and backdrop-filter: blur. Headers within cards should be separated by a faint horizontal rule.
- **Input Fields:** Deep charcoal backgrounds with a 1px border. Upon focus, the border transitions to Cyan and the field gains a subtle inner glow.
- **AI Action Chips:** Small, pill-shaped indicators for specific AI modes (e.g., "Analyze", "Summarize"). These should use the Secondary (Cyan) color with low-opacity backgrounds (15%) and solid text.
- **Glass Sliders:** For adjusting AI parameters; track should be a faint line with a high-contrast Cyan thumb.
- **Status Indicators:** Use glowing dots to represent "Live" or "Processing" states, employing a pulse animation.