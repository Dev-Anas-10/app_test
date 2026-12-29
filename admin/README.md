# Luvera admin dashboard

A separate Next.js app on `127.0.0.1:8000`. It reads and writes the PostgreSQL database defined in `new-project/db`.

Then create your admin account:

   ```powershell
   sudo docker compose exec app node /luvera/admin/scripts/create-admin.mjs
   ```

## First run

Apply the migrations in `new-project/db` first. Then, from this folder:

1. Copy `.env.example` to `.env` and fill in both values.
2. Install the packages:

   ```powershell
   npm install
   ```

3. Create your admin account. Running this again with the same email resets the password:

   ```powershell
   npm run create-admin
   ```

4. Start the dashboard and open `http://localhost:8000`:

   ```powershell
   npm run dev
   ```

On the server, use `npm run build` and then `npm run start`.

## Restricting access to your IP

[nginx/luvera-admin.conf](nginx/luvera-admin.conf) serves the dashboard over HTTPS and blocks every address except yours. Replace the values marked `CHANGE`, enable the site, then check and reload Nginx with `nginx -t` and `nginx -s reload`.

If your internet provider changes your IP address, update the `allow` line.

## Structure

- `src/app`: pages and CSV downloads
- `src/features`: queries, actions and components for orders, shipments, analytics, settings and login
- `src/components`: shared interface parts
- `src/lib`: database connection, sessions, form checks, dates and labels

Every page, action and download calls `requireAdmin()` first.
