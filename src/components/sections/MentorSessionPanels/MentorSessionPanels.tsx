import { useState } from "react";
import { ChevronDown } from "lucide-react";

interface Phase {
  id: string;
  label: string;
  caption: string;
  actions: { verb: string; description: string }[];
}

const phases: Phase[] = [
  {
    id: "before",
    label: "Before",
    caption: "Getting to know the learner",
    actions: [
      { verb: "Understand", description: "Meet the student at their current level." },
      { verb: "Observe", description: "Notice confidence, habits and sticking points." },
    ],
  },
  {
    id: "during",
    label: "During",
    caption: "The session itself",
    actions: [
      { verb: "Guide", description: "Explain concepts with context and patience." },
      { verb: "Challenge", description: "Offer problems that develop thinking, not memorisation." },
      { verb: "Connect", description: "Link ideas to how engineers approach real problems." },
    ],
  },
  {
    id: "after",
    label: "After",
    caption: "Shaping what comes next",
    actions: [
      { verb: "Adapt", description: "Adjust the learning approach as the student grows." },
      { verb: "Encourage", description: "Make progress feel visible and achievable." },
      { verb: "Build", description: "Gradually strengthen an engineering mindset." },
    ],
  },
];

const serif = { fontFamily: "'Playfair Display', Georgia, serif" } as const;
const EASE = "cubic-bezier(0.65, 0, 0.35, 1)";
const pad = (n: number) => String(n).padStart(2, "0");

/** A mentor's work in three phases. Desktop: hovered panel widens and turns dark. Mobile: tap-to-open stack. */
export function MentorSessionPanels() {
  // "During" starts open so the section never looks empty.
  const [active, setActive] = useState(1);

  return (
    <>
      {/* Desktop: expanding panels */}
      <div className="mt-14 hidden h-[460px] gap-3 lg:flex">
        {phases.map((phase, i) => {
          const isActive = i === active;
          return (
            <div
              key={phase.id}
              onMouseEnter={() => setActive(i)}
              className={`relative min-w-0 overflow-hidden rounded-[26px] border motion-reduce:transition-none ${
                isActive ? "border-black bg-black text-white" : "border-black/10 bg-[#F8F8F6] text-black"
              }`}
              style={{
                flexGrow: isActive ? 2.4 : 1,
                flexBasis: 0,
                transition: `flex-grow 400ms ${EASE}, background-color 300ms ease-in, color 300ms ease-in, border-color 300ms ease-in`,
              }}
            >
              <button
                type="button"
                onClick={() => setActive(i)}
                onFocus={() => setActive(i)}
                aria-expanded={isActive}
                aria-controls={`phase-panel-${phase.id}`}
                className="flex h-full w-full flex-col p-7 text-left"
              >
                <div className="flex items-baseline justify-between gap-4">
                  <span className={`text-[0.66rem] font-medium uppercase tracking-[0.2em] ${isActive ? "text-white/70" : "text-black/60"}`}>
                    {phase.label}
                  </span>
                  <span className={`text-4xl font-light leading-none ${isActive ? "text-white/25" : "text-black/15"}`} style={serif} aria-hidden="true">
                    {pad(i + 1)}
                  </span>
                </div>
                <span className={`mt-2 whitespace-nowrap text-sm ${isActive ? "text-white/60" : "text-black/50"}`}>{phase.caption}</span>

                <ul id={`phase-panel-${phase.id}`} className="mt-auto list-none space-y-5 p-0">
                  {phase.actions.map((action, j) => (
                    <li key={action.verb}>
                      <span className="block text-2xl font-light leading-tight" style={serif}>
                        {action.verb}
                      </span>
                      {/* Fixed width so the text doesn't reflow while the panel is resizing */}
                      <span
                        className="block w-[300px] max-w-full text-sm leading-6 text-white/65"
                        style={{
                          opacity: isActive ? 1 : 0,
                          maxHeight: isActive ? 48 : 0,
                          transform: isActive ? "translateY(0)" : "translateY(6px)",
                          transition: `opacity 300ms ease-in ${isActive ? 150 + j * 80 : 0}ms, transform 300ms ease-in ${isActive ? 150 + j * 80 : 0}ms, max-height 300ms ${EASE}`,
                        }}
                      >
                        {action.description}
                      </span>
                    </li>
                  ))}
                </ul>
              </button>
            </div>
          );
        })}
      </div>

      {/* Phones / tablets: stacked panels, tap to open */}
      <div className="mt-12 space-y-3 lg:hidden">
        {phases.map((phase, i) => {
          const isOpen = i === active;
          return (
            <div
              key={phase.id}
              className={`overflow-hidden rounded-[22px] border transition-colors duration-300 ease-in ${
                isOpen ? "border-black bg-black text-white" : "border-black/10 bg-[#F8F8F6] text-black"
              }`}
            >
              <button
                type="button"
                onClick={() => setActive(isOpen ? -1 : i)}
                aria-expanded={isOpen}
                aria-controls={`phase-panel-mobile-${phase.id}`}
                className="flex w-full items-center gap-4 p-5 text-left"
              >
                <span className={`text-2xl font-light leading-none ${isOpen ? "text-white/30" : "text-black/20"}`} style={serif} aria-hidden="true">
                  {pad(i + 1)}
                </span>
                <span className="flex-1">
                  <span className={`block text-[0.66rem] font-medium uppercase tracking-[0.2em] ${isOpen ? "text-white/70" : "text-black/60"}`}>{phase.label}</span>
                  <span className={`mt-1 block text-sm ${isOpen ? "text-white/70" : "text-black/60"}`}>
                    {phase.actions.map((action) => action.verb).join(" · ")}
                  </span>
                </span>
                <ChevronDown size={18} aria-hidden="true" className={`transition-transform duration-300 ease-in-out ${isOpen ? "rotate-180" : ""}`} />
              </button>
              <div
                id={`phase-panel-mobile-${phase.id}`}
                className="grid transition-[grid-template-rows] duration-300 ease-in-out motion-reduce:transition-none"
                style={{ gridTemplateRows: isOpen ? "1fr" : "0fr" }}
              >
                <ul className="m-0 list-none space-y-4 overflow-hidden px-5 pb-0">
                  <li className="text-sm text-white/55">{phase.caption}</li>
                  {phase.actions.map((action) => (
                    <li key={action.verb}>
                      <span className="block text-xl font-light" style={serif}>{action.verb}</span>
                      <span className="block text-sm leading-6 text-white/65">{action.description}</span>
                    </li>
                  ))}
                  <li aria-hidden="true" className="h-2" />
                </ul>
              </div>
            </div>
          );
        })}
      </div>
    </>
  );
}
