# paperline privacy policy

Effective date: 11 December 2026

paperline is a Chrome PDF viewer and annotation editor published by dan ([dk-e](https://github.com/dk-e)). Contact: [d@niel.lol](mailto:d@niel.lol).

**In short:** your documents, edits, and browsing never leave your device. paperline has no account, no analytics, no advertising, and no server of its own.

## What paperline handles

paperline processes the PDF files you open, their filenames and source addresses, the text and other annotations you add, and the settings needed to run the editor. To open PDFs automatically, it handles PDF link clicks, the addresses of PDF document navigations, the request method of form submissions, and metadata about completed downloads such as their filenames, source URLs, MIME types, and completion and safety state. Drawing and text-placement coordinates are used only to create your annotations.

All of this is processed on your device. paperline does not send documents, edits, browsing activity, download information, or settings to the developer or to any developer-operated server.

## Network requests and signed-in websites

When you open an online PDF, paperline requests it from its original website. That website receives the normal request information your browser sends, such as your IP address and request headers. Chrome may include your existing cookies for that site so you can open documents on signed-in services such as Moodle. paperline never asks for, reads, or stores passwords or cookie values.

Authenticated PDF links may be fetched in the original website's own page and transferred locally to the extension. Moodle resource pages may be inspected locally to find the requested PDF. PDF content is never uploaded to a conversion service. All code, fonts, and PDF decoders are bundled with the extension; paperline loads no remote code.

## Local storage and retention

- **Recovery draft (optional):** the latest PDF you opened, its filename, your annotations, and a timestamp are saved in the extension's local IndexedDB so you can pick up where you left off. Only one draft exists at a time. It is deleted automatically after 7 days, when you open another document, when you delete it on the start screen, when you choose **Erase now** in settings, or when you uninstall paperline. You can turn drafts off entirely with **Settings → Privacy → Keep a recovery draft**, which also deletes the current draft.
- **Authenticated handoff:** PDF bytes fetched from a signed-in page are stored briefly in extension-local IndexedDB until the editor opens them, then deleted. Unopened handoffs expire after ten minutes and are removed on the next handoff or browser start. Incomplete transfers are held only in memory.
- **Preferences:** your settings and setup status are stored in Chrome's local extension storage until you change them or remove the extension.
- **Session state:** a random identifier for the current browser session and download de-duplication identifiers are kept in Chrome's session storage, which Chrome clears when it quits. To avoid replaying form submissions, the address of a navigation that used a non-GET method (such as a POST form) is kept in memory until the next navigation in that tab or until the tab closes. Ordinary page visits are not recorded, and paperline keeps no browsing history.
- **Restored tabs:** paperline editor tabs that Chrome restores after a restart are closed automatically, so no document is redisplayed unexpectedly. Your recovery draft, if any, remains available from the start screen.
- **Exported files:** PDFs you save stay in the download location you choose. They contain your annotations, their editable paperline properties, and the source PDF's existing content and metadata. Removing paperline does not delete files you downloaded.

paperline does not use Chrome's cross-device sync storage. Your operating system's or browser profile's own backup features may independently include local files or browser data.

## Sharing and use

The developer does not receive, sell, or transfer your data. paperline does not share it with advertisers, data brokers, or analytics providers, and does not use it for advertising, creditworthiness, lending, or any purpose unrelated to opening, displaying, annotating, exporting, and recovering PDFs.

paperline's use of information adheres to the [Chrome Web Store User Data Policy](https://developer.chrome.com/docs/webstore/program-policies/user-data-faq), including the Limited Use requirements.

Requests to a document's original website are subject to that website's privacy policy. Chrome, Google, and operating-system services operate under their own policies. Installing paperline from the Chrome Web Store does not give its developer access to your documents or drafts.

## Your controls

- **Settings → Automatic opening:** turn automatic PDF link opening and download opening on or off independently.
- **Settings → Privacy:** turn recovery drafts off, or erase all locally kept documents with **Erase now**.
- **Start screen:** delete the recovery draft with the × beside it.
- **Chrome extension details:** control site access and local-file access, or remove paperline, which deletes all of its local storage.

You can always open a PDF manually with the file picker or drag and drop.

## Children

paperline is a general-purpose tool and does not knowingly collect information from anyone, including children.

## Changes and contact

If paperline's data practices change, this policy and its effective date will be updated before the change ships. For privacy questions, contact [d@niel.lol](mailto:d@niel.lol).
