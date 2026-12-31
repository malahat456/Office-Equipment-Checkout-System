
"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { Loader2, LogOut, Package } from "lucide-react";
import { isSessionValid, logoutUser } from "@/lib/api";
import { useStoredUser } from "@/lib/session";

export default function EmployeeLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const router = useRouter();
  const authorized = useStoredUser()?.role === "employee";
  const [loggingOut, setLoggingOut] = useState(false);
  const [logoutError, setLogoutError] = useState("");

  useEffect(() => {
    const token = localStorage.getItem("token");
    const savedUser = localStorage.getItem("user");

    if (!token || !savedUser) {
      router.replace("/?message=not-logged-in");
      return;
    }

    try {
      const user = JSON.parse(savedUser);

      if (user.role !== "employee") {
        router.replace("/");
        return;
      }

      // The login may have been revoked, for example by a password reset.
      void isSessionValid().then((valid) => {
        if (valid) return;
        localStorage.removeItem("token");
        localStorage.removeItem("user");
        router.replace("/?message=not-logged-in");
      });
    } catch {
      localStorage.removeItem("token");
      localStorage.removeItem("user");
      router.replace("/?message=not-logged-in");
    }
  }, [router]);

  const handleLogout = async () => {
    setLoggingOut(true);
    setLogoutError("");

    try {
      await logoutUser();
      router.replace("/?message=logout-success");
    } catch (error) {
      setLogoutError(
        error instanceof Error
          ? error.message
          : "Server logout failed. Please try again."
      );
      setLoggingOut(false);
    }
  };

  if (!authorized) {
    return (
      <main className="flex min-h-screen items-center justify-center bg-slate-50">
        <div className="flex items-center gap-3 text-slate-500">
          <Loader2 size={22} className="animate-spin" />
          Checking authentication...
        </div>
      </main>
    );
  }

  return (
    <div className="min-h-screen bg-slate-50">
      <header className="sticky top-0 z-50 border-b border-slate-200 bg-white/95 backdrop-blur">
        <div className="mx-auto flex max-w-7xl items-center justify-between px-5 py-4">
          <div className="flex items-center gap-3">
            <div className="rounded-xl bg-indigo-600 p-2.5 text-white">
              <Package size={22} />
            </div>

            <div>
              <h1 className="text-lg font-bold text-slate-900">
                EquipTrack
              </h1>
              <p className="text-xs text-slate-500">
                Employee Workspace
              </p>
            </div>
          </div>

          <button
            onClick={handleLogout}
            disabled={loggingOut}
            className="flex items-center gap-2 rounded-xl border border-red-200 bg-red-50 px-4 py-2.5 text-sm font-semibold text-red-600 transition-all hover:bg-red-100 disabled:cursor-not-allowed disabled:opacity-60"
          >
            {loggingOut ? (
              <Loader2 size={18} className="animate-spin" />
            ) : (
              <LogOut size={18} />
            )}
            {loggingOut ? "Logging out..." : "Logout"}
          </button>
        </div>
      </header>

      {logoutError && (
        <div
          role="alert"
          className="mx-auto mt-4 max-w-7xl rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700"
        >
          {logoutError}
        </div>
      )}

      {children}
    </div>
  );
}
