# Administrator setup

1. Copy `.env.example` to `.env` and set `JWT_SECRET` to a unique random secret. Set `ADMIN_EMAIL` to the account that should administer this deployment. Keep `.env` private and out of source control.
2. Start the backend and register the administrator account through the normal account flow using that email.
3. Stop the backend and run `node scripts/promote-admin.js` from the `backend` directory. The script grants the administrator role to the existing account configured by `ADMIN_EMAIL`.
4. Start the backend again and sign in with that account. Open `/admin/dashboard`.

Public registration never grants administrator privileges. Do not place secrets in the frontend environment or website settings.
