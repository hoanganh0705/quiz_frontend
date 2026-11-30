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
      <header className="space-y-2 text-center">
        <div className="inline-flex items-center gap-1.5 font-mono text-xs font-medium uppercase tracking-wider text-primary">
          <HelpCircle className="h-3.5 w-3.5" aria-hidden="true" />
          <span>Help &amp; Documentation</span>
        </div>
        <h1 className="text-2xl md:text-3xl font-bold tracking-tight text-foreground">
          Support Center
        </h1>
        <p className="mx-auto max-w-2xl text-sm sm:text-base text-muted-foreground">
          Find answers to common questions, explore platform guides, or get in
          touch with our team.
        </p>
      </header>

      <div className="pb-12">
        <Tabs
          value={activeTab}
          onValueChange={setActiveTab}
          className="w-full space-y-6"
        >
          <div className="flex justify-center sm:justify-start">
            <TabsList className="inline-flex w-full justify-start gap-1 rounded-lg border border-border/40 bg-muted/60 p-1 sm:w-auto sm:justify-center">
              <TabsTrigger
                value="faq"
                className="gap-2 px-3.5 py-1.5 text-xs font-medium sm:text-sm"
              >
                <HelpCircle
                  className="h-3.5 w-3.5 shrink-0 opacity-70"
                  aria-hidden="true"
                />
                <span>Frequently Asked Questions</span>
              </TabsTrigger>
              <TabsTrigger
                value="contact"
                className="gap-2 px-3.5 py-1.5 text-xs font-medium sm:text-sm"
              >
                <MessageSquare
                  className="h-3.5 w-3.5 shrink-0 opacity-70"
                  aria-hidden="true"
                />
                <span>Contact Support</span>
              </TabsTrigger>
              <TabsTrigger
                value="knowledge"
                className="gap-2 px-3.5 py-1.5 text-xs font-medium sm:text-sm"
              >
                <BookOpen
                  className="h-3.5 w-3.5 shrink-0 opacity-70"
                  aria-hidden="true"
                />
                <span>Knowledge Base</span>
              </TabsTrigger>
            </TabsList>
          </div>

          <div className="grid grid-cols-1 gap-8 lg:grid-cols-4">
            <div className="lg:col-span-1">
              {activeTab === "contact" ? (
                <SupportContactInfo />
              ) : (
                <HelpCategories
                  activeCategory={activeCategory}
                  onCategoryChange={setActiveCategory}
                />
              )}
            </div>

            <div className="lg:col-span-3">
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
