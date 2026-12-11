# Removing ErgoPets

## The development version on your PC (what `npm start` installed)
1. In your ErgoPets folder, run `npm stop`. This unregisters the sideloaded add-in from Excel and stops the local server. Close and reopen Excel; the **ErgoPets › Pet yard** button is gone.
2. Optional: clear pet data first with **PetPhone › Settings › Reset ErgoPets**. Pet data lives only in the add-in's own browser storage, never in your workbooks.
3. Optional: if Excel still shows ErgoPets after a restart, clear Office's add-in cache. Close Excel, delete the contents of `%LOCALAPPDATA%\Microsoft\Office\16.0\Wef\`, then reopen Excel. This only resets add-in caches; it doesn't touch your files.
4. Optional: delete the `ErgoPets` project folder.

**Keep the localhost certificate.** `npm start` uses the same Office development certificate as Magnetic Slicer. Only run `npx office-addin-dev-certs uninstall` once you've finished developing *all* Office add-ins on this PC.

## A manifest uploaded to Excel on the web
Open the add-ins menu (Home › Add-ins), go to **My add-ins**, open the **…** menu on ErgoPets and choose **Remove**. Microsoft moves these labels around now and then.

## A future Marketplace version
Same as above: **My add-ins › … › Remove**.

## A future Windows companion app (not built yet)
- Installed with an installer: Windows **Settings › Apps › Installed apps › ErgoPets › Uninstall**.
- Installed with winget: `winget uninstall ErgoPets`.
- Portable version: quit it from its tray icon, then delete its folder.
