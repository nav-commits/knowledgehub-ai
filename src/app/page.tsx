import Link from "next/link";
import { Brand } from "@/components/brand";
import {
  HomeSession,
  HomeAction,
  HomeAccount,
  HomeHint,
} from "@/components/account";
import { Illustration } from "@/components/illustration";
import {
  ArrowUpRight,
  ArrowDown,
  ScanSearch,
  MessagesSquare,
  Workflow,
  ContactRound,
} from "lucide-react";
export default function Home() {
  const repo = process.env.NEXT_PUBLIC_REPO_URL;
  return (
    <HomeSession>
      <main className="home">
        <header>
          <div className="wrap flex items-center justify-between">
            <Brand />
            <nav className="flex items-center gap-8 text-sm font-medium">
              <a href="#features">Features</a>

              {repo && (
                <a href={repo}>
                  GitHub <ArrowUpRight className="inline" size={15} />
                </a>
              )}
              <HomeAccount />
            </nav>
          </div>
        </header>
        <section className="hero wrap">
          <div>
            <div className="eyebrow">
              <span /> AI-powered knowledge base
            </div>
            <h1>
              Questions at work?
              <br />
              <em>Start here.</em>
            </h1>
            <p>
              Find company policies, get answers to everyday questions and ask
              for help.
            </p>
            <div className="flex items-center gap-7 flex-wrap">
              <HomeAction />
              <a
                className="flex items-center gap-2 font-medium text-sm"
                href="#features"
              >
                Explore features <ArrowDown size={16} />
              </a>
            </div>
            <HomeHint />
          </div>
          <Illustration />
        </section>
        <section className="wrap features" id="features">
          {[
            [
              ScanSearch,
              "Document search",
              "Find relevant passages by meaning, even when the wording differs.",
            ],
            [
              MessagesSquare,
              "Answers with sources",
              "Ask questions and inspect the exact sources behind each answer.",
            ],
            [
              Workflow,
              "Policy reviews",
              "Review documents, extract tasks and approve proposed tickets.",
            ],
            [
              ContactRound,
              "Company directory",
              "Find team leads, departments and the right kind of support.",
            ],
          ].map(([Icon, title, copy]) => (
            <article key={String(title)}>
              <Icon size={25} />
              <h2>{String(title)}</h2>
              <p>{String(copy)}</p>
            </article>
          ))}
        </section>
        <footer id="technology" className="wrap">
          Use fictional data only. Google Gemini processes questions and
          document text.{" "}
          <Link
            className="underline"
            href="/privacy"
            target="_blank"
            rel="noopener noreferrer"
          >
            Privacy policy
          </Link>
        </footer>
      </main>
    </HomeSession>
  );
}
