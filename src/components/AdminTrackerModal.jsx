import React, { useState, useEffect, useCallback } from 'react';
import { X, Send, ShieldCheck, UserCheck, MapPin, Clock, Copy, Check, RefreshCw, Lock, Trash2, Smartphone, Star, PlusCircle, RotateCcw } from 'lucide-react';
import { sendTelegramNotification, getLocalVisitorHistory } from '../utils/visitorTracker';
import { playClickSound, playSuccessSound } from '../utils/audio';
import { getAllReviews, addAdminReview, deleteReviewById, resetAllReviewsToDefault, exportReviewsJson } from '../utils/reviewsData';

const SECRET_PIN = '1108';

const AdminTrackerModal = ({ isOpen, onClose, onShowToast }) => {
  const [isUnlocked, setIsUnlocked] = useState(false);
  const [pinInput, setPinInput] = useState('');
  const [pinError, setPinError] = useState(false);
  const [activeTab, setActiveTab] = useState('visitors'); // 'visitors' | 'reviews'

  // Visitors state
  const [targetName, setTargetName] = useState('');
  const [generatedLink, setGeneratedLink] = useState('');
  const [copiedLink, setCopiedLink] = useState(false);
  const [isTesting, setIsTesting] = useState(false);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [history, setHistory] = useState([]);

  // Reviews manager state
  const [reviewsList, setReviewsList] = useState([]);
  const [showAddReviewForm, setShowAddReviewForm] = useState(false);
  const [newRevName, setNewRevName] = useState('');
  const [newRevRole, setNewRevRole] = useState('Tashrifchi');
  const [newRevRating, setNewRevRating] = useState(5);
  const [newRevComment, setNewRevComment] = useState('');
  const [newRevTags] = useState(['🔥 Ajoyib Dizayn', '⚡️ Ultra Tezkor']);

  const updateGeneratedLink = useCallback((name) => {
    const baseUrl = window.location.origin.includes('localhost')
      ? 'https://zxam-portfolio.vercel.app'
      : window.location.origin + window.location.pathname;
    if (name.trim()) {
      setGeneratedLink(`${baseUrl}?who=${encodeURIComponent(name.trim())}&ref=telegram`);
    } else {
      setGeneratedLink(`${baseUrl}?ref=telegram`);
    }
  }, []);

  useEffect(() => {
    if (isOpen) {
      setHistory(getLocalVisitorHistory());
      setReviewsList(getAllReviews());
      updateGeneratedLink(targetName);
    } else {
      setIsUnlocked(false);
      setPinInput('');
      setPinError(false);
      setShowAddReviewForm(false);
    }
  }, [isOpen, targetName, updateGeneratedLink]);

  const handlePinSubmit = (e) => {
    e?.preventDefault();
    if (pinInput.trim() === SECRET_PIN || pinInput.trim() === 'zxam') {
      playSuccessSound();
      setIsUnlocked(true);
      setPinError(false);
    } else {
      playClickSound();
      setPinError(true);
      setPinInput('');
    }
  };

  const handleRefresh = () => {
    playClickSound();
    setIsRefreshing(true);
    setHistory(getLocalVisitorHistory());
    setReviewsList(getAllReviews());
    setTimeout(() => setIsRefreshing(false), 500);
  };

  const handleClearHistory = () => {
    playClickSound();
    localStorage.removeItem('zxam_visitor_logs');
    setHistory([]);
    onShowToast?.('Tashriflar tarixi tozalandi!');
  };

  const handleTestBot = async () => {
    playClickSound();
    setIsTesting(true);
    const testMsg = `✅ <b>Sinov Xabari!</b>\n\n` +
      `👤 <b>Portfolio Egasi:</b> Ablakimov Jamshid (@zxam)\n` +
      `🎯 <b>zxam-portfolio.vercel.app</b> saytidan Telegram botingiz muvaffaqiyatli ulandi!\n\n` +
      `Endi kim kirsa yoki saytni baholasa, to'liq ma'lumotlar shu yerga keladi.`;
    
    const res = await sendTelegramNotification(testMsg);

    setIsTesting(false);
    if (res?.success) {
      playSuccessSound();
      onShowToast?.('✅ Sinov xabari Telegramingizga yuborildi!');
    } else {
      onShowToast?.('❌ Xatolik: Bot xabari yuborilmadi!');
    }
  };

  const handleCopyLink = () => {
    playClickSound();
    navigator.clipboard.writeText(generatedLink);
    setCopiedLink(true);
    onShowToast?.('Maxsus havola nusxalandi! Telegramda yuborishingiz mumkin.');
    setTimeout(() => setCopiedLink(false), 2500);
  };

  // Review management actions
  const handleAddNewReview = (e) => {
    e.preventDefault();
    if (!newRevName.trim()) {
      onShowToast?.('Iltimos, ismni kiriting!');
      return;
    }

    const created = addAdminReview({
      name: newRevName.trim(),
      role: newRevRole.trim() || 'Tashrifchi',
      rating: newRevRating,
      tags: newRevTags,
      comment: newRevComment.trim(),
    });

    if (created) {
      playSuccessSound();
      setReviewsList(getAllReviews());
      setShowAddReviewForm(false);
      setNewRevName('');
      setNewRevComment('');
      onShowToast?.('✅ Yangi baho muvaffaqiyatli qo\'shildi va saqlandi!');
    }
  };

  const handleDeleteReview = (revId) => {
    playClickSound();
    if (window.confirm('Haqiqatan ham ushbu bahoni o\'chirmoqchimisiz?')) {
      deleteReviewById(revId);
      setReviewsList(getAllReviews());
      onShowToast?.('Baho o\'chirildi.');
    }
  };

  const handleResetReviews = () => {
    playClickSound();
    if (window.confirm('Barcha baholarni boshlang\'ich tasdiqlangan holatga qaytarishni xohlaysizmi?')) {
      resetAllReviewsToDefault();
      setReviewsList(getAllReviews());
      onShowToast?.('✅ Barcha baholar boshlang\'ich tasdiqlangan holatga qaytarildi!');
    }
  };

  const handleExportReviews = () => {
    playClickSound();
    const json = exportReviewsJson();
    navigator.clipboard.writeText(json);
    onShowToast?.('📋 Barcha baholar JSON nusxasi olindi!');
  };

  if (!isOpen) return null;

  return (
    <div
      data-lenis-prevent="true"
      className="fixed inset-0 z-50 flex items-center justify-center p-4 sm:p-6 bg-black/85 backdrop-blur-md animate-fadeIn"
    >
      <div
        data-lenis-prevent="true"
        className="relative w-full max-w-2xl bg-[#0d0d11] border border-white/15 rounded-2xl p-6 sm:p-8 max-h-[90vh] overflow-y-auto shadow-2xl text-white custom-scrollbar overscroll-contain touch-pan-y"
      >
        
        {/* Header */}
        <div className="flex items-center justify-between pb-4 border-b border-white/10 mb-6">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-lg bg-[#e60000]/10 border border-[#e60000]/40 flex items-center justify-center text-[#e60000]">
              <ShieldCheck className="w-5 h-5" />
            </div>
            <div>
              <h3 className="font-editorial text-xl font-bold tracking-tight text-white flex items-center gap-2">
                ADMIN BOSHQARUV PANELI <span className="text-xs font-mono py-0.5 px-2 bg-[#e60000] text-white rounded">ZXAM</span>
              </h3>
              <p className="text-xs text-zinc-400 font-sans">
                Tashriflar telemetriyasi va sayt baholarini boshqarish
              </p>
            </div>
          </div>
          <button
            onClick={() => { playClickSound(); onClose(); }}
            className="p-2 rounded-lg hover:bg-white/10 text-zinc-400 hover:text-white transition-colors cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* PIN CODE PROTECTION SCREEN */}
        {!isUnlocked ? (
          <div className="py-8 flex flex-col items-center justify-center text-center space-y-4">
            <div className="w-14 h-14 rounded-full bg-[#e60000]/10 border border-[#e60000]/30 flex items-center justify-center text-[#e60000]">
              <Lock className="w-7 h-7" />
            </div>
            <div>
              <h4 className="font-editorial text-lg font-bold uppercase text-white">
                XAVFSIZLIK PAROLI
              </h4>
              <p className="text-xs text-zinc-400 mt-1 font-sans">
                Boshqaruv paneliga kirish uchun maxfiy kodni kiriting
              </p>
            </div>

            <form onSubmit={handlePinSubmit} className="flex flex-col sm:flex-row items-center gap-2 w-full max-w-xs mt-2">
              <input
                type="password"
                maxLength={8}
                value={pinInput}
                onChange={(e) => { setPinInput(e.target.value); setPinError(false); }}
                placeholder="••••"
                autoFocus
                className="w-full bg-[#14141a] border border-white/20 focus:border-[#e60000] rounded-lg px-4 py-2.5 text-center font-mono text-base tracking-widest text-white focus:outline-none"
              />
              <button
                type="submit"
                className="w-full sm:w-auto px-5 py-2.5 bg-[#e60000] hover:bg-[#ff1a1a] text-white font-mono text-xs uppercase font-bold rounded-lg transition-colors cursor-pointer shrink-0"
              >
                KIRISH
              </button>
            </form>

            {pinError && (
              <p className="text-xs text-red-500 font-mono">
                Noto'g'ri kod kiritildi! Qayta urinib ko'ring.
              </p>
            )}
          </div>
        ) : (
          /* UNLOCKED DASHBOARD */
          <div className="space-y-6 animate-fadeIn">
            
            {/* Tab Navigation */}
            <div className="flex border-b border-white/10 gap-2 font-mono text-xs">
              <button
                onClick={() => { playClickSound(); setActiveTab('visitors'); }}
                className={`pb-3 px-3 uppercase tracking-wider font-bold transition-colors cursor-pointer border-b-2 flex items-center gap-2 ${
                  activeTab === 'visitors'
                    ? 'border-[#e60000] text-white'
                    : 'border-transparent text-zinc-400 hover:text-white'
                }`}
              >
                <Smartphone className="w-4 h-4 text-[#e60000]" />
                <span>Tashriflar ({history.length})</span>
              </button>

              <button
                onClick={() => { playClickSound(); setActiveTab('reviews'); }}
                className={`pb-3 px-3 uppercase tracking-wider font-bold transition-colors cursor-pointer border-b-2 flex items-center gap-2 ${
                  activeTab === 'reviews'
                    ? 'border-amber-400 text-white'
                    : 'border-transparent text-zinc-400 hover:text-white'
                }`}
              >
                <Star className="w-4 h-4 text-amber-400 fill-amber-400" />
                <span>Sayt Baholari ({reviewsList.length})</span>
              </button>
            </div>

            {/* TAB 1: TASHRIFLAR JURNALI */}
            {activeTab === 'visitors' && (
              <div className="space-y-6 animate-fadeIn">
                {/* Status & Test Bar */}
                <div className="p-4 rounded-xl bg-white/[0.03] border border-white/10 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <div className="flex items-center gap-2.5">
                    <span className="w-2.5 h-2.5 rounded-full bg-emerald-500 animate-pulse" />
                    <div>
                      <div className="text-xs font-mono text-white font-semibold flex items-center gap-2">
                        <span>TELEGRAM BOT FAOL</span>
                        <span className="text-[10px] text-zinc-500 font-normal">ID: 6325191171</span>
                      </div>
                      <p className="text-[11px] text-zinc-400">Har bir tashrif va baholash to'g'ridan-to'g'ri botingizga yuborilmoqda</p>
                    </div>
                  </div>

                  <button
                    onClick={handleTestBot}
                    disabled={isTesting}
                    className="px-3.5 py-2 bg-[#e60000] hover:bg-[#ff1a1a] disabled:opacity-50 text-white rounded-lg text-xs font-bold font-mono transition-colors flex items-center justify-center gap-1.5 cursor-pointer shrink-0"
                  >
                    <Send className="w-3.5 h-3.5" />
                    <span>{isTesting ? 'Yuborilmoqda...' : 'Sinov Xabari'}</span>
                  </button>
                </div>

                {/* Maxsus Shaxsiy Link Yaratgich */}
                <div className="p-4 rounded-xl bg-white/[0.03] border border-white/10 space-y-3">
                  <div className="flex items-center gap-2 text-sm font-semibold text-zinc-200">
                    <UserCheck className="w-4 h-4 text-[#e60000]" />
                    <span>Shaxsiy Maxsus Havola (Ism yoki Username orqali bilish)</span>
                  </div>
                  <p className="text-xs text-zinc-400">
                    Do'stingiz yoki mijozning ismini yozib havolani oling:
                  </p>

                  <div className="flex gap-2">
                    <input
                      type="text"
                      value={targetName}
                      onChange={(e) => {
                        setTargetName(e.target.value);
                        updateGeneratedLink(e.target.value);
                      }}
                      placeholder="Masalan: Sardor, HR_Kompaniya, @user..."
                      className="flex-1 bg-[#14141a] border border-white/10 rounded-lg px-3 py-2 text-xs text-white focus:outline-none focus:border-[#e60000]"
                    />
                    <button
                      onClick={handleCopyLink}
                      className="px-4 py-2 bg-white/10 hover:bg-white/20 text-white rounded-lg text-xs font-bold transition-colors flex items-center gap-1.5 cursor-pointer"
                    >
                      {copiedLink ? <Check className="w-3.5 h-3.5 text-green-400" /> : <Copy className="w-3.5 h-3.5" />}
                      {copiedLink ? 'Nusxalandi' : 'Linkni olish'}
                    </button>
                  </div>

                  <div className="bg-black/50 p-2.5 rounded-lg border border-white/5 font-mono text-[11px] text-[#e60000] break-all select-all">
                    {generatedLink}
                  </div>
                </div>

                {/* Mahalliy Tashriflar Tarixi */}
                <div className="space-y-3">
                  <div className="flex items-center justify-between">
                    <div className="text-xs font-mono text-zinc-400 uppercase tracking-wider flex items-center gap-1.5">
                      <Clock className="w-3.5 h-3.5 text-[#e60000]" />
                      <span>Oxirgi Tashriflar Jurnali ({history.length})</span>
                    </div>
                    
                    <div className="flex items-center gap-3">
                      <button
                        onClick={handleRefresh}
                        className="text-xs text-zinc-400 hover:text-white flex items-center gap-1 cursor-pointer transition-colors"
                      >
                        <RefreshCw className={`w-3.5 h-3.5 ${isRefreshing ? 'animate-spin text-[#e60000]' : ''}`} />
                        <span>Yangilash</span>
                      </button>

                      {history.length > 0 && (
                        <button
                          onClick={handleClearHistory}
                          className="text-xs text-zinc-500 hover:text-red-400 flex items-center gap-1 cursor-pointer transition-colors"
                          title="Tarixni tozalash"
                        >
                          <Trash2 className="w-3 h-3" />
                          <span>Tozalash</span>
                        </button>
                      )}
                    </div>
                  </div>

                  {history.length === 0 ? (
                    <div className="text-center py-8 text-xs text-zinc-500 font-mono bg-black/30 rounded-lg border border-white/5">
                      Hozircha saqlangan mahalliy tashriflar mavjud emas.
                    </div>
                  ) : (
                    <div className="space-y-2 max-h-64 overflow-y-auto pr-1 custom-scrollbar">
                      {history.map((item, idx) => (
                        <div key={idx} className="p-3.5 bg-white/[0.02] border border-white/5 hover:border-white/15 rounded-lg text-xs font-mono flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 transition-colors">
                          <div className="space-y-1">
                            <div className="text-white font-bold flex items-center gap-2 flex-wrap">
                              <MapPin className="w-3.5 h-3.5 text-[#e60000] shrink-0" />
                              <span>{item.geo?.city || 'Noma\'lum'}, {item.geo?.country || 'O\'zbekiston'}</span>
                              
                              {item.urlParams?.targetUser && (
                                <span className="bg-[#e60000]/20 text-[#e60000] border border-[#e60000]/30 px-2 py-0.5 rounded text-[10px] font-semibold">
                                  ⭐️ {item.urlParams.targetUser}
                                </span>
                              )}

                              {item.tgUser?.username && item.tgUser.username !== 'Mavjud emas' && (
                                <span className="bg-sky-500/10 text-sky-400 border border-sky-500/20 px-2 py-0.5 rounded text-[10px]">
                                  {item.tgUser.username}
                                </span>
                              )}
                            </div>

                            <div className="text-zinc-400 text-[11px] flex items-center gap-2 flex-wrap">
                              <span className="flex items-center gap-1 text-zinc-300">
                                <Smartphone className="w-3 h-3 text-zinc-500" />
                                {item.device?.device}
                              </span>
                              <span className="text-zinc-600">&bull;</span>
                              <span>{item.device?.browser}</span>
                              <span className="text-zinc-600">&bull;</span>
                              <span className="text-zinc-500">IP: {item.geo?.ip}</span>
                            </div>
                          </div>

                          <div className="text-zinc-500 text-[10px] sm:text-right shrink-0">
                            {item.time}
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </div>
            )}

            {/* TAB 2: BAHOLAR BOSHQARUVI */}
            {activeTab === 'reviews' && (
              <div className="space-y-5 animate-fadeIn">
                
                {/* Reviews Action Bar */}
                <div className="flex flex-wrap items-center justify-between gap-3 p-3.5 rounded-xl bg-white/[0.03] border border-white/10">
                  <div className="flex items-center gap-3">
                    <span className="font-mono text-xs text-zinc-300">
                      Jami baholar: <strong className="text-amber-400">{reviewsList.length} ta</strong>
                    </span>
                    <span className="text-zinc-600">&bull;</span>
                    <span className="font-mono text-xs text-zinc-300">
                      O'rtacha: <strong className="text-white">
                        {(reviewsList.reduce((acc, r) => acc + (Number(r.rating) || 5), 0) / (reviewsList.length || 1)).toFixed(1)} / 5.0
                      </strong>
                    </span>
                  </div>

                  <div className="flex items-center gap-2 flex-wrap">
                    <button
                      onClick={() => setShowAddReviewForm((prev) => !prev)}
                      className="px-3 py-1.5 bg-[#e60000] hover:bg-[#ff1a1a] text-white rounded-lg text-xs font-mono font-bold flex items-center gap-1.5 cursor-pointer transition-colors"
                    >
                      <PlusCircle className="w-3.5 h-3.5" />
                      <span>{showAddReviewForm ? 'Bekor qilish' : 'Yangi Baho Qo\'shish'}</span>
                    </button>

                    <button
                      onClick={handleExportReviews}
                      className="px-3 py-1.5 bg-white/10 hover:bg-white/20 text-white rounded-lg text-xs font-mono flex items-center gap-1.5 cursor-pointer transition-colors"
                      title="Barcha baholarni JSON sifatida nusxalash"
                    >
                      <Copy className="w-3.5 h-3.5" />
                      <span>Eksport</span>
                    </button>

                    <button
                      onClick={handleResetReviews}
                      className="px-3 py-1.5 border border-white/20 hover:border-amber-400 text-zinc-300 hover:text-white rounded-lg text-xs font-mono flex items-center gap-1.5 cursor-pointer transition-colors"
                      title="Boshlang'ich 5 ta tasdiqlangan bahoga qaytarish"
                    >
                      <RotateCcw className="w-3.5 h-3.5 text-amber-400" />
                      <span>Tiklash</span>
                    </button>
                  </div>
                </div>

                {/* New Review Form */}
                {showAddReviewForm && (
                  <form onSubmit={handleAddNewReview} className="p-4 rounded-xl bg-white/[0.04] border border-[#e60000]/40 space-y-3 animate-fadeIn">
                    <h5 className="font-editorial text-sm font-bold uppercase text-white flex items-center gap-2">
                      <Star className="w-4 h-4 text-amber-400" />
                      Yangi Baho Qo'shish
                    </h5>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      <div>
                        <label className="block text-[11px] font-mono text-zinc-400 mb-1">Ism:</label>
                        <input
                          type="text"
                          required
                          value={newRevName}
                          onChange={(e) => setNewRevName(e.target.value)}
                          placeholder="Masalan: Dilshod Rahimov"
                          className="w-full bg-[#14141a] border border-white/15 rounded-lg px-3 py-1.5 text-xs text-white focus:outline-none focus:border-[#e60000]"
                        />
                      </div>

                      <div>
                        <label className="block text-[11px] font-mono text-zinc-400 mb-1">Kasbi / Lavozimi:</label>
                        <input
                          type="text"
                          value={newRevRole}
                          onChange={(e) => setNewRevRole(e.target.value)}
                          placeholder="Senior Developer, Designer..."
                          className="w-full bg-[#14141a] border border-white/15 rounded-lg px-3 py-1.5 text-xs text-white focus:outline-none focus:border-[#e60000]"
                        />
                      </div>
                    </div>

                    <div>
                      <label className="block text-[11px] font-mono text-zinc-400 mb-1">Baho (Yulduzlar):</label>
                      <div className="flex items-center gap-2">
                        {[1, 2, 3, 4, 5].map((s) => (
                          <button
                            key={s}
                            type="button"
                            onClick={() => setNewRevRating(s)}
                            className="cursor-pointer"
                          >
                            <Star
                              className={`w-6 h-6 ${
                                s <= newRevRating ? 'fill-amber-400 text-amber-400' : 'text-zinc-600'
                              }`}
                            />
                          </button>
                        ))}
                        <span className="font-mono text-xs text-white ml-2">{newRevRating} / 5</span>
                      </div>
                    </div>

                    <div>
                      <label className="block text-[11px] font-mono text-zinc-400 mb-1">Sharh / Fikr:</label>
                      <textarea
                        rows={2}
                        value={newRevComment}
                        onChange={(e) => setNewRevComment(e.target.value)}
                        placeholder="Sayt haqida ijobiy taassurot..."
                        className="w-full bg-[#14141a] border border-white/15 rounded-lg p-2.5 text-xs text-white focus:outline-none focus:border-[#e60000] resize-none"
                      />
                    </div>

                    <div className="flex justify-end gap-2 pt-1">
                      <button
                        type="button"
                        onClick={() => setShowAddReviewForm(false)}
                        className="px-4 py-2 border border-white/20 text-zinc-300 rounded-lg text-xs font-mono cursor-pointer"
                      >
                        Bekor qilish
                      </button>
                      <button
                        type="submit"
                        className="px-5 py-2 bg-[#e60000] hover:bg-[#ff1a1a] text-white font-bold font-mono text-xs rounded-lg cursor-pointer transition-colors shadow-md"
                      >
                        Saqlash va Saytga Qo'shish
                      </button>
                    </div>
                  </form>
                )}

                {/* Existing Reviews List */}
                <div className="space-y-2.5 max-h-72 overflow-y-auto pr-1 custom-scrollbar">
                  {reviewsList.map((rev) => (
                    <div
                      key={rev.id}
                      className="p-3.5 bg-white/[0.02] border border-white/10 hover:border-white/20 rounded-xl flex items-start justify-between gap-3 text-xs"
                    >
                      <div className="space-y-1 flex-1">
                        <div className="flex items-center gap-2 flex-wrap">
                          <span className="font-bold text-white text-sm">{rev.name}</span>
                          <span className="text-[10px] font-mono text-zinc-400">({rev.role || 'Tashrifchi'})</span>
                          <div className="flex items-center gap-0.5 ml-1">
                            {[1, 2, 3, 4, 5].map((s) => (
                              <Star
                                key={s}
                                className={`w-3 h-3 ${
                                  s <= (Number(rev.rating) || 5)
                                    ? 'fill-amber-400 text-amber-400'
                                    : 'text-zinc-700'
                                }`}
                              />
                            ))}
                          </div>
                        </div>

                        {rev.comment && (
                          <p className="text-zinc-300 font-sans italic text-xs leading-relaxed">
                            "{rev.comment}"
                          </p>
                        )}

                        <div className="flex items-center gap-2 text-[10px] font-mono text-zinc-500 pt-1">
                          <span>Sana: {rev.date}</span>
                          <span>&bull;</span>
                          <span>ID: {rev.id}</span>
                        </div>
                      </div>

                      <button
                        onClick={() => handleDeleteReview(rev.id)}
                        className="p-1.5 rounded-lg hover:bg-red-500/20 text-zinc-500 hover:text-red-400 transition-colors cursor-pointer shrink-0"
                        title="Bahoni o'chirish"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  ))}
                </div>

              </div>
            )}

          </div>
        )}

        {/* Footer info */}
        <div className="mt-6 pt-4 border-t border-white/10 flex items-center justify-between text-xs text-zinc-500 font-mono">
          <span>Maxfiy ochish: klaviaturada <kbd className="px-1.5 py-0.5 bg-white/10 rounded text-white font-bold">zxam</kbd> yozing</span>
          <button
            onClick={() => { playClickSound(); onClose(); }}
            className="text-zinc-400 hover:text-white transition-colors cursor-pointer"
          >
            Yopish
          </button>
        </div>

      </div>
    </div>
  );
};

export default AdminTrackerModal;
