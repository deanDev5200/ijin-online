"use client";

import { useActionState } from "react";
import { useFormStatus } from "react-dom";
import { Loader2, Trash2 } from "lucide-react";

import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { INITIAL_ACTION_STATE } from "@/lib/form-state";

import { deletePermissionRequestAction } from "./actions";

function SubmitButton() {
  const { pending } = useFormStatus();

  return (
    <Button
      type="submit"
      variant="outline"
      size="sm"
      className="border-destructive/30 text-destructive hover:bg-destructive/10 hover:text-destructive"
      disabled={pending}
    >
      {pending ? (
        <>
          <Loader2 className="animate-spin" />
          Menghapus...
        </>
      ) : (
        <>
          <Trash2 />
          Hapus dari riwayat
        </>
      )}
    </Button>
  );
}

export function DeleteRequestCard({ requestId }: { requestId: string }) {
  const [state, formAction] = useActionState(
    deletePermissionRequestAction,
    INITIAL_ACTION_STATE,
  );

  return (
    <Card className="border-destructive/25 bg-destructive/[0.02]">
      <CardHeader className="flex-row items-start gap-3">
        <div className="flex size-9 shrink-0 items-center justify-center rounded-xl bg-destructive/10 text-destructive">
          <Trash2 className="size-4" />
        </div>
        <div className="min-w-0 flex-1 space-y-1">
          <CardTitle className="text-base">Hapus riwayat izin</CardTitle>
          <CardDescription>
            Pengajuan akan dihapus permanen dari riwayat Anda. Notifikasi yang
            terkait dengan pengajuan ini juga ikut terhapus.
          </CardDescription>
        </div>
      </CardHeader>
      <CardContent className="space-y-2">
        <form
          action={formAction}
          onSubmit={(event) => {
            if (
              !window.confirm(
                "Hapus riwayat izin ini secara permanen? Tindakan ini tidak dapat dibatalkan.",
              )
            ) {
              event.preventDefault();
            }
          }}
        >
          <input type="hidden" name="requestId" value={requestId} />
          <SubmitButton />
        </form>

        {state.status === "error" && state.message ? (
          <p className="text-xs text-destructive">{state.message}</p>
        ) : null}
      </CardContent>
    </Card>
  );
}
