import type { Metadata } from "next";
import { Button, ButtonLink } from "@/ui/Button";
import { Card } from "@/ui/Card";
import { TextField } from "@/ui/Field";
import { Tag } from "@/ui/Tag";
import { ThemeSelect } from "@/ui/ThemeSelect";

export const metadata: Metadata = {
  title: "Elementi dell'interfaccia",
  robots: { index: false },
};

const SWATCHES = [
  { name: "Sfondo", className: "bg-page" },
  { name: "Superficie", className: "bg-surface" },
  { name: "Accento", className: "bg-accent" },
  { name: "Successo", className: "bg-success" },
  { name: "Avviso", className: "bg-warning" },
  { name: "Grafico 1", className: "bg-chart-1" },
  { name: "Grafico 2", className: "bg-chart-2" },
  { name: "Grafico 3", className: "bg-chart-3" },
  { name: "Grafico 4", className: "bg-chart-4" },
  { name: "Grafico, resto", className: "bg-chart-rest" },
];

/** Reference page for who builds the new screens: every shared element in the current theme. */
export default function UiPage() {
  return (
    <main className="mx-auto flex max-w-page flex-col gap-6 px-6 pt-8 pb-16">
      <header>
        <h1 className="text-title">Elementi dell'interfaccia</h1>
        <p className="mt-1 text-ink-muted">
          Colori, testi e componenti delle schermate nuove, per chi le costruisce.
        </p>
      </header>

      <Card title="Tema">
        <div className="max-w-form">
          <ThemeSelect />
        </div>
      </Card>

      <Card title="Pulsanti">
        <div className="flex flex-wrap gap-3">
          <Button>Principale</Button>
          <Button variant="secondary">Secondario</Button>
          <Button variant="neutral">Neutro</Button>
          <Button variant="danger">Azione irreversibile</Button>
          <Button disabled>Non disponibile</Button>
          <ButtonLink href="#campi" variant="secondary">
            Link come pulsante
          </ButtonLink>
        </div>
      </Card>

      <Card title="Etichette">
        <div className="flex flex-wrap gap-3">
          <Tag>Difficoltà: facile</Tag>
          <Tag tone="accent">In corso</Tag>
          <Tag tone="success">Giusta</Tag>
          <Tag tone="warning">Sbagliata</Tag>
        </div>
      </Card>

      <Card title="Campi">
        <div id="campi" className="max-w-form">
          <TextField label="La tua email" type="email" placeholder="nome@esempio.it" />
        </div>
      </Card>

      <Card title="Testi">
        <p className="font-display text-figure font-semibold">
          62<span className="text-heading text-ink-muted">/100</span>
        </p>
        <p>
          Testo normale con un <a href="#campi">link ai campi</a>.
        </p>
        <p className="text-small text-ink-soft">Testo piccolo, per i dettagli.</p>
        <p className="text-caption text-ink-muted">Nota, per ciò che si può saltare.</p>
      </Card>

      <Card title="Colori">
        <ul className="grid grid-cols-2 gap-3 sm:grid-cols-5">
          {SWATCHES.map(({ name, className }) => (
            <li key={name} className="text-small text-ink-soft">
              <span className={`mb-1 block h-12 rounded-nav border border-line ${className}`} />
              {name}
            </li>
          ))}
        </ul>
      </Card>
    </main>
  );
}
