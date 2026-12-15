import { Badge } from "@/components/ui/badge";
import { PageHeader } from "@/components/PageHeader";
import { Button } from "@/components/ui/button";
import { EmptyState } from "@/components/EmptyState";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog";
import { TableControls } from "@/components/TableControls";
import { exportCsv } from "@/lib/csv";
import { Trash2 } from "lucide-react";
import { STATUS_VARIANTS, STATUS_LABELS } from "./constants";
import { useAdminWords, LIMIT } from "./hooks/useAdminWords";

export default function AdminWordsPage() {
  const { rows, total, search, page, setSearch, setPage, deleteWord } =
    useAdminWords();

  return (
    <div className="page page-wide space-y-8">
      <PageHeader eyebrow="Administración" title="Vocabulario" subtitle="Todas las palabras guardadas en la plataforma" />
      <section>
        <TableControls
          search={search}
          onSearch={setSearch}
          page={page}
          total={total}
          limit={LIMIT}
          onPage={setPage}
          onExport={() =>
            exportCsv(
              "vocabulario",
              rows.map(
                ({
                  id,
                  term,
                  translation,
                  language,
                  status,
                  createdAt,
                  ownerEmail,
                }) => ({
                  id,
                  término: term,
                  traducción: translation,
                  idioma: language,
                  estado: status,
                  usuario: ownerEmail,
                  creado: createdAt,
                }),
              ),
            )
          }
          placeholder="Buscar por término, traducción o usuario..."
        />
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="text-left">
                <th>Término</th>
                <th>Traducción</th>
                <th>Idioma</th>
                <th>Estado</th>
                <th>Usuario</th>
                <th>Fecha</th>
                <th></th>
              </tr>
            </thead>
            <tbody>
              {rows.map((w) => (
                <tr key={w.id}>
                  <td className="py-2.5 pr-3 font-medium">{w.term}</td>
                  <td className="py-2.5 pr-3 text-muted-foreground">
                    {w.translation || "—"}
                  </td>
                  <td className="py-2.5 pr-3 uppercase text-xs text-muted-foreground">
                    {w.language}
                  </td>
                  <td className="py-2.5 pr-3">
                    <Badge
                      variant={STATUS_VARIANTS[w.status]}
                      className="text-xs"
                    >
                      {STATUS_LABELS[w.status] || w.status}
                    </Badge>
                  </td>
                  <td className="py-2.5 pr-3 text-xs font-mono text-muted-foreground">
                    {w.ownerEmail || "—"}
                  </td>
                  <td className="py-2.5 pr-3 text-xs text-muted-foreground">
                    {new Date(w.createdAt).toLocaleDateString("es-ES")}
                  </td>
                  <td className="py-2.5">
                    <AlertDialog>
                      <AlertDialogTrigger asChild>
                        <Button
                          size="sm"
                          variant="ghost"
                          className="h-7 w-7 p-0 text-destructive hover:bg-destructive/10"
                          aria-label="Eliminar"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </Button>
                      </AlertDialogTrigger>
                      <AlertDialogContent>
                        <AlertDialogHeader>
                          <AlertDialogTitle>
                              ¿Eliminar palabra?
                          </AlertDialogTitle>
                          <AlertDialogDescription>
                              Se eliminará <strong>{w.term}</strong>{" "}
                              permanentemente.
                          </AlertDialogDescription>
                        </AlertDialogHeader>
                        <AlertDialogFooter>
                          <AlertDialogCancel>Cancelar</AlertDialogCancel>
                          <AlertDialogAction
                            className="bg-destructive hover:bg-destructive/90"
                            onClick={() => deleteWord(w.id)}
                          >
                              Eliminar
                          </AlertDialogAction>
                        </AlertDialogFooter>
                      </AlertDialogContent>
                    </AlertDialog>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
          {rows.length === 0 && (
            <EmptyState
              variant="plain"
              className="py-10 sm:py-12"
              title={search ? "Sin resultados" : "No hay palabras"}
            >
              {search ? `Nada coincide con «${search}».` : null}
            </EmptyState>
          )}
        </div>
      </section>
    </div>
  );
}
