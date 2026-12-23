import { RotateCcw } from 'lucide-react';

interface AboutViewProps {
  onResetDemoData: () => void;
  onExplore: () => void;
}

export function AboutView({ onResetDemoData, onExplore }: AboutViewProps) {
  return (
    <section className="panel-enter max-w-[920px] mx-auto px-5 sm:px-6 lg:px-10 py-10 sm:py-14 space-y-12">
      <div className="border-b border-[#E2E8F0] pb-8">
        <p className="text-[12px] font-semibold text-[#0F766E] tracking-wide">
          Chapter 1 · Project Introduction
        </p>
        <h1 className="mt-2 font-display text-[34px] sm:text-[42px] leading-[1.12] font-semibold text-[#0F172A] text-balance">
          SkillSwap Frontend Architecture Showcase
        </h1>
        <p className="mt-4 text-[16px] text-[#475569] leading-[1.7] max-w-[68ch]">
          SkillSwap demonstrates how a student peer-to-peer learning community can be organized in
          one clear, responsive browser interface — keeping all balances, streaks, matches, and
          progress values transparently simulated on the client side.
        </p>
      </div>

      {/* Exact Introduction sections structured cleanly */}
      <div className="space-y-10">
        <article className="space-y-3">
          <h2 className="font-display text-[24px] font-semibold text-[#0F172A]">
            1.1 Background
          </h2>
          <p className="text-[15px] text-[#475569] leading-[1.75]">
            Students develop practical skills through coursework, personal projects, online
            tutorials, clubs, and independent experimentation. Within a college community, one
            student may be confident in Java programming while another may be experienced in
            interface design, photography, Python, media editing, or 3D design. These abilities
            create an opportunity for peer-to-peer learning. However, students may not always know
            who has a particular skill, how to approach that person, or how to discover a suitable
            learning opportunity. SkillSwap is designed as a frontend concept that presents these
            opportunities in one organized interface.
          </p>
          <p className="text-[15px] text-[#475569] leading-[1.75]">
            A peer-learning environment also supports informal knowledge exchange. A student who
            has completed a practical assignment may be able to explain a concept to a classmate in
            a familiar context. The interface reduces the effort involved in discovering such
            opportunities by grouping skills and peer offerings in a single place without making
            unsupported claims about real users or actual learning outcomes.
          </p>
        </article>

        <article className="space-y-3 pt-8 border-t border-[#E2E8F0]">
          <h2 className="font-display text-[24px] font-semibold text-[#0F172A]">
            1.2 Need for the Project
          </h2>
          <p className="text-[15px] text-[#475569] leading-[1.75]">
            Conventional learning arrangements often separate the roles of teacher and learner. A
            peer-to-peer model is more flexible because a student can teach one topic and learn
            another. SkillSwap expresses this idea through skill discovery, student course cards,
            peer-match indicators, progress displays, a learning streak module, and a wallet-style
            panel. The purpose of the project is to demonstrate how a web interface can make a
            student skill community understandable and engaging.
          </p>
        </article>

        <article className="space-y-3 pt-8 border-t border-[#E2E8F0]">
          <h2 className="font-display text-[24px] font-semibold text-[#0F172A]">
            1.3 Full-Stack & AI Architecture
          </h2>
          <p className="text-[15px] text-[#475569] leading-[1.75]">
            SkillSwap has been upgraded from a browser-only concept into a full-stack application
            using semantic HTML5, responsive CSS3 fluid grids, React, Express, Firebase
            Authentication (Google Sign-In), Cloud Firestore with owner-scoped security rules, and
            server-side Gemini AI endpoints for peer match advice, workshop syllabus drafting,
            swap pitches, and interactive study coaching. Starter catalog items remain clearly
            distinguished from member-published sessions, and wallet credits remain simulated for
            campus demonstration purposes.
          </p>
        </article>
      </div>

      {/* Interactive module map */}
      <div className="pt-8 border-t border-[#E2E8F0]">
        <h2 className="font-display text-[22px] font-semibold text-[#0F172A] mb-4">
          Application Modules
        </h2>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-x-8 gap-y-5 text-[14px]">
          {[
            { name: 'Skill Discovery', desc: 'Live search, category filters across 6 disciplines, and sort controls.' },
            { name: 'Google Sign-In & Cloud Sync', desc: 'Private user profiles, saved bookmarks, courses, and ledger synced to Firestore.' },
            { name: 'Peer-Match Indicators', desc: 'Two-way skill toggles dynamically recalculating compatibility percentages.' },
            { name: 'Gemini AI Studio', desc: 'Server-side AI advisor, syllabus generator, swap pitch writer, and study coach.' },
            { name: 'Learning Streak Module', desc: '7-day Mon–Sun check-in tracker with XP tier progression synced per user.' },
            { name: 'Wallet-Style Panel', desc: 'Simulated credit balance, top-up control, and append-only activity ledger.' },
          ].map((mod) => (
            <div key={mod.name} className="pb-4 border-b border-[#E2E8F0]">
              <h3 className="font-semibold text-[#0F172A]">{mod.name}</h3>
              <p className="mt-1 text-[#64748B] leading-relaxed">{mod.desc}</p>
            </div>
          ))}
        </div>
      </div>

      {/* Actions */}
      <div className="flex flex-wrap items-center justify-between gap-4 pt-6 border-t border-[#E2E8F0]">
        <button
          type="button"
          onClick={onResetDemoData}
          className="inline-flex items-center gap-2 px-4 py-2.5 text-[13px] font-medium text-[#475569] hover:text-[#0F172A] border border-[#CBD5E1] rounded-md transition-colors cursor-pointer min-h-[42px]"
        >
          <RotateCcw className="w-4 h-4" />
          Reset Simulated Browser Data
        </button>

        <button
          type="button"
          onClick={onExplore}
          className="px-5 py-2.5 text-[13px] font-semibold text-white bg-[#0F766E] hover:bg-[#115E59] rounded-md transition-colors cursor-pointer min-h-[42px]"
        >
          Return to Skill Discovery
        </button>
      </div>
    </section>
  );
}
