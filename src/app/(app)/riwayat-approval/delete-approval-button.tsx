"use client";

import { useActionState } from "react";
import { Loader2, Trash2 } from "lucide-react";

import { Button } from "@/components/ui/button";
import { INITIAL_ACTION_STATE, type ActionState } from "@/lib/form-state";

import { deleteApprovalHistoryAction } from "./actions";

export function DeleteApprovalButton({ approvalId }: { approvalId: string }) {
  const [state, formAction, pending] = useActionState<ActionState, FormData>(
    deleteApprovalHistoryAction,
    INITIAL_ACTION_STATE,
  );

  return (
    <form action={formAction}>
      <input type="hidden" name="approvalId" value={approvalId} />
      <Button
        type="submit"
        variant="ghost"
        size="sm"
        disabled={pending}
        className="h-8 text-muted-foreground hover:text-destructive"
        aria-label="Hapus riwayat"
        title="Hapus riwayat"
      >
        {pending ? (
          <Loader2 className="size-3.5 animate-spin" />
        ) : (
          <Trash2 className="size-3.5" />
        )}
        <span className="hidden sm:inline">Hapus</span>
      </Button>
      {state.status === "error" ? (
        <p className="mt-1 text-[11px] text-destructive">{state.message}</p>
      ) : null}
    </form>
  );
}
