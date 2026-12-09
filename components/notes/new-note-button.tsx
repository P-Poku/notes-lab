"use client";

import { Plus } from "lucide-react";
import { useActionState } from "react";

import { createNoteAction, type ActionState } from "@/app/notes/actions";
import { Button } from "@/components/ui/button";

export function NewNoteButton() {
  const [state, action, pending] = useActionState<ActionState>(
    createNoteAction,
    {},
  );

  return (
    <form action={action} className="flex flex-col items-end gap-2">
      <Button type="submit" size="sm" disabled={pending}>
        <Plus aria-hidden />
        {pending ? "Creating..." : "New note"}
      </Button>
      {state.error && (
        <p role="alert" className="text-xs text-destructive">
          {state.error}
        </p>
      )}
    </form>
  );
}
