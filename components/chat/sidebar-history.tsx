"use client";

import { isToday, isYesterday, subMonths, subWeeks } from "date-fns";
import { usePathname, useRouter } from "next/navigation";
import { useCallback, useEffect, useMemo, useState } from "react";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import {
  SidebarGroup,
  SidebarGroupContent,
  SidebarGroupLabel,
  SidebarMenu,
  useSidebar,
} from "@/components/ui/sidebar";
import type { Chat } from "@/lib/db/schema";
import { ChatItem } from "./sidebar-history-item";
import { toast } from "sonner";

type LocalUser = {
  email: string;
  id: string;
  image?: string | null;
  name?: string | null;
};

type GroupedChats = {
  today: Chat[];
  yesterday: Chat[];
  lastWeek: Chat[];
  lastMonth: Chat[];
  older: Chat[];
};

export type ChatHistory = {
  chats: Chat[];
  hasMore: boolean;
};

export const LOCAL_CHAT_HISTORY_KEY = "chatbot:chat-history";

export function getChatHistoryPaginationKey() {
  return LOCAL_CHAT_HISTORY_KEY;
}

function readLocalHistory(): Chat[] {
  if (typeof window === "undefined") return [];
  try {
    return JSON.parse(localStorage.getItem(LOCAL_CHAT_HISTORY_KEY) ?? "[]");
  } catch {
    return [];
  }
}

function writeLocalHistory(chats: Chat[]) {
  localStorage.setItem(LOCAL_CHAT_HISTORY_KEY, JSON.stringify(chats));
  window.dispatchEvent(new Event("chatbot:history-updated"));
}

const groupChatsByDate = (chats: Chat[]): GroupedChats => {
  const now = new Date();
  const oneWeekAgo = subWeeks(now, 1);
  const oneMonthAgo = subMonths(now, 1);

  return chats.reduce(
    (groups, chat) => {
      const chatDate = new Date(chat.createdAt);

      if (isToday(chatDate)) {
        groups.today.push(chat);
      } else if (isYesterday(chatDate)) {
        groups.yesterday.push(chat);
      } else if (chatDate > oneWeekAgo) {
        groups.lastWeek.push(chat);
      } else if (chatDate > oneMonthAgo) {
        groups.lastMonth.push(chat);
      } else {
        groups.older.push(chat);
      }

      return groups;
    },
    {
      lastMonth: [],
      lastWeek: [],
      older: [],
      today: [],
      yesterday: [],
    } as GroupedChats,
  );
};

export function SidebarHistory({ user }: { user: LocalUser | undefined }) {
  const { setOpenMobile } = useSidebar();
  const pathname = usePathname();
  const router = useRouter();
  const id = pathname?.startsWith("/chat/") ? pathname.split("/")[2] : null;
  const [chats, setChats] = useState<Chat[]>([]);
  const [deleteId, setDeleteId] = useState<string | null>(null);
  const [showDeleteDialog, setShowDeleteDialog] = useState(false);

  useEffect(() => {
    const refresh = () => setChats(readLocalHistory());
    refresh();
    window.addEventListener("storage", refresh);
    window.addEventListener("chatbot:history-updated", refresh);
    return () => {
      window.removeEventListener("storage", refresh);
      window.removeEventListener("chatbot:history-updated", refresh);
    };
  }, []);

  const groupedChats = useMemo(() => groupChatsByDate(chats), [chats]);
  const hasEmptyChatHistory = chats.length === 0;

  const handleDelete = useCallback(() => {
    const chatToDelete = deleteId;
    const isCurrentChat = pathname === `/chat/${chatToDelete}`;

    setShowDeleteDialog(false);

    if (isCurrentChat) {
      router.replace("/");
    }

    if (chatToDelete) {
      const nextChats = readLocalHistory().filter((chat) => chat.id !== chatToDelete);
      writeLocalHistory(nextChats);
      localStorage.removeItem(`chatbot:messages:${chatToDelete}`);
      setChats(nextChats);
    }

    toast.success("Chat deleted");
  }, [deleteId, pathname, router]);

  const handleShowDeleteDialog = useCallback((chatId: string) => {
    setDeleteId(chatId);
    setShowDeleteDialog(true);
  }, []);

  if (!user) {
    return null;
  }

  if (hasEmptyChatHistory) {
    return (
      <SidebarGroup className="group-data-[collapsible=icon]:hidden">
        <SidebarGroupLabel className="text-[10px] font-semibold uppercase tracking-[0.12em] text-sidebar-foreground/70">
          History
        </SidebarGroupLabel>
        <SidebarGroupContent>
          <div className="flex w-full flex-row items-center justify-center gap-2 px-2 text-[13px] text-sidebar-foreground/60">
            Your conversations will appear here once you start chatting!
          </div>
        </SidebarGroupContent>
      </SidebarGroup>
    );
  }

  const sections: Array<[string, Chat[]]> = [
    ["Today", groupedChats.today],
    ["Yesterday", groupedChats.yesterday],
    ["Last 7 days", groupedChats.lastWeek],
    ["Last 30 days", groupedChats.lastMonth],
    ["Older", groupedChats.older],
  ];

  return (
    <>
      <SidebarGroup className="group-data-[collapsible=icon]:hidden">
        <SidebarGroupLabel className="text-[10px] font-semibold uppercase tracking-[0.12em] text-sidebar-foreground/70">
          History
        </SidebarGroupLabel>
        <SidebarGroupContent>
          <SidebarMenu>
            <div className="flex flex-col gap-4">
              {sections.map(([label, sectionChats]) =>
                sectionChats.length > 0 ? (
                  <div key={label}>
                    <div className="px-2 py-1 text-[10px] font-semibold uppercase tracking-[0.12em] text-sidebar-foreground/70">
                      {label}
                    </div>
                    {sectionChats.map((chat) => (
                      <ChatItem
                        chat={chat}
                        isActive={chat.id === id}
                        key={chat.id}
                        onDelete={handleShowDeleteDialog}
                        setOpenMobile={setOpenMobile}
                      />
                    ))}
                  </div>
                ) : null,
              )}
            </div>
          </SidebarMenu>
        </SidebarGroupContent>
      </SidebarGroup>

      <AlertDialog onOpenChange={setShowDeleteDialog} open={showDeleteDialog}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Are you absolutely sure?</AlertDialogTitle>
            <AlertDialogDescription>
              This action cannot be undone. This will permanently delete your
              chat from localStorage.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction onClick={handleDelete}>
              Continue
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </>
  );
}
