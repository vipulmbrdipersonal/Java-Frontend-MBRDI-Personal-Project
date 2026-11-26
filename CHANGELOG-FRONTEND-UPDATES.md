# Frontend updates

- Signup/Create Account now uses the existing Mercedes G-Wagon background image with a glass-style form panel, responsive layout, focus states, and subtle entrance motion.
- Added/updated page-level styles for Vehicles, Purchases, About, Not Found, Forgot Password, Reset Password, Signup, and Vehicle Health.
- Added shared theme-aware surface, input, focus, and hover treatments so common application pages remain legible in light and dark themes.
- Vehicle Health search now accepts a VIN or vehicle code. It resolves the entered identifier against the signed-in user's registered vehicles, then uses the matched vehicle's internal record ID for the existing health API requests.

## Run locally

1. Install dependencies: `npm install`
2. Configure your local environment using `.env.example` (create `.env` and set your service URLs).
3. Start the app: `npm run dev`
