"use client";

import { useActionState, type ReactNode } from "react";
import { useFormStatus } from "react-dom";
import { CheckCircle2, Clock3, Loader2 } from "lucide-react";

import { FormFeedback } from "@/components/form-feedback";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import type { ActionState } from "@/lib/form-state";

import {
  endDispensationEarlyAction,
  extendDispensationAction,
} from "./actions";

const INITIAL_STATE: ActionState = { status: "idle" };

function SubmitButton({
  pendingLabel,
  children,
}: {
  pendingLabel: string;
  children: ReactNode;
}) {
  const { pending } = useFormStatus();

  return (
    <Button type="submit" disabled={pending}>
      {pending ? <Loader2 className="animate-spin" /> : null}
      {pending ? pendingLabel : children}
    </Button>
  );
}

export function StudentDispensationActions({
  requestId,
  endDate,
  endTime,
  canEnd,
  canExtend,
}: {
  requestId: string;
  endDate: string;
  endTime: string;
  canEnd: boolean;
  canExtend: boolean;
}) {
  const [endState, endAction] = useActionState(
    endDispensationEarlyAction,
    INITIAL_STATE,
  );
  const [extendState, extendAction] = useActionState(
    extendDispensationAction,
    INITIAL_STATE,
  );

  if (!canEnd && !canExtend) {
    return null;
  }

  return (
    <div className="space-y-4 rounded-xl border border-primary/20 bg-primary/5 p-4">
      <div>
        <h3 className="text-sm font-semibold">Kelola masa dispen</h3>
        <p className="mt-1 text-xs text-muted-foreground">
          Anda dapat mengakhiri dispen yang sedang berlangsung atau meminta
          perpanjangan melalui approval.
        </p>
      </div>

      {canEnd ? (
        <form
          action={endAction}
          className="space-y-2"
          onSubmit={(event) => {
            if (
              !window.confirm(
                "Akhiri dispen sekarang? Tindakan ini tidak dapat dibatalkan.",
              )
            ) {
              event.preventDefault();
            }
          }}
        >
          <input type="hidden" name="requestId" value={requestId} />
          <FormFeedback state={endState} />
          <SubmitButton pendingLabel="Mengakhiri...">
            <CheckCircle2 />
            Akhiri dispen sekarang
          </SubmitButton>
        </form>
      ) : null}

      {canExtend ? (
        <details className="rounded-lg border bg-background p-3">
          <summary className="flex cursor-pointer list-none items-center gap-2 text-sm font-medium [&::-webkit-details-marker]:hidden">
            <Clock3 className="size-4 text-primary" />
            Ajukan perpanjangan
          </summary>
          <form action={extendAction} className="mt-3 space-y-3">
            <input type="hidden" name="requestId" value={requestId} />
            <p className="text-xs text-muted-foreground">
              Permintaan perpanjangan akan menjalani kembali tahapan approval
              yang berlaku.
            </p>
            <div className="grid gap-3 sm:grid-cols-2">
              <div className="space-y-1.5">
                <Label htmlFor={`extension-date-${requestId}`}>
                  Tanggal selesai baru
                </Label>
                <Input
                  id={`extension-date-${requestId}`}
                  name="endDate"
                  type="date"
                  defaultValue={endDate}
                  required
                />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor={`extension-time-${requestId}`}>
                  Waktu selesai baru
                </Label>
                <Input
                  id={`extension-time-${requestId}`}
                  name="endTime"
                  type="time"
                  defaultValue={endTime}
                  required
                />
              </div>
            </div>
            <FormFeedback state={extendState} />
            <SubmitButton pendingLabel="Mengirim...">
              <Clock3 />
              Kirim permintaan perpanjangan
            </SubmitButton>
          </form>
        </details>
      ) : null}
    </div>
  );
}
