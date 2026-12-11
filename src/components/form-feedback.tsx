import { AlertTriangle, CheckCircle2 } from "lucide-react";

import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import type { ActionState } from "@/lib/form-state";

export function FormFeedback({
  state,
}: {
  state: Pick<ActionState, "status" | "message">;
}) {
  if (state.status === "idle" || !state.message) {
    return null;
  }

  if (state.status === "success") {
    return (
      <div className="flex items-start gap-2.5 rounded-xl border border-blue-300/70 bg-blue-50 px-4 py-3 text-sm text-blue-800">
        <CheckCircle2 className="mt-0.5 size-4 shrink-0" />
        <p className="font-medium">{state.message}</p>
      </div>
    );
  }

  return (
    <Alert variant="destructive">
      <AlertTriangle />
      <AlertTitle>Tindakan belum dapat diproses</AlertTitle>
      <AlertDescription>{state.message}</AlertDescription>
    </Alert>
  );
}
