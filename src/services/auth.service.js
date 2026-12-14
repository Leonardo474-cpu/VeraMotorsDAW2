import {
  signInWithEmailAndPassword,
  signOut,
  onAuthStateChanged,
} from "firebase/auth";

import { auth } from "../config/firebase";
import { api } from "./api";

const STAFF_ROLES = [
  "administrador",
  "recepcionista",
  "jefe_taller",
  "tecnico",
];

export async function getCurrentUser() {
  const user = await api.get("/auth/me");

  if (!STAFF_ROLES.includes(user.rol_id)) {
    throw new Error(
      "Su cuenta no tiene acceso al sistema administrativo",
    );
  }

  return user;
}

export async function login(email, password) {
  await signInWithEmailAndPassword(
    auth,
    email.trim(),
    password,
  );

  try {
    return await getCurrentUser();
  } catch (error) {
    await signOut(auth);
    throw error;
  }
}

export async function logout() {
  await signOut(auth);
}

export function subscribeToAuth(callback) {
  return onAuthStateChanged(auth, callback);
}

export function getAuthErrorMessage(error) {
  switch (error.code) {
    case "auth/invalid-credential":
    case "auth/wrong-password":
    case "auth/user-not-found":
      return "Correo electrónico o contraseña incorrectos";

    case "auth/invalid-email":
      return "El correo electrónico no es válido";

    case "auth/user-disabled":
      return "La cuenta se encuentra deshabilitada";

    case "auth/too-many-requests":
      return "Demasiados intentos. Intente más tarde";

    case "auth/network-request-failed":
      return "No se pudo establecer conexión con el servidor";

    default:
      return error.message || "No se pudo iniciar sesión";
  }
}
