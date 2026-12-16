import { ChevronDown } from 'lucide-react';

export interface FaqItem {
  question: string;
  answer: string;
}

export const HOME_FAQS: FaqItem[] = [
  {
    question: 'How does Translator Max compare to DeepL and Google Translate?',
    answer:
      'Translator Max combines fast streaming AI across 65+ languages with features most general translators charge extra for or lack altogether: 5 free tone modes (Standard, Natural, Formal, Casual, Concise), an optional Context hint for domain disambiguation, layout-preserving PDF/Markdown/TXT document translation, 500+ specialty & dialect translators, and a custom AI translator builder.',
  },
  {
    question: 'Are translations accurate for business, technical, and everyday use?',
    answer:
      'Yes. Our AI engine preserves full-sentence context, idioms, and technical terminology rather than doing rigid word-for-word swaps. You can select Formal for client emails and contracts, Natural for native-sounding copy, or add a short Context hint (e.g. "SaaS checkout button") to prevent ambiguous translations.',
  },
  {
    question: 'What is the character limit per translation?',
    answer:
      'Free and signed-in users can translate up to 3,000 characters per request, while Pro members can translate up to 6,000 characters per request with higher monthly and document budgets and an ad-free workspace. You can also upload TXT, Markdown, or multi-page PDF files directly.',
  },
  {
    question: 'Can I translate PDF, Markdown, and TXT files without losing formatting?',
    answer:
      'Yes. Drop a .txt, .md, or .pdf file directly onto the translator or use our dedicated AI PDF, AI Markdown, and AI TXT translators. You can export results cleanly as TXT, Markdown, or layout-preserving PDF with CJK and multilingual font support.',
  },
  {
    question: 'Can I create my own custom AI translator?',
    answer:
      'Yes! On the Create Your Own page, you can define custom rules, tone, terminology, or creative transformation styles in seconds and share your custom translator link with teammates or the community.',
  },
  {
    question: 'Is my text and translation history private?',
    answer:
      'Your saved translations and recent phrase history are stored locally in your own browser (localStorage) and can be cleared at any time with one click. We never expose your private history across devices without your consent.',
  },
];

export default function FAQSection() {
  return (
    <section className="py-16 bg-slate-50 border-t border-slate-200/80">
      <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="text-center mb-10">
          <h2 className="text-3xl font-bold text-slate-900 mb-3">
            Frequently Asked Questions
          </h2>
          <p className="text-lg text-slate-600">
            Everything you need to know about translating text, tones, and documents on Translator Max
          </p>
        </div>

        <div className="space-y-3">
          {HOME_FAQS.map((item, idx) => (
            <details
              key={item.question}
              open={idx === 0}
              className="group rounded-xl border border-slate-200 bg-white p-5 shadow-sm transition-colors open:border-indigo-200"
            >
              <summary className="flex cursor-pointer list-none items-center justify-between gap-4 text-base sm:text-lg font-semibold text-slate-900">
                <span>{item.question}</span>
                <ChevronDown
                  size={18}
                  className="shrink-0 text-slate-400 transition-transform duration-200 group-open:rotate-180 group-open:text-indigo-600"
                />
              </summary>
              <p className="mt-3 text-sm sm:text-base text-slate-600 leading-relaxed">
                {item.answer}
              </p>
            </details>
          ))}
        </div>
      </div>
    </section>
  );
}
