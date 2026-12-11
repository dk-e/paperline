# Reviewer information for paperline 1.5.0

## Single purpose

View and annotate PDFs in Chrome, including automatically opening PDF links and completed PDF downloads in the same editor.

## Permission justifications

- **activeTab:** read the current tab's PDF address when the user clicks the toolbar button, even if site access has been restricted.
- **contextMenus:** provide “Edit PDF in Paperline” on PDF/document links.
- **storage:** save editor preferences, automatic-opening state, and setup errors locally, plus session-only download de-duplication identifiers and a random browser-session identifier used to close editor tabs Chrome restores after a restart. The optional PDF recovery draft uses local IndexedDB and expires after 7 days.
- **downloads:** detect completion of PDF downloads and locate their local file/source URL. Non-PDF downloads are ignored. The extension does not delete or alter download records or files.
- **declarativeNetRequestWithHostAccess:** redirect PDF document navigations to the packaged editor, using URL and PDF response headers. Editor source fetches are excluded from these rules to prevent redirect loops.
- **webNavigation:** detect PDF navigations that escaped declarative redirects and open the packaged viewer rather than leaving Chrome's native viewer active.
- **webRequest:** observe the request method of document navigations so a PDF returned by a POST form is never replayed as a GET. Only non-GET navigations are held, in memory, until the tab navigates again or closes; ordinary visits are not recorded or transmitted.
- **scripting:** install the PDF-link handler into already-open permitted pages after install/update, and route a PDF frame to the editor when a fallback is needed.
- **http://*/* and https://*/*:** users may open PDFs from any website. These permissions support automatic PDF detection, fetching the requested PDF, and preserving the same-site login context for authenticated resources.
- **file:///*:** read local/downloaded PDFs and handle local PDF navigation, subject to Chrome's separate “Allow access to file URLs” switch.

## User data handling

The privacy policy explicitly describes local PDF content, edits, file names, document URLs, download metadata, and annotation interactions. Relevant dashboard categories are website content, web history/document URLs, and user activity needed for annotations. These are handled locally for the single stated purpose, not transmitted to the developer, sold, used for ads, or used for creditworthiness.

Paperline does not have a login system or request credentials. Existing site cookies may accompany ordinary browser fetches of protected PDFs; the extension does not read or store cookie values.

On first install, paperline opens its settings page once with a short welcome; it never opens tabs otherwise except in response to a user's PDF link click, PDF navigation, or completed PDF download.

No remote hosted code is used. JavaScript, the PDF worker, WebAssembly image decoders, fonts, and character maps are packaged. WebAssembly is used by bundled PDF.js decoders. User PDF documents are rendered as data; website HTML parsed to locate a Moodle PDF embed is not executed as code.

## How to test

1. Install the uploaded package. No account or payment is required to use Paperline.
2. Click the toolbar icon. Choose “Try a sample PDF”. The sample is bundled and contains no user data.
3. Choose the text tool (T), click on a blank area, and type. Finish with Escape. Use the floating palette to format the box. Drag its handle or resize from its lower-right corner.
4. Save PDF, then open the saved file through the file picker. Its Paperline text remains editable.
5. Check highlight (H), draw (D), undo/redo, and the optional page navigator.
6. Visit a public PDF URL in another tab. It should open in Paperline automatically. Test a completed PDF download with local-file access enabled, if available in the review environment.
7. Open “… → Paperline settings”. Test the two independent automatic-opening switches and the setup repair button.
8. Under **Privacy**, turn off **Keep a recovery draft** (the start-screen draft disappears) or click **Erase now** twice to delete locally kept documents.

Authenticated Moodle support is an optional integration using the user's existing website session. It is not necessary to access a university account to test the core extension. The repository's automated fixtures reproduce SameSite/HttpOnly cookies, original-page referrers, Moodle resource redirects and embeds, multi-chunk transfer, missing redirect rules, download fallback, and browser restarts. The publisher does not supply or request university credentials.

## Package

Upload `release/paperline-1.5.0-chrome-web-store.zip`, which has `manifest.json` at the ZIP root. The ordinary `paperline-1.5.0.zip` includes a `dist/` parent folder and is intended for manual unpacked installation only.
