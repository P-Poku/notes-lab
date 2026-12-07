"use client";

import { useActionState } from "react";

import { createNoteAction, type ActionState } from "@/app/notes/actions";
import { Button } from "@/components/ui/button";

export function NewNoteButton() {
  const [state, action, pending] = useActionState<ActionState>(
    createNoteAction,
    {},
  );

  return (
    <form action={action} className="space-y-2">
      <Button type="submit" size="sm" className="w-full" disabled={pending}>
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
