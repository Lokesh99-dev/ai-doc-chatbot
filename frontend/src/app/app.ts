import { Component, ElementRef, signal, viewChild } from '@angular/core';

interface Source {
  text: string;
  score: number;
}

interface Message {
  role: 'user' | 'bot';
  text: string;
  sources?: Source[];
}

const API = 'http://localhost:3000';

@Component({
  selector: 'app-root',
  template: `
    <div class="app">
      <header>
        <div class="brand">
          <span class="logo">✦</span>
          <div>
            <h1>DocChat AI</h1>
            <p>Ask questions about your PDF</p>
          </div>
        </div>
        <span class="pill" [class.ok]="ready()">{{ status() }}</span>
      </header>

      <label class="upload" [class.done]="ready()">
        <input type="file" accept=".pdf" (change)="upload($event)" hidden />
        <span class="icon">{{ ready() ? '✅' : '📄' }}</span>
        <span>{{ fileName() || 'Click to upload a PDF' }}</span>
      </label>

      <section class="chat" #chatEl>
        @if (messages().length === 0 && !loading()) {
          <div class="empty">
            <div class="empty-logo">✦</div>
            <h2>What would you like to know?</h2>
            <p>Upload a PDF, then ask anything about it.</p>
            <div class="chips">
              @for (s of suggestions; track s) {
                <button class="chip" [disabled]="!ready()" (click)="ask(s)">{{ s }}</button>
              }
            </div>
          </div>
        }

        @for (m of messages(); track $index) {
          <div class="row" [class.user]="m.role === 'user'">
            <div class="avatar">{{ m.role === 'user' ? 'You' : '✦' }}</div>
            <div class="bubble">
              <p class="text">{{ m.text }}</p>
              @if (m.sources) {
                <details>
                  <summary>Sources ({{ m.sources.length }})</summary>
                  @for (s of m.sources; track $index; let i = $index) {
                    <div class="source">
                      <span class="tag">[{{ i + 1 }}]</span>
                      <span>{{ s.text.slice(0, 160) }}…</span>
                      <span class="score">{{ (s.score * 100).toFixed(0) }}%</span>
                    </div>
                  }
                </details>
              }
            </div>
          </div>
        }

        @if (waiting()) {
          <div class="row">
            <div class="avatar">✦</div>
            <div class="bubble typing"><span></span><span></span><span></span></div>
          </div>
        }
      </section>

      <footer>
        <input
          [value]="draft()"
          (input)="draft.set($any($event.target).value)"
          (keyup.enter)="ask()"
          [disabled]="!ready() || loading()"
          [placeholder]="ready() ? 'Ask about your document...' : 'Upload a PDF first'"
        />
        <button (click)="ask()" [disabled]="!ready() || loading() || !draft().trim()">➤</button>
      </footer>
    </div>
  `,
  styles: [`
    :host { display: block; }
    .app { display: flex; flex-direction: column; height: 100vh; max-width: 820px; margin: 0 auto; padding: 0 16px; }

    header { display: flex; align-items: center; justify-content: space-between; padding: 18px 0 12px; gap: 12px; }
    .brand { display: flex; align-items: center; gap: 12px; }
    .logo { width: 40px; height: 40px; border-radius: 12px; display: grid; place-items: center; font-size: 20px;
            background: linear-gradient(135deg, #6366f1, #a855f7); color: #fff; }
    h1 { margin: 0; font-size: 18px; }
    header p { margin: 2px 0 0; font-size: 12px; color: #8b93a7; }
    .pill { font-size: 12px; padding: 6px 12px; border-radius: 999px; background: #1a2030; color: #9aa3b8; border: 1px solid #272f45; white-space: nowrap; }
    .pill.ok { color: #4ade80; border-color: #1f4d33; background: #112218; }

    .upload { display: flex; align-items: center; gap: 12px; padding: 14px 16px; border: 1.5px dashed #3a4466; border-radius: 14px;
              color: #aab2c8; cursor: pointer; transition: .2s; background: #0f1422; }
    .upload:hover { border-color: #6366f1; background: #121830; }
    .upload.done { border-style: solid; border-color: #1f4d33; color: #d5f5e1; }
    .icon { font-size: 20px; }

    .chat { flex: 1; overflow-y: auto; padding: 20px 0; display: flex; flex-direction: column; gap: 18px; scroll-behavior: smooth; }
    .chat::-webkit-scrollbar { width: 6px; }
    .chat::-webkit-scrollbar-thumb { background: #2a3350; border-radius: 3px; }

    .empty { margin: auto; text-align: center; color: #8b93a7; padding: 24px 0; }
    .empty-logo { width: 56px; height: 56px; margin: 0 auto 14px; border-radius: 16px; display: grid; place-items: center; font-size: 28px;
                  background: linear-gradient(135deg, #6366f1, #a855f7); color: #fff; }
    .empty h2 { margin: 0 0 6px; color: #e6e8ee; font-size: 22px; }
    .empty p { margin: 0 0 18px; }
    .chips { display: flex; gap: 8px; justify-content: center; flex-wrap: wrap; }
    .chip { background: #151b2e; color: #c5cbe0; border: 1px solid #272f45; padding: 8px 14px; border-radius: 999px; cursor: pointer; font-size: 13px; transition: .2s; }
    .chip:hover:not(:disabled) { border-color: #6366f1; color: #fff; }
    .chip:disabled { opacity: .4; cursor: not-allowed; }

    .row { display: flex; gap: 10px; align-items: flex-start; }
    .row.user { flex-direction: row-reverse; }
    .avatar { width: 32px; height: 32px; flex: none; border-radius: 10px; display: grid; place-items: center; font-size: 12px; font-weight: 600;
              background: linear-gradient(135deg, #6366f1, #a855f7); color: #fff; }
    .row.user .avatar { background: #273050; color: #c5cbe0; }
    .bubble { background: #151b2e; border: 1px solid #222a42; padding: 12px 16px; border-radius: 4px 16px 16px 16px; max-width: 80%; line-height: 1.55; }
    .row.user .bubble { background: #4f46e5; border-color: #4f46e5; color: #fff; border-radius: 16px 4px 16px 16px; }
    .text { margin: 0; white-space: pre-wrap; }

    details { margin-top: 10px; font-size: 13px; color: #9aa3b8; }
    summary { cursor: pointer; user-select: none; color: #818cf8; }
    .source { display: flex; gap: 8px; align-items: flex-start; margin-top: 8px; padding: 8px 10px; background: #0f1422; border-radius: 8px; border: 1px solid #222a42; }
    .tag { color: #818cf8; font-weight: 600; flex: none; }
    .score { margin-left: auto; flex: none; color: #4ade80; font-size: 12px; }

    .typing { display: flex; gap: 5px; padding: 16px; }
    .typing span { width: 7px; height: 7px; border-radius: 50%; background: #818cf8; animation: bounce 1.2s infinite; }
    .typing span:nth-child(2) { animation-delay: .15s; }
    .typing span:nth-child(3) { animation-delay: .3s; }
    @keyframes bounce { 0%, 60%, 100% { transform: translateY(0); opacity: .4; } 30% { transform: translateY(-5px); opacity: 1; } }

    footer { display: flex; gap: 10px; padding: 12px 0 20px; }
    footer input { flex: 1; padding: 14px 18px; border-radius: 14px; border: 1px solid #272f45; background: #111728; color: #e6e8ee; font-size: 15px; outline: none; }
    footer input:focus { border-color: #6366f1; box-shadow: 0 0 0 3px rgba(99,102,241,.2); }
    footer input:disabled { opacity: .6; }
    footer button { width: 50px; border: 0; border-radius: 14px; cursor: pointer; font-size: 18px; color: #fff; background: linear-gradient(135deg, #6366f1, #a855f7); }
    footer button:disabled { opacity: .35; cursor: not-allowed; }

    @media (max-width: 560px) { .bubble { max-width: 88%; } .pill { display: none; } }
  `],
})
export class App {
  chatEl = viewChild<ElementRef<HTMLElement>>('chatEl');

  messages = signal<Message[]>([]);
  loading = signal(false);
  ready = signal(false);
  status = signal('Upload a PDF to start');
  fileName = signal('');
  draft = signal('');
    waiting = signal(false);

  suggestions = [
    'What is the notice period?',
    'Summarize this document',
    'Which technologies are mentioned?',
  ];

  async upload(event: Event) {
    const file = (event.target as HTMLInputElement).files?.[0];
    if (!file) return;

    this.fileName.set(file.name);
    this.ready.set(false);
    this.status.set('Processing...');
    const form = new FormData();
    form.append('file', file);

    try {
      const res = await fetch(`${API}/upload`, { method: 'POST', body: form });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error);
      this.messages.set([]);
      this.ready.set(true);
      this.status.set(`Ready ·${data.pages === 1 ? 'page' : 'pages'} pages · ${data.totalChunks} chunks`);
    } catch (e: any) {
      this.status.set('Upload failed: ' + e.message);
    }
  }

   async ask(text?: string) {
    const question = (text ?? this.draft()).trim();
    if (!question || this.loading() || !this.ready()) return;
    this.draft.set('');

    this.messages.update((m) => [...m, { role: 'user', text: question }]);
    this.loading.set(true);
    this.waiting.set(true);
    this.scrollDown();

    try {
      const res = await fetch(`${API}/ask-stream?q=${encodeURIComponent(question)}`);
      if (!res.ok || !res.body) {
        const data = await res.json();
        throw new Error(data.error || 'Request failed');
      }

      const reader = res.body.getReader();
      const decoder = new TextDecoder();
      let buffer = '';
      let sources: Source[] | undefined;
      let started = false;

      while (true) {
        const { done, value } = await reader.read();
        if (done) break;

        buffer += decoder.decode(value, { stream: true });
        const lines = buffer.split('\n');
        buffer = lines.pop() ?? '';

        for (const line of lines) {
          if (!line.trim()) continue;
          const evt = JSON.parse(line);

          if (evt.type === 'sources') {
            sources = evt.sources;
          } else if (evt.type === 'token') {
            if (!started) {
              started = true;
              this.waiting.set(false);
              this.messages.update((m) => [...m, { role: 'bot', text: evt.text, sources }]);
            } else {
              this.messages.update((m) => {
                const copy = [...m];
                const last = copy[copy.length - 1];
                copy[copy.length - 1] = { ...last, text: last.text + evt.text };
                return copy;
              });
            }
            this.scrollDown();
          } else if (evt.type === 'error') {
            throw new Error(evt.error);
          }
        }
      }
    } catch (e: any) {
      this.messages.update((m) => [...m, { role: 'bot', text: 'Error: ' + e.message }]);
    } finally {
      this.loading.set(false);
      this.waiting.set(false);
      this.scrollDown();
    }
  }

  private scrollDown() {
    setTimeout(() => {
      const el = this.chatEl()?.nativeElement;
      if (el) el.scrollTop = el.scrollHeight;
    }, 0);
  }
}