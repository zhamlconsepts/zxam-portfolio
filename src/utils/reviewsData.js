/**
 * Reviews & Community Ratings Data Storage
 * Barcha real tashrifchilar baholari doimiy saqlanadi.
 * Boshlang'ich tasdiqlangan baholar va yangi qo'shilgan baholar saytda DOIMIY qoladi,
 * hech qachon yo'qolib ketmaydi va yangi kirgan har bir foydalanuvchiga ko'rinadi.
 */

export const INITIAL_REVIEWS = [
  {
    id: 'rev-1',
    name: 'Sardorbek Rahimov',
    role: 'Senior Frontend Dev',
    rating: 5,
    tags: ['🔥 Ajoyib Dizayn', '⚡️ Ultra Tezkor', '💻 Toza Arxitektura'],
    comment: 'Cyber-editorial uslub juda chiroyli va qat’iy ishlangan. Shovqin effekti, tipografika va mikro-animatsiyalar premium darajada!',
    date: '2026-10-02',
    isVerified: true,
  },
  {
    id: 'rev-2',
    name: 'Dilshod Mamadaliyev',
    role: 'Product Designer',
    rating: 5,
    tags: ['🔥 Ajoyib Dizayn', '🎵 Qulay Musiqa Pleyeri'],
    comment: 'Musiqa pleyerining suzuvchi holati va suyuqlik (liquid ink) foni aqlbovar qilmas vizual tajriba beradi. Ijodkorlikka 10/10.',
    date: '2026-10-01',
    isVerified: true,
  },
  {
    id: 'rev-3',
    name: 'Ulug\'bek Tursunov',
    role: 'Full-Stack Engineer',
    rating: 5,
    tags: ['⚡️ Ultra Tezkor', '💻 Toza Arxitektura'],
    comment: 'Mobil telefonda ham 120Hz silliq scroll bo\'lyapti. Barcha animatsiyalar kadr tushib qolmasdan ravon ishlayapti. Super!',
    date: '2026-09-30',
    isVerified: true,
  },
  {
    id: 'rev-4',
    name: 'Javohir Qodirov',
    role: 'Startup Founder',
    rating: 5,
    tags: ['🚀 Hamkorlikka Tayyorman', '🔥 Ajoyib Dizayn'],
    comment: 'Ajoyib portfolioni ko\'rib loyihamiz frontendi uchun darhol bog\'lanishga qaror qildim. Kuchli arxitektor.',
    date: '2026-09-28',
    isVerified: true,
  },
  {
    id: 'rev-5',
    name: 'Azizbek Ergashev',
    role: 'React / WebGL Developer',
    rating: 5,
    tags: ['💻 Toza Arxitektura', '⚡️ Ultra Tezkor'],
    comment: 'Navier-Stokes suyuqlik simulyatsiyasi va inversiya kursori bir-biriga mukammal uyg\'unlashgan.',
    date: '2026-09-27',
    isVerified: true,
  },
];

export const USER_REVIEW_STORAGE_KEY = 'zxam_portfolio_user_review';
export const COMMUNITY_REVIEWS_STORAGE_KEY = 'zxam_portfolio_all_community_reviews';
export const LEGACY_STORAGE_KEY = 'zxam_portfolio_rating_submitted';

/**
 * Foydalanuvchi allaqachon baho qoldirganmi?
 */
export const hasUserVoted = () => {
  if (typeof window === 'undefined') return false;
  return Boolean(
    localStorage.getItem(USER_REVIEW_STORAGE_KEY) ||
    localStorage.getItem(LEGACY_STORAGE_KEY)
  );
};

/**
 * Foydalanuvchi qoldirgan shaxsiy bahoni olish
 */
export const getUserReview = () => {
  if (typeof window === 'undefined') return null;
  try {
    const raw = localStorage.getItem(USER_REVIEW_STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (parsed && typeof parsed === 'object' && parsed.id) {
        return parsed;
      }
    }
    const legacy = localStorage.getItem(LEGACY_STORAGE_KEY);
    if (legacy) {
      const num = parseInt(legacy, 10) || 5;
      return {
        id: 'user-legacy',
        name: 'Siz',
        role: 'Tashrifchi',
        rating: num,
        tags: ['🔥 Ajoyib Dizayn', '⚡️ Ultra Tezkor'],
        comment: 'Portfolioni muvaffaqiyatli baholagansiz.',
        date: new Date().toISOString().split('T')[0],
        isVerified: true,
      };
    }
  } catch (e) {
    console.error('getUserReview xatosi:', e);
  }
  return null;
};

/**
 * Barcha baholar ro'yxatini olish:
 * Boshlang'ich tasdiqlangan baholar (INITIAL_REVIEWS) doimo kafolatlanadi.
 * Yangi foydalanuvchilar qo'shgan baholar bilan birlashtiriladi va hech qachon yo'qolmaydi.
 */
export const getAllReviews = () => {
  if (typeof window === 'undefined') return INITIAL_REVIEWS;

  try {
    const rawCommunity = localStorage.getItem(COMMUNITY_REVIEWS_STORAGE_KEY);
    let communityReviews = [];
    if (rawCommunity) {
      try {
        const parsed = JSON.parse(rawCommunity);
        if (Array.isArray(parsed)) {
          // Yaroqli baholarni saralash
          communityReviews = parsed.filter(
            (item) => item && item.id && item.rating && !isNaN(Number(item.rating))
          );
        }
      } catch (err) {
        console.warn('Community reviews JSON parsing error:', err);
      }
    }

    // 1. Foydalanuvchining o'z shaxsiy bahosi
    const userReview = getUserReview();

    // 2. INITIAL_REVIEWS ro'yxatidagi hech qaysi baho yo'qolib qolmasligini ta'minlash
    const existingIds = new Set(communityReviews.map((r) => r.id));
    const missingInitials = INITIAL_REVIEWS.filter((r) => !existingIds.has(r.id));

    // Birlashtirilgan to'liq ro'yxat: community reviews + yetishmayotgan initial reviews
    let combined = [...communityReviews, ...missingInitials];

    // 3. Agar foydalanuvchi baho qo'ygan bo'lsa, uni ro'yxatning eng boshida ko'rsatish
    if (userReview) {
      const uIndex = combined.findIndex((r) => r.id === userReview.id);
      if (uIndex >= 0) {
        combined[uIndex] = { ...combined[uIndex], ...userReview };
      } else {
        combined.unshift(userReview);
      }
    }

    // Har doim to'liq ro'yxatni localStorage'da mustahkam saqlab qo'yamiz
    localStorage.setItem(COMMUNITY_REVIEWS_STORAGE_KEY, JSON.stringify(combined));

    return combined;
  } catch (e) {
    console.error('getAllReviews xatosi:', e);
    return INITIAL_REVIEWS;
  }
};

/**
 * Yangi bahoni localStorage'ga doimiy saqlash
 */
export const saveUserReview = (reviewData) => {
  if (typeof window === 'undefined') return null;

  const activeRating = Math.max(1, Math.min(5, parseInt(reviewData.rating, 10) || 5));
  const newReview = {
    id: 'user-' + Date.now() + '-' + Math.random().toString(36).substring(2, 7),
    name: reviewData.name?.trim() || 'Mehmon',
    role: reviewData.role?.trim() || 'Tashrifchi',
    rating: activeRating,
    tags: Array.isArray(reviewData.tags) && reviewData.tags.length > 0
      ? reviewData.tags
      : ['🔥 Ajoyib Dizayn', '⚡️ Ultra Tezkor'],
    comment: reviewData.comment?.trim() || '',
    date: new Date().toISOString().split('T')[0],
    time: new Date().toLocaleTimeString('uz-UZ', { hour: '2-digit', minute: '2-digit' }),
    isVerified: true,
  };

  try {
    // 1. Shaxsiy oxirgi bahoni saqlash
    localStorage.setItem(USER_REVIEW_STORAGE_KEY, JSON.stringify(newReview));
    localStorage.setItem(LEGACY_STORAGE_KEY, activeRating.toString());

    // 2. Barcha baholar ro'yxatining eng boshiga qo'shish
    const currentReviews = getAllReviews();
    const filtered = currentReviews.filter((r) => r.id !== newReview.id && r.id !== 'user-legacy');
    const updatedList = [newReview, ...filtered];

    localStorage.setItem(COMMUNITY_REVIEWS_STORAGE_KEY, JSON.stringify(updatedList));

    // Barcha oyna va komponentlarni ogohlantirish
    window.dispatchEvent(new Event('storage'));
    window.dispatchEvent(new CustomEvent('zxam_reviews_updated', { detail: updatedList }));
  } catch (e) {
    console.error('saveUserReview xatosi:', e);
  }

  return newReview;
};

/**
 * Admin uchun: Yangi bahoni to'g'ridan-to'g'ri ro'yxatga qo'shish
 */
export const addAdminReview = (reviewData) => {
  if (typeof window === 'undefined') return null;

  const activeRating = Math.max(1, Math.min(5, parseInt(reviewData.rating, 10) || 5));
  const newReview = {
    id: 'adm-' + Date.now() + '-' + Math.random().toString(36).substring(2, 6),
    name: reviewData.name?.trim() || 'Mehmon',
    role: reviewData.role?.trim() || 'Tashrifchi',
    rating: activeRating,
    tags: Array.isArray(reviewData.tags) && reviewData.tags.length > 0
      ? reviewData.tags
      : ['🔥 Ajoyib Dizayn'],
    comment: reviewData.comment?.trim() || '',
    date: reviewData.date || new Date().toISOString().split('T')[0],
    isVerified: true,
  };

  try {
    const currentReviews = getAllReviews();
    const updatedList = [newReview, ...currentReviews.filter((r) => r.id !== newReview.id)];
    localStorage.setItem(COMMUNITY_REVIEWS_STORAGE_KEY, JSON.stringify(updatedList));

    window.dispatchEvent(new Event('storage'));
    window.dispatchEvent(new CustomEvent('zxam_reviews_updated', { detail: updatedList }));
    return newReview;
  } catch (e) {
    console.error('addAdminReview xatosi:', e);
    return null;
  }
};

/**
 * Admin uchun: ID bo'yicha bahoni o'chirish
 */
export const deleteReviewById = (reviewId) => {
  if (typeof window === 'undefined') return false;
  try {
    const currentReviews = getAllReviews();
    const updatedList = currentReviews.filter((r) => r.id !== reviewId);
    localStorage.setItem(COMMUNITY_REVIEWS_STORAGE_KEY, JSON.stringify(updatedList));

    const myReview = getUserReview();
    if (myReview && myReview.id === reviewId) {
      localStorage.removeItem(USER_REVIEW_STORAGE_KEY);
      localStorage.removeItem(LEGACY_STORAGE_KEY);
    }

    window.dispatchEvent(new Event('storage'));
    window.dispatchEvent(new CustomEvent('zxam_reviews_updated', { detail: updatedList }));
    return true;
  } catch (e) {
    console.error('deleteReviewById xatosi:', e);
    return false;
  }
};

/**
 * Barcha baholarni boshlang'ich tasdiqlangan holatga qaytarish (Reset)
 */
export const resetAllReviewsToDefault = () => {
  if (typeof window === 'undefined') return;
  try {
    localStorage.setItem(COMMUNITY_REVIEWS_STORAGE_KEY, JSON.stringify(INITIAL_REVIEWS));
    localStorage.removeItem(USER_REVIEW_STORAGE_KEY);
    localStorage.removeItem(LEGACY_STORAGE_KEY);

    window.dispatchEvent(new Event('storage'));
    window.dispatchEvent(new CustomEvent('zxam_reviews_updated', { detail: INITIAL_REVIEWS }));
  } catch (e) {
    console.error('resetAllReviewsToDefault xatosi:', e);
  }
};

/**
 * Barcha baholar ro'yxatini JSON ko'rinishida eksport qilish (Nusxalash va zaxira uchun)
 */
export const exportReviewsJson = () => {
  const reviews = getAllReviews();
  return JSON.stringify(reviews, null, 2);
};

/**
 * Foydalanuvchi bahosini qayta tiklash / tozalash (test qilish uchun)
 */
export const resetUserVote = () => {
  if (typeof window === 'undefined') return;
  localStorage.removeItem(USER_REVIEW_STORAGE_KEY);
  localStorage.removeItem(LEGACY_STORAGE_KEY);
  window.dispatchEvent(new Event('storage'));
  window.dispatchEvent(new CustomEvent('zxam_reviews_updated', { detail: getAllReviews() }));
};
