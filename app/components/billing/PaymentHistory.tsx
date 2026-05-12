"use client";

import { useState, useEffect } from "react";
import { motion } from "framer-motion";

interface Invoice {
  id: string;
  amount: number;
  currency: string;
  status: string;
  plan: string;
  createdAt: string;
}

export function PaymentHistory() {
  const [invoices, setInvoices] = useState<Invoice[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetch("/api/invoices")
      .then((res) => res.json())
      .then((data) => {
        if (!data.error) setInvoices(data);
      })
      .catch(() => {})
      .finally(() => setLoading(false));
  }, []);

  if (loading) {
    return (
      <div className="flex items-center justify-center py-8">
        <span className="material-symbols-outlined animate-spin text-primary text-2xl">progress_activity</span>
      </div>
    );
  }

  if (invoices.length === 0) {
    return (
      <p className="text-sm text-on-surface-variant text-center py-4">No payment history yet.</p>
    );
  }

  return (
    <div className="space-y-3">
      {invoices.map((inv, index) => (
        <motion.div
          key={inv.id}
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: index * 0.05 }}
          className="flex items-center justify-between p-3 rounded-xl bg-surface-container/40 border border-white/[0.04]"
        >
          <div>
            <p className="text-sm font-medium text-on-surface capitalize">{inv.plan} Plan</p>
            <p className="text-xs text-on-surface-variant">
              {new Date(inv.createdAt).toLocaleDateString()}
            </p>
          </div>
          <div className="text-right">
            <p className="text-sm font-semibold text-on-surface">${inv.amount.toFixed(2)}</p>
            <span className="text-[10px] uppercase tracking-wider px-1.5 py-0.5 rounded-full bg-primary/10 text-primary font-semibold">
              {inv.status}
            </span>
          </div>
        </motion.div>
      ))}
    </div>
  );
}
