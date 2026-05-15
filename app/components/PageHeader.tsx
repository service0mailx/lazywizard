import { motion } from "framer-motion";

type Variant =
  | "violet"
  | "pink"
  | "amber"
  | "emerald"
  | "cyan"
  | "red"
  | "blue"
  | "teal";

const variantMap: Record<Variant, {
  from: string;
  to: string;
  icon: string;
  border: string;
  blur: string;
}> = {
  violet: {
    from: "from-violet-500/20",
    to: "to-blue-600/20",
    icon: "text-violet-400",
    border: "border-violet-500/20",
    blur: "bg-violet-500",
  },
  pink: {
    from: "from-pink-500/20",
    to: "to-rose-600/20",
    icon: "text-pink-400",
    border: "border-pink-500/20",
    blur: "bg-pink-500",
  },
  amber: {
    from: "from-amber-500/20",
    to: "to-orange-600/20",
    icon: "text-amber-400",
    border: "border-amber-500/20",
    blur: "bg-amber-500",
  },
  emerald: {
    from: "from-emerald-500/20",
    to: "to-teal-600/20",
    icon: "text-emerald-400",
    border: "border-emerald-500/20",
    blur: "bg-emerald-500",
  },
  cyan: {
    from: "from-cyan-500/20",
    to: "to-blue-600/20",
    icon: "text-cyan-400",
    border: "border-cyan-500/20",
    blur: "bg-cyan-500",
  },
  red: {
    from: "from-red-500/20",
    to: "to-orange-600/20",
    icon: "text-red-400",
    border: "border-red-500/20",
    blur: "bg-red-500",
  },
  blue: {
    from: "from-blue-500/20",
    to: "to-indigo-600/20",
    icon: "text-blue-400",
    border: "border-blue-500/20",
    blur: "bg-blue-500",
  },
  teal: {
    from: "from-teal-500/20",
    to: "to-green-600/20",
    icon: "text-teal-400",
    border: "border-teal-500/20",
    blur: "bg-teal-500",
  },
};

interface PageHeaderProps {
  icon: string;
  title: string;
  subtitle: string;
  variant?: Variant;
  fill?: boolean;
}

export function PageHeader({
  icon,
  title,
  subtitle,
  variant = "violet",
  fill = false,
}: PageHeaderProps) {
  const v = variantMap[variant];
  return (
    <motion.header
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      className="text-center mb-8"
    >
      <div
        className={`w-16 h-16 rounded-2xl bg-gradient-to-br ${v.from} ${v.to} ${v.border} flex items-center justify-center mx-auto mb-4 relative`}
      >
        <div className={`absolute inset-0 ${v.blur} rounded-2xl blur-xl opacity-10`} />
        <span
          className={`material-symbols-outlined ${v.icon} text-3xl relative`}
          style={fill ? { fontVariationSettings: "'FILL' 1" } : undefined}
        >
          {icon}
        </span>
      </div>
      <h1 className="font-[family-name:var(--font-space-grotesk)] text-3xl md:text-4xl font-bold text-on-surface mb-2">
        {title}
      </h1>
      <p className="text-on-surface-variant max-w-md mx-auto">{subtitle}</p>
    </motion.header>
  );
}
