import { useState } from 'react';
import {
  ArrowDownLeft,
  ArrowUpRight,
  Award,
  BookOpen,
  GraduationCap,
  IndianRupee,
  Plus,
  Trash2,
  Zap,
} from 'lucide-react';
import { PeerCourse, WalletTransaction } from '../types/skillswap';
import { formatDateLabel } from '../utils/matching';

interface WalletViewProps {
  balance: number;
  xp: number;
  transactions: WalletTransaction[];
  hostedCourses: PeerCourse[];
  onAddDemoCredits: (amount: number) => void;
  onEarnFromTeaching: (course: PeerCourse) => void;
  onDeleteHostedCourse: (courseId: string) => void;
  onOpenOfferModal: () => void;
  onBrowseCatalog: () => void;
  onOpenQuizzes: () => void;
}

type TxFilter = 'All' | 'Earned' | 'Spent' | 'Bonus';

export function WalletView({
  balance,
  xp,
  transactions,
  hostedCourses,
  onAddDemoCredits,
  onEarnFromTeaching,
  onDeleteHostedCourse,
  onOpenOfferModal,
  onBrowseCatalog,
  onOpenQuizzes,
}: WalletViewProps) {
  const [filter, setFilter] = useState<TxFilter>('All');

  const totalEarned = transactions
    .filter((t) => t.amount > 0)
    .reduce((sum, t) => sum + t.amount, 0);

  const totalSpent = transactions
    .filter((t) => t.amount < 0)
    .reduce((sum, t) => sum + Math.abs(t.amount), 0);

  const visibleTransactions =
    filter === 'All' ? transactions : transactions.filter((t) => t.category === filter);

  return (
    <section className="panel-enter space-y-10">
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-6">
        <div className="max-w-2xl">
          <h2 className="font-display text-[28px] sm:text-[34px] leading-[1.15] font-semibold text-[#0F172A] text-balance">
            Rupees (₹) &amp; Points Wallet
          </h2>
          <p className="mt-2.5 text-[15px] text-[#475569] leading-[1.6]">
            Earn simulated rupees (₹) and learning points by teaching classmates, completing peer
            workshops, keeping your daily streak, and passing AI quizzes. No real bank or payment
            processing is used.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5 shrink-0">
          <button
            type="button"
            onClick={onOpenOfferModal}
            className="inline-flex items-center justify-center gap-2 px-4 py-2.5 text-[13px] font-semibold text-white bg-[#0F766E] hover:bg-[#115E59] rounded-md transition-colors whitespace-nowrap cursor-pointer min-h-[42px]"
          >
            <GraduationCap className="w-4 h-4" />
            Teach &amp; Earn ₹
          </button>
          <button
            type="button"
            onClick={() => onAddDemoCredits(50)}
            className="inline-flex items-center justify-center gap-1.5 px-4 py-2.5 text-[13px] font-semibold text-[#0F172A] bg-white hover:bg-[#F8F9FB] border border-[#CBD5E1] rounded-md transition-colors whitespace-nowrap cursor-pointer min-h-[42px]"
          >
            <Plus className="w-4 h-4" />
            Add +₹50 Demo
          </button>
        </div>
      </div>

      {/* Balance & Points Summary Strip */}
      <div className="grid grid-cols-2 lg:grid-cols-4 bg-white border border-[#E2E8F0] rounded-2xl divide-y lg:divide-y-0 lg:divide-x divide-[#E2E8F0]">
        <div className="p-5 sm:p-6">
          <p className="text-[12px] font-medium text-[#64748B]">Available Balance (Simulated)</p>
          <p className="mt-2 font-mono text-[32px] font-semibold leading-none tabular-nums text-[#0F172A] inline-flex items-center">
            ₹{balance}
          </p>
        </div>

        <div className="p-5 sm:p-6 border-l border-[#E2E8F0] lg:border-l-0">
          <p className="text-[12px] font-medium text-[#64748B]">Total Points Earned</p>
          <p className="mt-2 font-mono text-[28px] font-semibold leading-none tabular-nums text-[#92400E] inline-flex items-center gap-1.5">
            <Award className="w-5 h-5" />
            {xp} <span className="text-[14px] font-medium text-[#64748B]">pts</span>
          </p>
        </div>

        <div className="p-5 sm:p-6">
          <p className="text-[12px] font-medium text-[#64748B]">Total Rupees Earned</p>
          <p className="mt-2 font-mono text-[26px] font-semibold leading-none tabular-nums text-[#0F766E] inline-flex items-center gap-1">
            <ArrowDownLeft className="w-4 h-4" />+₹{totalEarned}
          </p>
        </div>

        <div className="p-5 sm:p-6 border-l border-[#E2E8F0] lg:border-l-0">
          <p className="text-[12px] font-medium text-[#64748B]">Invested in Learning</p>
          <p className="mt-2 font-mono text-[26px] font-semibold leading-none tabular-nums text-[#475569] inline-flex items-center gap-1">
            <ArrowUpRight className="w-4 h-4" />-₹{totalSpent}
          </p>
        </div>
      </div>

      {/* 3 Ways to Earn Rupees & Points */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <button
          type="button"
          onClick={onOpenOfferModal}
          className="text-left bg-white border border-[#E2E8F0] hover:border-[#0F766E]/60 rounded-2xl p-5 transition-colors cursor-pointer space-y-2"
        >
          <div className="w-9 h-9 rounded-lg bg-[#E7F6F3] text-[#0F766E] flex items-center justify-center">
            <IndianRupee className="w-4 h-4" />
          </div>
          <h3 className="font-display text-[19px] font-semibold text-[#0B1921]">
            Teach Other Students
          </h3>
          <p className="text-[13px] text-[#64748B] leading-relaxed">
            Publish a workshop for <strong className="text-[#0F766E]">+₹30 &amp; +40 pts</strong>{' '}
            bonus, then earn your session fee (<strong className="text-[#0B1921]">₹10–₹200</strong>)
            plus <strong className="text-[#92400E]">+35 pts</strong> per completed session.
          </p>
        </button>

        <button
          type="button"
          onClick={onBrowseCatalog}
          className="text-left bg-white border border-[#E2E8F0] hover:border-[#0F766E]/60 rounded-2xl p-5 transition-colors cursor-pointer space-y-2"
        >
          <div className="w-9 h-9 rounded-lg bg-[#FEF3C7] text-[#92400E] flex items-center justify-center">
            <BookOpen className="w-4 h-4" />
          </div>
          <h3 className="font-display text-[19px] font-semibold text-[#0B1921]">
            Learn &amp; Swap Free
          </h3>
          <p className="text-[13px] text-[#64748B] leading-relaxed">
            Join peer workshops using your ₹ balance or propose a free skill swap. Each completed
            module awards <strong className="text-[#92400E]">+30 pts</strong> toward your level.
          </p>
        </button>

        <button
          type="button"
          onClick={onOpenQuizzes}
          className="text-left bg-white border border-[#E2E8F0] hover:border-[#0F766E]/60 rounded-2xl p-5 transition-colors cursor-pointer space-y-2"
        >
          <div className="w-9 h-9 rounded-lg bg-[#E7F6F3] text-[#0F766E] flex items-center justify-center">
            <Zap className="w-4 h-4" />
          </div>
          <h3 className="font-display text-[19px] font-semibold text-[#0B1921]">
            Win AI Skill Quizzes
          </h3>
          <p className="text-[13px] text-[#64748B] leading-relaxed">
            Complete 4-question challenges to gain up to{' '}
            <strong className="text-[#0F766E]">+₹20</strong> and{' '}
            <strong className="text-[#92400E]">+110 pts</strong> saved directly to your wallet.
          </p>
        </button>
      </div>

      {/* Hosted Teaching Workshops — Complete Session to Earn ₹ */}
      <div className="bg-white border border-[#E2E8F0] rounded-2xl p-6 sm:p-7 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-4 pb-3 border-b border-[#E2E8F0]">
          <div>
            <h3 className="font-display text-[22px] font-semibold text-[#0B1921]">
              Your Teaching Earnings ({hostedCourses.length})
            </h3>
            <p className="text-[13px] text-[#64748B]">
              Record completed peer teaching sessions to earn your listed rupee fee and teaching
              points.
            </p>
          </div>
          <button
            type="button"
            onClick={onOpenOfferModal}
            className="text-[13px] font-semibold text-[#0F766E] hover:text-[#115E59] cursor-pointer whitespace-nowrap"
          >
            + Offer New Workshop
          </button>
        </div>

        {hostedCourses.length === 0 ? (
          <div className="py-6 text-center space-y-3">
            <p className="text-[14px] text-[#64748B]">
              You haven&apos;t published any workshops yet. Share a skill you know to start earning
              ₹ rupees and points!
            </p>
            <button
              type="button"
              onClick={onOpenOfferModal}
              className="px-4 py-2 text-[13px] font-semibold text-white bg-[#0F766E] hover:bg-[#115E59] rounded-md cursor-pointer"
            >
              Offer Your First Skill (+₹30 Bonus)
            </button>
          </div>
        ) : (
          <div className="divide-y divide-[#F1F4F7]">
            {hostedCourses.map((course) => (
              <div
                key={course.id}
                className="py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
              >
                <div className="min-w-0">
                  <p className="font-medium text-[15px] text-[#0B1921] truncate">{course.title}</p>
                  <p className="text-[12.5px] text-[#64748B] mt-0.5">
                    {course.category} · {course.level} · Fee{' '}
                    <span className="font-mono font-semibold text-[#0F766E]">₹{course.credits}</span>{' '}
                    per student · Free swap for {course.seekingSkill}
                  </p>
                </div>
                <div className="flex items-center gap-2 shrink-0">
                  <button
                    type="button"
                    onClick={() => onEarnFromTeaching(course)}
                    className="inline-flex items-center gap-1.5 px-3.5 py-2 text-[12.5px] font-semibold text-white bg-[#0F766E] hover:bg-[#115E59] rounded-lg transition-colors whitespace-nowrap cursor-pointer min-h-[38px]"
                  >
                    <IndianRupee className="w-3.5 h-3.5" />
                    Record Taught Session (+₹{course.credits})
                  </button>
                  <button
                    type="button"
                    onClick={() => onDeleteHostedCourse(course.id)}
                    aria-label={`Delete ${course.title}`}
                    className="p-2 text-[#94A3B8] hover:text-[#DC2626] rounded-md cursor-pointer"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Transaction Ledger */}
      <div>
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-[#E2E8F0]">
          <h3 className="font-display text-[22px] font-semibold text-[#0F172A]">
            Rupees &amp; Rewards Ledger
          </h3>

          <div
            className="inline-flex items-center gap-1 p-1 bg-[#F1F4F7] rounded-lg self-start"
            role="tablist"
            aria-label="Filter transactions"
          >
            {(['All', 'Earned', 'Spent', 'Bonus'] as TxFilter[]).map((item) => (
              <button
                key={item}
                type="button"
                role="tab"
                aria-selected={filter === item}
                onClick={() => setFilter(item)}
                className={`px-3 py-1.5 text-[12px] font-medium rounded-md transition-colors whitespace-nowrap cursor-pointer ${
                  filter === item
                    ? 'bg-white text-[#0F172A] shadow-sm'
                    : 'text-[#64748B] hover:text-[#0F172A]'
                }`}
              >
                {item}
              </button>
            ))}
          </div>
        </div>

        {visibleTransactions.length === 0 ? (
          <div className="mt-4 bg-white border border-[#E2E8F0] rounded-xl p-8 text-center text-[14px] text-[#64748B]">
            No simulated transactions in the “{filter}” view yet.
          </div>
        ) : (
          <div className="mt-4 overflow-x-auto bg-white border border-[#E2E8F0] rounded-xl">
            <table className="w-full text-left border-collapse min-w-[600px]">
              <thead>
                <tr className="border-b border-[#E2E8F0] text-[12px] font-semibold text-[#64748B]">
                  <th className="py-3.5 px-5">Date</th>
                  <th className="py-3.5 px-5">Activity</th>
                  <th className="py-3.5 px-5">Type</th>
                  <th className="py-3.5 px-5 text-right">Amount (₹)</th>
                  <th className="py-3.5 px-5 text-right">Balance After</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#F1F4F7] text-[14px]">
                {visibleTransactions.map((tx) => {
                  const isPositive = tx.amount > 0;
                  return (
                    <tr key={tx.id} className="hover:bg-[#F8F9FB] transition-colors">
                      <td className="py-3.5 px-5 text-[#64748B] tabular-nums whitespace-nowrap">
                        {formatDateLabel(tx.date)}
                      </td>
                      <td className="py-3.5 px-5 font-medium text-[#0F172A]">{tx.label}</td>
                      <td className="py-3.5 px-5 text-[13px] text-[#475569]">{tx.category}</td>
                      <td
                        className={`py-3.5 px-5 text-right font-mono font-semibold tabular-nums whitespace-nowrap ${
                          isPositive ? 'text-[#0F766E]' : 'text-[#0F172A]'
                        }`}
                      >
                        {isPositive ? `+₹${tx.amount}` : `-₹${Math.abs(tx.amount)}`}
                      </td>
                      <td className="py-3.5 px-5 text-right font-mono text-[#64748B] tabular-nums whitespace-nowrap">
                        ₹{tx.balanceAfter}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </section>
  );
}
