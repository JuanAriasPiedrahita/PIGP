"use client";

import { Suspense, useCallback, useEffect, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import Link from "next/link";
import { useCatalogos } from "@/hooks/useCatalogos";
import { apiGet, apiDelete } from "@/lib/api";
import type { Atributos, Lider, Parametros, Referido } from "@/lib/types";
import { ReferidoTable } from "@/components/referidos/ReferidoTable";
import { ReferidoForm } from "@/components/referidos/ReferidoForm";
import { HistorialReferidoModal } from "@/components/referidos/HistorialReferidoModal";
import { Modal, ConfirmDialog } from "@/components/ui/Modal";
import { Checkbox, SiNoSelect } from "@/components/ui/FormControls";
import { ATRIBUTOS_META, DEFAULT_ATRIBUTOS } from "@/components/shared/AtributosCheckboxes";
import { useToast } from "@/components/ui/Toast";

const DEFAULT_PAGE_SIZE = 15;
const SESSION_KEY = "pigp:referidos:envio-correo";

function ReferidosContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const catalogos = useCatalogos();
  const toast = useToast();
  const [referidos, setReferidos] = useState<Referido[]>([]);
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(DEFAULT_PAGE_SIZE);
  const [selectedIds, setSelectedIds] = useState<Set<number>>(new Set());
  const [lideres, setLideres] = useState<Lider[]>([]);
  const [loading, setLoading] = useState(true);

  const [search, setSearch] = useState("");
  const [liderFilter, setLiderFilter] = useState(() => searchParams.get("lider_id") || "");
  const [comunaFilter, setComunaFilter] = useState("");
  const [barrioFilter, setBarrioFilter] = useState("");
  const [puestoFilter, setPuestoFilter] = useState("");
  const [damnificadoFilter, setDamnificadoFilter] = useState(() => {
    const v = searchParams.get("damnificado");
    return v === "true" || v === "false";
  });
  const [damnificadoValor, setDamnificadoValor] = useState<"true" | "false">(() =>
    searchParams.get("damnificado") === "false" ? "false" : "true"
  );
  const [votaronFilter, setVotaronFilter] = useState(() => {
    const v = searchParams.get("votaron");
    return v === "true" || v === "false";
  });
  const [votaronValor, setVotaronValor] = useState<"true" | "false">(() =>
    searchParams.get("votaron") === "false" ? "false" : "true"
  );
  const [atributosFilter, setAtributosFilter] = useState<Atributos>(DEFAULT_ATRIBUTOS);
  const [atributosValor, setAtributosValor] = useState<Record<keyof Atributos, "true" | "false">>({
    vehiculo: "true",
    redes_sociales: "true",
    orador_publico: "true",
    cantante: "true",
    testigo_electoral: "true",
  });

  const [modalOpen, setModalOpen] = useState(false);
  const [editingId, setEditingId] = useState<number | undefined>(undefined);
  const [deleteId, setDeleteId] = useState<number | null>(null);
  const [historialReferido, setHistorialReferido] = useState<Referido | null>(null);

  useEffect(() => {
    apiGet<Lider[]>("/api/lideres").then(setLideres).catch(() => {});
  }, []);

  useEffect(() => {
    apiGet<Parametros>("/api/parametros")
      .then((p) => setPageSize(p.lideres_page_size))
      .catch(() => {});
  }, []);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const params = new URLSearchParams();
      if (search) params.set("q", search);
      if (liderFilter) params.set("lider_id", liderFilter);
      if (comunaFilter) params.set("comuna_id", comunaFilter);
      if (barrioFilter) params.set("barrio_id", barrioFilter);
      if (puestoFilter) params.set("puesto_id", puestoFilter);
      if (damnificadoFilter) params.set("damnificado", damnificadoValor);
      if (votaronFilter) params.set("votaron", votaronValor);
      (Object.keys(atributosFilter) as (keyof Atributos)[]).forEach((k) => {
        if (atributosFilter[k]) params.set(k, atributosValor[k]);
      });
      const url = `/api/referidos${params.toString() ? `?${params}` : ""}`;
      const data = await apiGet<Referido[]>(url);
      setReferidos(data);
      setSelectedIds(new Set());
      setPage(1);
    } catch (err) {
      toast.show(err instanceof Error ? err.message : "Error cargando referidos", "error");
    } finally {
      setLoading(false);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [search, liderFilter, comunaFilter, barrioFilter, puestoFilter, damnificadoFilter, damnificadoValor, votaronFilter, votaronValor, atributosFilter, atributosValor]);

  useEffect(() => {
    const t = setTimeout(() => load(), 300);
    return () => clearTimeout(t);
  }, [load]);

  function openCreate() {
    setEditingId(undefined);
    setModalOpen(true);
  }

  function openEdit(id: number) {
    setEditingId(id);
    setModalOpen(true);
  }

  function handleSaved() {
    setModalOpen(false);
    load();
    apiGet<Lider[]>("/api/lideres").then(setLideres).catch(() => {});
  }

  async function confirmDelete() {
    if (deleteId == null) return;
    try {
      await apiDelete(`/api/referidos/${deleteId}`);
      toast.show("Referido eliminado", "success");
      setDeleteId(null);
      load();
    } catch (err) {
      toast.show(err instanceof Error ? err.message : "Error al eliminar", "error");
    }
  }

  function handlePageSizeChange(value: number) {
    setPageSize(value > 0 ? value : 1);
    setPage(1);
  }

  function toggleSelect(id: number) {
    setSelectedIds((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  }

  function toggleSelectAll() {
    setSelectedIds((prev) => {
      const todosSeleccionados = paginaReferidos.length > 0 && paginaReferidos.every((r) => prev.has(r.id));
      const next = new Set(prev);
      if (todosSeleccionados) {
        paginaReferidos.forEach((r) => next.delete(r.id));
      } else {
        paginaReferidos.forEach((r) => next.add(r.id));
      }
      return next;
    });
  }

  function irAEnviarCorreo() {
    const seleccionados = referidos
      .filter((r) => selectedIds.has(r.id))
      .map((r) => ({ id: r.id, nombre: r.nombre, apellidos: r.apellidos, email: r.email }));
    sessionStorage.setItem(SESSION_KEY, JSON.stringify(seleccionados));
    router.push("/referidos/enviar-correo");
  }

  function irAEnviarSms() {
    const seleccionados = referidos
      .filter((r) => selectedIds.has(r.id))
      .map((r) => ({ id: r.id, nombre: r.nombre, apellidos: r.apellidos, celular: r.celular }));
    sessionStorage.setItem("pigp:referidos:envio-sms", JSON.stringify(seleccionados));
    router.push("/referidos/enviar-sms");
  }

  function limpiarFiltros() {
    setSearch("");
    setLiderFilter("");
    setComunaFilter("");
    setBarrioFilter("");
    setPuestoFilter("");
    setDamnificadoFilter(false);
    setDamnificadoValor("true");
    setVotaronFilter(false);
    setVotaronValor("true");
    setAtributosFilter(DEFAULT_ATRIBUTOS);
    setAtributosValor({
      vehiculo: "true",
      redes_sociales: "true",
      orador_publico: "true",
      cantante: "true",
      testigo_electoral: "true",
    });
  }

  const barriosDisponibles = catalogos.barrios.filter((b) => !comunaFilter || String(b.comuna_id) === comunaFilter);
  const puestoOptions = catalogos.puestos.map((p) => {
    const zona = catalogos.zonas.find((z) => z.id === p.zona_id);
    return { id: p.id, label: `${zona ? "Zona " + zona.codigo + " · " : ""}${p.numero} - ${p.nombre}` };
  });

  const hayFiltrosActivos =
    !!search || !!liderFilter || !!comunaFilter || !!barrioFilter || !!puestoFilter || damnificadoFilter || votaronFilter ||
    Object.values(atributosFilter).some(Boolean);

  const totalPages = Math.max(1, Math.ceil(referidos.length / pageSize));
  const paginaActual = Math.min(page, totalPages);
  const paginaReferidos = referidos.slice((paginaActual - 1) * pageSize, paginaActual * pageSize);

  return (
    <div className="space-y-5">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h2 className="text-xl font-semibold text-slate-900">Referidos</h2>
          <p className="text-sm text-slate-500">Personas registradas por cada líder de la campaña.</p>
          <Link href="/referidos/ultimo-despacho" className="text-sm text-brand-600 hover:underline">
            Estado último despacho
          </Link>
        </div>
        <div className="flex gap-2">
          {selectedIds.size > 0 && (
            <button className="btn-secondary" onClick={irAEnviarCorreo}>
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" width="18" height="18">
                <path d="M3 6l9 6 9-6M4 6h16v12H4V6z" strokeLinecap="round" strokeLinejoin="round" />
              </svg>
              Enviar correo ({selectedIds.size})
            </button>
          )}
          {selectedIds.size > 0 && (
            <button className="btn-secondary" onClick={irAEnviarSms}>
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" width="18" height="18">
                <path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z" strokeLinecap="round" strokeLinejoin="round" />
              </svg>
              Enviar SMS ({selectedIds.size})
            </button>
          )}
          <button className="btn-primary" onClick={openCreate} disabled={lideres.length === 0}>
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" width="18" height="18">
              <path d="M12 5v14M5 12h14" strokeLinecap="round" />
            </svg>
            Nuevo referido
          </button>
        </div>
      </div>

      {lideres.length === 0 && (
        <div className="card border-amber-200 bg-amber-50 p-4 text-sm text-amber-800">
          Primero debe registrar al menos un líder para poder capturar referidos.
        </div>
      )}

      <div className="card space-y-4 p-4">
        <div className="flex flex-col gap-3 sm:flex-row sm:flex-wrap sm:items-center">
          <input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Buscar por nombre, apellidos o cédula..."
            className="field-input max-w-xs"
          />
          <select value={liderFilter} onChange={(e) => setLiderFilter(e.target.value)} className="field-input max-w-xs">
            <option value="">Todos los líderes</option>
            {lideres.map((l) => (
              <option key={l.id} value={l.id}>{l.nombre} {l.apellidos}</option>
            ))}
          </select>
          <select
            value={comunaFilter}
            onChange={(e) => { setComunaFilter(e.target.value); setBarrioFilter(""); }}
            className="field-input max-w-xs"
          >
            <option value="">Todas las comunas</option>
            {catalogos.comunas.map((c) => (
              <option key={c.id} value={c.id}>{c.descripcion}</option>
            ))}
          </select>
          <select value={barrioFilter} onChange={(e) => setBarrioFilter(e.target.value)} className="field-input max-w-xs">
            <option value="">Todos los barrios</option>
            {barriosDisponibles.map((b) => (
              <option key={b.id} value={b.id}>{b.nombre}</option>
            ))}
          </select>
          <select value={puestoFilter} onChange={(e) => setPuestoFilter(e.target.value)} className="field-input max-w-xs">
            <option value="">Todos los puestos de votación</option>
            {puestoOptions.map((p) => (
              <option key={p.id} value={p.id}>{p.label}</option>
            ))}
          </select>
          {hayFiltrosActivos && (
            <button className="btn-ghost" onClick={limpiarFiltros}>Limpiar filtros</button>
          )}
        </div>

        <div className="flex flex-col gap-3 border-t border-slate-100 pt-4 sm:flex-row sm:items-start sm:justify-between">
          <div>
            <span className="field-label">Atributos</span>
            <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
              {ATRIBUTOS_META.map((a) => (
                <div key={a.key} className="flex items-center gap-1">
                  <Checkbox
                    label={a.label}
                    checked={atributosFilter[a.key]}
                    onChange={(checked) => setAtributosFilter({ ...atributosFilter, [a.key]: checked })}
                  />
                  <SiNoSelect
                    value={atributosValor[a.key]}
                    onChange={(v) => setAtributosValor({ ...atributosValor, [a.key]: v })}
                    disabled={!atributosFilter[a.key]}
                  />
                </div>
              ))}
            </div>
          </div>
          <div>
            <span className="field-label">Otros</span>
            <div className="flex flex-col gap-2">
              <div className="flex items-center gap-1">
                <Checkbox label="Votó la vez pasada" checked={votaronFilter} onChange={setVotaronFilter} />
                <SiNoSelect value={votaronValor} onChange={setVotaronValor} disabled={!votaronFilter} />
              </div>
              <div className="flex items-center gap-1">
                <Checkbox label="Damnificados en terremoto" checked={damnificadoFilter} onChange={setDamnificadoFilter} />
                <SiNoSelect value={damnificadoValor} onChange={setDamnificadoValor} disabled={!damnificadoFilter} />
              </div>
            </div>
          </div>
        </div>
      </div>

      <div className="card p-4">
        {loading ? (
          <div className="space-y-2 py-4">
            {[1, 2, 3].map((i) => <div key={i} className="h-12 animate-pulse rounded-lg bg-slate-100" />)}
          </div>
        ) : (
          <ReferidoTable
            referidos={paginaReferidos}
            onEdit={openEdit}
            onDelete={setDeleteId}
            onHistorial={setHistorialReferido}
            selectedIds={selectedIds}
            onToggleSelect={toggleSelect}
            onToggleSelectAll={toggleSelectAll}
          />
        )}

        {!loading && referidos.length > 0 && (
          <div className="flex flex-col gap-3 border-t border-slate-100 pt-4 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex items-center gap-1">
              <button
                className="btn-ghost !px-2 !py-1.5"
                onClick={() => setPage(1)}
                disabled={paginaActual <= 1}
                aria-label="Primera página"
              >
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" width="16" height="16">
                  <path d="M18 17l-5-5 5-5M11 17l-5-5 5-5" strokeLinecap="round" strokeLinejoin="round" />
                </svg>
              </button>
              <button
                className="btn-ghost !px-2 !py-1.5"
                onClick={() => setPage((p) => Math.max(1, p - 1))}
                disabled={paginaActual <= 1}
                aria-label="Página anterior"
              >
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" width="16" height="16">
                  <path d="M15 18l-6-6 6-6" strokeLinecap="round" strokeLinejoin="round" />
                </svg>
              </button>
              <span className="px-2 text-sm text-slate-500">Página {paginaActual} de {totalPages}</span>
              <button
                className="btn-ghost !px-2 !py-1.5"
                onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                disabled={paginaActual >= totalPages}
                aria-label="Página siguiente"
              >
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" width="16" height="16">
                  <path d="M9 18l6-6-6-6" strokeLinecap="round" strokeLinejoin="round" />
                </svg>
              </button>
              <button
                className="btn-ghost !px-2 !py-1.5"
                onClick={() => setPage(totalPages)}
                disabled={paginaActual >= totalPages}
                aria-label="Última página"
              >
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" width="16" height="16">
                  <path d="M6 17l5-5-5-5M13 17l5-5-5-5" strokeLinecap="round" strokeLinejoin="round" />
                </svg>
              </button>
            </div>

            <label className="flex items-center gap-2 text-sm text-slate-500">
              Registros por página
              <input
                type="number"
                min={1}
                value={pageSize}
                onChange={(e) => handlePageSizeChange(Number(e.target.value))}
                className="field-input w-20"
              />
            </label>
          </div>
        )}
      </div>

      <Modal open={modalOpen} onClose={() => setModalOpen(false)} title={editingId ? "Editar referido" : "Nuevo referido"} widthClass="max-w-3xl">
        {catalogos.loading ? (
          <p className="py-10 text-center text-sm text-slate-400">Cargando catálogos...</p>
        ) : (
          <ReferidoForm
            catalogos={catalogos}
            lideres={lideres}
            referidoId={editingId}
            defaultLiderId={liderFilter ? Number(liderFilter) : undefined}
            onSaved={handleSaved}
            onCancel={() => setModalOpen(false)}
          />
        )}
      </Modal>

      <HistorialReferidoModal referido={historialReferido} onClose={() => setHistorialReferido(null)} />

      <ConfirmDialog
        open={deleteId != null}
        title="Eliminar referido"
        message="¿Está seguro de eliminar este referido? Esta acción no se puede deshacer."
        confirmLabel="Eliminar"
        danger
        onConfirm={confirmDelete}
        onCancel={() => setDeleteId(null)}
      />
    </div>
  );
}

export default function ReferidosPage() {
  return (
    <Suspense fallback={null}>
      <ReferidosContent />
    </Suspense>
  );
}
