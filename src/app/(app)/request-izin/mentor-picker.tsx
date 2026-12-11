"use client";

import { useMemo, useState } from "react";
import { Search, UserRoundCheck, X } from "lucide-react";

import { Input } from "@/components/ui/input";

export type SelectableMentor = {
  id: string;
  fullName: string;
  role: string;
  positions: string[];
};

export function MentorPicker({
  mentors,
  name,
  initialMentorId = "",
  placeholder,
  emptyHint,
}: {
  mentors: SelectableMentor[];
  name: string;
  initialMentorId?: string;
  placeholder: string;
  emptyHint: string;
}) {
  const [query, setQuery] = useState("");
  const [selectedId, setSelectedId] = useState(initialMentorId);
  const trimmedQuery = query.trim();
  const term = trimmedQuery.toLowerCase();

  const filteredMentors = useMemo(() => {
    if (!term) {
      return [];
    }

    return mentors
      .filter((mentor) => mentor.fullName.toLowerCase().includes(term))
      .slice(0, 30);
  }, [mentors, term]);

  const selectedMentor =
    mentors.find((mentor) => mentor.id === selectedId) ?? null;

  function selectMentor(mentorId: string) {
    setSelectedId(mentorId);
    setQuery("");
  }

  return (
    <div className="space-y-3">
      <input type="hidden" name={name} value={selectedId} />

      {selectedMentor ? (
        <div className="flex items-center justify-between gap-3 rounded-xl border border-primary/25 bg-primary/5 px-3 py-2.5">
          <span className="flex min-w-0 items-center gap-2">
            <UserRoundCheck className="size-4 shrink-0 text-primary" />
            <span className="truncate text-sm font-medium">
              {selectedMentor.fullName}
            </span>
          </span>
          <button
            type="button"
            onClick={() => setSelectedId("")}
            className="inline-flex size-7 shrink-0 items-center justify-center rounded-full text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
            aria-label={`Hapus pilihan ${selectedMentor.fullName}`}
          >
            <X className="size-4" />
          </button>
        </div>
      ) : (
        <div className="relative">
          <Search className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground" />
          <Input
            id={`${name}-search`}
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            placeholder={placeholder}
            aria-label={placeholder}
            autoComplete="off"
            className="h-10 pl-9"
          />
        </div>
      )}

      {mentors.length === 0 ? (
        <p className="rounded-lg border border-dashed px-3 py-6 text-center text-sm text-muted-foreground">
          {emptyHint}
        </p>
      ) : selectedMentor ? null : trimmedQuery ? (
        <div className="max-h-64 divide-y overflow-y-auto rounded-xl border">
          {filteredMentors.length > 0 ? (
            filteredMentors.map((mentor) => (
              <button
                key={mentor.id}
                type="button"
                onClick={() => selectMentor(mentor.id)}
                className="flex w-full items-center gap-3 p-3 text-left transition-colors hover:bg-muted/50"
              >
                <span className="flex size-8 shrink-0 items-center justify-center rounded-full bg-primary/10 text-xs font-semibold text-primary">
                  {mentor.fullName
                    .split(/\s+/)
                    .filter(Boolean)
                    .slice(0, 2)
                    .map((part) => part.charAt(0).toUpperCase())
                    .join("")}
                </span>
                <span className="min-w-0 flex-1 truncate text-sm font-medium">
                  {mentor.fullName}
                </span>
              </button>
            ))
          ) : (
            <p className="px-3 py-6 text-center text-sm text-muted-foreground">
              Tidak ada nama yang cocok dengan pencarian.
            </p>
          )}
        </div>
      ) : (
        <p className="rounded-lg border border-dashed px-3 py-6 text-center text-sm text-muted-foreground">
          Ketik nama untuk mencari, lalu pilih dari hasil pencarian.
        </p>
      )}
    </div>
  );
}
