import { Plus } from "lucide-react";
import type { ReactNode } from "react";
import { Link } from "react-router-dom";

type FabProps = {
  to: string;
  label?: string;
  icon?: ReactNode;
};

export function Fab({ to, label = "Добавить слово", icon }: FabProps) {
  return (
    <Link
      to={to}
      className="fixed bottom-[max(1rem,env(safe-area-inset-bottom))] right-[max(1rem,env(safe-area-inset-right))] z-40 flex h-14 w-14 items-center justify-center rounded-full bg-accent text-white shadow-lg shadow-accent/30 ring-2 ring-white/20 transition hover:brightness-110 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent active:scale-95 dark:ring-black/20"
      aria-label={label}
    >
      {icon ?? <Plus className="h-7 w-7" aria-hidden />}
    </Link>
  );
}
