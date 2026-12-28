"use client";
import { CircleAlert } from "lucide-react";

export default function ErrorPage({ reset }: { reset: () => void }) {
  return (
    <div className="wrap page message-page">
      <CircleAlert size={48} className="text-primary" />
      <h1>Couldn’t load this page</h1>
      <p>The service may be temporarily unavailable. Please try again.</p>
      <button type="button" className="btn btn-primary" onClick={() => reset()}>
        Try again
      </button>
    </div>
  );
}
