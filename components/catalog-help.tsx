"use client";

import { ArrowUpRight, MessageCircle, Send, X } from "lucide-react";
import Link from "next/link";
import { useEffect, useId, useRef, useState, type FormEvent } from "react";
import { catalogHelp, helpPrompts, helpWelcome, type HelpReply } from "@/lib/catalog-help";
import { useCatalog } from "./catalog-provider";
import styles from "./catalog-help.module.css";

type Turn = { question: string; reply: HelpReply };

export function CatalogHelp() {
  const catalog = useCatalog();
  const panel = useId();
  const title = useId();
  const inputId = useId();
  const [open, setOpen] = useState(false);
  const [question, setQuestion] = useState("");
  const [turns, setTurns] = useState<Turn[]>([]);
  const toggle = useRef<HTMLButtonElement>(null);
  const input = useRef<HTMLInputElement>(null);
  const transcript = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (open) input.current?.focus({ preventScroll: true });
  }, [open]);

  useEffect(() => {
    if (transcript.current) transcript.current.scrollTop = transcript.current.scrollHeight;
  }, [open, turns]);

  function close() {
    setOpen(false);
    toggle.current?.focus({ preventScroll: true });
  }

  function submit(value: string) {
    const trimmed = value.trim().slice(0, 240);
    if (!trimmed) return;
    const reply = catalogHelp(trimmed, catalog);
    setTurns((previous) => [...previous.slice(-19), { question: trimmed, reply }]);
    setQuestion("");
    input.current?.focus({ preventScroll: true });
  }

  function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    submit(question);
  }

  return <div className={styles.widget}>
    {open && <section id={panel} role="dialog" aria-labelledby={title} className={styles.panel}
      onKeyDown={(event) => { if (event.key === "Escape") { event.preventDefault(); event.stopPropagation(); close(); } }}>
      <header className={styles.header}>
        <div><h2 id={title}>OMKAR Help</h2><p>Find resources in the catalog</p></div>
        <button type="button" className={styles.iconButton} aria-label="Close OMKAR Help" onClick={close}><X size={20} aria-hidden="true" /></button>
      </header>
      <div ref={transcript} className={styles.transcript} role="log" aria-label="OMKAR Help conversation" aria-live="polite" aria-relevant="additions text" tabIndex={0}>
        <Reply reply={helpWelcome} />
        {turns.map(({ question: prompt, reply }, index) => <div key={turns.length === 20 ? prompt + index : index}>
          <p className={styles.question}><span className={styles.srOnly}>You: </span>{prompt}</p>
          <Reply reply={reply} onNavigate={close} />
        </div>)}
      </div>
      {turns.length === 0 && <div className={styles.suggestions} aria-label="Example questions">
        {helpPrompts.map((prompt) => <button type="button" key={prompt} onClick={() => submit(prompt)}>{prompt}</button>)}
      </div>}
      <form className={styles.form} onSubmit={onSubmit}>
        <label htmlFor={inputId} className={styles.srOnly}>Ask OMKAR Help</label>
        <input id={inputId} ref={input} value={question} onChange={(event) => setQuestion(event.target.value)}
          maxLength={240} placeholder="Ask about OMKAR…" />
        <button type="submit" disabled={!question.trim()} className={styles.send} aria-label="Send question"><Send size={17} aria-hidden="true" /></button>
      </form>
      <p className={styles.note}>Catalog guidance only. Check profiles for engineering details.</p>
    </section>}
    <button ref={toggle} type="button" className={styles.toggle} aria-expanded={open} aria-controls={open ? panel : undefined}
      aria-haspopup="dialog" onClick={() => { if (open) close(); else setOpen(true); }}>
      <MessageCircle size={20} aria-hidden="true" /> <span>OMKAR Help</span>
    </button>
  </div>;
}

function Reply({ reply, onNavigate }: { reply: HelpReply; onNavigate?: () => void }) {
  return <div className={styles.reply}>
    <p><span className={styles.srOnly}>OMKAR Help: </span>{reply.text}</p>
    {reply.links?.length ? <ul>{reply.links.map((link) => <li key={link.href}>
      <Link href={link.href} onClick={onNavigate}>{link.label} <ArrowUpRight size={14} aria-hidden="true" /></Link>
      {link.detail && <p className={styles.detail}>{link.detail}</p>}
    </li>)}</ul> : null}
  </div>;
}
