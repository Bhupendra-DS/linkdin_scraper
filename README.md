## Scraping Issues Observed

- **Authwall redirects on LinkedIn profile URLs**  
  - Profiles redirect to `linkedin.com/authwall`, so no experience DOM loads and the scraper finds 0 blocks.  
  - *Mitigation:* Ensure an authenticated session/cookies are present, consider using a logged-in persistent context, or add a wait/prompt to manually bypass authwall.

- **LinkedIn profiles returning empty experience sections**  
  - Even after reaching the profile page, no experience nodes were detected, resulting in empty rows.  
  - *Mitigation:* Revisit selectors and add defensive fallbacks; optionally capture screenshots for debugging.

- **Google Drive PDF download blocked**  
  - `Page.goto: Download is starting` errors when hitting `https://drive.google.com/uc?export=download&id=...`, so PDFs never save and no LinkedIn URL can be extracted.  
  - *Mitigation:* Use a separate page/context with `accept_downloads=True` and `expect_download`, or switch to HTTP download (requests/drive API) instead of Playwright navigation.

- **Windows console encoding limits**  
  - Prior logs with emoji (`❌`, `⚠️`, `⭐`) caused `charmap` encode errors.  
  - *Mitigation:* Keep logs ASCII-only (already adjusted) or force UTF-8 console (`PYTHONIOENCODING=utf-8`).

- **Dependencies required**  
  - Script needs `pandas`, `openpyxl`, `PyPDF2`, and `playwright` (plus `python -m playwright install chromium`) inside the venv.

- **Output currently empty for LinkedIn samples**  
  - For the sample run, 3/5 profiles produced rows with all `None` experience fields; 2/5 failed at Drive download.  
  - *Mitigation:* Fix the two blockers above (authwall, Drive download) and rerun; add better diagnostics (screenshots, HTML snapshots) when no experience is found.

