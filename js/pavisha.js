/* ==========================================================================
   PAVISHA FARM HOUSE PONDICHERRY — INTERACTIVE FEATURES
   - Active navigation state
   - Accessible Lightbox (keyboard, touch, focus restore, Lenis pause)
   - Gallery category filter
   - Synced Blue Rooms & Green Rooms Swiper galleries
   - Smart video viewport autoplay + play/pause & mute/unmute controls
   - Booking & Contact form validation + confirmation + WhatsApp handoff
   ========================================================================== */
(function () {
    'use strict';

    const reducedMotion = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const WHATSAPP_NUMBER = '919043755123';

    /* --------------------------------------------------
       1. Highlight active page link in header navigation
    -------------------------------------------------- */
    function initActiveNav() {
        const currentFile = (window.location.pathname.split('/').pop() || 'index.html').toLowerCase();
        const links = document.querySelectorAll('.header-link[href]');
        links.forEach((link) => {
            const href = (link.getAttribute('href') || '').split('#')[0].split('?')[0].toLowerCase();
            if (href && href === currentFile) {
                link.classList.add('is-active');
                link.setAttribute('aria-current', 'page');
            }
        });
    }

    /* --------------------------------------------------
       2. Synced Room Gallery Sliders (Blue & Green Rooms)
    -------------------------------------------------- */
    function initRoomSliders() {
        if (typeof Swiper === 'undefined') return;

        document.querySelectorAll('[data-room-slider]').forEach((wrapper) => {
            const mainEl = wrapper.querySelector('.pv-room-slider');
            const thumbsEl = wrapper.querySelector('.pv-room-thumbs');
            if (!mainEl) return;

            let thumbsSwiper = null;
            if (thumbsEl) {
                thumbsSwiper = new Swiper(thumbsEl, {
                    spaceBetween: 10,
                    slidesPerView: 4,
                    freeMode: true,
                    watchSlidesProgress: true,
                    breakpoints: {
                        576: { slidesPerView: 5 },
                        992: { slidesPerView: 6 }
                    }
                });
            }

            new Swiper(mainEl, {
                loop: true,
                speed: reducedMotion ? 0 : 650,
                spaceBetween: 0,
                autoplay: reducedMotion ? false : {
                    delay: 3000,
                    disableOnInteraction: false,
                    pauseOnMouseEnter: true
                },
                navigation: {
                    nextEl: mainEl.querySelector('.swiper-button-next'),
                    prevEl: mainEl.querySelector('.swiper-button-prev')
                },
                pagination: {
                    el: mainEl.querySelector('.swiper-pagination'),
                    clickable: true
                },
                thumbs: thumbsSwiper ? { swiper: thumbsSwiper } : undefined
            });
        });
    }

    /* --------------------------------------------------
       3. Smart Video Playback & Controls
    -------------------------------------------------- */
    function initSmartVideos() {
        const videos = document.querySelectorAll('video[data-pv-video]');
        if (!videos.length) return;

        const updatePlayBtn = (btn, video) => {
            if (!btn) return;
            const isPaused = video.paused;
            btn.setAttribute('aria-label', isPaused ? 'Play video' : 'Pause video');
            btn.innerHTML = isPaused ? '<i class="fa-solid fa-play"></i>' : '<i class="fa-solid fa-pause"></i>';
        };

        const updateMuteBtn = (btn, video) => {
            if (!btn) return;
            btn.setAttribute('aria-label', video.muted ? 'Unmute video' : 'Mute video');
            btn.innerHTML = video.muted ? '<i class="fa-solid fa-volume-xmark"></i>' : '<i class="fa-solid fa-volume-high"></i>';
        };

        videos.forEach((video) => {
            const container = video.closest('.pv-video-frame') || video.parentElement;
            const playBtn = container ? container.querySelector('[data-video-toggle="play"]') : null;
            const muteBtn = container ? container.querySelector('[data-video-toggle="mute"]') : null;

            video.muted = true;
            video.playsInline = true;

            if (playBtn) {
                updatePlayBtn(playBtn, video);
                playBtn.addEventListener('click', (e) => {
                    e.stopPropagation();
                    if (video.paused) {
                        video.play().catch(() => {});
                    } else {
                        video.pause();
                    }
                    updatePlayBtn(playBtn, video);
                });
            }

            if (muteBtn) {
                updateMuteBtn(muteBtn, video);
                muteBtn.addEventListener('click', (e) => {
                    e.stopPropagation();
                    video.muted = !video.muted;
                    updateMuteBtn(muteBtn, video);
                });
            }

            video.addEventListener('play', () => updatePlayBtn(playBtn, video));
            video.addEventListener('pause', () => updatePlayBtn(playBtn, video));
        });

        // Respect reduced motion: do not auto-play videos unless user clicks Play
        if (reducedMotion) {
            videos.forEach((v) => v.pause());
            return;
        }

        if ('IntersectionObserver' in window) {
            const observer = new IntersectionObserver((entries) => {
                entries.forEach((entry) => {
                    const video = entry.target;
                    if (entry.isIntersecting) {
                        if (video.preload === 'none') {
                            video.preload = 'metadata';
                        }
                        video.play().catch(() => {});
                    } else if (!video.hasAttribute('data-keep-playing')) {
                        video.pause();
                    }
                });
            }, { threshold: 0.25 });

            videos.forEach((v) => observer.observe(v));
        }
    }

    /* --------------------------------------------------
       4. Accessible Image Lightbox
    -------------------------------------------------- */
    function initLightbox() {
        const triggers = Array.from(document.querySelectorAll('[data-lightbox-src]'));
        if (!triggers.length) return;

        // Build lightbox modal once
        const backdrop = document.createElement('div');
        backdrop.className = 'pv-lightbox';
        backdrop.id = 'pvLightbox';
        backdrop.setAttribute('role', 'dialog');
        backdrop.setAttribute('aria-modal', 'true');
        backdrop.setAttribute('aria-label', 'Image viewer');
        backdrop.setAttribute('aria-hidden', 'true');
        backdrop.innerHTML = [
            '<button type="button" class="pv-lightbox-btn pv-lightbox-close" aria-label="Close image viewer"><i class="fa-solid fa-xmark"></i></button>',
            '<button type="button" class="pv-lightbox-btn pv-lightbox-prev" aria-label="Previous image"><i class="fa-solid fa-chevron-left"></i></button>',
            '<button type="button" class="pv-lightbox-btn pv-lightbox-next" aria-label="Next image"><i class="fa-solid fa-chevron-right"></i></button>',
            '<div class="pv-lightbox-dialog">',
            '  <div class="pv-lightbox-media"><img src="" alt="" id="pvLightboxImg"></div>',
            '  <div class="pv-lightbox-bar">',
            '    <div><span class="pv-lightbox-cat" id="pvLightboxCat"></span><p class="pv-lightbox-caption" id="pvLightboxCaption"></p></div>',
            '    <span class="pv-lightbox-counter" id="pvLightboxCounter"></span>',
            '  </div>',
            '</div>'
        ].join('');
        document.body.appendChild(backdrop);

        const imgEl = backdrop.querySelector('#pvLightboxImg');
        const catEl = backdrop.querySelector('#pvLightboxCat');
        const captionEl = backdrop.querySelector('#pvLightboxCaption');
        const counterEl = backdrop.querySelector('#pvLightboxCounter');
        const closeBtn = backdrop.querySelector('.pv-lightbox-close');
        const prevBtn = backdrop.querySelector('.pv-lightbox-prev');
        const nextBtn = backdrop.querySelector('.pv-lightbox-next');

        let activeItems = [];
        let activeIndex = 0;
        let lastFocused = null;
        let touchStartX = 0;

        function getVisibleItems() {
            return Array.from(document.querySelectorAll('[data-lightbox-src]')).filter((el) => {
                if (el.closest('.is-hidden')) return false;
                if (el.closest('.swiper-slide-duplicate')) return false;
                if (el.closest('[data-ticker-clone]')) return false;
                return true;
            });
        }

        function render(index) {
            if (!activeItems.length) return;
            activeIndex = (index + activeItems.length) % activeItems.length;
            const item = activeItems[activeIndex];
            imgEl.src = item.getAttribute('data-lightbox-src') || '';
            imgEl.alt = item.getAttribute('data-lightbox-caption') || 'Pavisha Farm House Pondicherry photo';
            catEl.textContent = item.getAttribute('data-lightbox-cat') || 'Pavisha Farm House Pondicherry';
            captionEl.textContent = item.getAttribute('data-lightbox-caption') || '';
            counterEl.textContent = `${String(activeIndex + 1).padStart(2, '0')} / ${String(activeItems.length).padStart(2, '0')}`;
        }

        function open(triggerEl) {
            lastFocused = triggerEl;
            const group = triggerEl.getAttribute('data-lightbox-group');
            const visible = getVisibleItems();
            activeItems = group
                ? visible.filter((el) => el.getAttribute('data-lightbox-group') === group)
                : visible;
            const startIdx = Math.max(0, activeItems.indexOf(triggerEl));

            render(startIdx);
            backdrop.classList.add('is-open');
            backdrop.setAttribute('aria-hidden', 'false');
            document.body.classList.add('lightbox-open');
            if (window.pavishaLenis) window.pavishaLenis.stop();
            closeBtn.focus();
        }

        function close() {
            backdrop.classList.remove('is-open');
            backdrop.setAttribute('aria-hidden', 'true');
            document.body.classList.remove('lightbox-open');
            if (window.pavishaLenis) window.pavishaLenis.start();
            if (lastFocused && typeof lastFocused.focus === 'function') {
                lastFocused.focus();
            }
        }

        document.addEventListener('click', (e) => {
            const trigger = e.target.closest('[data-lightbox-src]');
            if (!trigger) return;
            e.preventDefault();
            open(trigger);
        });

        document.addEventListener('keydown', (e) => {
            if (e.key !== 'Enter' && e.key !== ' ') return;
            const trigger = e.target.closest('[data-lightbox-src]');
            if (!trigger || trigger.tagName === 'BUTTON' || trigger.tagName === 'A') return;
            e.preventDefault();
            open(trigger);
        });

        closeBtn.addEventListener('click', close);
        prevBtn.addEventListener('click', () => render(activeIndex - 1));
        nextBtn.addEventListener('click', () => render(activeIndex + 1));

        backdrop.addEventListener('click', (e) => {
            if (e.target === backdrop) close();
        });

        document.addEventListener('keydown', (e) => {
            if (!backdrop.classList.contains('is-open')) return;
            if (e.key === 'Escape') close();
            if (e.key === 'ArrowLeft') render(activeIndex - 1);
            if (e.key === 'ArrowRight') render(activeIndex + 1);
        });

        backdrop.addEventListener('touchstart', (e) => {
            touchStartX = e.changedTouches[0].screenX;
        }, { passive: true });

        backdrop.addEventListener('touchend', (e) => {
            const diff = e.changedTouches[0].screenX - touchStartX;
            if (Math.abs(diff) > 48) {
                render(diff > 0 ? activeIndex - 1 : activeIndex + 1);
            }
        }, { passive: true });
    }

    /* --------------------------------------------------
       5. Gallery Category Filters
    -------------------------------------------------- */
    function initGalleryFilters() {
        const filterBtns = document.querySelectorAll('[data-gallery-filter]');
        const items = document.querySelectorAll('[data-gallery-cat]');
        if (!filterBtns.length || !items.length) return;

        const countEl = document.getElementById('galleryCountLabel');

        function applyFilter(filter) {
            let shown = 0;
            items.forEach((item) => {
                const match = filter === 'all' || item.getAttribute('data-gallery-cat') === filter;
                item.classList.toggle('is-hidden', !match);
                if (match) shown += 1;
            });
            if (countEl) {
                countEl.textContent = `${shown} ${shown === 1 ? 'moment' : 'moments'}`;
            }
        }

        filterBtns.forEach((btn) => {
            btn.addEventListener('click', () => {
                const filter = btn.getAttribute('data-gallery-filter');
                filterBtns.forEach((b) => {
                    const active = b === btn;
                    b.classList.toggle('is-active', active);
                    b.setAttribute('aria-pressed', active ? 'true' : 'false');
                });
                applyFilter(filter);
            });
        });

        applyFilter('all');
    }

    /* --------------------------------------------------
       6. Client-Side Booking & Contact Forms + WhatsApp
    -------------------------------------------------- */
    function initForms() {
        const params = new URLSearchParams(window.location.search);
        const roomParam = params.get('room');
        const packageParam = params.get('package');

        const roomSelect = document.getElementById('res-room');
        if (roomSelect && roomParam) {
            const map = {
                deluxe: 'Deluxe Room — ₹3,500',
                blue: 'Deluxe Room — ₹3,500',
                family: 'King Size Family Room — ₹7,500',
                green: 'King Size Family Room — ₹7,500',
                master: 'Master Group Stay Room — ₹8,500',
                full: 'Full Farm House / Group Stay'
            };
            if (map[roomParam]) roomSelect.value = map[roomParam];
        }

        const packageInput = document.getElementById('res-package');
        if (packageInput && packageParam) {
            const pkgMap = {
                weekend: 'Weekend Farm Escape',
                family: 'Family & Group Retreat',
                extended: 'Extended Peaceful Stay',
                celebration: 'Private Celebration Gathering'
            };
            packageInput.value = pkgMap[packageParam] || packageParam;
        }

        // Minimum check-in date = today
        const today = new Date().toISOString().split('T')[0];
        document.querySelectorAll('input[type="date"]').forEach((input) => {
            input.setAttribute('min', today);
        });

        const checkinEl = document.getElementById('res-checkin');
        const checkoutEl = document.getElementById('res-checkout');
        if (checkinEl && checkoutEl) {
            checkinEl.addEventListener('change', () => {
                if (checkinEl.value) {
                    const nextDay = new Date(checkinEl.value + 'T00:00:00');
                    nextDay.setDate(nextDay.getDate() + 1);
                    const minOut = nextDay.toISOString().split('T')[0];
                    checkoutEl.setAttribute('min', minOut);
                    if (checkoutEl.value && checkoutEl.value <= checkinEl.value) {
                        checkoutEl.value = minOut;
                    }
                }
            });
        }

        document.querySelectorAll('form[data-client-form="true"]').forEach((form) => {
            const confirmBox = form.parentElement.querySelector('.pv-form-confirmation');

            function clearErrors() {
                form.querySelectorAll('.is-invalid').forEach((el) => el.classList.remove('is-invalid'));
                form.querySelectorAll('.pv-field-error').forEach((el) => el.remove());
            }

            function addError(field, msg) {
                field.classList.add('is-invalid');
                const span = document.createElement('span');
                span.className = 'pv-field-error';
                span.textContent = msg;
                const parent = field.closest('.custom-checkbox') || field.closest('.phone-input-wrap') || field;
                parent.insertAdjacentElement('afterend', span);
            }

            const phoneInput = form.querySelector('[name="phone"]');
            if (phoneInput) {
                phoneInput.addEventListener('input', () => {
                    const digits = phoneInput.value.replace(/\D/g, '').slice(0, 10);
                    if (phoneInput.value !== digits) {
                        phoneInput.value = digits;
                    }
                });
            }

            form.addEventListener('submit', (e) => {
                e.preventDefault();
                clearErrors();

                const nameField = form.querySelector('[name="name"]');
                const emailField = form.querySelector('[name="email"]');
                const phoneField = form.querySelector('[name="phone"]');
                const codeField = form.querySelector('[name="country_code"]');
                const inField = form.querySelector('[name="checkin"]');
                const outField = form.querySelector('[name="checkout"]');
                const guestsField = form.querySelector('[name="guests"]');
                const roomField = form.querySelector('[name="room_preference"]');
                const pkgField = form.querySelector('[name="package_preference"]');
                const msgField = form.querySelector('[name="message"]');
                const termsField = form.querySelector('[name="terms"]');

                let firstInvalid = null;
                const fail = (el, msg) => {
                    addError(el, msg);
                    if (!firstInvalid) firstInvalid = el;
                };

                if (nameField && nameField.value.trim().length < 2) {
                    fail(nameField, 'Please enter your full name.');
                }

                const emailVal = emailField ? emailField.value.trim() : '';
                if (emailField && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(emailVal)) {
                    fail(emailField, 'Please enter a valid email address.');
                }

                const phoneDigits = phoneField ? phoneField.value.replace(/\D/g, '') : '';
                if (phoneField && phoneDigits.length !== 10) {
                    fail(phoneField, 'Please enter a valid 10-digit phone number.');
                }

                if (inField && !inField.value) {
                    fail(inField, 'Please select a check-in date.');
                }
                if (outField && !outField.value) {
                    fail(outField, 'Please select a check-out date.');
                } else if (inField && outField && inField.value && outField.value <= inField.value) {
                    fail(outField, 'Check-out date must be after check-in date.');
                }

                if (guestsField && (parseInt(guestsField.value, 10) < 1 || isNaN(parseInt(guestsField.value, 10)))) {
                    fail(guestsField, 'Please enter the number of guests.');
                }

                if (termsField && !termsField.checked) {
                    fail(termsField, 'Please confirm that we may contact you regarding your enquiry.');
                }

                if (firstInvalid) {
                    firstInvalid.focus();
                    return;
                }

                const ref = 'PFH-' + String(Date.now()).slice(-6);
                const fullPhone = phoneDigits || (phoneField ? phoneField.value.trim() : '');
                const formLabel = form.getAttribute('data-form-label') || 'Stay Enquiry';

                const summaryLines = [
                    `Reference: ${ref}`,
                    `Name: ${nameField ? nameField.value.trim() : ''}`,
                    `Phone: ${fullPhone}`,
                    `Email: ${emailVal}`
                ];

                if (inField && outField && inField.value && outField.value) {
                    summaryLines.push(`Dates: ${inField.value} to ${outField.value}`);
                }
                if (guestsField && guestsField.value) {
                    summaryLines.push(`Guests: ${guestsField.value}`);
                }
                if (roomField && roomField.value) {
                    summaryLines.push(`Room Preference: ${roomField.value}`);
                }
                if (pkgField && pkgField.value) {
                    summaryLines.push(`Package: ${pkgField.value}`);
                }
                if (msgField && msgField.value.trim()) {
                    summaryLines.push(`Message: ${msgField.value.trim()}`);
                }

                const waText = encodeURIComponent(`Hello Pavisha Farm House Pondicherry,\nI'd like to enquire (${formLabel}):\n\n` + summaryLines.join('\n'));
                const waUrl = `https://wa.me/${WHATSAPP_NUMBER}?text=${waText}`;

                if (confirmBox) {
                    const summaryEl = confirmBox.querySelector('.pv-confirmation-summary');
                    const refEl = confirmBox.querySelector('[data-confirm-ref]');
                    const waEl = confirmBox.querySelector('[data-confirm-whatsapp]');

                    if (refEl) refEl.textContent = ref;
                    if (summaryEl) {
                        summaryEl.innerHTML = summaryLines
                            .map((line) => `<div>${escapeHtml(line)}</div>`)
                            .join('');
                    }
                    if (waEl) waEl.setAttribute('href', waUrl);

                    confirmBox.classList.add('is-visible');
                    confirmBox.scrollIntoView({ behavior: reducedMotion ? 'auto' : 'smooth', block: 'nearest' });
                }

                form.reset();
            });
        });
    }

    function escapeHtml(str) {
        return String(str)
            .replace(/&/g, '&amp;')
            .replace(/</g, '&lt;')
            .replace(/>/g, '&gt;')
            .replace(/"/g, '&quot;')
            .replace(/'/g, '&#39;');
    }

    /* --------------------------------------------------
       7. AOS (Animate On Scroll) & Dynamic Footer Year
    -------------------------------------------------- */
    function initAOS() {
        if (typeof AOS === 'undefined') return;
        document.querySelectorAll('.reveal[data-reveal]').forEach((el) => {
            if (!el.hasAttribute('data-aos')) {
                el.setAttribute('data-aos', el.getAttribute('data-reveal') || 'fade-up');
            }
            if (el.classList.contains('delay-1') && !el.hasAttribute('data-aos-delay')) el.setAttribute('data-aos-delay', '100');
            if (el.classList.contains('delay-2') && !el.hasAttribute('data-aos-delay')) el.setAttribute('data-aos-delay', '200');
            if (el.classList.contains('delay-3') && !el.hasAttribute('data-aos-delay')) el.setAttribute('data-aos-delay', '300');
            el.classList.remove('reveal');
        });
        AOS.init({
            duration: 750,
            easing: 'ease-out-cubic',
            once: true,
            offset: 60,
            disable: () => reducedMotion
        });
    }

    function initDynamicYear() {
        const year = String(new Date().getFullYear());
        document.querySelectorAll('[data-current-year]').forEach((el) => {
            el.textContent = year;
        });
    }

    document.addEventListener('DOMContentLoaded', () => {
        initAOS();
        initActiveNav();
        initRoomSliders();
        initSmartVideos();
        initLightbox();
        initGalleryFilters();
        initForms();
        initDynamicYear();
    });
})();
