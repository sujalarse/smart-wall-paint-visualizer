# Smart Wall Paint Visualizer · Phase 1
## Purpose
Help households preview colours in their own lighting before purchasing paint. Designers and retailers can compare alternatives during consultations. Screen colour and real paint can differ with lighting, wall texture and calibration.

## Routes and wireframes
| Page | Main area | Next action |
|---|---|---|
| #studio | Design name, undo and compare above room, tools below, palette alongside | Save, download or upload |
| #upload | Ownership statement and restricted file picker | Studio with blank mask |
| #palette | Colour cards with names, brand, HEX and favourites | Apply in studio |
| #login | Email and password | Return to editor or saved work |
| #register | Name, email, password | Signed-in studio |
| #saved | Personal thumbnail gallery with time and colour | Edit copy or delete |
| #guide | Instructions and 1–5 rating | Studio |
| #admin | KPI cards, registration and opacity, catalogue, users, projects and activity | Manage or inspect room |

## Acceptance criteria
- A guest can experiment without uploading the photo to a server. Saving requires an account and explicit confirmation that admins can review photos.
- A user can mark one or more areas by touch or mouse, undo and redo mask edits, erase exclusions, change colour and opacity, select solid, two tone, dots, checks or stripes, compare and download. Unmasked pixels remain unchanged during painting.
- Each save is a new version. Source and alpha mask remain editable. Removing a catalogue entry does not break historical previews.
- Owners control deletion. Other users cannot retrieve a project even with its identifier. Administrators can review designs, disable ordinary accounts, maintain shades and pattern presets and change default opacity or registration availability.
- Desktop and tablet layouts adapt by stacking controls. Rendering runs in the browser. The service should remain reachable during evaluation. Verify cold starts separately on free hosting.
- Analytics refresh every 15 seconds. Measure authenticated uploads, cumulative saves, mean completed visit seconds and mean submitted satisfaction scores. Sessions close at page exit or logout and may be undercounted if a tab crashes.
- Future work includes assisted selection, realistic finishes, lighting simulations and retail integration.
