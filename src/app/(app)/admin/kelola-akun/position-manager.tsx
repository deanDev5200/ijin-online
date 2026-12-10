"use client";

import { useActionState } from "react";
import { useFormStatus } from "react-dom";
import { Loader2, Plus, Save } from "lucide-react";

import { FormFeedback } from "@/components/form-feedback";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { INITIAL_ACTION_STATE, type ActionState } from "@/lib/form-state";

import { createStaffPositionAction, toggleStaffPositionAction } from "./actions";

function Submit() {
  const { pending } = useFormStatus();
  return (
    <Button type="submit" size="sm" disabled={pending}>
      {pending ? <><Loader2 className="animate-spin" />Menyimpan...</> : <><Plus />Tambah jabatan</>}
    </Button>
  );
}

export function PositionManager({
  positions,
}: {
  positions: { id: string; name: string; isActive: boolean }[];
}) {
  const [state, formAction] = useActionState<ActionState, FormData>(
    createStaffPositionAction,
    INITIAL_ACTION_STATE,
  );

  return (
    <div className="space-y-4">
      <form action={formAction} className="flex flex-col gap-3 sm:flex-row sm:items-end">
        <div className="min-w-0 flex-1 space-y-1.5">
          <Label htmlFor="position-name">Nama jabatan baru</Label>
          <Input id="position-name" name="name" placeholder="cth. Matta Pitta" maxLength={60} required />
        </div>
        <Submit />
      </form>
      <FormFeedback state={state} />

      <div className="space-y-2">
        {positions.length === 0 ? (
          <p className="text-sm text-muted-foreground">Belum ada jabatan.</p>
        ) : (
          positions.map((pos) => (
            <div key={pos.id} className="flex items-center justify-between gap-3 rounded-lg border bg-background px-3 py-2">
              <div className="flex min-w-0 items-center gap-2">
                <span className="truncate text-sm font-medium">{pos.name}</span>
                <Badge variant="outline" className={pos.isActive ? "border-primary/30 bg-primary/10 text-[10px] text-primary" : "text-[10px] text-muted-foreground"}>
                  {pos.isActive ? "Aktif" : "Nonaktif"}
                </Badge>
              </div>
              <form action={toggleStaffPositionAction}>
                <input type="hidden" name="positionId" value={pos.id} />
                <input type="hidden" name="isActive" value={pos.isActive ? "false" : "true"} />
                <Button type="submit" variant="ghost" size="sm">
                  <Save className="size-3.5" />
                  {pos.isActive ? "Nonaktifkan" : "Aktifkan"}
                </Button>
              </form>
            </div>
          ))
        )}
      </div>
      <p className="text-xs text-muted-foreground">
        Jabatan ini bisa dipilih saat mengelola akun tenaga pendidik. Matta Pitta ditentukan admin melalui jabatan.
      </p>
    </div>
  );
}
