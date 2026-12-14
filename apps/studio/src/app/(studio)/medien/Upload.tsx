"use client";

import { useActionState, useRef, useState } from "react";
import { Feedback } from "@/components/Ui";
import { uploadAction } from "./actions";

/** Upload mit Drag-and-drop. Erlaubt: JPEG, PNG, WebP (25 MB), PDF (20 MB). */
export function Upload() {
  const [state, action, pending] = useActionState(uploadAction, {});
  const [over, setOver] = useState(false);
  const input = useRef<HTMLInputElement>(null);
  return (
    <form action={action}>
      <label
        htmlFor="files"
        onDragOver={(e) => {
          e.preventDefault();
          setOver(true);
        }}
        onDragLeave={() => setOver(false)}
        onDrop={(e) => {
          e.preventDefault();
          setOver(false);
          if (input.current) input.current.files = e.dataTransfer.files;
        }}
        className={`block cursor-pointer border-2 border-dashed p-6 text-center ${over ? "border-cyan bg-cyan-soft" : "border-platin bg-white"}`}
      >
        <b>Dateien hierher ziehen</b> oder klicken zum Auswählen
        <span className="block text-sm text-ink-muted">JPEG, PNG, WebP bis 25 MB · PDF bis 20 MB</span>
        <input ref={input} id="files" name="files" type="file" multiple accept="image/jpeg,image/png,image/webp,application/pdf" className="sr-only" />
      </label>
      <Feedback state={state} />
      <button className="btn mt-2" disabled={pending}>
        {pending ? "Wird hochgeladen …" : "Hochladen"}
      </button>
    </form>
  );
}
