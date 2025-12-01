import { initializeApp } from "firebase/app";
import { getAuth } from "firebase/auth";
import { getFirestore } from "firebase/firestore";
import { getStorage } from "firebase/storage";

const firebaseConfig = {
  apiKey: "AIzaSyCkJJLtrk-cCajSuONUxQ3NJxszOtBWqlg",
  authDomain: "filipinoemigrantsdb-8ed2d.firebaseapp.com",
  projectId: "filipinoemigrantsdb-8ed2d",
  storageBucket: "filipinoemigrantsdb-8ed2d.firebasestorage.app",
  messagingSenderId: "489920962701",
  appId: "1:489920962701:web:01ade61e8208a033cc42c4",
  measurementId: "G-080MGCV96R"
};

const app = initializeApp(firebaseConfig);

export const auth = getAuth(app);
export const db = getFirestore(app);
export const storage = getStorage(app);