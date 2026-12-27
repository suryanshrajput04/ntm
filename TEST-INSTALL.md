# Separate Hindi audio test build

This repository branch contains a standalone TizenBrew test module at its root. It is separate from the original NPM module `@obitosouls/tizenbrew-netmirror`.

## Install alongside the original

1. Open TizenBrew on the Samsung TV.
2. Open Module Manager.
3. Choose **Add GitHub Module**.
4. Enter exactly:

   `suryanshrajput04/ntm@language-preferences-hindi-english-punjabi`

5. Return to the module list and launch **NetMirror TV - Hindi Test**.

Do not remove the existing NPM NetMirror module. The test build has a different module identifier and is intended to appear alongside it.

## Test

- Open a title that has Hindi audio and confirm Hindi is selected automatically.
- If Hindi is unavailable, confirm English is selected next, then Punjabi.
- Open the audio-track selector and verify the available tracks.
- Confirm the original NetMirror module still opens independently.

If the test build causes a problem, remove only **NetMirror TV - Hindi Test** from Module Manager. Leave the original NPM module installed.

## Limitation

The catalogue metadata does not reliably identify every title's actual audio tracks. The player applies the language preference using the tracks exposed by the stream when playback starts; catalogue ordering is only a best-effort preference.
