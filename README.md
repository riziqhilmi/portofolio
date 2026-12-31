# Riziq Hilmi Santoso

Extract the entire ZIP before opening `index.html`. The site uses plain HTML, CSS, JavaScript, the included Three.js build and local fonts. No installation, build step, API key or CDN is required.

For a local HTTP preview, run `python -m http.server 8080` in the extracted folder and open http://localhost:8080. A static host can serve the folder directly. Keep the paths and letter case unchanged.

## Editing

- Edit page copy, profile links and project records in `index.html`. Each project article contains its category, description, technology, optional URL, cover and full-size documentation path. If you add a public project URL, update both the data attribute and the direct link.
- Change theme tokens and breakpoints in `style.css`. Replace the original portrait at `assets/profile.png`. Update both the page and `Riziq-Hilmi-Santoso.vcf` when changing contact details.
- `script.js` handles the intro, theme, navigation, contact flip, gallery, credential viewer, cursor and deferred computer loading.
- `alloy.js` holds the vertex and fragment shaders. `scene.js` owns the Three.js surface, particle field, controls, sizing and render loop. The three WebP files named `ui/form-*.webp` are still renders of the same shapes for browsers without WebGL 2. Update them if you change the shapes.
- `komputer.js` and `ui/model.js` power the interactive workstation. `rack.js` projects the hosting model into a 2D canvas using Three.js transforms.
- Keep the notice file `ui/licenses.txt` with the bundled resources.

## Interaction checks

1. On the first visit in a tab, the short introduction runs once. Deep links and reduced motion skip it.
2. Drag the sculpture or focus it and use the arrow keys. Home resets its orientation. Click or press Enter to cycle between forms. The pause control affects motion across the page.
3. Flip the portrait or use its button to reach the phone number and downloadable contact.
4. Use filters, thumbnail buttons, swipe, or arrow keys in the project section. Open a cover to see the original project documentation. Two projects have external URLs in the source material.
5. Drag the retro computer, click to cycle expressions, or press Escape to reset. Select a server layer and open the skill groups.
6. Open a certificate to inspect, download or print the original. Escape closes the viewer.

The profile, project records, certificates and contact file contain personal details. Review them before making the site public.
