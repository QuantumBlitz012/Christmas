# Christmas & New Year 2027 tree

Friends open your link, watch a tree grow out of kind words, and hang a message on it. Named wishes stay sealed until 25 December 2026, 12:00 AM IST. Anonymous notes are only ever readable by you, at `/owner`.

```
christmas-2027/
├── backend/                     Express API (Render)
│   ├── server.js                App, CORS, database connection
│   ├── config/unlock.js         The Christmas midnight timestamp
│   ├── models/Message.js        Mongoose schema
│   ├── routes/messages.js       GET and POST /api/messages
│   ├── routes/owner.js          POST /api/owner/messages
│   ├── utils/publicTrinket.js   Decides what the public may see
│   ├── utils/treePosition.js    Finds a free spot on the tree
│   ├── data/fortunes.js         The 2027 fortunes
│   └── .env.example
└── frontend/                    Next.js site (Vercel)
    ├── app/                     Pages: / and /owner
    ├── components/scene/        3D tree, sky, snow, trinkets, leaf, camera
    ├── components/ui/           Countdown, message form, cards
    ├── components/              Page logic and owner inbox
    ├── lib/                     API calls, countdown, tree shape, affirmations, word layout
    └── .env.example
```

## Run it on your computer

You need Node.js 22 or newer and a MongoDB Atlas connection string (step 1 below).

```bash
# Terminal 1
cd backend
cp .env.example .env          # fill in MONGODB_URI and OWNER_PASSCODE
npm install
npm run dev

# Terminal 2
cd frontend
cp .env.example .env.local    # already points at http://localhost:5000
npm install
npm run dev
```

Open http://localhost:3000.

On a Mac, AirPlay may already use port 5000. If so, set `PORT=5001` in `backend/.env` and `NEXT_PUBLIC_API_URL=http://localhost:5001` in `frontend/.env.local`.

## Put it online

First push the whole `christmas-2027` folder to a GitHub repository. The `.gitignore` files keep your `.env` files out of it.

### 1. MongoDB Atlas

1. Create a free cluster.
2. **Database Access**: add a user with a password and read/write access.
3. **Network Access**: add `0.0.0.0/0`. Render's free plan has no fixed address, so Atlas has to accept any.
4. **Connect > Drivers**: copy the connection string. Put in the user's password and add the database name before the `?`, like `...mongodb.net/christmas2027?retryWrites=true`. If the password has symbols such as `@` or `#`, URL-encode them.

### 2. Render (backend)

1. **New > Web Service**, then choose your repository.
2. Root Directory: `backend`. Build Command: `npm install`. Start Command: `npm start`.
3. Health Check Path: `/api/health`.
4. Environment variables:
   - `MONGODB_URI`: from step 1
   - `OWNER_PASSCODE`: something long that only you know
   - `FRONTEND_URL`: use `https://example.com` for now
5. Deploy, then open `https://YOUR-SERVICE.onrender.com/api/health`. It should show `{"status":"ok"}`.

Leave `PORT` out; Render sets it.

### 3. Vercel (frontend)

1. **Add New > Project**, then choose the same repository.
2. Root Directory: `frontend`.
3. Environment variable: `NEXT_PUBLIC_API_URL` = your Render address, without `/api`.
4. Deploy and copy the live address.

### 4. Connect the two

In Render, change `FRONTEND_URL` to your Vercel address and save, which redeploys the backend. Separate several addresses with commas. Until this is done, the site loads but shows "Couldn't load the messages".

If you change `NEXT_PUBLIC_API_URL` later, redeploy on Vercel: it is fixed at build time.

### 5. Check before you share

- Hang one wish and one anonymous note, then open both on the tree. Neither should show its text.
- Open `/owner` and unlock it. Both messages should be there.
- Open `https://YOUR-SERVICE.onrender.com/api/messages`. There should be no names and no message text.

To delete test messages, use **Browse Collections > messages** in Atlas.

## Good to know

- **Waking up.** Render's free service sleeps when idle, so the first visitor may wait about a minute for trinkets to appear. The tree grows meanwhile, and the page says what is happening.
- **Anonymity.** The app stores no name, address or device detail with an anonymous note. It does store the time it was sent, and the public API includes that time too. The owner page shows only the date, so a note's timing doesn't give its writer away.
- **Limits.** 40 messages per 10 minutes and 10 wrong passcodes per 15 minutes, per address.
- **Reduced motion.** Visitors with this setting still see the tree grow, without fireworks or drifting camera.

## Change things

| What | Where |
| --- | --- |
| Affirmations that make up the tree | `frontend/lib/treeShape.js` |
| Fortunes | `backend/data/fortunes.js` |
| Headline | `frontend/components/Experience.jsx` |
| Unlock time | `backend/config/unlock.js` and `frontend/lib/useCountdown.js` (the backend decides) |
| Tree size | `frontend/lib/treeShape.js` and `backend/utils/treePosition.js`, with the same numbers |
