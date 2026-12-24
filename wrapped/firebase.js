// Inicio de sesión con Google y lectura de las visitas, con el SDK web de
// Firebase desde su CDN. wrapped.js carga este módulo nada más abrir la página:
// si el CDN falla, el resto de la página (y el ejemplo) sigue funcionando.
//
// Mismo proyecto de Firebase que la app (la configuración web es la de
// src/services/firebase.web.js de la app; la versión web de /app/ se retiró el
// 14-dic-2026). Para iniciar sesión, sushimetro.app tiene que estar en
// Firebase › Authentication › Settings › Authorized domains.
import { initializeApp } from 'https://www.gstatic.com/firebasejs/12.11.0/firebase-app.js';
import {
  initializeAuth,
  browserLocalPersistence,
  browserPopupRedirectResolver,
  GoogleAuthProvider,
  onAuthStateChanged,
  signInWithPopup,
  signOut,
} from 'https://www.gstatic.com/firebasejs/12.11.0/firebase-auth.js';
import {
  getFirestore,
  collection,
  doc,
  getCountFromServer,
  getDoc,
  getDocs,
  orderBy,
  query,
  where,
} from 'https://www.gstatic.com/firebasejs/12.11.0/firebase-firestore.js';

// Configuración web pública del proyecto (la de firebase.web.js de la app).
const firebaseConfig = {
  apiKey: 'AIzaSyC1tzP950k3NcPYavu5PlmSMCRTQpMmgXE',
  authDomain: 'sushi-counter1.firebaseapp.com',
  projectId: 'sushi-counter1',
  storageBucket: 'sushi-counter1.firebasestorage.app',
  messagingSenderId: '918142595493',
  appId: '1:918142595493:web:68ed82e70cdf642007384c',
};

const app = initializeApp(firebaseConfig);
const auth = initializeAuth(app, {
  persistence: browserLocalPersistence,
  popupRedirectResolver: browserPopupRedirectResolver,
});
const db = getFirestore(app);

const TIMEOUT_MS = 20000;

const withTimeout = (promise, ms = TIMEOUT_MS) =>
  Promise.race([
    promise,
    new Promise((_, reject) =>
      setTimeout(() => reject(Object.assign(new Error('timeout'), { code: 'timeout' })), ms)
    ),
  ]);

export const watchUser = (callback) => onAuthStateChanged(auth, callback);

// Ventana emergente de Google. Hay que llamarla en el mismo clic, sin esperar
// a nada antes, o el navegador la bloquea. Con select_account se puede elegir
// otra cuenta aunque ya haya una abierta.
export function signInWithGoogle() {
  const provider = new GoogleAuthProvider();
  provider.setCustomParameters({ prompt: 'select_account' });
  return signInWithPopup(auth, provider);
}

export const signOutUser = () => signOut(auth);

// Todas las visitas del usuario, de la más reciente a la más antigua: la misma
// consulta que getSushiHistory de la app (y su mismo índice).
export async function loadHistory(uid) {
  const snapshot = await withTimeout(
    getDocs(query(collection(db, 'sushi_logs'), where('userId', '==', uid), orderBy('createdAt', 'desc')))
  );
  return snapshot.docs.map((d) => {
    const data = d.data();
    return {
      count: data.count,
      createdAt: data.createdAt?.toDate?.() || new Date(),
      restaurant: data.restaurant ?? null,
      price: data.price ?? null,
      kind: data.kind ?? null,
    };
  });
}

// Resumen público del ranking (user_stats/{uid}): nivel y si se ha ocultado.
export async function loadPublicStats(uid) {
  const snap = await withTimeout(getDoc(doc(db, 'user_stats', uid)));
  return snap.exists() ? snap.data() : null;
}

// Puesto en el ranking global, con los mismos dos recuentos que la app.
export async function countRanking(myTotal) {
  const statsRef = collection(db, 'user_stats');
  const [participants, above] = await withTimeout(
    Promise.all([
      getCountFromServer(query(statsRef, where('totalPieces', '>', 0))),
      getCountFromServer(query(statsRef, where('totalPieces', '>', myTotal))),
    ])
  );
  return { totalUsers: participants.data().count, usersAbove: above.data().count };
}
