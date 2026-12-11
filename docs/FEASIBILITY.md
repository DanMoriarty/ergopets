# Feasibility notes (11 Dec 2026)

## A horizontal "footer" pane
- **Office add-ins can't dock a pane along the bottom.** Task panes dock to the side, and Office.js has no API for a bottom-docked pane. Dialogs open as separate windows, which Microsoft advises against using over the document.
- **Workaround on Windows desktop:** the task pane can be undocked by dragging its title bar, then resized into a wide, short floating window placed along the bottom of Excel. Mac and web keep it docked at the side.
- **What ErgoPets needs for that:** a "strip mode" for short, wide panes (canopy hidden, pets along the bottom, PetPhone opening sideways). The scene already tiles to any width. Small job.

## Pets roaming the sheet itself
- **Inside the workbook (shapes or pictures on the sheet):** technically possible, but it writes into the user's files and can clear undo history. **Rejected.**
- **Native companion app (the planned "roam mode"):** feasible on **Windows desktop**:
  - a transparent, click-through window that follows the Excel window and only shows while Excel is in front;
  - pets walk along the ribbon edge, the sheet tabs, the status bar and the window frame;
  - to visit the selected cell, the companion can ask Excel's desktop automation (COM) for the cell's position on screen (`Range.Left/Top` plus `ActiveWindow.PointsToScreenPixelsX/Y`), which needs no cell values;
  - it can reuse the same engine and renderer in a WebView2 shell (for example Tauri), so pets look and behave identically.
- **Mac:** possible later with a separate Swift app. **Excel on the web:** not possible.
- **"Unknown publisher" warnings: avoided by shipping through the Microsoft Store** (researched 11 Dec 2026):
  - An MSIX package submitted to the Store is re-signed by Microsoft, free, with no SmartScreen warnings and with automatic updates.
  - Store developer registration is now free for individuals and companies.
  - Direct downloads would need a paid certificate. EV certificates no longer bypass SmartScreen. Azure Artifact Signing (formerly Trusted Signing) isn't available to Australian individuals or organisations.
  - **Plan:** publish the companion as a Store MSIX under an Ergoswift company account (free; needs Daniel's business verification and his OK to publish).
- **Effort:** medium, a few build sessions after the side pane ships. A prototype can be built and unit-tested here; anything that touches real Excel needs testing on Daniel's PC (or a Windows CI runner).
- **Cell interactions (what Daniel wants):** Excel's COM events `SheetSelectionChange` and `SheetChange` give *which* cells changed or were selected, never their values unless asked. With the cell's screen position, pets can trot to the cell you just edited, sit on the selection, peek at a newly typed row, or chase the cursor. Values are never read.
