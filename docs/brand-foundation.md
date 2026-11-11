# Aetos brand foundation

_Working draft for product and interface design._

## Brand structure

- **Company:** Aetos Engineering Solutions
- **Platform:** Aetos Flow
- **Product descriptor:** MEP project record

Use **Aetos Flow** in the product interface and product references. Use **Aetos Engineering Solutions** for the company identity, such as company pages, legal copy, and a restrained product byline. Customer firms and their workspaces keep their own names.

## Direction

Build a calm, precise, premium identity for MEP design teams. The platform should feel dependable in the office and practical on site: clear hierarchy, measured typography, restrained color, and evidence-forward layouts. The current visual system is the supplied Claude design-system package, adapted to the existing Next.js and shadcn theme rather than replacing its component architecture wholesale.

The name **Aetos** means eagle in Greek. Use the supplied left-facing eagle-head mark as the canonical logo; do not redraw it. Keep the silhouette crisp and recognizable at small sizes. The interface lockup pairs the mark with a typographic Aetos wordmark and Aetos Flow descriptor. The product-facing artwork is available on `/brand`; source SVG assets and the aurora are in `apps/web/public/brand/`.

## Voice

- Clear, composed, and technically literate.
- Prefer concrete language over marketing claims.
- Keep the engineer in control of findings and conclusions.
- Describe progress and evidence accurately; never imply an upload, review, or approval happened when it has not.

## Interface tokens

- **Cobalt** (`#3D6BF0` dark / `#2A55D9` light): action color and brand anchor.
- **Near-black** (`#05070E`), cool white (`#F5F7FB`) and silver-blue (`#C3CFE8`): calm grounds and supporting surfaces.
- Instrument Sans is the interface typeface; JetBrains Mono is reserved for dates, IDs, counts, and other readouts (the `.readout` class). Both are self-hosted via Fontsource. The minimum interface text size is 12px.
- The aurora image is reserved for brand panels, sign-in, and empty states; never place it behind dense working UI.
- **Status colors** remain distinct and semantic for record, review and delivery states; brand color must not replace status meaning.
- Use restrained weights, generous spacing, and fine cool-gray borders.

The current CSS variables in `apps/web/src/app/globals.css` continue to drive the product UI. The brand page uses the supplied palette and imagery as a direction preview. Review the mark at small sizes and in monochrome before producing external print or merchandise assets.

## Product line

Descriptor: **MEP project record.**

Short line: **The current answer, with its source.**

Decided Nov 11, 2026 (default while Niko reviews): the product centre moved from site surveys to the live, source-linked equipment and specification record, so the survey-led lines ("Mechanical surveys, from field capture to deliverable", "Survey work, in flow") are retired.
