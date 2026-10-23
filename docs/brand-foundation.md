# Aetos brand foundation

_Working draft for product and interface design._

## Brand structure

- **Company:** Aetos Engineering Solutions
- **Platform:** Aetos Flow
- **Product descriptor:** Mechanical site-survey workspace

Use **Aetos Flow** in the product interface and product references. Use **Aetos Engineering Solutions** for the company identity, such as company pages, legal copy, and a restrained product byline. Customer firms and their workspaces keep their own names.

## Direction

Build a calm, precise, premium identity for engineering fieldwork. The platform should feel dependable in an office and practical in the field: clear hierarchy, measured typography, restrained color, and evidence-forward layouts. The current visual system is the supplied Claude design-system package, adapted to the existing Next.js and shadcn theme rather than replacing its component architecture wholesale.

The name **Aetos** means eagle in Greek. Use the supplied left-facing eagle-head mark as the canonical logo; do not redraw it. Keep the silhouette crisp and recognizable at small sizes. The interface lockup pairs the mark with a typographic Aetos wordmark and Aetos Flow descriptor. The product-facing artwork is available on `/brand`; source SVG assets and the aurora are in `apps/web/public/brand/`.

## Voice

- Clear, composed, and technically literate.
- Prefer concrete language over marketing claims.
- Keep the engineer in control of findings and conclusions.
- Describe progress and evidence accurately; never imply an upload, review, or approval happened when it has not.

## Interface tokens

- **Cobalt** (`#3D6BF0` dark / `#2A55D9` light): action color and brand anchor.
- **Near-black** (`#05070E`), cool white (`#F5F7FB`) and silver-blue (`#C3CFE8`): calm grounds and supporting surfaces.
- Instrument Sans is the intended interface typeface; JetBrains Mono is reserved for dates, IDs, counts, and other readouts. The current app keeps its existing system font stack until local font loading is integrated.
- The aurora image is reserved for brand panels, sign-in, and empty states; never place it behind dense working UI.
- **Status colors** remain distinct and semantic for visit stages; brand color must not replace status meaning.
- Use the existing system sans-serif stack, restrained weights, generous spacing, and fine warm-gray borders.

The current CSS variables in `apps/web/src/app/globals.css` continue to drive the product UI. The brand page uses the supplied palette and imagery as a direction preview. Review the mark at small sizes and in monochrome before producing external print or merchandise assets.

## Product line

Working descriptor: **Mechanical surveys, from field capture to deliverable.**

Possible short interface line: **Survey work, in flow.**
