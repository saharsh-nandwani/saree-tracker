# Pre-release checks

Run before every push. Both use a headless browser and fake data, so they never touch the real database.

- `qa.py`: opens every screen at 4 sizes (360px and 390px phones, 1024px tablet, 1366px laptop). Fails on low-contrast or invisible text, clipped or overlapping button labels, tap targets under 30px on phones, content spilling off-screen, sideways page scroll, and JavaScript errors.
- `e2e.py owner` / `e2e.py staff`: clicks through sign-in (including a wrong PIN), editing, status changes, undo, new design, and staff "mark as done", and checks what gets sent to the database.

Also checked before each build: every colour/style variable the app uses actually exists.
