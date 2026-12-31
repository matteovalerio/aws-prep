import type { Messages, createTranslator } from "next-intl";
import type { Email } from "../email";

type Translate = ReturnType<typeof createTranslator<Messages, "SignInEmail">>;

const HTML_ENTITIES: Record<string, string> = {
  "&": "&amp;",
  "<": "&lt;",
  ">": "&gt;",
  '"': "&quot;",
};

const escapeHtml = (text: string) => text.replace(/[&<>"]/g, character => HTML_ENTITIES[character]);

/** Email programs ignore stylesheets, so the colors are here: the light theme's in app.css. */
export function signInEmail(t: Translate, link: string): Omit<Email, "to"> {
  const [title, text, button, ignore] = [t("title"), t("text"), t("button"), t("ignore")];
  const href = escapeHtml(link);
  return {
    subject: t("subject"),
    text: [title, text, link, ignore].join("\n\n"),
    html: `<div style="max-width:480px;margin:0 auto;padding:24px;font-family:system-ui,sans-serif;font-size:16px;line-height:1.5;color:#14161a">
<h1 style="margin:0 0 8px;font-size:24px">${escapeHtml(title)}</h1>
<p style="margin:0 0 24px">${escapeHtml(text)}</p>
<p style="margin:0 0 24px"><a href="${href}" style="display:inline-block;padding:12px 24px;border-radius:10px;background:#1f55d1;color:#ffffff;font-weight:600;text-decoration:none">${escapeHtml(button)}</a></p>
<p style="margin:0;font-size:14px;color:#545b66">${escapeHtml(ignore)}</p>
</div>`,
  };
}
