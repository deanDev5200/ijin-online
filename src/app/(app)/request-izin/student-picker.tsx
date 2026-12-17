"use client";

import { useMemo, useState } from "react";
import { Search, UsersRound, X } from "lucide-react";

import { Input } from "@/components/ui/input";

export type SelectableStudent = {
  id: string;
  fullName: string;
  nis: string | null;
  kelas: string | null;
  grha: string | null;
};

export function StudentPicker({
  students,
  requesterId,
  initialSelectedIds = [],
  requesterIncluded = true,
}: {
  students: SelectableStudent[];
  requesterId: string;
  initialSelectedIds?: string[];
  requesterIncluded?: boolean;
}) {
  const [query, setQuery] = useState("");
  const [selectedIds, setSelectedIds] = useState<string[]>(() =>
    initialSelectedIds.filter((id) => id !== requesterId),
  );
  const trimmedQuery = query.trim();
  const term = trimmedQuery.toLowerCase();

  const filteredStudents = useMemo(() => {
    if (!term) {
      return [];
    }

    return students.filter((student) =>
      [student.fullName, student.nis, student.kelas, student.grha].some(
        (value) => value?.toLowerCase().includes(term),
      ),
    );
  }, [students, term]);

  const selectedStudents = selectedIds
    .map((id) => students.find((student) => student.id === id))
    .filter((student): student is SelectableStudent => Boolean(student));

  function toggleStudent(studentId: string) {
    setSelectedIds((current) =>
      current.includes(studentId)
        ? current.filter((id) => id !== studentId)
        : [...current, studentId],
    );
  }

  return (
    <div className="space-y-3">
      <div className="relative">
        <Search className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground" />
        <Input
          id="student-search"
          value={query}
          onChange={(event) => setQuery(event.target.value)}
          placeholder="Cari nama, NIS, kelas, atau grha"
          aria-label="Cari siswa lain"
          className="h-10 pl-9"
        />
      </div>

      {selectedIds.map((studentId) => (
        <input
          key={studentId}
          type="hidden"
          name="studentIds"
          value={studentId}
        />
      ))}

      {students.length === 0 ? (
        <p className="rounded-lg border border-dashed px-3 py-6 text-center text-sm text-muted-foreground">
          Belum ada siswa lain yang dapat ditambahkan.
        </p>
      ) : (
        <>
          {trimmedQuery ? (
            <div className="max-h-72 divide-y overflow-y-auto rounded-xl border">
              {filteredStudents.length > 0 ? (
                filteredStudents.map((student) => {
                  const meta = [student.nis, student.kelas, student.grha]
                    .filter(Boolean)
                    .join(" · ");

                  return (
                    <label
                      key={student.id}
                      className="flex cursor-pointer items-start gap-3 p-3 transition-colors hover:bg-muted/50"
                    >
                      <input
                        type="checkbox"
                        value={student.id}
                        checked={selectedIds.includes(student.id)}
                        onChange={() => toggleStudent(student.id)}
                        className="mt-0.5 size-4 shrink-0 accent-primary"
                      />
                      <span className="min-w-0 flex-1">
                        <span className="block truncate text-sm font-medium">
                          {student.fullName}
                        </span>
                        <span className="block truncate text-xs text-muted-foreground">
                          {meta || "Data akademik belum lengkap"}
                        </span>
                      </span>
                    </label>
                  );
                })
              ) : (
                <p className="px-3 py-6 text-center text-sm text-muted-foreground">
                  Tidak ada siswa yang cocok dengan pencarian.
                </p>
              )}
            </div>
          ) : selectedStudents.length > 0 ? (
            <div className="flex flex-wrap gap-2 rounded-xl border border-dashed p-3">
              {selectedStudents.map((student) => (
                <button
                  key={student.id}
                  type="button"
                  onClick={() => toggleStudent(student.id)}
                  className="inline-flex items-center gap-1.5 rounded-full bg-primary/10 px-2.5 py-1 text-xs font-medium text-primary transition-colors hover:bg-primary/20"
                >
                  {student.fullName}
                  <X className="size-3" />
                  <span className="sr-only">Hapus pilihan {student.fullName}</span>
                </button>
              ))}
            </div>
          ) : (
            <div className="rounded-lg border border-dashed px-3 py-6 text-center text-sm text-muted-foreground">
              Cari nama, NIS, kelas, atau grha untuk menambahkan siswa.
            </div>
          )}

          {trimmedQuery || selectedStudents.length > 0 ? (
            <p className="flex items-center gap-1.5 text-xs text-muted-foreground">
              <UsersRound className="size-3.5" />
              {selectedIds.length} siswa dipilih.
              {requesterIncluded ? " Anda selalu tercantum sebagai pengaju." : ""}
            </p>
          ) : null}
        </>
      )}
    </div>
  );
}
