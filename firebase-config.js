// ─────────────────────────────────────────────────────────────────────────────
// Firebase configuration — fill this in to switch from Demo mode to Live sync.
//
// 1. Create a free project at https://console.firebase.google.com
//    (Spark plan, no credit card).
// 2. Enable Authentication → Sign-in method → Google.
// 3. Create a Realtime Database (locked mode) and publish database.rules.json.
// 4. Project settings → Your apps → Web app → copy the config values below.
// 5. Put the six family Google emails in allowedEmails (also add them to
//    database.rules.json, or invite them from /access/members — see README).
//
// Until you replace the placeholders, the app runs in Demo mode on
// localStorage: fully usable on one phone, but not shared.
// These values are public identifiers, not secrets — access is controlled by
// Google sign-in + database.rules.json, not by hiding this file.
// ─────────────────────────────────────────────────────────────────────────────
window.FIREBASE_CONFIG = {
  apiKey: 'YOUR_API_KEY',
  authDomain: 'YOUR_PROJECT.firebaseapp.com',
  databaseURL: 'https://YOUR_PROJECT-default-rtdb.firebaseio.com',
  projectId: 'YOUR_PROJECT',
  storageBucket: 'YOUR_PROJECT.appspot.com',
  messagingSenderId: 'YOUR_SENDER_ID',
  appId: 'YOUR_APP_ID'
};

// The six family members allowed to use the shared list (Google emails).
// The first entry is treated as the owner in the UI.
window.ALLOWED_EMAILS = [
  'you@example.com',
  'family2@example.com',
  'family3@example.com',
  'family4@example.com',
  'family5@example.com',
  'family6@example.com'
];
