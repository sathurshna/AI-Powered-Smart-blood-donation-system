# SmartBlood donor app

## Run locally

1. Install dependencies with `npm install`.
2. Copy `.env.example` to `.env` and set `EXPO_PUBLIC_API_URL` to the backend API URL.
3. Start the backend, then run `npm start` and open the app in Expo Go or a simulator.

The default API URL (`http://localhost:5001/api`) works when the app can reach the backend through localhost. For the Android emulator, use `http://10.0.2.2:5001/api`; for a physical device, use the computer's LAN IP.

The app supports donor registration and login. Registration is followed by login because the current registration endpoint creates an account but does not issue a JWT. The session is stored in AsyncStorage for the MVP. Signed-in donors can create or update their profile, set their blood group, record their last donation date, toggle availability, browse compatible open requests, and accept a request. They can tap **Use my current location** to request foreground location permission and set their location for nearby matching. Raw coordinates stay hidden unless the donor opens the optional manual-entry controls.
