"use client";

import { signInAgain } from "../../../../sign-in-again";
import { useTranslations } from "next-intl";
import { useRef } from "react";
import { flushSync } from "react-dom";
import { groupRules, type Rule, type RuleGroup } from "@/lib/study/rules";
import { Button } from "@/ui/Button";
import { TextField } from "@/ui/Field";
import { FilterButton } from "@/ui/FilterButton";
import { Tag } from "@/ui/Tag";
import { useRuleSearch } from "./use-rule-search";

export function RuleList({
  certificationId,
  allRules,
  domains,
  tasks,
  ruleLocale,
}: {
  certificationId: string;
  allRules: Rule[];
  domains: { key: string; label: string }[];
  tasks: { code: string; label: string }[];
  /** Language of the rules. */
  ruleLocale: string;
}) {
  const t = useTranslations("RuleList");
  const { text, setText, domain, setDomain, rules, searching, problem, retry } = useRuleSearch(
    certificationId,
    allRules,
  );
  const status = useRef<HTMLParagraphElement>(null);
  const taskLabels = new Map(tasks.map(({ code, label }) => [code, label]));
  const domainLabels = new Map(domains.map(({ key, label }) => [key, label]));

  return (
    <>
      <search className="flex flex-wrap items-end gap-x-6 gap-y-3">
        <div className="flex-[1_1_17.5rem]">
          <TextField
            label={t("search")}
            type="search"
            placeholder={t("placeholder")}
            maxLength={100}
            value={text}
            onChange={event => setText(event.target.value)}
          />
        </div>
        <fieldset className="flex min-w-0 flex-wrap gap-2">
          <legend className="sr-only">{t("domains")}</legend>
          <FilterButton selected={domain === null} onSelect={() => setDomain(null)}>
            {t("allDomains")}
          </FilterButton>
          {domains.map(({ key, label }) => (
            <FilterButton key={key} selected={domain === key} onSelect={() => setDomain(key)}>
              {label}
            </FilterButton>
          ))}
        </fieldset>
      </search>
      <p
        ref={status}
        tabIndex={-1}
        role="status"
        className="text-small text-ink-muted outline-none empty:hidden"
      >
        {searching && t("searching")}
        {!searching && !problem && t(rules.length > 0 ? "count" : "none", { count: rules.length })}
      </p>
      {problem ? (
        <div role="alert" className="flex flex-wrap items-center gap-3">
          <p>{t.rich(problem, signInAgain)}</p>
          <Button
            variant="secondary"
            onClick={() => {
              // This button is about to go. The status is empty until the page updates.
              flushSync(retry);
              status.current?.focus();
            }}
          >
            {t("retry")}
          </Button>
        </div>
      ) : (
        <div className={`flex flex-col gap-5 ${searching ? "opacity-50" : ""}`}>
          {groupRules(rules).map(group => (
            <TaskRules
              key={`${group.domain}/${group.task}`}
              group={group}
              title={
                group.task === null
                  ? t("otherRules")
                  : `${group.task} ${taskLabels.get(group.task) ?? ""}`
              }
              domainLabel={domainLabels.get(group.domain) ?? group.domain}
              locale={ruleLocale}
            />
          ))}
        </div>
      )}
    </>
  );
}

function TaskRules({
  group,
  title,
  domainLabel,
  locale,
}: {
  group: RuleGroup;
  title: string;
  domainLabel: string;
  locale: string;
}) {
  return (
    <section
      aria-label={title}
      className="rounded-card border border-line bg-surface px-5 pt-5 pb-3 sm:px-6"
    >
      <div className="mb-3 flex flex-wrap items-center justify-between gap-x-3 gap-y-2">
        <h2 className="text-heading">{title}</h2>
        <Tag tone="accent">{domainLabel}</Tag>
      </div>
      <ul lang={locale}>
        {group.takeaways.map(takeaway => (
          <li key={takeaway} className="border-t border-line py-3">
            {takeaway}
          </li>
        ))}
      </ul>
    </section>
  );
}
