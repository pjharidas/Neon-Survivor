---
trigger: always_on
---

# Performance & Security Rules

- Reuse `MeshStandardMaterial` instances and geometries; pool projectiles, enemy bolts, and particle shards.
- Dispose GPU geometries, materials, and renderer resources cleanly on teardown.
- Cap simultaneous normal enemies (`45`) and particle counts for mobile stability; support `high` and `low` quality modes.
- Keep the app 100% offline-first: zero runtime network calls, zero external CDN fonts or scripts.
- Never commit keystores, passwords, or tokens, and never push/publish externally without explicit user approval.
