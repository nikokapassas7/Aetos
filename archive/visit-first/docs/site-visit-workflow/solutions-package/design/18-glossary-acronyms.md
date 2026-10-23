# 18. Glossary and acronyms

## Business terms

No new product/business terms are introduced by this design; use the definitions and distinctions in the requirements package. In particular, preserve the existing meanings of **Not Observed**, **In Review**, **Published**, and **lead engineer**.

## Technical terms and acronyms

| Term / acronym | Definition | Source |
|---|---|---|
| Application Programming Interface (API) | A defined way for one software component to request data or actions from another. | General technical usage; this design uses the generated Convex API. |
| C4 model | A set of software architecture diagrams that describes context, containers, components, and code at progressively closer detail. | [C4 model](https://c4model.com/) |
| JSON Web Token (JWT) | A signed token format that carries claims used by a receiving service to identify and authorize a caller. | [RFC 7519](https://www.rfc-editor.org/rfc/rfc7519) |
| OpenID Connect (OIDC) | An identity layer built on OAuth 2.0 that lets a client verify a user's identity. | [OpenID Connect Core](https://openid.net/specs/openid-connect-core-1_0.html) |
| Role-Based Access Control (RBAC) | An access model that grants actions according to a user's assigned role and the resource scope. | Design shorthand; the actual firm/visit permission checks are defined in security design. |
| Transport Layer Security (TLS) | A protocol that protects data in transit between communicating systems. | [RFC 8446](https://www.rfc-editor.org/rfc/rfc8446) |

## Acronyms

| Acronym | Expansion |
|---|---|
| API | Application Programming Interface |
| C4 | Context, Containers, Components, Code |
| JWT | JSON Web Token |
| OIDC | OpenID Connect |
| RBAC | Role-Based Access Control |
| TLS | Transport Layer Security |
