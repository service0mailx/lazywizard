"use client";

import { useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import {
  Menu,
  X,
  MessageSquare,
  Plus,
  Trash2,
  Moon,
  Sun,
  ChevronDown,
  Sparkles,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Separator } from "@/components/ui/separator";
import { ScrollArea } from "@/components/ui/scroll-area";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { useTheme } from "next-themes";
import { useChatStore, models } from "../hooks/useChat";

interface SidebarProps {
  onNewChat: () => void;
}

export function Sidebar({ onNewChat }: SidebarProps) {
  const [isOpen, setIsOpen] = useState(false);
  const { selectedModel, setModel, clearMessages } = useChatStore();
  const { theme, setTheme } = useTheme();
  const currentModel = models.find((m) => m.id === selectedModel);

  return (
    <>
      {/* Mobile toggle */}
      <Button
        variant="ghost"
        size="icon"
        className="fixed top-4 left-4 z-50 lg:hidden"
        onClick={() => setIsOpen(!isOpen)}
      >
        {isOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
      </Button>

      <AnimatePresence>
        {(isOpen || typeof window !== "undefined") && (
          <motion.aside
            initial={{ x: -280 }}
            animate={{ x: 0 }}
            exit={{ x: -280 }}
            transition={{ type: "spring", stiffness: 300, damping: 30 }}
            className={`fixed inset-y-0 left-0 z-40 w-[280px] border-r bg-card/95 backdrop-blur supports-[backdrop-filter]:bg-card/60 flex flex-col ${
              isOpen ? "translate-x-0" : "-translate-x-full lg:translate-x-0"
            } transition-transform lg:static lg:translate-x-0`}
          >
            <div className="flex items-center gap-2 p-4">
              <Sparkles className="h-5 w-5 text-primary" />
              <span className="font-bold text-lg">Chat-API</span>
            </div>

            <Separator />

            <div className="p-4">
              <Button
                variant="outline"
                className="w-full justify-start gap-2"
                onClick={() => {
                  onNewChat();
                  setIsOpen(false);
                }}
              >
                <Plus className="h-4 w-4" />
                New Chat
              </Button>
            </div>

            <Separator />

            <div className="p-4 space-y-3">
              <label className="text-xs font-medium text-muted-foreground uppercase">
                Model
              </label>
              <DropdownMenu>
                <DropdownMenuTrigger asChild>
                  <Button variant="outline" className="w-full justify-between">
                    <span className="truncate">
                      {currentModel?.name || "Select model"}
                    </span>
                    <ChevronDown className="h-4 w-4 shrink-0" />
                  </Button>
                </DropdownMenuTrigger>
                <DropdownMenuContent className="w-[240px]">
                  {models.map((model) => (
                    <DropdownMenuItem
                      key={model.id}
                      onClick={() => setModel(model.id)}
                      className={
                        model.id === selectedModel ? "bg-accent" : ""
                      }
                    >
                      <div className="flex flex-col">
                        <span className="font-medium">{model.name}</span>
                        <span className="text-xs text-muted-foreground">
                          {model.provider}
                        </span>
                      </div>
                    </DropdownMenuItem>
                  ))}
                </DropdownMenuContent>
              </DropdownMenu>
            </div>

            <div className="flex-1" />

            <Separator />

            <div className="p-4 space-y-2">
              <Button
                variant="ghost"
                className="w-full justify-start gap-2"
                onClick={() => setTheme(theme === "dark" ? "light" : "dark")}
              >
                {theme === "dark" ? (
                  <>
                    <Sun className="h-4 w-4" />
                    Light mode
                  </>
                ) : (
                  <>
                    <Moon className="h-4 w-4" />
                    Dark mode
                  </>
                )}
              </Button>

              <Button
                variant="ghost"
                className="w-full justify-start gap-2 text-destructive"
                onClick={() => {
                  clearMessages();
                  setIsOpen(false);
                }}
              >
                <Trash2 className="h-4 w-4" />
                Clear all chats
              </Button>
            </div>
          </motion.aside>
        )}
      </AnimatePresence>

      {/* Mobile overlay */}
      {isOpen && (
        <div
          className="fixed inset-0 z-30 bg-black/50 lg:hidden"
          onClick={() => setIsOpen(false)}
        />
      )}
    </>
  );
}
