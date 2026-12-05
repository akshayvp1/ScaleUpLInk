import type { ReactNode } from "react";
import { motion } from "framer-motion";

import { AuthLayout } from "./AuthLayout";
import { AuthHeader } from "./AuthHeader";

interface AuthCardProps {
  icon: ReactNode;
  title: string;
  description: string;
  children: ReactNode;
}

/** Standard auth page frame: layout, animated column and header. */
export function AuthCard({ icon, title, description, children }: AuthCardProps) {
  return (
    <AuthLayout>
      <motion.div initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.35 }} className="space-y-6">
        <AuthHeader icon={icon} title={title} description={description} />
        {children}
      </motion.div>
    </AuthLayout>
  );
}
