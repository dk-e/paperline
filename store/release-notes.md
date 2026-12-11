# paperline 1.5.0

- **No more tab pile-ups after a restart.** Editor tabs that Chrome restores with "Continue where you left off" now close themselves instead of reopening as a stack of empty start screens. One is kept if a window would otherwise be left empty.
- **Never reopens old downloads.** Only a PDF download that has just finished can open a tab.
- **New Privacy settings.** Turn the recovery draft off, or erase every locally kept document with one click. Drafts now expire after 7 days.
- **Less data, held for less time.** Ordinary page visits are no longer tracked in memory (only form submissions, to avoid replaying them), and expired authenticated transfers are cleaned up at browser start.
- **Clearer tabs.** The tab title shows the open document's name.
- **Friendly first run.** A one-time welcome explains setup on install.
- Chrome Web Store submission kit: listing, privacy answers, reviewer notes, and generated 1280×800 screenshots and promo tiles (`npm run store-assets`).

The manual install build is `paperline-1.5.0.zip` (extract and load its `dist` folder). The store upload build is `paperline-1.5.0-chrome-web-store.zip` with the manifest at the archive root.
