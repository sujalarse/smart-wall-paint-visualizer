# Tintroom — Smart Wall Paint Visualizer
Unified Mentor · Full Stack Web Development · Sujal Arse

## Run on Windows
Install Node.js 24 or 26, Git and MongoDB Community Server. Add the MongoDB bin directory to PATH. In VS Code open this folder, then Terminal → New Terminal. Run these lines one at a time.

```powershell
npm.cmd ci
New-Item -ItemType Directory -Force .db
npm.cmd run db
```

Leave that terminal running. Open another terminal with the + button.

```powershell
npm.cmd run dev
```

Open http://127.0.0.1:3100. If the app and database are already running, skip startup. Stop each terminal with Ctrl+C. Run npm.cmd run build after changing Angular files and refresh. Restart Node after server edits. npm.cmd test uses a fresh temporary database on local port 27029, runs API tests on port 3117 and drops only that test database.

## First walkthrough
1. Choose a colour to change the sample wall. Select Patterns → Two tone and change the second colour.
2. Click Compare and drag the slider. Resume painting before editing.
3. Sign in → Create an account. Upload a JPG or PNG that you own. Confirm rights and choose a file up to 10 MB.
4. Drag a brush or click Polygon, mark three or more corners and click Fill area. Erase furniture and refine the edges. All selected areas share the paint settings.
5. Click the room name to change it. Save design, try another shade and save again. My designs reopens each version separately. Download exports the painted PNG. Save before refreshing or changing rooms.
6. Open Help to rate the app. To manage your local installation, register your own account, then run the command below in a third terminal using your actual email. Sign in again. Never share your password.

```powershell
node server.js promote "your-email@example.com"
```

## Learn the code
- public/index.html loads the Angular bundle. build.js uses esbuild to bundle studio.js and view.html. public/style.css handles layout.
- studio.js translates pointer positions into photo coordinates and controls navigation. paint.js reads the selection mask and adjusts RGB values using the difference between each pixel's brightness and the selected wall average. Opacity blends with the original.
- server.js runs Express and checks JWT cookies against MongoDB users. catalog.js supplies original digital colours and procedural pattern definitions. These are illustrative, not manufacturer matches.
- Sample photo [Unsplash](https://images.unsplash.com/photo-1555041469-a586c61ea9bc?w=1400&q=85). The sample outline is manually defined for that photo only. DM Sans and Fraunces via Fontsource, icons via Lucide.

## Free deployment checklist
Create a free MongoDB Atlas cluster and a database user with read/write access limited to tintroom. Restrict database network access to the host's outbound IP ranges. Use the Atlas application connection string with /tintroom before the query string. Never commit it.
Connect the GitHub repository to a free Render Node web service. Use build command npm ci && npm run build and start command npm start. Set NODE_ENV to production, MONGODB_URI to the private Atlas URI and JWT_SECRET to a unique random secret of at least 32 characters in host settings. Set health path /api/start. Check that no paid plan is selected. Verify the public URL in a signed-out browser. Free hosting may sleep. For cloud admin access use the promote command only in a trusted environment configured with the same database and an account you have personally registered. Never promote a stranger based on email alone.

## Limits
Photos are downscaled to 1600 px on the longest side and re-encoded for storage. Original here means unpainted working image. Only signed-in uploads contribute to analytics. Saved photos are visible to admins. No automatic detection, purchases, AR, native app or manufacturer guarantees. Before broad production use add storage quotas, pagination, backups, email verification and monitoring. Local sessions reset on restart unless a persistent JWT_SECRET is configured.
