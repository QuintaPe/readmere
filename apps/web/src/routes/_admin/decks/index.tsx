import { Button } from "@/components/ui/button";
import { PageHeader } from "@/components/PageHeader";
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
import { useAdminDecks, LIMIT } from "./hooks/useAdminDecks";

export default function AdminDecksPage() {
  const { rows, total, search, page, setSearch, setPage, deleteDeck } =
    useAdminDecks();

  return (
    <div className="page page-wide space-y-8">
      <PageHeader eyebrow="Administración" title="Mazos" subtitle="Todos los mazos de flashcards de la plataforma" />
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
              "mazos",
              rows.map(
                ({
                  id,
                  name,
                  description,
                  wordCount,
                  createdAt,
                  ownerEmail,
                }) => ({
                  id,
                  nombre: name,
                  descripción: description,
                  palabras: wordCount,
                  usuario: ownerEmail,
                  creado: createdAt,
                }),
              ),
            )
          }
          placeholder="Buscar por nombre o usuario..."
        />
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="text-left">
                <th>Mazo</th>
                <th>Descripción</th>
                <th>Palabras</th>
                <th>Usuario</th>
                <th>Fecha</th>
                <th></th>
              </tr>
            </thead>
            <tbody>
              {rows.map((d) => (
                <tr key={d.id}>
                  <td className="py-2.5 pr-3">
                    <div className="flex items-center gap-2">
                      <span
                        className="h-3 w-3 rounded-full shrink-0"
                        style={{ backgroundColor: d.color }}
                      />
                      <span className="font-medium">{d.name}</span>
                    </div>
                  </td>
                  <td className="py-2.5 pr-3 text-muted-foreground max-w-[180px] truncate text-xs">
                    {d.description || "—"}
                  </td>
                  <td className="py-2.5 pr-3 text-sm font-medium">
                    {d.wordCount}
                  </td>
                  <td className="py-2.5 pr-3 text-xs font-mono text-muted-foreground">
                    {d.ownerEmail || "—"}
                  </td>
                  <td className="py-2.5 pr-3 text-xs text-muted-foreground">
                    {new Date(d.createdAt).toLocaleDateString("es-ES")}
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
                          <AlertDialogTitle>¿Eliminar mazo?</AlertDialogTitle>
                          <AlertDialogDescription>
                              Se eliminará <strong>{d.name}</strong> y todas sus
                              palabras asociadas.
                          </AlertDialogDescription>
                        </AlertDialogHeader>
                        <AlertDialogFooter>
                          <AlertDialogCancel>Cancelar</AlertDialogCancel>
                          <AlertDialogAction
                            className="bg-destructive hover:bg-destructive/90"
                            onClick={() => deleteDeck(d.id)}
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
              title={search ? "Sin resultados" : "No hay mazos"}
            >
              {search ? `Nada coincide con «${search}».` : null}
            </EmptyState>
          )}
        </div>
      </section>
    </div>
  );
}
