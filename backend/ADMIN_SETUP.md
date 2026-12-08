# Administrator setup

1. In the private `backend/.env`, set `MONGO_URI` to the Atlas URI for the app database (this project uses `/DriveXpress`), `JWT_SECRET` to a unique random secret, `ADMIN_EMAIL` to the administrator's email, and `ADMIN_PASSWORD` to a strong password of 10-128 characters. Keep `.env` out of source control.
2. From the `backend` directory, run `node scripts/seed-admin.js`. This creates the administrator if it does not exist, or promotes the matching account and resets its password.
3. Start the backend and sign in with `ADMIN_EMAIL` and `ADMIN_PASSWORD`. Open `/admin/dashboard`.

Public registration never grants administrator privileges. Do not place secrets in the frontend environment or website settings.
