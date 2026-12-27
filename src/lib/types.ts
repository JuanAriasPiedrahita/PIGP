export type Sexo = "MASCULINO" | "FEMENINO";
export type Estado = "ACTIVO" | "INACTIVO";

export interface Zona {
  id: number;
  codigo: string;
}

export interface Puesto {
  id: number;
  zona_id: number;
  numero: string;
  nombre: string;
  direccion: string | null;
  num_mesas: number;
}

export interface Comuna {
  id: number;
  descripcion: string;
}

export interface Barrio {
  id: number;
  comuna_id: number;
  nombre: string;
}

export interface Profesion {
  id: number;
  descripcion: string;
}

export interface Ocupacion {
  id: number;
  descripcion: string;
}

export interface Parentesco {
  id: number;
  descripcion: string;
}

export interface Dependencia {
  id: number;
  descripcion: string;
}

export interface TipoAyuda {
  id: number;
  descripcion: string;
}

export interface Gestor {
  id: number;
  nombre: string;
  email: string | null;
  telefono: string | null;
}

export type EstadoGestion = "PENDIENTE" | "NO_VIABLE" | "RESUELTO";

export interface Gestion {
  id: number;
  referido_id: number;
  tipo_ayuda_id: number;
  gestor_id: number;
  fecha_limite: string;
  observaciones: string | null;
  estado: EstadoGestion;
  costo: number | null;
  fecha_resolucion: string | null;
  fotos: string[] | null;
  tipo_ayuda_descripcion?: string;
  gestor_nombre?: string;
  created_at?: string;
  updated_at?: string;
}

/** Fila del listado principal de /gestiones: un referido con al menos una gestión. */
export interface ReferidoConGestiones {
  id: number;
  nombre: string;
  apellidos: string;
  total: number;
  pendientes: number;
  no_viables: number;
  resueltas: number;
  vencidas: number;
  inversion: number;
  proxima_fecha: string | null;
}

/** Resultado liviano del buscador de referidos para agregar asistentes a un evento. */
export interface ReferidoBusqueda {
  id: number;
  nombre: string;
  apellidos: string;
  cedula: string;
  barrio_nombre: string | null;
}

/** Fila del detalle (modal de reloj) de Configuración → Profesiones/Ocupaciones/Parentescos/Dependencias. */
export interface CatalogoDetalleFila {
  id: number;
  nombre: string;
  apellidos: string;
  cedula: string;
  celular: string;
  lider_nombre?: string | null;
  lider_apellidos?: string | null;
}

export interface Evento {
  id: number;
  nombre: string;
  ubicacion: string;
  fecha: string;
  hora: string;
  duracion_horas: number;
  total_asistentes?: number;
  created_at?: string;
  updated_at?: string;
}

/** Fila del resumen de "Costo invertido" del dashboard: un renglón por colaborador. */
export interface InversionReferido {
  referido_id: number;
  colaborador: string;
  total_invertido: number;
  resueltas: number;
}

/** Gestión resuelta de un colaborador puntual, para el detalle de "Costo invertido". */
export interface InversionGestion {
  id: number;
  costo: number | null;
  fecha_resolucion: string | null;
  tipo_ayuda_descripcion: string | null;
  responsable: string | null;
}

export interface Contrato {
  lider_id: number;
  lider_nombre: string;
  objeto_contrato: string | null;
  dependencia_descripcion: string | null;
  vencimiento_contrato: string | null;
  estado: "vencido" | "proximo" | "vigente";
}

export interface TerritorioResumenGestion {
  tipo_ayuda_id: number;
  tipo_ayuda_descripcion: string;
  resueltas: number;
  pendientes: number;
  vencidas: number;
  no_viables: number;
  costo_total: number | null;
}

export interface TerritorioDetalleGestion {
  id: number;
  estado: EstadoGestion;
  fecha_limite: string;
  fecha_resolucion: string | null;
  costo: number | null;
  colaborador: string;
  responsable: string;
}

/** Fila de "ayudas resueltas por referido" de un tipo de ayuda puntual. */
export interface TipoAyudaReferidoResuelta {
  referido_id: number;
  colaborador: string;
  veces: number;
  total_invertido: number;
}

export interface HistorialReferido {
  gestiones: Gestion[];
  eventos: (Evento & { asistio_desde?: string })[];
}

export interface EventoAsistente {
  id: number;
  evento_id: number;
  referido_id: number;
  referido_nombre?: string;
  referido_apellidos?: string;
  referido_cedula?: string;
  referido_celular?: string;
  created_at?: string;
}

export interface Atributos {
  vehiculo: boolean;
  redes_sociales: boolean;
  orador_publico: boolean;
  cantante: boolean;
  testigo_electoral: boolean;
}

export interface Lider extends Atributos {
  id: number;
  nombre: string;
  apellidos: string;
  sexo: Sexo;
  cedula: string;
  celular: string;
  email: string | null;
  comuna_id: number;
  barrio_id: number;
  direccion: string;
  // MySQL devuelve DECIMAL como texto: convertir con Number() antes de usar.
  latitud?: string | number | null;
  longitud?: string | number | null;
  zona_id: number;
  puesto_id: number;
  profesion_id: number | null;
  ocupacion_id: number | null;
  fecha_nacimiento: string;
  estado: Estado;
  foto: string | null;
  usuario: string | null;
  // "clave" solo viene poblada al pedir un líder individual (edición); en el
  // listado nunca se selecciona/retorna. Va descifrada (ver src/lib/liderClave.ts).
  clave?: string | null;
  coordinador_logistica: boolean;
  contratista: boolean;
  objeto_contrato: string | null;
  vencimiento_contrato: string | null;
  dependencia_id: number | null;
  edad?: number;
  comuna_descripcion?: string;
  barrio_nombre?: string;
  zona_codigo?: string;
  puesto_nombre?: string;
  profesion_descripcion?: string | null;
  ocupacion_descripcion?: string | null;
  dependencia_descripcion?: string | null;
  created_at?: string;
  updated_at?: string;
}

export interface Referido extends Atributos {
  id: number;
  lider_id: number;
  cedula: string;
  nombre: string;
  apellidos: string;
  sexo: Sexo;
  celular: string;
  email: string | null;
  direccion: string;
  comuna_id: number;
  barrio_id: number;
  zona_id: number;
  puesto_id: number;
  fecha_nacimiento: string;
  parentesco_id: number;
  voto_anterior: boolean;
  damnificado_terremoto: boolean;
  edad?: number;
  lider_nombre?: string;
  comuna_descripcion?: string;
  barrio_nombre?: string;
  zona_codigo?: string;
  puesto_nombre?: string;
  parentesco_descripcion?: string;
  created_at?: string;
  updated_at?: string;
}

export interface Parametros {
  sentinel_birth_year: number;
  contrato_meses_alerta: number;
  gestiones_vencimiento_dias_alerta: number;
  lideres_page_size: number;
  plantilla_gestion_nueva_asunto: string;
  plantilla_cumpleanos_lider_asunto: string;
  plantilla_vencimiento_gestion_asunto: string;
  despacho_automatico_cumpleanos: boolean;
  despacho_automatico_vencimiento_gestion: boolean;
  correo_gestion_contratos: string;
  plantilla_vencimiento_contrato_asunto: string;
  despacho_automatico_vencimiento_contrato: boolean;
}
