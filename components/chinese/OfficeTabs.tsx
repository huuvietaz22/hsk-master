"use client";

import { useState } from "react";
import { MessagesSquare, Speech } from "lucide-react";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import type { DialogueTurn, Example } from "@/lib/types";
import { OfficeDialogue } from "./OfficeDialogue";
import { OfficeRoleplay } from "./OfficeRoleplay";

export function OfficeTabs({ slug, lines, phrases }: { slug: string; lines: DialogueTurn[]; phrases: Example[] }) {
  const [tab, setTab] = useState("dialogue");
  return (
    <Tabs value={tab} onValueChange={setTab} className="gap-5">
      <TabsList aria-label="Cách luyện hội thoại" className="w-full rounded-xl group-data-horizontal/tabs:h-12 sm:max-w-sm">
        <TabsTrigger value="dialogue" className="rounded-lg text-[13px] sm:text-sm"><Speech /> Hội thoại</TabsTrigger>
        <TabsTrigger value="roleplay" className="rounded-lg text-[13px] sm:text-sm"><MessagesSquare /> Nhập vai AI</TabsTrigger>
      </TabsList>
      <TabsContent value="dialogue"><OfficeDialogue lines={lines} phrases={phrases} /></TabsContent>
      <TabsContent value="roleplay" keepMounted><OfficeRoleplay scenarioSlug={slug} lines={lines} active={tab === "roleplay"} /></TabsContent>
    </Tabs>
  );
}
