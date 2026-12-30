/** Address of the helper service (helper/). Empty: notifications are not offered. */
export const HELPER_URL: string = import.meta.env.VITE_HELPER_URL ?? 'https://lggc-helper.life-giving-gospel-centre.workers.dev';

/**
 * On since 30 December 2026, together with TOPIC in helper/wrangler.jsonc.
 * false: only phones that opened the admin screen see Notifications, for testing.
 */
export const FOR_EVERYONE = true;

/** Public by design: these identify the Firebase project and cannot send messages. */
export const FIREBASE = {
  apiKey: 'AIzaSyDi9h5UCYFCcv7wnuJvweiUJHcrR9n_Qb8',
  authDomain: 'life-giving-gospel-centre.firebaseapp.com',
  projectId: 'life-giving-gospel-centre',
  messagingSenderId: '148708106400',
  appId: '1:148708106400:web:b75575769b69d73a27a9c5',
};
export const PUSH_KEY = 'BORkxheQKhqp-vEjKyoD-9UtOq45xC3KNUFTxuowWZgltVdokf_Yeunu5_bxSWvKqnE0BINrYg10wqkxZIcbyME';
