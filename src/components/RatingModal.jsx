import React, { useState, useEffect } from 'react';
import { X, Star, Heart, ThumbsUp, Sparkles, Send, Check, MessageSquare, ShieldCheck, CheckCircle2, Edit3, PlusCircle } from 'lucide-react';
import { sendTelegramNotification } from '../utils/visitorTracker';
import { playClickSound, playSuccessSound } from '../utils/audio';
import { hasUserVoted, getUserReview, saveUserReview } from '../utils/reviewsData';

const RATING_LABELS = {
  1: "Yaxshilash kerak",
  2: "Qoniqarli",
  3: "Yaxshi",
  4: "A'lo darajada! ⭐️",
  5: "Mukammal / Masterpiece! 🔥"
};

const QUICK_TAGS = [
  '🔥 Ajoyib Dizayn',
  '⚡️ Ultra Tezkor',
  '💻 Toza Arxitektura',
  '🎵 Qulay Musiqa Pleyeri',
  '🚀 Hamkorlikka Tayyorman'
];

const RatingModal = ({ isOpen, onClose, onShowToast, onReviewSubmitted, lang = 'uz' }) => {
  const [rating, setRating] = useState(5);
  const [hoverRating, setHoverRating] = useState(0);
  const [selectedTags, setSelectedTags] = useState(['🔥 Ajoyib Dizayn', '⚡️ Ultra Tezkor']);
  const [visitorName, setVisitorName] = useState('');
  const [comment, setComment] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [alreadyVoted, setAlreadyVoted] = useState(false);
  const [existingReview, setExistingReview] = useState(null);
  const [justSubmitted, setJustSubmitted] = useState(false);
  const [showForm, setShowForm] = useState(true);

  useEffect(() => {
    if (isOpen) {
      const voted = hasUserVoted();
      setAlreadyVoted(voted);
      if (voted) {
        const past = getUserReview();
        setExistingReview(past);
        if (past) {
          setRating(past.rating || 5);
          if (past.name && past.name !== 'Mehmon' && past.name !== 'Siz') {
            setVisitorName(past.name);
          }
          if (past.comment && !past.comment.includes('avvalroq')) {
            setComment(past.comment);
          }
          if (past.tags && past.tags.length > 0) {
            setSelectedTags(past.tags);
          }
        }
        setShowForm(false);
      } else {
        setShowForm(true);
      }
      setJustSubmitted(false);
    }
  }, [isOpen]);

  if (!isOpen) return null;

  const toggleTag = (tag) => {
    playClickSound();
    setSelectedTags((prev) =>
      prev.includes(tag) ? prev.filter((t) => t !== tag) : [...prev, tag]
    );
  };

  const handleScrollToReviews = () => {
    playClickSound();
    onClose();
    setTimeout(() => {
      const el = document.getElementById('reviews');
      if (el) {
        el.scrollIntoView({ behavior: 'smooth' });
      }
    }, 200);
  };

  const handleStartNewReview = () => {
    playClickSound();
    setRating(5);
    setVisitorName('');
    setComment('');
    setSelectedTags(['🔥 Ajoyib Dizayn', '⚡️ Ultra Tezkor']);
    setShowForm(true);
  };

  const handleEditReview = () => {
    playClickSound();
    if (existingReview) {
      setRating(existingReview.rating || 5);
      if (existingReview.name && existingReview.name !== 'Mehmon' && existingReview.name !== 'Siz') {
        setVisitorName(existingReview.name);
      }
      if (existingReview.comment) {
        setComment(existingReview.comment);
      }
      if (existingReview.tags) {
        setSelectedTags(existingReview.tags);
      }
    }
    setShowForm(true);
  };

  const handleSubmit = async (e) => {
    e?.preventDefault();
    if (rating === 0) return;

    playSuccessSound();
    setIsSubmitting(true);

    const activeRating = rating || 5;
    const starsString = '⭐️'.repeat(activeRating);
    const timeString = new Date().toLocaleString('uz-UZ', { timeZone: 'Asia/Tashkent' });

    // 1. Mahalliy xotiraga (va sayt pastidagi ro'yxatga) doimiy saqlash
    const savedReview = saveUserReview({
      name: visitorName.trim() || 'Mehmon',
      rating: activeRating,
      tags: selectedTags,
      comment: comment.trim(),
    });

    // 2. Telegram Botga to'liq formatlangan hisobot yuborish
    let message = `🌟 <b>YANGI PORTFOLIO BAHOSI!</b> 🌟\n\n`;
    message += `👤 <b>Baholovchi:</b> ⭐️ <b>${visitorName.trim() || 'Mehmon'}</b>\n`;
    message += `⭐️ <b>Baho:</b> ${starsString} (${activeRating} / 5 - ${RATING_LABELS[activeRating]})\n`;
    
    if (selectedTags.length > 0) {
      message += `🏷 <b>Taassurotlar:</b> ${selectedTags.join(', ')}\n`;
    }

    if (comment.trim()) {
      message += `💬 <b>Fikr / Izoh:</b>\n<i>"${comment.trim()}"</i>\n`;
    }

    message += `\n🕒 <b>Vaqt:</b> ${timeString} (Toshkent vaqti)\n`;
    message += `🌐 <b>Sayt:</b> https://zxam-portfolio.vercel.app/`;

    await sendTelegramNotification(message);

    setIsSubmitting(false);
    setJustSubmitted(true);
    setAlreadyVoted(true);
    setShowForm(false);
    setExistingReview(savedReview);

    onReviewSubmitted?.(savedReview);
    onShowToast?.('⭐️ Katta rahmat! Bahoyingiz saytda saqlandi va yetkazildi.');
  };

  return (
    <div
      data-lenis-prevent="true"
      className="fixed inset-0 z-50 flex items-center justify-center p-4 sm:p-6 bg-black/85 backdrop-blur-md animate-fadeIn"
      role="dialog"
      aria-modal="true"
    >
      <div
        className="fixed inset-0 cursor-pointer"
        onClick={() => {
          playClickSound();
          onClose();
        }}
      />

      <div
        data-lenis-prevent="true"
        className="relative w-full max-w-lg bg-[#0d0d11] border border-white/15 rounded-2xl p-6 sm:p-8 max-h-[92vh] overflow-y-auto shadow-2xl text-white custom-scrollbar overscroll-contain touch-pan-y z-20"
      >
        {/* Close Button */}
        <button
          onClick={() => {
            playClickSound();
            onClose();
          }}
          className="absolute top-5 right-5 p-2 rounded-lg hover:bg-white/10 text-zinc-400 hover:text-white transition-colors cursor-pointer"
          aria-label="Yopish"
        >
          <X className="w-5 h-5" />
        </button>

        {/* Modal Header */}
        <div className="flex items-center gap-3 pb-4 border-b border-white/10 mb-6">
          <div className="w-10 h-10 rounded-xl bg-[#e60000]/10 border border-[#e60000]/30 flex items-center justify-center text-[#e60000]">
            <Sparkles className="w-5 h-5" />
          </div>
          <div>
            <h3 className="font-editorial text-xl font-bold uppercase tracking-tight text-white flex items-center gap-2">
              PORTFOLIONI BAHOLASH <span className="text-[10px] font-mono py-0.5 px-2 bg-[#e60000] text-white rounded">FEEDBACK</span>
            </h3>
            <p className="text-xs text-zinc-400 font-sans">
              O'z fikr va bahoyingizni qoldiring &bull; Saytda doimiy saqlanadi
            </p>
          </div>
        </div>

        {/* HOLAT 1: HOZIRGINA YUBORILGAN HOLAT */}
        {justSubmitted ? (
          <div className="py-8 text-center space-y-5 animate-fadeIn">
            <div className="w-16 h-16 mx-auto rounded-full bg-emerald-500/10 border border-emerald-500/30 flex items-center justify-center text-emerald-400 shadow-[0_0_25px_rgba(16,185,129,0.3)]">
              <Check className="w-8 h-8" />
            </div>
            <div>
              <h4 className="font-editorial text-2xl font-bold text-white uppercase">
                TASHAKKUR!
              </h4>
              <p className="text-xs text-zinc-300 font-sans mt-2 max-w-sm mx-auto leading-relaxed">
                Sizning bahoingiz qabul qilindi va saytning pastki qismidagi <strong>"SAYT BAHOLARI"</strong> bo'limida muvaffaqiyatli saqlandi!
              </p>
            </div>

            <div className="flex flex-col sm:flex-row gap-3 justify-center pt-2">
              <button
                onClick={handleScrollToReviews}
                className="px-6 py-3 bg-[#e60000] hover:bg-[#ff1a1a] text-white font-mono text-xs uppercase font-bold rounded-xl transition-colors cursor-pointer"
              >
                SAYTDA KO'RISH
              </button>
              <button
                onClick={() => {
                  playClickSound();
                  onClose();
                }}
                className="px-6 py-3 border border-white/20 hover:border-white text-zinc-300 font-mono text-xs uppercase rounded-xl transition-colors cursor-pointer"
              >
                YOPISH
              </button>
            </div>
          </div>
        ) : alreadyVoted && !showForm ? (
          /* HOLAT 2: AVVAL BAHO BERGAN, LEKIN O'ZGARTIRISH YOKI YANA QO'SHISH IMKONI BOR */
          <div className="py-4 space-y-6 animate-fadeIn">
            <div className="p-5 rounded-2xl bg-emerald-500/10 border border-emerald-500/30 text-center space-y-3">
              <div className="w-12 h-12 mx-auto rounded-full bg-emerald-500/20 border border-emerald-500/40 flex items-center justify-center text-emerald-400 shadow-[0_0_20px_rgba(16,185,129,0.3)]">
                <CheckCircle2 className="w-6 h-6" />
              </div>
              <h4 className="font-editorial text-xl font-bold text-white uppercase">
                SIZ ALLAQACHON BAHOLAGANSIZ!
              </h4>
              <p className="text-xs text-zinc-300 font-sans max-w-sm mx-auto">
                Bahoingiz sayt xotirasida muvaffaqiyatli saqlangan. Istasangiz bahoingizni yangilashingiz yoki yana yangi fikr qo'shishingiz mumkin.
              </p>
            </div>

            {/* Displaying User's Previous Review */}
            {existingReview && (
              <div className="p-4 rounded-xl bg-white/[0.03] border border-white/10 space-y-2.5 font-mono text-xs">
                <div className="flex items-center justify-between text-zinc-400 text-[11px]">
                  <span>// SIZNING QOLDIRGAN BAHONGIZ:</span>
                  <span>{existingReview.date || 'Yaqinda'}</span>
                </div>

                <div className="flex items-center gap-1.5 py-1">
                  {[1, 2, 3, 4, 5].map((s) => (
                    <Star
                      key={s}
                      className={`w-5 h-5 ${
                        s <= (existingReview.rating || 5)
                          ? 'fill-amber-400 text-amber-400'
                          : 'text-zinc-700'
                      }`}
                    />
                  ))}
                  <span className="ml-2 font-bold text-white">
                    {existingReview.rating || 5} / 5
                  </span>
                </div>

                {existingReview.tags && existingReview.tags.length > 0 && (
                  <div className="flex flex-wrap gap-1 pt-1">
                    {existingReview.tags.map((t, i) => (
                      <span key={i} className="px-2 py-0.5 rounded bg-white/5 text-[10px] text-zinc-300">
                        {t}
                      </span>
                    ))}
                  </div>
                )}

                {existingReview.comment && (
                  <p className="text-xs font-sans text-zinc-300 italic pt-1 border-t border-white/10">
                    "{existingReview.comment}"
                  </p>
                )}
              </div>
            )}

            {/* Actions: Edit, Add New, View All */}
            <div className="flex flex-col gap-2.5 pt-2">
              <div className="flex flex-col sm:flex-row gap-2.5">
                <button
                  type="button"
                  onClick={handleEditReview}
                  className="flex-1 py-3 px-4 bg-white/10 hover:bg-white/20 border border-white/20 text-white font-mono text-xs uppercase font-bold rounded-xl transition-all flex items-center justify-center gap-2 cursor-pointer"
                >
                  <Edit3 className="w-4 h-4 text-amber-400" />
                  <span>BAHONI TAHRIRLASH</span>
                </button>

                <button
                  type="button"
                  onClick={handleStartNewReview}
                  className="flex-1 py-3 px-4 bg-[#e60000] hover:bg-[#ff1a1a] text-white font-mono text-xs uppercase font-bold rounded-xl transition-all flex items-center justify-center gap-2 cursor-pointer shadow-lg shadow-[#e60000]/20"
                >
                  <PlusCircle className="w-4 h-4" />
                  <span>YANA BAHO QO'SHISH</span>
                </button>
              </div>

              <div className="flex gap-2.5">
                <button
                  type="button"
                  onClick={handleScrollToReviews}
                  className="flex-1 py-2.5 border border-white/15 hover:border-white/30 text-zinc-300 hover:text-white font-mono text-xs uppercase rounded-xl transition-colors cursor-pointer text-center"
                >
                  BARCHA BAHOLARNI KO'RISH
                </button>
                <button
                  type="button"
                  onClick={() => {
                    playClickSound();
                    onClose();
                  }}
                  className="py-2.5 px-6 rounded-xl border border-white/15 hover:border-white text-zinc-400 font-mono text-xs uppercase transition-colors cursor-pointer"
                >
                  YOPISH
                </button>
              </div>
            </div>
          </div>
        ) : (
          /* HOLAT 3: BAHO QO'YISH VA YUBORISH FORMASI */
          <form onSubmit={handleSubmit} className="space-y-6 animate-fadeIn">
            
            {/* Interactive Star Rating */}
            <div className="flex flex-col items-center justify-center p-5 rounded-xl bg-white/[0.02] border border-white/10 space-y-3">
              <div className="flex items-center gap-2">
                {[1, 2, 3, 4, 5].map((star) => (
                  <button
                    key={star}
                    type="button"
                    onClick={() => {
                      playClickSound();
                      setRating(star);
                    }}
                    onMouseEnter={() => setHoverRating(star)}
                    onMouseLeave={() => setHoverRating(0)}
                    className="p-1 transition-transform hover:scale-125 focus:outline-none cursor-pointer"
                  >
                    <Star
                      className={`w-8 h-8 sm:w-9 sm:h-9 transition-colors ${
                        (hoverRating || rating) >= star
                          ? 'fill-amber-400 text-amber-400 drop-shadow-[0_0_12px_rgba(251,191,36,0.6)]'
                          : 'text-zinc-700 hover:text-zinc-500'
                      }`}
                    />
                  </button>
                ))}
              </div>

              {/* Dynamic Rating Label */}
              <div className="font-mono text-xs font-semibold text-white tracking-wider uppercase">
                {RATING_LABELS[hoverRating || rating] || 'Baholang'}
              </div>
            </div>

            {/* Quick Impression Tags */}
            <div className="space-y-2">
              <label className="block font-mono text-xs text-zinc-400 uppercase tracking-wider">
                // SIZGA NIMA YOQDI? (Bir nechta tanlash mumkin):
              </label>
              <div className="flex flex-wrap gap-2">
                {QUICK_TAGS.map((tag) => {
                  const isSelected = selectedTags.includes(tag);
                  return (
                    <button
                      key={tag}
                      type="button"
                      onClick={() => toggleTag(tag)}
                      className={`px-3 py-1.5 rounded-lg text-xs font-mono transition-all cursor-pointer border ${
                        isSelected
                          ? 'bg-[#e60000]/15 border-[#e60000] text-white font-bold shadow-[0_0_12px_rgba(230,0,0,0.3)]'
                          : 'bg-white/[0.02] border-white/10 text-zinc-400 hover:text-white hover:border-white/20'
                      }`}
                    >
                      {tag}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Name or Contact Input */}
            <div className="space-y-1.5">
              <label className="block font-mono text-xs text-zinc-400 uppercase tracking-wider">
                // ISM YOKI TELEGRAM PROFILINGIZ (Ixtiyoriy):
              </label>
              <input
                type="text"
                value={visitorName}
                onChange={(e) => setVisitorName(e.target.value)}
                placeholder="Masalan: Sardor yoki @username"
                className="w-full bg-[#14141a] border border-white/15 focus:border-[#e60000] rounded-lg px-3.5 py-2.5 text-xs font-sans text-white focus:outline-none transition-colors"
              />
            </div>

            {/* Comment or Message */}
            <div className="space-y-1.5">
              <label className="block font-mono text-xs text-zinc-400 uppercase tracking-wider">
                // FIKR-MULOHAZA YOKI IZOHINGIZ (Ixtiyoriy):
              </label>
              <textarea
                rows={3}
                value={comment}
                onChange={(e) => setComment(e.target.value)}
                placeholder="Sayt haqidagi taassurotingizni yozing..."
                className="w-full bg-[#14141a] border border-white/15 focus:border-[#e60000] rounded-lg p-3 text-xs font-sans text-white focus:outline-none transition-colors resize-none"
              />
            </div>

            {/* Note: Saved in LocalStorage & Telegram */}
            <div className="flex items-center gap-2 text-[11px] font-mono text-emerald-400/90">
              <ShieldCheck className="w-4 h-4 text-emerald-400 shrink-0" />
              <span>Bahoingiz saytda (localStorage) va Telegram botda darhol saqlanadi.</span>
            </div>

            {/* Submit & Cancel Buttons */}
            <div className="flex flex-col sm:flex-row gap-2.5">
              {alreadyVoted && (
                <button
                  type="button"
                  onClick={() => {
                    playClickSound();
                    setShowForm(false);
                  }}
                  className="py-3 px-5 border border-white/20 hover:border-white text-zinc-300 font-mono text-xs uppercase rounded-xl transition-colors cursor-pointer"
                >
                  ORQAGA
                </button>
              )}
              <button
                type="submit"
                disabled={isSubmitting}
                className="flex-1 py-3.5 bg-[#e60000] hover:bg-[#ff1a1a] text-white font-mono text-xs uppercase font-bold rounded-xl transition-all shadow-lg hover:shadow-[0_0_20px_rgba(230,0,0,0.4)] flex items-center justify-center gap-2 cursor-pointer disabled:opacity-60"
              >
                <Send className="w-4 h-4" />
                <span>{isSubmitting ? 'Saqlanmoqda...' : 'BAHONI SAQLASH VA YUBORISH'}</span>
              </button>
            </div>
          </form>
        )}

      </div>
    </div>
  );
};

export default RatingModal;
