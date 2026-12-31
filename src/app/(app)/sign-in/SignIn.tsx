"use client";

import { useState } from "react";
import { CheckMail } from "./CheckMail";
import { EmailForm } from "./EmailForm";

/** Asks for the email, then says to look for the link. `next` is the page the link opens. */
export function SignIn({ next, linkFailed }: { next: string; linkFailed: boolean }) {
  const [email, setEmail] = useState("");
  const [step, setStep] = useState<"start" | "sent" | "changeEmail">("start");
  if (step === "sent") {
    return <CheckMail email={email} next={next} onChangeEmail={() => setStep("changeEmail")} />;
  }
  return (
    <EmailForm
      email={email}
      onEmail={setEmail}
      next={next}
      linkFailed={linkFailed && step === "start"}
      takesFocus={step === "changeEmail"}
      onSent={() => setStep("sent")}
    />
  );
}
