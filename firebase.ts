// firebase.ts
import { initializeApp } from "firebase/app";
import { getStorage } from "firebase/storage";

const firebaseConfig = {
  apiKey: "AIzaSyA6hPiCznDoKTgZQ-mI8jTUDI8tgNZrrx0",
  authDomain: "vahan-suraksha-d2181.firebaseapp.com",
  projectId: "vahan-suraksha-d2181",
  storageBucket: "vahan-suraksha-d2181.firebasestorage.app", // make sure it's .appspot.com
  messagingSenderId: "1056503336845",
  appId: "1:1056503336845:web:9f2f96bb4e0e0e761e77c4"
};

// Initialize Firebase
const app = initializeApp(firebaseConfig);

// Export storage
export const storage = getStorage(app);
