"use client";

import { useState } from "react";

import { BookOpen, HelpCircle, MessageSquare } from "lucide-react";

import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/Tabs";

import { PAGE_CONTAINER_CLASS } from "@/shared/layout/constants";

import { ContactForm } from "./ContactForm";
import { FAQSection } from "./FAQSection";
import { HelpCategories } from "./HelpCategories";
import { KnowledgeBase } from "./KnowledgeBase";
import { SupportContactInfo } from "./SupportContactInfo";

export function SupportCenter() {
  const [activeCategory, setActiveCategory] = useState("all");
  const [activeTab, setActiveTab] = useState("faq");

  return (
    <main className={`${PAGE_CONTAINER_CLASS} space-y-8`}>
      <header className="space-y-2 border-b-2 border-border pb-6">
        <div className="inline-flex items-center gap-1.5 rounded-full border-2 border-border bg-brutal-yellow px-3 py-0.5 font-mono text-xs font-extrabold uppercase tracking-wider text-sidebar-accent-foreground">
          <HelpCircle className="h-3.5 w-3.5 stroke-[2.5]" aria-hidden="true" />
          <span>Help &amp; Documentation</span>
        </div>
        <h1 className="text-2xl md:text-3xl font-bold tracking-tight text-foreground">
          Support Center
        </h1>
        <p className="max-w-2xl text-sm sm:text-base text-muted-foreground">
          Browse frequently asked questions, read guides, or reach out to our
          team directly.
        </p>
      </header>

      <div className="pb-12">
        <Tabs
          value={activeTab}
          onValueChange={setActiveTab}
          className="w-full space-y-6"
        >
          <div className="flex justify-start">
            <TabsList className="inline-flex h-auto w-full max-w-full justify-start gap-1.5 overflow-x-auto scrollbar-none rounded-2xl border-2 border-border bg-muted p-1.5 brutal-shadow-xs sm:w-auto">
              <TabsTrigger
                value="faq"
                className="h-10 shrink-0 gap-2 rounded-xl px-4 text-xs font-extrabold sm:text-sm data-[state=active]:border-border data-[state=active]:bg-brutal-yellow data-[state=active]:text-sidebar-accent-foreground data-[state=active]:brutal-shadow-xs"
              >
                <HelpCircle
                  className="h-4 w-4 shrink-0 stroke-[2.25]"
                  aria-hidden="true"
                />
                <span>Frequently Asked Questions</span>
              </TabsTrigger>
              <TabsTrigger
                value="contact"
                className="h-10 shrink-0 gap-2 rounded-xl px-4 text-xs font-extrabold sm:text-sm data-[state=active]:border-border data-[state=active]:bg-brutal-yellow data-[state=active]:text-sidebar-accent-foreground data-[state=active]:brutal-shadow-xs"
              >
                <MessageSquare
                  className="h-4 w-4 shrink-0 stroke-[2.25]"
                  aria-hidden="true"
                />
                <span>Contact Support</span>
              </TabsTrigger>
              <TabsTrigger
                value="knowledge"
                className="h-10 shrink-0 gap-2 rounded-xl px-4 text-xs font-extrabold sm:text-sm data-[state=active]:border-border data-[state=active]:bg-brutal-yellow data-[state=active]:text-sidebar-accent-foreground data-[state=active]:brutal-shadow-xs"
              >
                <BookOpen
                  className="h-4 w-4 shrink-0 stroke-[2.25]"
                  aria-hidden="true"
                />
                <span>Knowledge Base</span>
              </TabsTrigger>
            </TabsList>
          </div>

          <div className="grid grid-cols-1 gap-8 lg:grid-cols-[220px_minmax(0,1fr)] xl:grid-cols-[248px_minmax(0,1fr)]">
            <div className="min-w-0">
              {activeTab === "contact" ? (
                <SupportContactInfo />
              ) : (
                <HelpCategories
                  activeCategory={activeCategory}
                  onCategoryChange={setActiveCategory}
                />
              )}
            </div>

            <div className="min-w-0">
              <TabsContent value="faq" className="mt-0">
                <FAQSection category={activeCategory} />
              </TabsContent>
              <TabsContent value="contact" className="mt-0">
                <ContactForm category={activeCategory} />
              </TabsContent>
              <TabsContent value="knowledge" className="mt-0">
                <KnowledgeBase category={activeCategory} />
              </TabsContent>
            </div>
          </div>
        </Tabs>
      </div>
    </main>
  );
}
