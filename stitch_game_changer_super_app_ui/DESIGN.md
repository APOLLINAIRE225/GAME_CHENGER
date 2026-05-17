---
name: Premium Light Kinetic
colors:
  surface: '#f9f9ff'
  surface-dim: '#d8d9e5'
  surface-bright: '#f9f9ff'
  surface-container-lowest: '#ffffff'
  surface-container-low: '#f1f3fe'
  surface-container: '#ecedf9'
  surface-container-high: '#e6e8f3'
  surface-container-highest: '#e0e2ed'
  on-surface: '#181c23'
  on-surface-variant: '#414755'
  inverse-surface: '#2d3039'
  inverse-on-surface: '#eef0fc'
  outline: '#717786'
  outline-variant: '#c1c6d7'
  surface-tint: '#005bc1'
  primary: '#0058bc'
  on-primary: '#ffffff'
  primary-container: '#0070eb'
  on-primary-container: '#fefcff'
  inverse-primary: '#adc6ff'
  secondary: '#00696f'
  on-secondary: '#ffffff'
  secondary-container: '#00f1fe'
  on-secondary-container: '#006a70'
  tertiary: '#4c4aca'
  on-tertiary: '#ffffff'
  tertiary-container: '#6664e4'
  on-tertiary-container: '#fffbff'
  error: '#ba1a1a'
  on-error: '#ffffff'
  error-container: '#ffdad6'
  on-error-container: '#93000a'
  primary-fixed: '#d8e2ff'
  primary-fixed-dim: '#adc6ff'
  on-primary-fixed: '#001a41'
  on-primary-fixed-variant: '#004493'
  secondary-fixed: '#74f5ff'
  secondary-fixed-dim: '#00dbe7'
  on-secondary-fixed: '#002022'
  on-secondary-fixed-variant: '#004f54'
  tertiary-fixed: '#e2dfff'
  tertiary-fixed-dim: '#c2c1ff'
  on-tertiary-fixed: '#0c006a'
  on-tertiary-fixed-variant: '#3631b4'
  background: '#f9f9ff'
  on-background: '#181c23'
  surface-variant: '#e0e2ed'
typography:
  display-hero:
    fontFamily: Sora
    fontSize: 48px
    fontWeight: '800'
    lineHeight: 56px
    letterSpacing: -0.02em
  headline-lg:
    fontFamily: Sora
    fontSize: 32px
    fontWeight: '700'
    lineHeight: 40px
    letterSpacing: -0.01em
  headline-lg-mobile:
    fontFamily: Sora
    fontSize: 28px
    fontWeight: '700'
    lineHeight: 34px
  title-md:
    fontFamily: Sora
    fontSize: 20px
    fontWeight: '600'
    lineHeight: 28px
  body-lg:
    fontFamily: Hanken Grotesk
    fontSize: 17px
    fontWeight: '400'
    lineHeight: 26px
  body-md:
    fontFamily: Hanken Grotesk
    fontSize: 15px
    fontWeight: '400'
    lineHeight: 22px
  label-bold:
    fontFamily: Hanken Grotesk
    fontSize: 13px
    fontWeight: '700'
    lineHeight: 18px
    letterSpacing: 0.05em
  numeral-xl:
    fontFamily: Sora
    fontSize: 36px
    fontWeight: '700'
    lineHeight: 44px
rounded:
  sm: 0.25rem
  DEFAULT: 0.5rem
  md: 0.75rem
  lg: 1rem
  xl: 1.5rem
  full: 9999px
spacing:
  unit: 4px
  container-padding-mobile: 20px
  container-padding-desktop: 40px
  stack-gap-sm: 8px
  stack-gap-md: 16px
  stack-gap-lg: 32px
  hero-arc-height: 120px
---

## Brand & Style

This design system is engineered for a high-performance, mobile-first super app experience that balances financial precision with gaming-inspired energy. The brand personality is authoritative yet visionary, characterized by hyper-clean surfaces and "electric" interactive states.

The aesthetic fuses **Glassmorphism** with **Minimalist** structures. It leverages extreme depth through layered translucency, light-refracting borders, and high-frequency accents. The emotional goal is to provide users with a sense of "premium speed" and "technological edge," making complex digital interactions feel effortless and high-end.

## Colors

The palette revolves around a "Pure White" and "Soft Gray" foundation to ensure maximum legibility and a clean aesthetic. 

- **Electric Blue (#007AFF):** Used for primary actions, critical path signaling, and active states.
- **Cyan Glow (#00F2FF):** Reserved for high-energy accents, data visualizations, and "active pulse" indicators.
- **Surface Neutrals:** A range of cool-toned grays (F2F2F7 to E5E5EA) defines the structural architecture without introducing visual noise.
- **Semantic Accents:** Success is rendered in a vibrant emerald, while warnings utilize a sharp orange, both tuned to the same saturation levels as the primary blue to maintain visual harmony.

## Typography

This design system utilizes a dual-font strategy to balance futuristic character with extreme readability.

- **Sora** is the display typeface, chosen for its geometric, tech-forward construction. It should be used for all headers and primary numerical data (e.g., wallet balances).
- **Hanken Grotesk** serves as the functional workhorse for body copy and UI labels, offering a sharp, contemporary feel that remains legible at small sizes.

**Weight Usage:** Bold and Extra Bold weights are preferred for headers to create a strong visual hierarchy against the soft, glassmorphic backgrounds.

## Layout & Spacing

The layout is driven by a mobile-first, fluid philosophy using an 8px grid system (with 4px sub-steps). 

- **Hero Arc:** The signature element is a massive, downward-curved arc header that houses the primary display typography. On mobile, this arc should occupy the top 30% of the screen.
- **Safe Zones:** Content is inset with a generous 20px margin on mobile to ensure ease of thumb interaction.
- **Floating Architecture:** Elements should rarely touch the edges of the screen, instead appearing as "pods" floating within the layout container.

## Elevation & Depth

Depth is the primary differentiator for this design system. It avoids heavy, dark shadows in favor of "Light-Diffusion" and "Backdrop-Saturation."

- **Level 1 (Base):** Solid white or #F2F2F7 background.
- **Level 2 (Glass Cards):** White fill at 70% opacity with a 20px Backdrop Blur. A 1px border at 40% white creates a "rim light" effect.
- **Level 3 (Active Floating):** Elements like the Floating Navigation bar use a 15% Electric Blue shadow with a 30px blur radius to suggest a "glow" rather than a traditional shadow.
- **Level 4 (Modals):** Full-screen frosted glass overlays that desaturate the content beneath.

## Shapes

The shape language is defined by "Hyper-Radii." Large, sweeping curves reflect the futuristic gaming aesthetic.

- **Standard Cards:** Use a 24px radius to feel soft and premium.
- **Interactive Elements:** Buttons and Chips are fully pill-shaped (100px radius) to encourage touch interaction.
- **The Arc:** The hero header utilizes a custom SVG path with a wide-radius Bezier curve to create the "Super App" entry point.

## Components

### Floating Navigation
A "Dock" style navigation bar anchored to the bottom. It must be pill-shaped, glassmorphic (blurred background), and sit 16px above the bottom safe area. Active icons utilize a Cyan (#00F2FF) glow effect.

### Glassmorphism Cards
Cards should not have solid borders. Instead, use a 1px semi-transparent inner stroke (Linear Gradient: White to Transparent) to simulate glass edges. Content inside cards should follow a strict vertical hierarchy.

### Hero Header
The massive rounded arc header should be colored with a subtle radial gradient (Primary Blue to a slightly darker shade) to provide depth behind the white display text.

### Buttons
- **Primary:** Solid Electric Blue with a subtle Cyan inner glow at the top edge. 
- **Secondary:** Ghost style with a 1.5px Cyan border and 5% blue fill.
- **Tactile Feedback:** On press, buttons should scale down slightly (0.96x) and increase their glow intensity.

### Input Fields
Inputs are minimalist—bottom-aligned labels with a high-contrast focus state where the bottom border transforms into a Cyan-to-Blue gradient.

### Lists & Cells
List items are separated by whitespace rather than lines, grouped within glassmorphic containers to maintain the "pod" layout.