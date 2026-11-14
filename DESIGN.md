# Safidose Design Reference

## Direction

Safidose uses a soft blush editorial direction: a warm pink-white canvas, pale rose work surfaces, deep berry type, and restrained rose cues for selected in-product controls. The interface should feel calm, precise, and evidence-aware rather than clinical or alarmist.

The medication workflow remains the product truth. Visual changes must preserve the patient, prescription, review, provenance, coverage, and limitation states.

## Colors

| Token | Value | Use |
| --- | --- | --- |
| `--canvas` | `#fff7fa` | Page canvas and footer |
| `--air` | `#fdebf2` | Workspaces, selected controls, and feature surfaces |
| `--line` | `#f2d4df` | Dividers and recessed frames |
| `--steel` | `#dfb8c8` | Fine control borders and inset edges |
| `--pencil` | `#704d5b` | Supporting copy and secondary headings |
| `--muted` | `#9a7182` | Metadata and quiet helper text |
| `--ink` | `#3a2430` | Body text, navigation, icons, and strong controls |
| `--rose` | `#d8658c` | Selected in-product controls and brand accent |
| `--rose-halo` | `#f7c7d7` | Selected-control inset and hover cue |

Public conversion actions use deep berry and white. Rose is not a universal CTA color.

## Typography

Use the strict square-root-of-two modular scale from a 16px base:

`8px → 11.31px → 16px → 22.63px → 32px → 45.25px → 64px`

- Display: Cormorant Garamond or the closest available editorial serif.
- Interface: Inter or the closest available clean system sans.
- Body: 16px with a 1.41 line height.
- Feature and card headings: 22.63px and 32px.
- Hero and section display: 45.25px, with 64px available for large multi-line display.
- Avoid arbitrary off-scale sizes where a modular value is available.

Text must remain high contrast and readable on blush-white and pale rose surfaces. Avoid em dashes in visible product copy.

## Layout and shapes

- Center content in a max-width 1200px frame.
- Use generous section separation, with 160px as the large editorial rhythm.
- Use a 4px spacing base and the documented 8, 12, 16, 20, 24, 32, 40, 52, 64, 80, 100, and 160px steps.
- Standard cards, inputs, and controls use 12px radii.
- Use 20px image radii and 40px radii only for large feature-media containers.
- Reserve fully rounded pills for compact status or sign-up controls.
- Prefer borders and subtle inset edges over broad shadows.

## Components

### Frosted navigation

The persistent header is a white translucent shell with a fine steel outline, 30px radius, and restrained backdrop blur. It shows the Safidose icon and name together. Navigation uses 16px interface text and every primary link resolves to a real page.

### Dark action

Use a charcoal filled button with white text and a 12px radius for high-commitment actions such as starting a prescription or opening the review.

### Outlined action

Use a white outlined button with a steel border and subtle inset edge for secondary actions. Hover may shift the surface to air blue.

### Selected control

Use pale rose with a rose halo for selected workflow tools, tablet steppers, and active navigation details. Keep rose small and purposeful.

### Evidence surfaces

Interaction findings are white bordered surfaces. Summary and workflow areas may use air blue to separate them from the canvas. Never use color alone to communicate a clinical status.

## Interaction and accessibility

- Every navigation link has a destination page.
- Buttons name their action and expose disabled, loading, empty, and error states.
- Quantity controls are keyboard accessible, bounded, and announce the current value.
- Maintain visible focus rings and at least 4.5:1 contrast for body text.
- Respect reduced-motion preferences.
- Keep provenance and incomplete-coverage language visible near findings.

## Assets

- Navigation icon: [`public/icon.svg`](./public/icon.svg)
- Logo source: [`public/logo.svg`](./public/logo.svg)
- Favicon: [`public/icon.svg`](./public/icon.svg)

The icon and the `Safidose` wordmark are shown together in navigation. Do not replace them with a generic text-only mark.
