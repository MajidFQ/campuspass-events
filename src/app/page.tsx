import Link from "next/link";
import { ArrowRight, CalendarSearch, CircleCheckBig, Ticket, Tickets } from "lucide-react";
import CampusTicket from "@/components/campus-ticket";

export const dynamic = "force-static";

const steps = [
  {
    icon: CalendarSearch,
    title: "Find an event",
    text: "Browse upcoming talks, workshops and activities on campus.",
  },
  {
    icon: Ticket,
    title: "Reserve your seats",
    text: "Sign in, choose how many seats you need and send your request.",
  },
  {
    icon: CircleCheckBig,
    title: "Track your reservation",
    text: "Check your dashboard to see when staff confirm your seats.",
  },
];

export default function Home() {
  return (
    <>
      <section className="wrap hero">
        <div>
          <div className="eyebrow">
            <span className="accent-line" />
            COMSATS University Islamabad
          </div>
          <h1>
            Campus events,
            <br />
            <em>
              made simple.
              <svg aria-hidden="true" viewBox="0 0 320 20" preserveAspectRatio="none">
                <path
                  fill="currentColor"
                  d="M1 16Q112 -8 309 7Q325 9 316 13Q151 4 6 20Q-1 20 1 16"
                />
              </svg>
            </em>
          </h1>
          <p>
            Discover events, reserve your seats, and keep track of your reservations in one place.
          </p>
          <div className="hero-links flex flex-wrap gap-3">
            <Link className="btn btn-primary" href="/resources">
              Explore events <ArrowRight size={19} />
            </Link>
            <Link className="btn btn-outline" href="/dashboard">
              <Tickets size={19} /> My reservations
            </Link>
          </div>
        </div>
        <CampusTicket />
      </section>
      <section className="how">
        <div className="wrap">
          <h2>How it works</h2>
          <ol className="grid md:grid-cols-3 gap-7 md:gap-10">
            {steps.map(({ icon: Icon, title, text }, index) => (
              <li key={title} className="flex gap-4">
                <span className={`step-icon tone-${index}`}>
                  <Icon aria-hidden="true" size={26} strokeWidth={1.9} />
                </span>
                <div>
                  <h3>{title}</h3>
                  <p>{text}</p>
                </div>
              </li>
            ))}
          </ol>
        </div>
      </section>
    </>
  );
}
