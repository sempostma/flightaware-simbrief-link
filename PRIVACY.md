# FlightAware → SimBrief Converter – Privacy Policy

Version: 1.0  
Effective Date: 2025-08-17

> Summary (Human‑readable): This extension does not collect, store, transmit, sell, or monetize any personal data. All page parsing happens locally in your browser. The only network action it initiates (beyond what your browser already loads for FlightAware) is opening a SimBrief URL *after you click the button*, with selected flight parameters embedded in the query string.

---
## 1. Scope
This Privacy Policy applies solely to the "FlightAware → SimBrief Converter" Chrome/Chromium‑based browser extension (the "Extension"). If you follow links to third‑party sites (e.g., SimBrief), their own policies apply.

## 2. Data Collection
The Extension:
- Does **not** collect personally identifiable information (PII).
- Does **not** log, persist, or sync any data to servers controlled by the developer.
- Does **not** use analytics, tracking pixels, crash reporters, or advertising networks.
- Does **not** access cookies, storage, or credentials beyond what the browser itself already uses to render the active FlightAware page.

## 3. Local Processing Only
Flight information (callsign, aircraft type, origin, destination, and related metadata) is read directly from the currently open FlightAware page DOM. Processing occurs **entirely in-memory** within your browser’s content script context. No copy is sent anywhere automatically.

## 4. Outbound Requests / Data Transmission
The Extension itself makes **no automatic network requests**. When you click the "Convert to SimBrief" button, it constructs a SimBrief Custom Options URL containing flight parameters (e.g., `airline`, `fltnum`, `orig`, `dest`, `type`, `reg`, and a remarks string referencing the source). Your browser then opens this URL in a new tab, sending those parameters to SimBrief exactly as query string values. This is an intentional user‑initiated action.

## 5. Permissions Justification
Manifest host permissions: `https://flightaware.com/*` and subdomains. These are required solely to:
- Inject a button into the FlightAware page.
- Read on‑page elements to extract flight details for pre‑filling SimBrief.
The Extension requests **no other permissions** (e.g., no storage, tabs enumeration, clipboard, or broad host patterns).

## 6. No Persistent Storage
The Extension does not use `chrome.storage`, IndexedDB, localStorage, or cookies. Exiting or reloading the page clears any transient objects created by the content script.

## 7. Third‑Party Services
- **FlightAware**: You are already loading the FlightAware page; the Extension only reads what is rendered.
- **SimBrief**: Opened in a new tab with query parameters after user interaction. Refer to SimBrief’s Privacy Policy for how they handle submitted data.

## 8. Children’s Privacy
The Extension is general‑audience software and does not target or knowingly collect information from children.

## 9. Security Considerations
Because no data is stored or transmitted to the developer, risk exposure is minimal. Nevertheless:
- Always verify you installed the Extension from a legitimate source (Chrome Web Store or the project’s official repository).
- Review the open source code if you require assurance—logic is intentionally minimal and auditable.

## 10. Open Source & Transparency
The complete source code is available in this repository. Users and auditors can confirm the absence of data exfiltration or tracking routines.

## 11. Changes to This Policy
Material changes will update the version and effective date at the top of this document. Historic versions may be tracked via repository history (git commit log).

## 12. Contact
For questions, issues, or deletion requests (none should be applicable because no data is stored), open an issue in the repository or contact: (add preferred contact method or email here).

## 13. Disclaimer
"FlightAware" and "SimBrief" are trademarks of their respective owners. This Extension is an independent, unofficial tool and is not endorsed by either party.

---
## Plain Text Variant (Optional for Store Forms)

FlightAware → SimBrief Converter – Privacy Policy (Version 1.0, Effective 2025-08-17)
Summary: No collection, storage, transmission, analytics, or ads. All parsing local. Only action is opening a SimBrief URL with flight parameters when you click the button.
1) Data Collection: None. 2) Local Processing: In-memory DOM parse only. 3) Transmission: Only user-initiated new tab to SimBrief with query parameters. 4) Permissions: flightaware.com host access only. 5) Storage: None. 6) Third Parties: SimBrief (on click), FlightAware (already visited). 7) Children: Not targeted. 8) Security: Minimal surface. 9) Open Source: Auditable. 10) Changes: Versioned here. 11) Contact: (add method). 12) Disclaimer: Unofficial; trademarks belong to owners.

End of Policy.
