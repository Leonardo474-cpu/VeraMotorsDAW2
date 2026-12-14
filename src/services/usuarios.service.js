import { api } from './api';
import { getAllPages } from './pagination';

export function mapUsuario(usuario) {
  return {
    id: usuario.id,
    nombre: usuario.nombre,
    correo: usuario.email,
    rol: usuario.rol_id.toUpperCase(),
    activo: usuario.activo,
    avatarColor: '#2563eb',
    fechaRegistro: usuario.created_at,
  };
}

export async function listarUsuarios() {
  const usuarios = await getAllPages('/usuarios');

  return usuarios.map(mapUsuario);
}

export async function listarTecnicos() {
  const tecnicos = await getAllPages('/usuarios/tecnicos');

  return tecnicos.map((tecnico) => ({
    id: tecnico.id,
    nombre: tecnico.nombre,
    rol: 'TECNICO',
    activo: true,
    avatarColor: '#2563eb',
  }));
}

export async function registrarUsuario(data) {
  const usuario = await api.post('/usuarios', {
    nombre: data.nombre.trim(),
    email: data.correo.trim(),
    rol_id: data.rol.toLowerCase(),
    contrasena: data.contrasena,
  });

  return mapUsuario(usuario);
}

export async function editarUsuario(id, data) {
  const usuario = await api.patch(
    `/usuarios/${encodeURIComponent(id)}`,
    {
      nombre: data.nombre.trim(),
      rol_id: data.rol.toLowerCase(),
    },
  );

  return mapUsuario(usuario);
}

export async function cambiarEstadoUsuario(id, activo) {
  const usuario = await api.patch(
    `/usuarios/${encodeURIComponent(id)}/estado`,
    { activo },
  );

  return mapUsuario(usuario);
}
