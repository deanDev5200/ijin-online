"use client";

import { useActionState } from "react";
import { useFormStatus } from "react-dom";
import { Loader2, Trash2 } from "lucide-react";

import { FormFeedback } from "@/components/form-feedback";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  INITIAL_ACCOUNT_ACTION_STATE,
  type AccountActionState,
} from "@/lib/accounts/form-state";

import { deleteAllNonAdminAccountsAction } from "./actions";

function SubmitButton() {
  const { pending } = useFormStatus();

  return (
    <Button type="submit" variant="destructive" disabled={pending}>
      {pending ? <Loader2 className="animate-spin" /> : <Trash2 />}
      {pending ? "Menghapus akun..." : "Hapus semua akun non-admin"}
    </Button>
  );
}

export function BulkDeleteAccountsForm() {
  const [state, formAction] = useActionState<AccountActionState, FormData>(
    deleteAllNonAdminAccountsAction,
    INITIAL_ACCOUNT_ACTION_STATE,
  );

  return (
    <form
      action={formAction}
      className="space-y-3"
      onSubmit={(event) => {
        if (
          !window.confirm(
            "Hapus permanen semua akun Siswa, Guru, dan Pegawai beserta data terkait? Akun Admin akan dipertahankan. Fitur ini tidak dapat digunakan lagi setelah berhasil.",
          )
        ) {
          event.preventDefault();
        }
      }}
    >
      <div className="space-y-1.5">
        <Label htmlFor="bulk-delete-confirmation">
          Ketik HAPUS SEMUA AKUN NON-ADMIN untuk konfirmasi
        </Label>
        <Input
          id="bulk-delete-confirmation"
          name="confirmation"
          autoComplete="off"
          required
        />
      </div>
      <FormFeedback state={state} />
      <SubmitButton />
    </form>
  );
}
