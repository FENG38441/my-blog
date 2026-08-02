"use client";

export const runtime = "edge";

export default function Error({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  return (
    <div className="min-h-[60vh] flex items-center justify-center">
      <div className="text-center">
        <h2 className="text-xl font-bold text-gray-900 mb-2">
          Something went wrong!
        </h2>
        <button
          onClick={() => reset()}
          className="text-primary hover:underline"
        >
          Try again
        </button>
      </div>
    </div>
  );
}
