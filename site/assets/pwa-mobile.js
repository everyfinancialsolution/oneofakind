/* ============================================
   ONE OF A KIND - Mobile PWA JavaScript
   App-like experience for all pages
   ============================================ */

(function() {
  'use strict';

  // Detect standalone PWA mode
  const isStandalone = window.matchMedia('(display-mode: standalone)').matches
    || window.navigator.standalone
    || document.referrer.includes('android-app://');

  // ===== Bottom Navigation =====
  function initBottomNav() {
    if (document.querySelector('.pwa-nav') || document.querySelector('nav.dock')) return; // the site's own mobile dock is already the bottom nav

    const nav = document.createElement('nav');
    nav.className = 'pwa-nav';
    nav.setAttribute('aria-label', 'Main navigation');

    const currentPage = window.location.pathname.split('/').pop() || 'index.html';

    const items = [
      { href: 'index.html', icon: 'home', label: 'Home', match: ['index.html', ''] },
      { href: 'shop.html', icon: 'search', label: 'Shop', match: ['shop.html', 'shop-women.html', 'shop-men.html', 'shop-kids.html', 'shop-vintage.html', 'shop-gems-stones.html'] },
      { href: 'sell.html', icon: 'plus', label: 'Sell', match: ['sell.html', 'seller-central.html'] },
      { href: 'saved.html', icon: 'heart', label: 'Saved', match: ['saved.html'], badge: 'lcnt' },
      { href: 'account.html', icon: 'user', label: 'Account', match: ['account.html', 'orders.html', 'rewards.html'] }
    ];

    const icons = {
      home: '<path d="M3 12l9-9 9 9M5 10v10a1 1 0 001 1h3a1 1 0 001-1v-4a1 1 0 011-1h2a1 1 0 011 1v4a1 1 0 001 1h3a1 1 0 001-1V10"/>',
      search: '<circle cx="11" cy="11" r="8"/><path d="M21 21l-4.35-4.35"/>',
      plus: '<circle cx="12" cy="12" r="10"/><path d="M12 8v8M8 12h8"/>',
      heart: '<path d="M20.84 4.61a5.5 5.5 0 00-7.78 0L12 5.67l-1.06-1.06a5.5 5.5 0 00-7.78 7.78l1.06 1.06L12 21.23l7.78-7.78 1.06-1.06a5.5 5.5 0 000-7.78z"/>',
      user: '<path d="M20 21v-2a4 4 0 00-4-4H8a4 4 0 00-4 4v2"/><circle cx="12" cy="7" r="4"/>'
    };

    nav.innerHTML = `
      <div class="pwa-nav-inner">
        ${items.map(item => {
          const isActive = item.match.some(m => currentPage === m || currentPage.startsWith(m.replace('.html', '')));
          return `
            <a href="${item.href}" class="pwa-nav-item${isActive ? ' active' : ''}" aria-current="${isActive ? 'page' : 'false'}">
              <svg class="pwa-nav-icon" viewBox="0 0 24 24" aria-hidden="true">${icons[item.icon]}</svg>
              <span class="pwa-nav-label">${item.label}</span>
              ${item.badge ? `<span class="pwa-nav-badge" id="nav-${item.badge}" hidden>0</span>` : ''}
            </a>
          `;
        }).join('')}
      </div>
    `;

    document.body.appendChild(nav);

    // Sync badge counts
    syncBadges();
  }

  function syncBadges() {
    const headerBadge = document.getElementById('lcnt');
    const navBadge = document.getElementById('nav-lcnt');
    if (headerBadge && navBadge) {
      const count = headerBadge.textContent;
      navBadge.textContent = count;
      navBadge.hidden = count === '0' || !count;
    }
  }

  // ===== Add to Home Screen =====
  let deferredPrompt = null;

  function initA2HS() {
    // Don't show if already installed
    if (isStandalone) return;

    // Check if dismissed recently
    const dismissed = localStorage.getItem('a2hs-dismissed');
    if (dismissed && Date.now() - parseInt(dismissed) < 7 * 24 * 60 * 60 * 1000) return;

    window.addEventListener('beforeinstallprompt', (e) => {
      e.preventDefault();
      deferredPrompt = e;
      showA2HSBanner();
    });
  }

  function showA2HSBanner() {
    if (document.querySelector('.a2hs-banner')) return;
    if (document.querySelector('nav.dock')) return; // the shop shows its own install banner, after the cookie choice

    const banner = document.createElement('div');
    banner.className = 'a2hs-banner';
    banner.innerHTML = `
      <img src="assets/icon-192.png" alt="" class="a2hs-icon">
      <div class="a2hs-text">
        <p class="a2hs-title">Install ONE OF A KIND</p>
        <p class="a2hs-desc">Add to your home screen for quick access</p>
      </div>
      <button class="a2hs-install">Install</button>
      <button class="a2hs-close" aria-label="Dismiss">×</button>
    `;

    document.body.appendChild(banner);

    // Show with animation
    requestAnimationFrame(() => banner.classList.add('show'));

    banner.querySelector('.a2hs-install').addEventListener('click', async () => {
      if (!deferredPrompt) return;
      deferredPrompt.prompt();
      const { outcome } = await deferredPrompt.userChoice;
      if (outcome === 'accepted') {
        banner.remove();
      }
      deferredPrompt = null;
    });

    banner.querySelector('.a2hs-close').addEventListener('click', () => {
      localStorage.setItem('a2hs-dismissed', Date.now().toString());
      banner.classList.remove('show');
      setTimeout(() => banner.remove(), 300);
    });
  }

  // ===== Offline Detection =====
  function initOfflineDetection() {
    let indicator = document.querySelector('.offline-indicator');
    if (!indicator) {
      indicator = document.createElement('div');
      indicator.className = 'offline-indicator';
      indicator.textContent = 'You are offline. Some features may be limited.';
      document.body.appendChild(indicator);
    }

    function updateStatus() {
      indicator.classList.toggle('visible', !navigator.onLine);
    }

    window.addEventListener('online', updateStatus);
    window.addEventListener('offline', updateStatus);
    updateStatus();
  }

  // ===== Pull to Refresh =====
  function initPullToRefresh() {
    if (!isStandalone) return;

    let startY = 0;
    let pulling = false;

    const loader = document.createElement('div');
    loader.className = 'ptr-loading';
    loader.innerHTML = '<div class="ptr-spinner"></div>';
    document.body.appendChild(loader);

    document.addEventListener('touchstart', (e) => {
      if (window.scrollY === 0 && e.touches.length === 1) {
        startY = e.touches[0].pageY;
        pulling = true;
      }
    }, { passive: true });

    document.addEventListener('touchmove', (e) => {
      if (!pulling) return;
      const y = e.touches[0].pageY;
      const diff = y - startY;
      if (diff > 60 && window.scrollY === 0) {
        loader.classList.add('visible');
      }
    }, { passive: true });

    document.addEventListener('touchend', () => {
      if (loader.classList.contains('visible')) {
        window.location.reload();
      }
      pulling = false;
      loader.classList.remove('visible');
    }, { passive: true });
  }

  // ===== Page Transitions =====
  function initPageTransitions() {
    document.body.classList.add('page-transition');

    // Handle link clicks for smooth transitions
    document.addEventListener('click', (e) => {
      const link = e.target.closest('a');
      if (!link || link.target === '_blank' || link.href.startsWith('mailto:') || link.href.startsWith('tel:') || link.href.startsWith('https://wa.me')) return;
      if (link.origin !== window.location.origin) return;

      // Add haptic feedback class
      link.classList.add('haptic');
      setTimeout(() => link.classList.remove('haptic'), 100);
    });
  }

  // ===== iOS Specific Enhancements =====
  function initIOSEnhancements() {
    const isIOS = /iPad|iPhone|iPod/.test(navigator.userAgent);
    if (!isIOS) return;

    // Prevent overscroll bounce
    document.body.style.overscrollBehavior = 'none';

    // Handle iOS status bar tap to scroll to top
    document.addEventListener('touchstart', (e) => {
      if (e.target === document.body && e.touches[0].clientY < 20) {
        window.scrollTo({ top: 0, behavior: 'smooth' });
      }
    });
  }

  // ===== Mobile Sheet (Bottom Drawer) =====
  window.openMobileSheet = function(content) {
    let backdrop = document.querySelector('.mobile-sheet-backdrop');
    let sheet = document.querySelector('.mobile-sheet');

    if (!backdrop) {
      backdrop = document.createElement('div');
      backdrop.className = 'mobile-sheet-backdrop';
      document.body.appendChild(backdrop);
    }

    if (!sheet) {
      sheet = document.createElement('div');
      sheet.className = 'mobile-sheet';
      sheet.innerHTML = '<div class="mobile-sheet-handle"></div><div class="mobile-sheet-content"></div>';
      document.body.appendChild(sheet);
    }

    sheet.querySelector('.mobile-sheet-content').innerHTML = content;

    requestAnimationFrame(() => {
      backdrop.classList.add('open');
      sheet.classList.add('open');
    });

    backdrop.onclick = window.closeMobileSheet;

    // Swipe to close
    let startY = 0;
    sheet.addEventListener('touchstart', (e) => {
      startY = e.touches[0].pageY;
    });
    sheet.addEventListener('touchend', (e) => {
      const diff = e.changedTouches[0].pageY - startY;
      if (diff > 100) window.closeMobileSheet();
    });
  };

  window.closeMobileSheet = function() {
    const backdrop = document.querySelector('.mobile-sheet-backdrop');
    const sheet = document.querySelector('.mobile-sheet');
    if (backdrop) backdrop.classList.remove('open');
    if (sheet) sheet.classList.remove('open');
  };

  // ===== Service Worker Updates =====
  function initSWUpdates() {
    if (!('serviceWorker' in navigator)) return;

    navigator.serviceWorker.addEventListener('controllerchange', () => {
      // New service worker activated
      if (confirm('A new version is available. Reload to update?')) {
        window.location.reload();
      }
    });
  }

  // ===== Vibration Feedback =====
  window.haptic = function(style = 'light') {
    if (!('vibrate' in navigator)) return;
    const patterns = {
      light: [10],
      medium: [20],
      heavy: [30],
      success: [10, 50, 10],
      error: [50, 50, 50]
    };
    navigator.vibrate(patterns[style] || patterns.light);
  };

  // ===== Initialize =====
  function init() {
    // Always init these
    initOfflineDetection();
    initPageTransitions();
    initSWUpdates();
    initA2HS();

    // Mobile-specific
    if (window.innerWidth <= 768 || isStandalone) {
      initBottomNav();
      initPullToRefresh();
      initIOSEnhancements();
    }

    // Listen for resize
    window.addEventListener('resize', () => {
      if (window.innerWidth <= 768 || isStandalone) {
        initBottomNav();
      }
    });

    // Update nav badge when saved count changes
    const observer = new MutationObserver(syncBadges);
    const headerBadge = document.getElementById('lcnt');
    if (headerBadge) {
      observer.observe(headerBadge, { childList: true, characterData: true, subtree: true });
    }

    console.log('[PWA] Mobile experience initialized', { isStandalone });
  }

  // Run when DOM ready
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }

  // Expose for debugging
  window.PWA = {
    isStandalone,
    showA2HSBanner,
    haptic: window.haptic,
    openMobileSheet: window.openMobileSheet,
    closeMobileSheet: window.closeMobileSheet
  };
})();

/* app-style main menu on every page */
(()=>{const s=document.createElement("script");s.src="assets/appmenu.js";s.defer=true;document.head.appendChild(s)})();
